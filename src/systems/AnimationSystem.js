import { CHARACTERS_DATA } from '../config/charactersData.js';
import { ENEMY_TYPES, MINI_BOSS_TEMPLATES, MAIN_BOSS_TEMPLATES, FINAL_BOSS_TEMPLATE, PETS_DATA } from '../config/enemiesData.js';
import { ELEMENTS } from '../config/elementsData.js';
import { ANIMS } from '../config/spriteSheets.js';

/** Meia tinta: mostra o elemento sem apagar o desenho. */
const wash = (color) => {
  const half = (v) => (v + 255 * 4) / 5; // só um toque: o anel no chão já diz o elemento
  return (half((color >> 16) & 255) << 16) | (half((color >> 8) & 255) << 8) | half(color & 255);
};

export class AnimationSystem {
  static registerAllAnimations(scene) {
    const keys = new Set([
      ...CHARACTERS_DATA.map((c) => c.spriteKey),
      ...PETS_DATA.map((p) => p.spriteKey),
      ...ENEMY_TYPES.map((e) => e.spriteKey),
      FINAL_BOSS_TEMPLATE.spriteKey,
      ...MINI_BOSS_TEMPLATES.map((b) => b.spriteKey).filter(Boolean),
      ...MAIN_BOSS_TEMPLATES.map((b) => b.spriteKey).filter(Boolean)
    ]);

    for (const key of keys) {
      if (!scene.textures.exists(key)) continue;

      for (const [name, { from, count, fps, repeat }] of Object.entries(ANIMS)) {
        if (scene.anims.exists(`${key}_${name}`)) continue;
        scene.anims.create({
          key: `${key}_${name}`,
          frames: scene.anims.generateFrameNumbers(key, { start: from, end: from + count - 1 }),
          frameRate: fps,
          repeat
        });
      }
    }
    if (scene.textures.exists('biome_torch') && !scene.anims.exists('torch_burn')) {
      scene.anims.create({ key: 'torch_burn', frames: scene.anims.generateFrameNumbers('biome_torch', { start: 0, end: 3 }), frameRate: 9, repeat: -1 });
    }
  }

  /**
   * Postura do quadro: escolhe parado ou andando, acerta o passo à velocidade, inclina o corpo
   * para onde vai e devolve o "amassado" do último golpe ao normal.
   */
  static updateLocomotion(sprite, vx, vy, timeMs, scale = 1.0, phaseOffset = 0, faceX = vx) {
    if (!sprite || !sprite.active) return;
    const speed = Math.hypot(vx, vy);
    const isMoving = speed > 12;
    const pose = (sprite.pose ??= { lean: 0, squash: 0, grow: 1, stretch: 0 });

    pose.squash *= 0.82;
    pose.lean += ((isMoving ? Math.max(-1, Math.min(1, vx / 160)) * 5 : 0) - pose.lean) * 0.18;
    const s = scale * pose.grow;
    sprite.setScale(s * (1 + pose.squash + pose.stretch), s * (1 - pose.squash - pose.stretch * 0.6));
    sprite.setAngle(pose.lean);
    if (Math.abs(faceX) > 10) sprite.setFlipX(faceX < 0);

    if (timeMs < (pose.windupUntil || 0)) return;
    const { anims } = sprite;
    const key = sprite.texture.key;
    const current = anims.currentAnim?.key;
    if (anims.isPlaying && (current === `${key}_cast` || current === `${key}_hurt`)) return;
    const wanted = isMoving ? `${key}_walk` : `${key}_idle`;
    if (current !== wanted || !anims.isPlaying) {
      if (!sprite.scene.anims.exists(wanted)) return;
      sprite.play(wanted);
      // cada um começa num ponto do ciclo, senão a horda marcha em sincronia
      anims.setProgress((phaseOffset / (Math.PI * 2)) % 1);
    }
    anims.timeScale = isMoving ? Math.max(0.55, Math.min(2.1, speed / 125)) : 1;
  }

  static play(sprite, name, startFrame = 0) {
    const key = `${sprite?.texture?.key}_${name}`;
    if (!sprite?.active || !sprite.scene.anims.exists(key)) return;
    sprite.anims.timeScale = 1;
    sprite.play({ key, startFrame });
  }

  /** Golpe. Se o braço já estava erguido, solta direto. */
  static playCastAnimation(sprite) {
    const raised = sprite?.pose?.windupUntil > 0;
    if (raised) sprite.pose.windupUntil = 0;
    this.play(sprite, 'cast', raised ? 1 : 0);
  }

  /** Ergue a arma e segura: avisa que o golpe vem aí. */
  static holdWindup(sprite, untilMs) {
    if (!sprite?.active || !sprite.anims) return;
    sprite.pose ??= { lean: 0, squash: 0, grow: 1, stretch: 0 };
    if (sprite.pose.windupUntil >= untilMs) return;
    sprite.pose.windupUntil = untilMs;
    sprite.anims.stop();
    sprite.setFrame(ANIMS.cast.from);
  }

  /** Chefes surgem crescendo do chão, em vez de aparecer prontos. */
  static enter(scene, sprite) {
    sprite.pose = { lean: 0, squash: 0, grow: 0.05, stretch: 0 };
    scene.tweens.add({ targets: sprite.pose, grow: 1, duration: 520, ease: 'Back.easeOut' });
  }

  /**
   * Creates Petrus's 4 independent articulated floating stone arms
   */
  static createPetrusFourArms(scene, playerX, playerY) {
    const offsets = [
      { id: 0, ox: -24, oy: -14, baseAngle: -20 },
      { id: 1, ox: 24, oy: -14, baseAngle: 20 },
      { id: 2, ox: -26, oy: 8, baseAngle: -10 },
      { id: 3, ox: 26, oy: 8, baseAngle: 10 }
    ];

    return offsets.map((slot) => {
      const armSprite = scene.add.sprite(playerX + slot.ox, playerY + slot.oy, 'petrus_rock_arm');
      armSprite.setDepth(16);
      return {
        ...slot,
        sprite: armSprite,
        recoilOffsetX: 0,
        recoilOffsetY: 0,
        aimAngle: 0,
        isRecoiling: false
      };
    });
  }

  static updatePetrusFourArms(arms, playerX, playerY, timeMs, aimX = null, aimY = null) {
    if (!arms || arms.length === 0) return;

    for (let i = 0; i < arms.length; i++) {
      const arm = arms[i];
      if (!arm.sprite || !arm.sprite.active) continue;

      const hoverY = Math.sin(timeMs * 0.006 + i * 1.5) * 3.5;
      const hoverX = Math.cos(timeMs * 0.004 + i * 1.2) * 1.5;

      arm.sprite.x = playerX + arm.ox + hoverX + arm.recoilOffsetX;
      arm.sprite.y = playerY + arm.oy + hoverY + arm.recoilOffsetY;

      if (aimX !== null && aimY !== null) {
        const angleRad = Math.atan2(aimY - arm.sprite.y, aimX - arm.sprite.x);
        arm.sprite.setRotation(angleRad);
      } else {
        arm.sprite.setAngle(arm.baseAngle + Math.sin(timeMs * 0.005 + i) * 6);
      }
    }
  }

  static triggerArmRecoil(scene, arm, targetX, targetY) {
    if (!arm || !arm.sprite || !arm.sprite.active) return;

    const angle = Math.atan2(targetY - arm.sprite.y, targetX - arm.sprite.x);
    arm.sprite.setRotation(angle);

    const pullBackX = -Math.cos(angle) * 9;
    const pullBackY = -Math.sin(angle) * 9;
    const thrustX = Math.cos(angle) * 12;
    const thrustY = Math.sin(angle) * 12;

    arm.sprite.setTint(0xfbbf24);

    scene.tweens.add({
      targets: arm,
      recoilOffsetX: pullBackX,
      recoilOffsetY: pullBackY,
      duration: 55,
      yoyo: false,
      onComplete: () => {
        scene.tweens.add({
          targets: arm,
          recoilOffsetX: thrustX,
          recoilOffsetY: thrustY,
          duration: 70,
          onComplete: () => {
            if (arm.sprite && arm.sprite.active) arm.sprite.clearTint();
            scene.tweens.add({
              targets: arm,
              recoilOffsetX: 0,
              recoilOffsetY: 0,
              duration: 110
            });
          }
        });
      }
    });
  }

  /**
   * Creates character-specific procedural visual aura & silhouette attachments
   */
  static createCharacterTraitLayer(scene, charData, x, y) {
    const gfx = scene.add.graphics();
    gfx.setPosition(x, y);
    gfx.setDepth(14);
    return {
      gfx,
      charId: charData.id,
      primaryColor: charData.primaryColor || 0x8b5cf6,
      accentColor: charData.accentColor || 0xfbbf24
    };
  }

  static updateCharacterTraitLayer(layer, x, y, vx, vy, timeMs, player = null) {
    if (!layer || !layer.gfx || !layer.gfx.active) return;
    const g = layer.gfx;
    g.setPosition(x, y);
    g.clear();

    const t = timeMs * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.5);

    // Sombra e anel no chão: o mago é sempre fácil de achar na multidão
    g.fillStyle(0x03050a, 0.55);
    g.fillEllipse(0, 25, 34, 11);
    g.lineStyle(1.8, layer.accentColor, 0.5 + pulse * 0.25);
    g.strokeEllipse(0, 25, 38 + pulse * 2, 13 + pulse);

    // Temporary Chest / Pet Buff Rings (Fury Chalice / Rock Golem Seismic)
    if (player && timeMs < player.furyBuffUntil) {
      g.lineStyle(2.2, 0xef4444, 0.75 + pulse * 0.2);
      g.strokeEllipse(0, 25, 46 + pulse * 4, 17 + pulse * 2);
    }
    if (player && timeMs < player.seismicBuffUntil) {
      g.lineStyle(2.0, 0xf59e0b, 0.75);
      g.strokeEllipse(0, 25, 50, 19);
    }

    switch (layer.charId) {
      case 'petrus': {
        // Innate Passive: Quatro Punhos da Montanha (4-hit cycle indicator pips above crown)
        const charge = player ? (player.attackCounter || 0) % 4 : 0;
        for (let p = 0; p < 4; p++) {
          const px = -12 + p * 8;
          const py = -38;
          const active = p <= charge;
          g.fillStyle(active ? (charge === 3 ? 0xfef08a : 0xf59e0b) : 0x44403c, active ? 0.92 : 0.45);
          g.fillCircle(px, py, active && charge === 3 ? 3.2 : 2.3);
        }
        break;
      }
      case 'ignis': {
        // Rising solar-flame embers + volcanic heat shimmer ring
        for (let i = 0; i < 5; i++) {
          const phase = (t * 2.4 + i * 1.25) % (Math.PI * 2);
          const ex = Math.cos(phase * 1.5 + i) * 21;
          const ey = -6 - ((phase / (Math.PI * 2)) * 24);
          g.fillStyle(i % 2 === 0 ? 0xfbbf24 : 0xf97316, 0.85);
          g.fillCircle(ex, ey, 2.8);
        }
        break;
      }
      case 'crya': {
        // 4 orbiting crystalline frost diamonds + Zero Absoluto frost mist ring
        for (let i = 0; i < 4; i++) {
          const a = -t * 1.6 + (i * Math.PI) / 2;
          const fx = Math.cos(a) * 26;
          const fy = Math.sin(a) * 12;
          g.fillStyle(0x7dd3fc, 0.86);
          g.fillTriangle(fx, fy - 4.5, fx + 3.2, fy, fx, fy + 4.5);
          g.fillTriangle(fx, fy - 4.5, fx - 3.2, fy, fx, fy + 4.5);
        }
        break;
      }
      case 'volt': {
        // Crackling high-voltage zigzag arcs scaled by Passo Relâmpago walk charge
        const chargeRatio = player ? Math.min(1, (player.voltWalkCharge || 0) / 100) : 0.5;
        const arcCount = 2 + Math.floor(chargeRatio * 2);
        g.lineStyle(1.8 + chargeRatio * 0.8, chargeRatio > 0.75 ? 0x38bdf8 : 0xfef08a, 0.88);
        for (let i = 0; i < arcCount; i++) {
          const baseA = t * 5.5 + (i * Math.PI * 2) / arcCount;
          const x1 = Math.cos(baseA) * 22;
          const y1 = Math.sin(baseA) * 16;
          const x2 = Math.cos(baseA + 0.9) * 24;
          const y2 = Math.sin(baseA + 0.9) * 16;
          g.beginPath();
          g.moveTo(x1, y1);
          g.lineTo((x1 + x2) * 0.5 + Math.sin(t * 25 + i) * 5, (y1 + y2) * 0.5 - 4);
          g.lineTo(x2, y2);
          g.strokePath();
        }
        if (chargeRatio > 0.2) {
          g.lineStyle(1.6, 0xfacc15, 0.4 + chargeRatio * 0.45);
          g.strokeCircle(0, 0, 26 * chargeRatio + 6);
        }
        break;
      }
      case 'sylas': {
        // Drifting emerald leaf motes + Pack Lord nature bond ring
        for (let i = 0; i < 4; i++) {
          const a = t * 1.5 + (i * Math.PI) / 2;
          const lx = Math.cos(a) * 25;
          const ly = Math.sin(a * 2) * 10;
          g.fillStyle(i % 2 === 0 ? 0x4ade80 : 0xa3e635, 0.82);
          g.fillEllipse(lx, ly, 6.5, 3.2);
        }
        break;
      }
      case 'zephyr': {
        // Twin trailing wind ribbons streaming opposite to movement
        const dirX = Math.abs(vx) + Math.abs(vy) > 5 ? -vx / 220 : -1;
        const dirY = Math.abs(vx) + Math.abs(vy) > 5 ? -vy / 220 : 0;
        g.lineStyle(2.1, 0x99f6e4, 0.72);
        for (const side of [-1, 1]) {
          g.beginPath();
          g.moveTo(side * 10, -6);
          const wave = Math.sin(t * 8 + side) * 6;
          g.lineTo(side * 14 + dirX * 18, -2 + dirY * 14 + wave);
          g.lineTo(side * 16 + dirX * 30, 4 + dirY * 24 - wave * 0.6);
          g.strokePath();
        }
        break;
      }
      case 'nyx': {
        // Um orbe por barreira guardada
        const barriers = player ? player.barrierCharges || 0 : 0;
        const satelliteCount = barriers;
        for (let i = 0; i < satelliteCount; i++) {
          const a = t * 2.4 + (i * Math.PI * 2) / satelliteCount;
          g.fillStyle(barriers > 0 ? 0xf0abfc : 0xe879f9, 0.92);
          g.fillCircle(Math.cos(a) * 23, Math.sin(a) * 10, barriers > 0 ? 3.8 : 3.0);
        }
        break;
      }
      case 'solarius': {
        const aegisRatio =
          player && player.maxHp > 0
            ? Math.min(1, (player.cumulativeHpLost || 0) / (player.maxHp * 0.2))
            : 0;
        // o arco enche conforme ele apanha; cheio, vira Supernova
        g.lineStyle(3, 0xfde047, 0.9);
        g.beginPath();
        g.arc(0, 25, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * aegisRatio);
        g.strokePath();
        break;
      }
      case 'alchemius': {
        // 3 orbiting tri-elemental alchemical flasks (ruby, emerald, sapphire)
        const colors = [0xef4444, 0x22c55e, 0x38bdf8];
        for (let i = 0; i < 3; i++) {
          const a = t * 2.1 + (i * Math.PI * 2) / 3;
          const fx = Math.cos(a) * 26;
          const fy = Math.sin(a) * 13;
          g.fillStyle(colors[i], 0.9);
          g.fillCircle(fx, fy, 4);
          g.lineStyle(1, 0xffffff, 0.85);
          g.strokeCircle(fx, fy, 4);
        }
        break;
      }
      default:
        break;
    }
  }

  /**
   * 60ms Hit Flash (setTintFill(0xffffff)) followed by status elemental tint restoration
   */
  static triggerHitFlash(scene, entity) {
    const sprite = entity?.sprite || entity;
    if (!sprite || !sprite.active) return;

    if (sprite.pose) sprite.pose.squash = 0.16;
    // Sob chuva de golpes o branco piscaria sem parar e apagaria o desenho
    if (scene.gameTimeMs < sprite.nextFlashAt) return;
    sprite.nextFlashAt = scene.gameTimeMs + 220;
    sprite.setTintFill(0xffffff);
    // a careta de dor não se repete a cada golpe, senão quem apanha muito parece congelado
    if (!(scene.gameTimeMs < sprite.nextHurtAt) && !entity.isBoss) {
      sprite.nextHurtAt = scene.gameTimeMs + 450;
      this.play(sprite, 'hurt');
    }
    if (entity.hitFlashTimer) {
      entity.hitFlashTimer.remove(false);
    }

    entity.hitFlashTimer = scene.time.delayedCall(60, () => {
      if (!sprite || !sprite.active) return;
      sprite.clearTint();
      this.applyElementalTint(entity);
    });
  }

  static applyElementalTint(entity) {
    const sprite = entity?.sprite;
    if (!sprite || !sprite.active) return;

    if (entity.activeElement && ELEMENTS[entity.activeElement]) {
      sprite.setTint(wash(ELEMENTS[entity.activeElement].color));
    } else if (entity.preserveBasePalette) {
      sprite.clearTint();
    } else if (entity.baseTint) {
      sprite.setTint(wash(entity.baseTint));
    } else {
      sprite.clearTint();
    }
  }
}

export default AnimationSystem;
