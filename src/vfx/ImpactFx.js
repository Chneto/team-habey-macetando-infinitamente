import { ANIMS } from '../config/spriteSheets.js';
import { LAYER } from '../config/layers.js';
import saveManager from '../systems/SaveManager.js';

const MAX_CORPSES = 36;
const SPARKS_PER_TICK = 26; // faíscas a cada 100 ms, somando todos os golpes
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Tudo que dá peso aos golpes: faíscas, poeira, inimigos tombando, tremor de câmera.
 * Só três emissores e uma lista fixa de corpos, para a horda não custar memória.
 */
export class ImpactFx {
  constructor(scene) {
    this.scene = scene;
    this.corpses = [];
    this.nextCorpse = 0;
    const emitter = (texture, depth, config) => scene.add.particles(0, 0, texture, { emitting: false, ...config }).setDepth(depth);
    this.sparks = emitter('particle_spark', LAYER.spark, {
      speed: { min: 70, max: 230 },
      scale: { start: 0.85, end: 0 },
      rotate: { min: 0, max: 180 },
      lifespan: { min: 160, max: 340 },
      maxAliveParticles: 160
    });
    this.dust = emitter('particle_dust', 5, {
      speed: { min: 8, max: 46 },
      angle: { min: 190, max: 350 },
      scale: { start: 0.5, end: 1.15 },
      alpha: { start: 0.5, end: 0 },
      lifespan: { min: 260, max: 480 },
      maxAliveParticles: 90
    });
    this.shards = emitter('particle_spark', 12, {
      speed: { min: 40, max: 190 },
      angle: { min: 200, max: 340 },
      gravityY: 420,
      scale: { start: 1, end: 0.2 },
      lifespan: { min: 300, max: 560 },
      maxAliveParticles: 120
    });
  }

  get strength() {
    return saveManager.getVfxOpacity();
  }

  burst(x, y, color = 0xffffff, count = 5) {
    if (this.strength < 0.1) return;
    const tick = Math.floor(this.scene.gameTimeMs / 100);
    if (tick !== this.sparkTick) {
      this.sparkTick = tick;
      this.sparksLeft = SPARKS_PER_TICK * this.scene.areaFx.calm;
    }
    const amount = Math.min(this.sparksLeft, Math.ceil(count * this.strength));
    if (amount < 1) return;
    this.sparksLeft -= amount;
    this.sparks.setParticleTint(color);
    this.sparks.explode(Math.floor(amount), x, y);
  }

  puff(x, y, count = 2) {
    this.dust.explode(count, x, y);
  }

  shake(ms, amount) {
    if (reducedMotion()) return;
    this.scene.cameras.main.shake(ms, amount * this.strength);
  }

  /** O inimigo é jogado para trás, achata e some, no lugar de simplesmente desaparecer. */
  fall(enemy) {
    const { sprite } = enemy;
    const big = enemy.isBoss || enemy.isMiniBoss;
    let body = this.corpses[this.nextCorpse];
    if (!body) {
      body = this.scene.add.image(0, 0, sprite.texture.key).setDepth(8);
      this.corpses[this.nextCorpse] = body;
    }
    this.nextCorpse = (this.nextCorpse + 1) % MAX_CORPSES;

    const { x, y, flipX } = sprite;
    const scale = enemy.baseScale * enemy.artScale;
    const away = Math.sign(enemy.kbVx) || (flipX ? 1 : -1);
    const push = big ? 26 : Math.min(60, 16 + Math.abs(enemy.kbVx) * 0.16);
    this.scene.tweens.killTweensOf(body);
    body
      .setTexture(sprite.texture.key, ANIMS.hurt.from)
      .setPosition(x, y).setScale(scale).setFlipX(flipX).setAngle(0).setAlpha(1).setVisible(true).setTint(0xb9a6c9);
    this.scene.tweens.add({
      targets: body,
      x: x + away * push,
      y: y + (big ? 30 : 12) * enemy.baseScale,
      angle: away * (big ? 24 : 78),
      scaleY: scale * 0.72,
      duration: big ? 620 : 230,
      ease: 'Quad.easeOut'
    });
    this.scene.tweens.add({
      targets: body,
      alpha: 0,
      delay: big ? 700 : 190,
      duration: big ? 600 : 240,
      onComplete: () => body.setVisible(false)
    });

    if (this.strength >= 0.1) {
      this.shards.setParticleTint(enemy.baseTint || enemy.typeData.color || 0xffffff);
      this.shards.explode(big ? 40 : 5, x, y);
    }
    this.puff(x, y + 20 * enemy.baseScale, big ? 12 : 2);
    if (big) {
      this.shake(240, 0.005);
      for (const delay of [0, 170, 340]) {
        this.scene.time.delayedCall(delay, () => this.burst(x + (delay - 170) * 0.2, y - 10, enemy.baseTint || 0xffffff, 22));
      }
    }
  }
}

export default ImpactFx;
