/**
 * Golpes próprios dos Arcontes. Cada um tem dois golpes fixos, um terceiro na fase 2
 * e uma abertura que o jogador aprende a provocar:
 * - Malakor: desviar da Lança Solar deixa a arma presa no chão.
 * - Vorath: escapar da Singularidade esgota o Soberano.
 * - Kryos: atrair a Investida contra a própria Muralha de Gelo o atordoa.
 *
 * Tudo aqui avança por update(), então para na pausa e some quando o chefe cai.
 */
const TAU = Math.PI * 2;

const KITS = {
  boss_malakor_ash_titan: { base: ['embers', 'lance'], enraged: ['embers', 'ring', 'lance'] },
  boss_vorath_void_sovereign: { base: ['step', 'singularity'], enraged: ['eclipse', 'step', 'singularity'] },
  boss_kryos_eternal_winter: { base: ['wall', 'charge'], enraged: ['wall', 'hail', 'charge'] }
};

export class BossKit {
  static has(bossId) {
    return Boolean(KITS[bossId]);
  }

  constructor(boss, bossId, enraged = false) {
    this.boss = boss;
    this.scene = boss.scene;
    this.attacks = KITS[bossId];
    // Os Arcontes lutam quase sozinhos, com as ondas paradas: batem mais forte que os Titãs
    this.power = boss.isMilestoneBoss ? 1 : this.scene.runSeconds < 360 ? 1.3 : 2;
    this.pace = boss.isMilestoneBoss ? 1 : 0.75;
    this.enraged = enraged;
    this.attackIndex = 0;
    this.timer = 2200;
    this.telegraphs = [];
    this.zones = [];
    this.walls = [];
    this.tasks = [];
    this.charging = null;
    this.pull = null;
    this.savedDarkness = null;
  }

  get player() {
    return this.scene.player;
  }

  get color() {
    return this.boss.baseTint;
  }

  after(ms, run) {
    this.tasks.push({ left: ms, run });
  }

  /** Retorna true quando o golpe controla o movimento do chefe neste quadro. */
  update(timeMs, deltaMs) {
    if (timeMs < (this.scene.enemiesFrozenUntil || 0)) return false;

    if (!this.enraged && this.boss.hp < this.boss.maxHp * 0.5) {
      this.enraged = true;
      this.attackIndex = 0;
      this.scene.events.emit('boss:phase', { bossId: this.boss.typeData.id, phase: 2 });
      this.scene.uiManager?.showBanner(`🔥 ${this.boss.template.name.split(',')[0]} ENTRA EM FÚRIA!`, '#f97316');
    }

    this.updateEffects(deltaMs);
    if (this.boss.isDead || this.scene.isGameOver) return true;
    if (this.charging) return this.updateCharge(deltaMs);

    if (timeMs >= this.boss.exposedUntil) this.timer -= deltaMs;
    if (this.timer <= 0) {
      const list = this.enraged ? this.attacks.enraged : this.attacks.base;
      this.timer = (this.enraged ? 2500 : 3300) * this.pace;
      this[list[this.attackIndex % list.length]]();
      this.attackIndex += 1;
    }
    return false;
  }

  updateEffects(deltaMs) {
    const p = this.player.sprite;

    for (const task of [...this.tasks]) {
      task.left -= deltaMs;
      if (task.left > 0) continue;
      this.tasks.splice(this.tasks.indexOf(task), 1);
      task.run();
    }

    for (const t of [...this.telegraphs]) {
      t.elapsed += deltaMs;
      const progress = Math.min(1, t.elapsed / t.ms);
      if (t.shape === 'line') t.fill.setScale(progress, 1);
      else t.fill.setScale(progress);
      if (progress < 1) continue;
      this.telegraphs.splice(this.telegraphs.indexOf(t), 1);
      t.area.destroy();
      t.fill.destroy();
      t.land();
    }

    if (this.pull) {
      const dx = this.pull.x - p.x;
      const dy = this.pull.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const step = Math.min(dist, (this.pull.speed * deltaMs) / 1000);
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
    }

    for (const z of [...this.zones]) {
      z.left -= deltaMs;
      if (z.left <= 0) {
        z.node.destroy();
        this.zones.splice(this.zones.indexOf(z), 1);
      } else if (Math.hypot(p.x - z.x, p.y - z.y) < z.radius) {
        this.hurt(0.3);
      }
    }

    for (const w of [...this.walls]) {
      w.left -= deltaMs;
      if (w.left <= 0) {
        this.breakWall(w);
        continue;
      }
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = w.radius + 14;
      if (dist < reach) {
        p.x = w.x + (dx / dist) * reach;
        p.y = w.y + (dy / dist) * reach;
      }
      // O gelo atrapalha o caminho, mas também segura os projéteis inimigos
      for (const bolt of this.scene.combatSystem.enemyProjectiles) {
        if (Math.hypot(bolt.x - w.x, bolt.y - w.y) < w.radius) bolt.elapsed = Infinity;
      }
    }
  }

  // ------------------------------------------------------------- ferramentas

  hurt(mult) {
    return this.player.takeDamage(Math.round(this.boss.damage * mult * this.power), this.scene.gameTimeMs) > 0;
  }

  circle(attackId, x, y, radius, ms, mult, onLand) {
    const area = this.scene.add.circle(x, y, radius, this.color, 0.18).setStrokeStyle(3, 0xfef08a, 0.9).setDepth(4);
    const fill = this.scene.add.circle(x, y, radius, this.color, 0.34).setDepth(4).setScale(0);
    this.addTelegraph({ attackId, shape: 'circle', x, y, radius }, area, fill, ms, () => {
      const hit = Math.hypot(this.player.sprite.x - x, this.player.sprite.y - y) <= radius && this.hurt(mult);
      onLand?.(hit);
    });
  }

  line(attackId, angle, length, width, ms, onLand) {
    const { x, y } = this.boss.sprite;
    const bar = (alpha) =>
      this.scene.add.rectangle(x, y, length, width, this.color, alpha).setOrigin(0, 0.5).setRotation(angle).setDepth(4);
    const area = bar(0.18).setStrokeStyle(3, 0xfef08a, 0.9);
    const fill = bar(0.34).setScale(0, 1);
    this.addTelegraph({ attackId, shape: 'line', x, y, angle, length, width }, area, fill, ms, () => {
      const dx = this.player.sprite.x - x;
      const dy = this.player.sprite.y - y;
      const along = dx * Math.cos(angle) + dy * Math.sin(angle);
      const side = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle));
      onLand(along >= 0 && along <= length && side <= width / 2 + 10);
    });
  }

  addTelegraph(info, area, fill, ms, land) {
    this.telegraphs.push({ shape: info.shape, area, fill, ms, elapsed: 0, land });
    this.scene.events.emit('boss:telegraph', { bossId: this.boss.typeData.id, ...info, durationMs: ms });
  }

  addZone(x, y, radius, ms) {
    const node = this.scene.add.circle(x, y, radius, this.color, 0.3).setStrokeStyle(2, this.color, 0.8).setDepth(3);
    this.zones.push({ x, y, radius, left: ms, node });
    this.scene.events.emit('boss:zone', { bossId: this.boss.typeData.id, x, y, radius, durationMs: ms });
  }

  breakWall(wall) {
    wall.node.destroy();
    this.walls.splice(this.walls.indexOf(wall), 1);
  }

  /** Abertura: o chefe para e recebe 50% a mais de dano. */
  expose(ms, text) {
    const { boss, scene } = this;
    boss.exposedUntil = scene.gameTimeMs + ms;
    boss.stunnedUntil = Math.max(boss.stunnedUntil, boss.exposedUntil);
    scene.combatSystem.spawnFloatingText(boss.sprite.x, boss.sprite.y - 60, text, '#fde047');
    scene.events.emit('boss:exposed', { bossId: boss.typeData.id, durationMs: ms });
  }

  angleToPlayer() {
    return Math.atan2(this.player.sprite.y - this.boss.sprite.y, this.player.sprite.x - this.boss.sprite.x);
  }

  // ------------------------------------------------------------- Malakor

  embers() {
    const { x, y } = this.player.sprite;
    const dir = this.player.lastMoveDir;
    for (let i = 0; i < (this.enraged ? 4 : 3); i++) {
      const cx = x + dir.x * i * 130;
      const cy = y + dir.y * i * 130;
      this.circle('embers', cx, cy, 85, 1000 + i * 180, 1.0, () => this.addZone(cx, cy, 72, 5000));
    }
  }

  lance() {
    this.line('lance', this.angleToPlayer(), 620, 62, 950, (inside) => {
      if (inside && this.hurt(1.3)) return;
      this.expose(1800, 'LANÇA PRESA!');
    });
  }

  ring() {
    const { x, y } = this.boss.sprite;
    const count = 18;
    const gap = Math.floor(Math.random() * count);
    for (let i = 0; i < count; i++) {
      if ((i - gap + count) % count < 5) continue;
      const a = (TAU * i) / count;
      this.bolt(x, y, a, 190);
    }
  }

  bolt(x, y, angle, speed) {
    this.scene.combatSystem.spawnEnemyProjectile(
      x, y, x + Math.cos(angle) * 260, y + Math.sin(angle) * 260, speed, Math.round(this.boss.damage * 0.5 * this.power), this.color
    );
  }

  // ------------------------------------------------------------- Vorath

  step() {
    const { sprite, lastMoveDir } = this.player;
    this.boss.sprite.setPosition(sprite.x + lastMoveDir.x * 200, sprite.y + lastMoveDir.y * 200);
    const { x, y } = this.boss.sprite;
    this.circle('step', x, y, 105, 900, 1.0, () => {
      for (let i = 0; i < 8; i++) this.bolt(x, y, (TAU * i) / 8, 210);
    });
  }

  singularity() {
    const angle = this.angleToPlayer();
    const x = this.player.sprite.x - Math.cos(angle) * 130;
    const y = this.player.sprite.y - Math.sin(angle) * 130;
    this.pull = { x, y, speed: 90 };
    this.circle('singularity', x, y, 125, 1900, 1.4, (hit) => {
      this.pull = null;
      if (!hit) this.expose(1900, 'ESGOTADO!');
    });
  }

  eclipse() {
    const lights = this.scene.lightingSystem;
    if (lights && this.savedDarkness === null) {
      this.savedDarkness = lights.darknessAlpha;
      lights.darknessAlpha = 0.9;
      this.after(4500, () => this.restoreLight());
    }
    // Duas rodas de orbes fecham sobre o jogador, cada uma com uma saída
    for (const delay of [300, 1700]) {
      this.after(delay, () => {
        const { x, y } = this.player.sprite;
        const gap = Math.floor(Math.random() * 14);
        for (let i = 0; i < 14; i++) {
          if ((i - gap + 14) % 14 < 4) continue;
          const a = (TAU * i) / 14;
          this.bolt(x + Math.cos(a) * 400, y + Math.sin(a) * 400, a + Math.PI, 150);
        }
      });
    }
  }

  restoreLight() {
    if (this.savedDarkness === null) return;
    if (this.scene.lightingSystem) this.scene.lightingSystem.darknessAlpha = this.savedDarkness;
    this.savedDarkness = null;
  }

  // ------------------------------------------------------------- Kryos

  wall() {
    const { sprite } = this.player;
    const angle = this.angleToPlayer();
    const cx = sprite.x - Math.cos(angle) * 110;
    const cy = sprite.y - Math.sin(angle) * 110;
    for (let i = -2; i <= 2; i++) {
      const x = cx - Math.sin(angle) * i * 58;
      const y = cy + Math.cos(angle) * i * 58;
      const node = this.scene.add.star(x, y, 6, 22, 34, 0x7dd3fc, 0.8).setStrokeStyle(2, 0xe0f2fe, 0.95).setDepth(11);
      this.walls.push({ x, y, radius: 32, left: 7000, node });
    }
    this.scene.events.emit('boss:wall', { bossId: this.boss.typeData.id, x: cx, y: cy, angle, durationMs: 7000 });
  }

  charge() {
    const angle = this.angleToPlayer();
    this.line('charge', angle, 600, 80, 900, () => {
      this.charging = { vx: Math.cos(angle) * 640, vy: Math.sin(angle) * 640, left: 900 };
    });
  }

  updateCharge(deltaMs) {
    const c = this.charging;
    const { sprite } = this.boss;
    c.left -= deltaMs;
    sprite.body.setVelocity(c.vx, c.vy);

    if (Math.hypot(this.player.sprite.x - sprite.x, this.player.sprite.y - sprite.y) < 58) this.hurt(1.3);

    const wall = this.walls.find((w) => Math.hypot(w.x - sprite.x, w.y - sprite.y) < w.radius + 34);
    if (wall) {
      for (const w of [...this.walls]) this.breakWall(w);
      this.expose(2600, 'BATEU NO GELO!');
    }
    if (wall || c.left <= 0) {
      sprite.body.setVelocity(0, 0);
      this.charging = null;
    }
    return true;
  }

  hail() {
    const { x, y } = this.player.sprite;
    this.circle('hail', x, y, 62, 850, 0.9);
    const turn = Math.random() * TAU;
    for (let i = 0; i < 6; i++) {
      const a = turn + (TAU * i) / 6;
      this.circle('hail', x + Math.cos(a) * 145, y + Math.sin(a) * 145, 62, 1150 + i * 110, 0.9);
    }
  }

  destroy() {
    this.restoreLight();
    for (const t of this.telegraphs) {
      t.area.destroy();
      t.fill.destroy();
    }
    for (const item of [...this.zones, ...this.walls]) item.node.destroy();
    this.telegraphs = [];
    this.zones = [];
    this.walls = [];
    this.tasks = [];
    this.pull = null;
    this.charging = null;
  }
}

export default BossKit;
