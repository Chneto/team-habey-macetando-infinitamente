import { BIOMES, getBiomeIndex } from '../config/biomesData.js';
import { getForceMultiplier } from '../config/enemiesData.js';

const FALL_MS = 1200;
const RUBBLE_MS = 9000;
const PATCH_MS = 18000;
const MAX_PATCHES = 5;

/** Troca de bioma ao longo da partida e o perigo próprio de cada um. */
export class BiomeSystem {
  constructor(scene) {
    this.scene = scene;
    this.index = -1;
    this.spots = [];
    this.timer = 4000;
    this.mudMs = 0;
    this.slide = { x: 0, y: 0 };
    this.enter(0);
  }

  get current() {
    return BIOMES[this.index];
  }

  enter(index) {
    const first = this.index === -1;
    this.index = index;
    this.clear();
    this.timer = first ? 6000 : 2500;
    const { scene } = this;
    const { id, name, tip, floorKey, hexColor } = this.current;

    if (first) {
      scene.floorTile?.setTexture(floorKey);
      scene.setDecor?.(this.current.decorKey);
    } else {
      scene.tweens.add({
        targets: scene.floorTile,
        alpha: 0,
        duration: 450,
        yoyo: true,
        onYoyo: () => {
          scene.floorTile.setTexture(floorKey);
          scene.setDecor?.(this.current.decorKey);
        }
      });
    }
    scene.uiManager?.showBanner(`🗺️ ${name.toUpperCase()}: ${tip}`, hexColor);
    scene.events.emit('biome:change', { biomeId: id, index });
  }

  update(deltaMs, player, runSeconds) {
    const index = getBiomeIndex(runSeconds);
    if (index !== this.index) this.enter(index);

    const { x, y } = player.sprite;
    for (const spot of [...this.spots]) {
      spot.left -= deltaMs;
      if (spot.kind === 'falling') {
        spot.fill.setScale(1 - Math.max(0, spot.left) / FALL_MS);
        // a coluna só entra em cena no fim: o círculo avisa antes
        const drop = Math.max(0, spot.left) / 320;
        spot.column.setVisible(drop < 1).setPosition(spot.x + drop * 60, spot.y - 40 - drop * drop * 460).setAngle(8 + drop * 20);
        if (spot.left <= 0) this.crash(spot, player);
      } else if (spot.left <= 0 || Math.hypot(spot.x - x, spot.y - y) > 1300) {
        this.remove(spot);
      }
    }
    this.blockWithRubble(player);
    this.applyMud(deltaMs, player);

    // Contra um Arconte, os golpes dele já bastam
    if (this.scene.spawnSystem.enemies.some((e) => e.isBoss && !e.isDead)) return;
    this.timer -= deltaMs;
    if (this.timer > 0) return;
    if (this.current.hazard === 'pillar') {
      this.timer = 5000;
      this.dropPillar(player);
    } else {
      this.timer = 2200;
      if (this.spots.length < MAX_PATCHES) this.growPatch(player);
    }
  }

  roll() {
    return this.scene.rng.next('bioma');
  }

  add(spot) {
    this.spots.push(spot);
    return spot;
  }

  remove(spot) {
    for (const node of [spot.node, spot.fill, spot.column]) node?.destroy();
    const i = this.spots.indexOf(spot);
    if (i !== -1) this.spots.splice(i, 1);
  }

  clear() {
    for (const spot of [...this.spots]) this.remove(spot);
  }

  spotAt(kind, x, y) {
    return this.spots.find((s) => s.kind === kind && Math.hypot(s.x - x, s.y - y) < s.radius);
  }

  // ------------------------------------------------------------- Ruínas

  dropPillar(player) {
    const lead = this.roll() * 160;
    const x = player.sprite.x + player.lastMoveDir.x * lead + (this.roll() - 0.5) * 120;
    const y = player.sprite.y + player.lastMoveDir.y * lead + (this.roll() - 0.5) * 120;
    const radius = 85;
    const { color } = this.current;
    this.add({
      kind: 'falling', x, y, radius, left: FALL_MS,
      node: this.scene.add.circle(x, y, radius, color, 0.14).setStrokeStyle(3, color, 0.9).setDepth(4),
      fill: this.scene.add.circle(x, y, radius, color, 0.3).setDepth(4).setScale(0),
      column: this.scene.add.image(x, y, 'biome_column').setDepth(19).setVisible(false)
    });
    this.scene.events.emit('biome:telegraph', { biomeId: this.current.id, x, y, radius, durationMs: FALL_MS });
  }

  crash({ x, y, radius, ...spot }, player) {
    this.remove(this.spots.find((s) => s.node === spot.node));
    const force = getForceMultiplier(this.scene.runSeconds / 60, player.kills);
    this.scene.combatSystem.triggerAoEExplosion(x, y, radius, Math.round(90 * force), 'earth', { color: this.current.color });
    if (Math.hypot(player.sprite.x - x, player.sprite.y - y) <= radius) player.takeDamage(20, this.scene.gameTimeMs);

    this.scene.impactFx?.puff(x, y + 20, 14);
    this.scene.impactFx?.shake(160, 0.005);
    const node = this.scene.add.image(x, y - 8, 'biome_rubble').setDepth(8);
    this.add({ kind: 'rubble', x, y, radius: 32, left: RUBBLE_MS, node });
  }

  /** Destroços barram o mago, os inimigos comuns e os projéteis inimigos. */
  blockWithRubble(player) {
    const rubble = this.spots.filter((s) => s.kind === 'rubble');
    if (!rubble.length) return;
    const walkers = [player, ...this.scene.spawnSystem.enemies.filter((e) => !e.isBoss && !e.isMiniBoss && !e.isDead)];
    for (const r of rubble) {
      for (const { sprite } of walkers) {
        if (!sprite?.active) continue;
        const dx = sprite.x - r.x;
        const dy = sprite.y - r.y;
        const reach = r.radius + 14;
        if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist >= reach) continue;
        sprite.x = r.x + (dx / dist) * reach;
        sprite.y = r.y + (dy / dist) * reach;
      }
      for (const bolt of this.scene.combatSystem.enemyProjectiles) {
        if (Math.hypot(bolt.x - r.x, bolt.y - r.y) < r.radius) bolt.elapsed = Infinity;
      }
    }
  }

  // ------------------------------------------------------------- Cavernas e Pântano

  growPatch(player) {
    const kind = this.current.hazard;
    const angle = this.roll() * Math.PI * 2;
    const dist = 260 + this.roll() * 420;
    const radius = 110 + this.roll() * 60;
    // Nunca nasce embaixo do jogador
    const x = player.sprite.x + Math.cos(angle) * dist;
    const y = player.sprite.y + Math.sin(angle) * dist;
    const node = this.scene.add
      .image(x, y, kind === 'mud' ? 'biome_mud' : 'biome_ice')
      .setAlpha(kind === 'mud' ? 0.92 : 0.7)
      .setAngle(this.roll() * 360)
      .setDepth(0.5)
      .setScale(0.1);
    this.scene.tweens.add({ targets: node, scale: radius / 160, duration: 500, ease: 'Back.easeOut' });
    this.add({ kind, x, y, radius, left: PATCH_MS, node });
    if (kind === 'mud') this.scene.events.emit('biome:zone', { biomeId: this.current.id, x, y, radius, durationMs: PATCH_MS });
  }

  /** Ajusta a velocidade de quem anda (o Dash ignora o terreno). */
  steer(player, vx, vy, deltaMs) {
    const { x, y } = player.sprite;
    if (this.spotAt('mud', x, y)) {
      this.slide = { x: vx * 0.55, y: vy * 0.55 };
    } else if (this.spotAt('ice', x, y)) {
      // Persegue a direção pedida aos poucos: curva larga e freada longa
      const grip = Math.min(1, (deltaMs / 1000) * 2.4);
      this.slide = {
        x: this.slide.x + (vx * 1.35 - this.slide.x) * grip,
        y: this.slide.y + (vy * 1.35 - this.slide.y) * grip
      };
    } else {
      this.slide = { x: vx, y: vy };
    }
    return this.slide;
  }

  applyMud(deltaMs, player) {
    const mud = this.spots.filter((s) => s.kind === 'mud');
    if (!mud.length) {
      this.mudMs = 0;
      return;
    }
    const now = this.scene.gameTimeMs;
    for (const e of this.scene.spawnSystem.enemies) {
      if (e.isDead || e.isBoss || !e.sprite?.active) continue;
      if (mud.some((m) => Math.hypot(m.x - e.sprite.x, m.y - e.sprite.y) < m.radius)) {
        e.slowPct = Math.max(e.slowPct, 0.45);
        e.slowUntil = Math.max(e.slowUntil, now + 200);
      }
    }
    // Um segundo de tolerância; depois a lama corrói 3% da vida a cada 0,8 s
    if (!this.spotAt('mud', player.sprite.x, player.sprite.y)) {
      this.mudMs = 0;
      return;
    }
    this.mudMs += deltaMs;
    if (this.mudMs >= 1000) {
      this.mudMs -= 800;
      player.takeDamage(Math.max(1, Math.round(player.maxHp * 0.03)), now);
    }
  }
}

export default BiomeSystem;
