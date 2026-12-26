/**
 * Efeitos próprios das 12 evoluções e 6 fusões: o que o texto de cada uma promete.
 *
 * Ganchos: onHit (acertou), onKill (matou), onCast (disparou), onUpdate (todo quadro)
 * e onZoneTick (pulso de poça ou totem). O dano extra leva isEcho, para um efeito nunca
 * disparar outro, e as esperas passam por after(), que para junto com a pausa.
 */
import saveManager from '../SaveManager.js';

const TAU = Math.PI * 2;
export const GOLD_PER_KILL_CAP = 400;

export class SupremeEffects {
  constructor(combat) {
    this.combat = combat;
    this.scene = combat.scene;
    this.tasks = [];
  }

  static isSupreme(slot) {
    return Boolean(slot?.data?.stars);
  }

  get now() {
    return this.scene.gameTimeMs;
  }

  after(ms, run) {
    this.tasks.push({ at: this.now + ms, run });
  }

  /** true no máximo uma vez a cada `ms` para esta arma. */
  ready(slot, key, ms) {
    slot.effectAt ??= {};
    if (this.now < (slot.effectAt[key] ?? 0)) return false;
    slot.effectAt[key] = this.now + ms;
    return true;
  }

  /** Paralisa inimigos comuns. Chefes resistem, e ninguém fica preso para sempre. */
  hold(enemy, ms) {
    if (enemy.isDead || enemy.isBoss || enemy.isMiniBoss || this.now < (enemy.holdAgainAt || 0)) return;
    enemy.applyStun(ms, this.now);
    enemy.holdAgainAt = this.now + ms + 1200;
  }

  blast(slot, x, y, radius, damage, element = slot.data.element) {
    this.combat.triggerAoEExplosion(x, y, radius, Math.max(1, Math.round(damage)), element, { slotRef: slot, isEcho: true });
  }

  zone(slot, x, y, radius, duration, damage, element, color) {
    this.combat.spawnGroundZone({
      x, y, radius, duration, color, element,
      tickInterval: 500,
      damagePerTick: Math.max(1, Math.round(damage)),
      slotRef: slot,
      isEcho: true
    });
  }

  enemiesNear(x, y, radius) {
    return (this.scene.spawnSystem?.enemies || []).filter(
      (e) => !e.isDead && e.sprite?.active && Math.hypot(e.sprite.x - x, e.sprite.y - y) <= radius
    );
  }

  update() {
    for (const task of this.tasks.filter((t) => t.at <= this.now)) {
      this.tasks.splice(this.tasks.indexOf(task), 1);
      task.run();
    }
    for (const slot of this.scene.player.activeSkills.values()) EFFECTS[slot.id]?.onUpdate?.(this, slot);
  }

  onCast(slot, ctx) {
    EFFECTS[slot.id]?.onCast?.(this, slot, ctx);
  }

  onHit(slot, enemy, damage) {
    const effect = EFFECTS[slot.id];
    if (!effect) return;
    const hit = { enemy, damage, x: enemy.sprite.x, y: enemy.sprite.y };
    effect.onHit?.(this, slot, hit);
  }

  onKill(slot, x, y) {
    EFFECTS[slot.id]?.onKill?.(this, slot, x, y);
  }

  onZoneTick(zone) {
    EFFECTS[zone.slotRef?.id]?.onZoneTick?.(this, zone.slotRef, zone);
  }

  static guaranteesCrit(slot) {
    return Boolean(EFFECTS[slot?.id]?.guaranteedCrit);
  }
}

export const EFFECTS = {
  // ------------------------------------------------------------- evoluções

  // Fratura o solo e atordoa
  evo_four_fists_cataclysm: {
    onHit(fx, slot, { enemy, damage, x, y }) {
      fx.hold(enemy, 600);
      if (fx.ready(slot, 'crack', 450)) fx.zone(slot, x, y, 90, 1600, damage * 0.4, 'earth', 0xd97706);
    }
  },

  // Supernovas encadeadas: a explosão salta para outros dois grupos
  evo_inner_blazing_sun: {
    onHit(fx, slot, { enemy, damage, x, y }) {
      if (!fx.ready(slot, 'nova', 600)) return;
      const next = fx.enemiesNear(x, y, 420).filter((e) => e !== enemy && Math.hypot(e.sprite.x - x, e.sprite.y - y) > 110);
      [next[0], next[next.length >> 1]].forEach((e, i) => {
        if (!e) return;
        const at = { x: e.sprite.x, y: e.sprite.y };
        fx.after(160 * (i + 1), () => fx.blast(slot, at.x, at.y, 120, damage * 0.6));
      });
    }
  },

  // Crítico garantido e rosa de cristal
  evo_absolute_zero_icicle: {
    guaranteedCrit: true,
    onHit(fx, slot, { damage, x, y }) {
      if (fx.ready(slot, 'rose', 220)) fx.blast(slot, x, y, 95, damage * 0.35);
    }
  },

  // Trovões caem do céu em alvos sorteados
  evo_infinite_thor_storm: {
    onCast(fx, slot, { x, y, damage }) {
      const targets = fx.enemiesNear(x, y, 520);
      for (let i = 0; i < 3 && targets.length; i++) {
        const [e] = targets.splice(Math.floor(Math.random() * targets.length), 1);
        const at = { x: e.sprite.x, y: e.sprite.y };
        fx.after(120 * (i + 1), () => {
          fx.combat.fireBeamStrike(at.x, at.y - 320, at.x, at.y, 0, 'lightning', { visualOnly: true });
          fx.blast(slot, at.x, at.y, 80, damage * 0.9);
        });
      }
    }
  },

  // Enraíza e drena vida, até 3% da vida máxima por segundo
  evo_carnivorous_forest: {
    onHit(fx, slot, { enemy }) {
      fx.hold(enemy, 700);
      const { player } = fx.scene;
      if (fx.ready(slot, 'drain', 500)) player.heal(player.maxHp * 0.015);
    }
  },

  // As lâminas giram em volta do mago, em espiral (ver isSpiral em CombatSystem)
  evo_blade_cyclone: {},

  // Suga gemas junto com os inimigos (ver isVortex em CombatSystem)
  evo_event_horizon: { pullsGems: true },

  // Anel duplo (ver updateOrbitalWeapon) e pulso de cura
  evo_sun_god_judgment: {
    doubleRing: true,
    onUpdate(fx, slot) {
      if (!fx.ready(slot, 'heal', 4000)) return;
      const { player } = fx.scene;
      if (player.hp < player.maxHp) {
        const amount = Math.max(1, Math.round(player.maxHp * 0.05));
        player.heal(amount);
        fx.combat.spawnFloatingText(player.sprite.x, player.sprite.y - 34, `+${amount} CURA SOLAR`, '#fde047');
      }
    }
  },

  // Dissolve a armadura na hora
  evo_biochemical_deluge: {
    onHit(fx, slot, { enemy }) {
      enemy.armorReduction = Math.max(enemy.armorReduction, 0.5);
    }
  },

  // Dois ecos repetem o golpe: dano triplo no total
  evo_spacetime_collapse: {
    onHit(fx, slot, { enemy, damage }) {
      fx.hold(enemy, 450);
      for (const ms of [250, 500]) {
        fx.after(ms, () => fx.combat.dealDamageToEnemy(enemy, damage, { slotRef: slot, isEcho: true, isExact: true }));
      }
    }
  },

  // Cada abate vira ouro, até o limite por partida
  evo_golden_stellar_apocalypse: {
    onKill(fx, slot) {
      slot.goldMade ??= 0;
      if (slot.goldMade >= GOLD_PER_KILL_CAP) return;
      slot.goldMade += 1;
      fx.scene.player.goldEarned += 1;
      // Grava de 10 em 10 para não salvar a cada abate
      if (slot.goldMade % 10 === 0) saveManager.addGold(10);
    }
  },

  // Terremoto contínuo em toda a tela
  evo_ancestors_avatar: {
    onUpdate(fx, slot) {
      if (!fx.ready(slot, 'quake', 1200)) return;
      const { player } = fx.scene;
      const damage = Math.round(slot.data.baseDamage * player.damageMult);
      for (const e of fx.enemiesNear(player.sprite.x, player.sprite.y, 700)) {
        fx.combat.dealDamageToEnemy(e, damage, { slotRef: slot, isEcho: true, isDot: true });
      }
    }
  },

  // ------------------------------------------------------------- fusões

  // Fenda de magma: três erupções em linha, para longe do mago
  fusion_volcanic_tectonic_titan: {
    onHit(fx, slot, { damage, x, y }) {
      if (!fx.ready(slot, 'fissure', 700)) return;
      const { sprite } = fx.scene.player;
      const angle = Math.atan2(y - sprite.y, x - sprite.x);
      for (let i = 0; i < 3; i++) {
        fx.after(120 * i, () =>
          fx.zone(slot, x + Math.cos(angle) * i * 120, y + Math.sin(angle) * i * 120, 95, 2200, damage * 0.4, 'fire', 0xf97316)
        );
      }
    }
  },

  // Congela, e quem morre congelado estilhaça
  fusion_nine_winds_blizzard: {
    onHit(fx, slot, { enemy }) {
      fx.hold(enemy, 800);
    },
    onKill(fx, slot, x, y) {
      if (!fx.ready(slot, 'shatter', 120)) return;
      fx.blast(slot, x, y, 120, slot.data.baseDamage * fx.scene.player.damageMult);
    }
  },

  // Deixa uma nuvem que solta raios enquanto dura
  fusion_corrosive_plasma_cloud: {
    onHit(fx, slot, { enemy, damage, x, y }) {
      enemy.armorReduction = Math.max(enemy.armorReduction, 0.4);
      if (fx.ready(slot, 'cloud', 1100)) fx.zone(slot, x, y, 130, 2400, damage * 0.4, 'poison', 0xa3e635);
    },
    onZoneTick(fx, slot, zone) {
      fx.combat.castChainLightning(zone.x, zone.y, 1, zone.damagePerTick, 5, 'lightning', slot, null, null, true);
    }
  },

  // Congela no tempo e abre uma cruz de raios que gira a cada disparo
  fusion_paradox_singularity: {
    pullsGems: true,
    onHit(fx, slot, { enemy, damage, x, y }) {
      fx.hold(enemy, 800);
      if (!fx.ready(slot, 'rays', 600)) return;
      slot.rayAngle = (slot.rayAngle || 0) + 0.5;
      for (let i = 0; i < 4; i++) {
        const a = slot.rayAngle + (TAU * i) / 4;
        for (const d of [90, 190, 290]) {
          fx.combat.damageEnemiesInRadius(x + Math.cos(a) * d, y + Math.sin(a) * d, 50, Math.round(damage * 0.5), {
            element: 'arcane', slotRef: slot, isEcho: true
          });
        }
        fx.combat.fireBeamStrike(x, y, x + Math.cos(a) * 330, y + Math.sin(a) * 330, 0, 'arcane', { visualOnly: true });
      }
    }
  },

  // O totem continua vivo e dispara raízes em volta
  fusion_primordial_gaia_wrath: {
    onZoneTick(fx, slot, zone) {
      zone.volley = (zone.volley || 0) + 1;
      for (let i = 0; i < 6; i++) {
        fx.combat.fireRootShot(slot, zone.x, zone.y, (TAU * i) / 6 + zone.volley * 0.3, zone.damagePerTick);
      }
    }
  },

  // Os martelos já chamam meteoros a cada recarga (ver castSkillFromOrigin)
  fusion_solar_firmament_wrath: {}
};

export default SupremeEffects;
