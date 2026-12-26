const FONT_KEY = 'dmg_digits';
const GLYPHS = '0123456789+!k,';
const CELL = { w: 14, h: 30 };
const MERGE_MS = 420;
const MERGE_DIST = 46;
const MAX_NUMBERS = 26;
const MAX_LABELS = 5;
const SAME_LABEL_MS = 1600;
const ELEMENT_COLORS = {
  fire: 0xfb923c, ice: 0x7dd3fc, lightning: 0xfde047, poison: 0x86efac, arcane: 0xd8b4fe, earth: 0xfcd34d, wind: 0x99f6e4
};
const short = (n) => (n < 10000 ? String(Math.round(n)) : `${(n / 1000).toFixed(n < 100000 ? 1 : 0).replace('.', ',')}k`);

/**
 * Números de dano e nomes de reações. Os números usam uma fonte de imagem, montada uma vez:
 * trocar o conteúdo de um Text do Phaser redesenha e reenvia uma textura a cada golpe.
 */
export class FloatingTextSystem {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
    this.labels = [];
    this.lastLabelAt = new Map();
    this.buildFont();
    this.pool = Array.from({ length: MAX_NUMBERS }, () => this.hide(scene.add.bitmapText(0, 0, FONT_KEY, '').setOrigin(0.5).setDepth(30)));
    this.labelPool = Array.from({ length: MAX_LABELS }, () =>
      this.hide(
        scene.add
          .text(0, 0, '', { fontFamily: '"Jersey 20", "Trebuchet MS", sans-serif', fontSize: '20px', stroke: '#0c0d15', strokeThickness: 4 })
          .setOrigin(0.5)
          .setDepth(29)
      )
    );
  }

  hide(node) {
    return node.setActive(false).setVisible(false);
  }

  buildFont() {
    const { textures, cache } = this.scene;
    // Na primeira partida a fonte da página pode ainda não ter chegado, então cada cena remonta
    if (textures.exists(FONT_KEY)) textures.remove(FONT_KEY);
    cache.bitmapFont.remove(FONT_KEY);
    const canvas = textures.createCanvas(FONT_KEY, CELL.w * GLYPHS.length, CELL.h);
    const ctx = canvas.getContext();
    Object.assign(ctx, {
      font: '26px "Jersey 20", "Trebuchet MS", sans-serif',
      textAlign: 'center',
      textBaseline: 'middle',
      lineJoin: 'round',
      lineWidth: 5,
      strokeStyle: '#0c0d15',
      fillStyle: '#ffffff'
    });
    [...GLYPHS].forEach((glyph, i) => {
      const x = CELL.w * (i + 0.5);
      ctx.strokeText(glyph, x, CELL.h / 2);
      ctx.fillText(glyph, x, CELL.h / 2);
    });
    canvas.refresh();
    cache.bitmapFont.add(
      FONT_KEY,
      Phaser.GameObjects.RetroFont.Parse(this.scene, {
        image: FONT_KEY,
        width: CELL.w,
        height: CELL.h,
        chars: GLYPHS,
        charsPerRow: GLYPHS.length,
        offset: { x: 0, y: 0 },
        spacing: { x: 0, y: 0 },
        lineSpacing: 0
      })
    );
  }

  /** Golpes seguidos no mesmo lugar viram um número só, que cresce. */
  spawnDamageText(x, y, amount, { isCrit = false, element = null, isHeal = false } = {}) {
    const near = this.active.find((r) => r.isHeal === isHeal && r.age < MERGE_MS && Math.hypot(r.x - x, r.y - y) < MERGE_DIST);
    if (near) {
      near.amount += amount;
      near.isCrit ||= isCrit;
      near.age = Math.min(near.age, 120);
      this.paint(near);
      return;
    }
    const node = this.pool.pop();
    if (!node) return;
    const record = { node, x, y, amount, isCrit, element, isHeal, age: 0, born: 0, drift: (Math.random() - 0.5) * 18 };
    node.setActive(true).setVisible(true);
    this.active.push(record);
    this.paint(record);
  }

  paint({ node, amount, isCrit, element, isHeal }) {
    node.setText(`${isHeal ? '+' : ''}${short(amount)}${isCrit ? '!' : ''}`);
    node.setTint(isHeal ? 0x4ade80 : isCrit ? 0xffe066 : ELEMENT_COLORS[element] || 0xffffff);
    node.setScale(isCrit ? 1.05 : 0.68);
  }

  /** Nome de reação ou aviso curto. O mesmo texto não se repete em seguida. */
  spawnLabel(x, y, message, color) {
    const now = this.scene.gameTimeMs;
    if (now - (this.lastLabelAt.get(message) ?? -Infinity) < SAME_LABEL_MS) return;
    const node = this.labelPool.pop();
    if (!node) return;
    this.lastLabelAt.set(message, now);
    node.setText(message).setColor(color).setActive(true).setVisible(true);
    this.labels.push({ node, x, y, age: 0, born: 0, drift: 0 });
  }

  update(deltaMs) {
    this.active = this.advance(this.active, this.pool, deltaMs, 680, 1);
    this.labels = this.advance(this.labels, this.labelPool, deltaMs, 900, 0.85);
  }

  advance(list, pool, deltaMs, life, alpha) {
    return list.filter((rec) => {
      rec.age += deltaMs;
      rec.born += deltaMs;
      const t = rec.age / life;
      // um número alimentado sem parar também precisa sair da tela
      if (t >= 1 || rec.born > life * 2.5) {
        pool.push(this.hide(rec.node));
        return false;
      }
      const rise = 1 - (1 - t) ** 2;
      rec.node.setPosition(rec.x + rec.drift * t, rec.y - 22 - rise * 34).setAlpha(alpha * Math.min(1, (1 - t) * 2.5));
      return true;
    });
  }

  destroy() {
    for (const node of [...this.pool, ...this.labelPool]) node.destroy();
    for (const { node } of [...this.active, ...this.labels]) node.destroy();
    this.pool = [];
    this.labelPool = [];
    this.active = [];
    this.labels = [];
  }
}

export default FloatingTextSystem;
