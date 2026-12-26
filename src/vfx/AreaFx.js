import { LAYER } from '../config/layers.js';

const TEX = 'fx_ring';
const TEX_SIZE = 96;
const TEX_RADIUS = 46;
const MAX_RINGS = 30;
const BOLT_MS = 150;
const MAX_BOLTS = 40;

/**
 * Explosões, poças e raios das magias. Tudo reaproveitado: nenhuma explosão cria objeto novo.
 * `load` vai de 0 a 1 conforme a tela enche, e os efeitos do jogador se apagam junto,
 * para a horda e os tiros inimigos continuarem visíveis. O dano não passa por aqui.
 */
export class AreaFx {
  constructor(scene) {
    this.scene = scene;
    this.load = 0;
    this.rings = [];
    this.bolts = [];
    this.drawTexture();
    this.pool = Array.from({ length: MAX_RINGS }, () => scene.add.image(0, 0, TEX).setVisible(false).setDepth(LAYER.blast));
    this.lines = scene.add.graphics().setDepth(LAYER.bolt);
  }

  /** Borda nítida em pixels grandes e miolo quase vazio: marca a área sem cobrir quem está nela. */
  drawTexture() {
    if (this.scene.textures.exists(TEX)) return;
    const canvas = this.scene.textures.createCanvas(TEX, TEX_SIZE, TEX_SIZE);
    const ctx = canvas.getContext();
    const mid = TEX_SIZE / 2 - 0.5;
    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const r = Math.hypot(x - mid, y - mid) / TEX_RADIUS;
        if (r > 1) continue;
        const dither = (x + y) % 2 ? 0.05 : 0;
        const alpha = r > 0.955 ? 1 : r > 0.86 ? 0.2 + dither * 2 : r > 0.7 ? 0.11 + dither : 0.07;
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    canvas.refresh();
  }

  /** Quanto resta de brilho para os efeitos do jogador. */
  get calm() {
    return 1 - 0.6 * this.load;
  }

  ring(x, y, radius, color, ms = 260) {
    const twin = this.rings.find((r) => r.color === color && r.age < 130 && Math.hypot(r.x - x, r.y - y) < radius * 0.6);
    if (twin) return;
    const node = this.pool.pop() || this.rings.shift().node;
    node.setPosition(x, y).setTint(color).setVisible(true);
    const ring = { node, x, y, color, ms, age: 0, scale: radius / TEX_RADIUS };
    this.rings.push(ring);
    this.paint(ring);
  }

  paint({ node, age, ms, scale }) {
    const t = Math.min(1, age / ms);
    const open = 1 - (1 - t) ** 3;
    node.setScale(scale * (0.6 + 0.42 * open));
    node.setAlpha(this.scene.combatSystem.getVfxAlpha(0.7) * (1 - t * t));
  }

  /** Poça ou totem no chão. Várias sobrepostas da mesma cor contam como uma só. */
  zone(x, y, radius, color) {
    const zones = this.scene.combatSystem.groundZones;
    const covered = zones.some((z) => z.color === color && Math.hypot(z.x - x, z.y - y) < radius * 0.7);
    return this.scene.add
      .image(x, y, TEX)
      .setTint(color)
      .setScale(radius / TEX_RADIUS)
      .setDepth(LAYER.zone)
      .setAlpha(this.scene.combatSystem.getVfxAlpha(covered ? 0.14 : 0.6));
  }

  bolt(points, color, width = 3) {
    if (this.bolts.length >= MAX_BOLTS) this.bolts.shift();
    this.bolts.push({ points, color, width, age: 0 });
  }

  update(deltaMs) {
    const { combatSystem } = this.scene;
    const busy = combatSystem.playerProjectiles.length * 0.6 + this.rings.length * 1.4 + combatSystem.groundZones.length + this.bolts.length * 0.5;
    const target = Math.max(0, Math.min(1, (busy - 12) / 55));
    this.load += (target - this.load) * Math.min(1, deltaMs / 350);

    this.rings = this.rings.filter((ring) => {
      ring.age += deltaMs;
      if (ring.age >= ring.ms) {
        this.pool.push(ring.node.setVisible(false));
        return false;
      }
      this.paint(ring);
      return true;
    });

    if (!this.bolts.length && !this.drewBolts) return;
    this.lines.clear();
    this.bolts = this.bolts.filter((b) => (b.age += deltaMs) < BOLT_MS);
    this.drewBolts = this.bolts.length > 0;
    for (const { points, color, width, age } of this.bolts) {
      const alpha = combatSystem.getVfxAlpha(0.95) * (1 - age / BOLT_MS);
      for (const [w, c] of [[width, color], [width * 0.4, 0xffffff]]) {
        this.lines.lineStyle(w, c, alpha);
        this.lines.beginPath();
        this.lines.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) this.lines.lineTo(points[i].x, points[i].y);
        this.lines.strokePath();
      }
    }
  }
}

export default AreaFx;
