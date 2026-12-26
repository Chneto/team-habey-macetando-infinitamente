const SIZE = 168;
const MID = SIZE / 2;
const RIM = MID - 5;
const RANGE = 1000; // raio do mundo que cabe no radar
const SECTORS = 24;
const TAU = Math.PI * 2;

/** Radar do canto: mago no centro, horda como pontos, baús e jaulas com o próprio desenho. */
export class Minimap {
  constructor(canvas) {
    const ratio = Math.min(2, Math.ceil(window.devicePixelRatio || 1));
    canvas.width = canvas.height = SIZE * ratio;
    this.ctx = canvas.getContext('2d');
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.sectors = new Float32Array(SECTORS);
    this.warning = null;
    this.blips = 0;
  }

  /** angle null: a horda fecha o cerco por todos os lados. */
  warn({ angle = null, leadMs = 3000 }) {
    this.warning = { angle, until: performance.now() + leadMs + 1500 };
  }

  draw(scene) {
    const { ctx, sectors } = this;
    const { spawnSystem, player } = scene;
    const { x: px, y: py } = player.sprite;
    this.blips = 0;

    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = 'rgba(10, 12, 20, 0.5)';
    ctx.beginPath();
    ctx.arc(MID, MID, MID - 1, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // O retângulo é o que já aparece na tela
    const view = scene.cameras.main.worldView;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.save();
    ctx.clip();
    ctx.strokeRect(MID - (view.width / 2 / RANGE) * RIM, MID - (view.height / 2 / RANGE) * RIM, (view.width / RANGE) * RIM, (view.height / RANGE) * RIM);
    ctx.restore();

    sectors.fill(0);
    const bosses = [];
    ctx.fillStyle = 'rgba(255, 122, 107, 0.8)';
    for (const enemy of spawnSystem.enemies) {
      if (enemy.isDead || !enemy.sprite?.active) continue;
      if (enemy.isBoss || enemy.isMiniBoss) {
        bosses.push(enemy);
        continue;
      }
      const dx = enemy.sprite.x - px;
      const dy = enemy.sprite.y - py;
      const dist = Math.hypot(dx, dy);
      if (dist > 380) sectors[Math.floor(((Math.atan2(dy, dx) + TAU) % TAU) / (TAU / SECTORS)) % SECTORS] += 1;
      if (dist < RANGE) ctx.fillRect(Math.round(MID + (dx / RANGE) * RIM) - 1, Math.round(MID + (dy / RANGE) * RIM) - 1, 2.5, 2.5);
    }

    // De onde vem a pressão: a borda acende onde há muita gente fora da vista
    sectors.forEach((count, i) => {
      if (count > 2) this.arc((i + 0.5) * (TAU / SECTORS), TAU / SECTORS / 2, `rgba(255, 90, 80, ${Math.min(0.75, count * 0.09)})`, 3);
    });

    for (const spot of scene.biomes?.spots || []) {
      this.dot(spot.x - px, spot.y - py, Math.max(2, (spot.radius / RANGE) * RIM), 'rgba(255, 46, 99, 0.35)', false);
    }
    for (const hazard of spawnSystem.hazards) this.dot(hazard.x - px, hazard.y - py, 3.5, '#c084fc');
    for (const chest of spawnSystem.chests) this.sprite(scene, 'treasure_chest', chest.x - px, chest.y - py, '#f4c95d');
    for (const cage of spawnSystem.cages) this.sprite(scene, 'pet_cage', cage.x - px, cage.y - py, '#7fe3a8');
    const page = scene.story?.page;
    if (page) this.sprite(scene, 'lore_page', page.x - px, page.y - py, '#ffe9a0');
    for (const boss of bosses) this.dot(boss.sprite.x - px, boss.sprite.y - py, boss.isBoss ? 6.5 : 4.5, '#ff2e63');

    this.dot(0, 0, 3.5, '#ffffff');

    const now = performance.now();
    if (this.warning && now < this.warning.until) {
      const alpha = 0.45 + 0.45 * Math.sin(now * 0.014);
      this.arc(this.warning.angle ?? 0, this.warning.angle === null ? Math.PI : 0.5, `rgba(255, 46, 99, ${alpha})`, 6);
    }
  }

  arc(angle, half, color, width) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(MID, MID, RIM + 1, angle - half, angle + half);
    ctx.stroke();
  }

  /** Quem está além do alcance fica preso na borda, apontando a direção. */
  place(dx, dy, margin) {
    const dist = Math.hypot(dx, dy) || 1;
    const r = Math.min(RIM - margin, (dist / RANGE) * RIM);
    return [MID + (dx / dist) * r, MID + (dy / dist) * r];
  }

  dot(dx, dy, r, color, pinned = true) {
    if (!pinned && Math.hypot(dx, dy) > RANGE) return;
    const { ctx } = this;
    const [x, y] = this.place(dx, dy, pinned ? r : 0);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    if (!pinned) return;
    ctx.strokeStyle = '#0c0d15';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  sprite(scene, key, dx, dy, color) {
    const { ctx } = this;
    const [x, y] = this.place(dx, dy, 9);
    ctx.fillStyle = 'rgba(12, 13, 21, 0.75)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.drawImage(scene.textures.get(key).getSourceImage(), x - 7.5, y - 7.5, 15, 15);
    this.blips += 1;
  }
}

export default Minimap;
