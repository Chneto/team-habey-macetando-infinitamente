import { ELEMENTS } from '../../config/elementsData.js';
import { LAYER } from '../../config/layers.js';
import { getForceMultiplier } from '../../config/enemiesData.js';
import saveManager from '../SaveManager.js';
import soundManager from '../SoundManager.js';
import AnimationSystem from '../AnimationSystem.js';

const TAU = Math.PI * 2;
const MAX_EMBERS = 14;
const REWIND_MS = 3000;
const GRENADE_EFFECTS = ['fire', 'ice', 'poison', 'vacuum', 'gold'];

/**
 * Armas e passivas exclusivas. Cada arma cria "atores": objetos com vida própria
 * que `update` move até `life` acabar. O dano passa sempre pelo CombatSystem.
 */
const rewindCooldown = (level) => 130000 - level * 10000;

export class HeroSkills {
  constructor(combat) {
    this.combat = combat;
    this.scene = combat.scene;
    this.actors = [];
    this.lastCast = null;
    this.past = [];
    this.pastTimer = 0;
    this.statTimer = 0;
    this.stillMs = 0;
    this.charge = 0;
    this.surgeUntil = 0;
    this.nextRewindAt = 0;
    this.shardAt = 0;
    this.gold = 0;
  }

  // ------------------------------------------------------------- ferramentas

  get player() {
    return this.scene.player;
  }

  level(id) {
    return this.player?.passiveSkills?.get(id)?.level || 0;
  }

  get foes() {
    return this.scene.spawnSystem.enemies;
  }

  /** `tick` roda a cada `every` ms; `move` a cada quadro; `end` uma vez, no fim. */
  add({ sprite = null, base = null, life, every = 0, move, tick, end }) {
    const actor = { sprite, base, life, age: 0, every, clock: 0, move, tick, end };
    this.actors.push(actor);
    return actor;
  }

  image(key, x, y, scale = 1, depth = LAYER.playerShot) {
    return this.scene.add.image(x, y, key).setDepth(depth).setScale(scale).setAlpha(this.combat.getVfxAlpha(0.95));
  }

  hit(x, y, radius, damage, cast, extra = {}) {
    this.combat.damageEnemiesInRadius(x, y, radius, damage, { element: cast.element, slotRef: cast.slot, knockback: 40, ...extra });
    this.scene.spawnSystem.damageInteractablesNear(x, y, radius, damage);
  }

  blast(x, y, radius, damage, cast, extra = {}) {
    this.combat.triggerAoEExplosion(x, y, radius, damage, extra.element ?? cast.element, { slotRef: cast.slot, knockback: 90, ...extra });
  }

  near(x, y, radius) {
    return this.foes.filter((e) => !e.isDead && e.sprite?.active && Math.hypot(e.sprite.x - x, e.sprite.y - y) <= radius);
  }

  /** Um golpe pode derrubar outros da mesma lista (explosões em cadeia): pula quem já caiu. */
  *living(list) {
    for (const e of list) if (!e.isDead) yield e;
  }

  // ------------------------------------------------------------- ciclo

  cast(slot, timeMs) {
    const { player } = this;
    const { data, level } = slot;
    const dense = this.combat.findDenseClusterEnemy(player.sprite.x, player.sprite.y, 520);
    const target = dense?.sprite || { x: player.sprite.x + player.lastMoveDir.x * 200, y: player.sprite.y + player.lastMoveDir.y * 200 };
    const cast = {
      slot, level, timeMs,
      element: data.element,
      color: ELEMENTS[data.element].color,
      x: player.sprite.x,
      y: player.sprite.y,
      tx: target.x,
      ty: target.y,
      angle: Math.atan2(target.y - player.sprite.y, target.x - player.sprite.x),
      top: level >= 5,
      area: player.areaMult * (1 + (level - 1) * 0.08) * (timeMs < player.furyBuffUntil ? 1.4 : 1),
      time: player.durationMult,
      damage: Math.round(data.baseDamage * (1 + (level - 1) * 0.28) * player.damageMult * (1 + 0.35 * player.clones.length) * (timeMs < player.seismicBuffUntil ? 1.5 : 1)),
      extra: player.extraProjectiles
    };
    if (this[data.id](cast) === false) {
      slot.cooldownTimer = Math.min(slot.cooldownTimer, 120); // sem alvo: tenta de novo logo
      return;
    }
    soundManager.playWeaponCast?.(data.id);
    if (data.cooldown > 1000 && timeMs >= (this.combat.nextCastPoseAt || 0)) {
      this.combat.nextCastPoseAt = timeMs + 600;
      AnimationSystem.playCastAnimation(player.sprite);
    }
  }

  update(timeMs, deltaMs) {
    this.updatePassives(timeMs, deltaMs);
    for (const actor of [...this.actors]) {
      actor.age += deltaMs;
      actor.move?.(deltaMs / 1000, actor.age / actor.life, actor);
      if (actor.every) {
        actor.clock += deltaMs;
        while (actor.clock >= actor.every && actor.age <= actor.life + actor.every) {
          actor.clock -= actor.every;
          actor.tick(actor);
        }
      }
      if (actor.age >= actor.life) this.finish(actor);
    }
  }

  finish(actor) {
    const i = this.actors.indexOf(actor);
    if (i === -1) return;
    this.actors.splice(i, 1);
    actor.sprite?.destroy();
    actor.base?.destroy();
    actor.end?.(actor);
  }

  // ------------------------------------------------------------- Petrus

  living_wall(c) {
    const count = Math.min(14, (c.top ? 10 : 4 + c.level) + c.extra);
    const spread = c.top ? TAU : 0.34 * count;
    for (let i = 0; i < count; i++) {
      const a = c.angle + ((i + 0.5) / count - 0.5) * spread;
      const x = c.x + Math.cos(a) * 105;
      const y = c.y + Math.sin(a) * 105;
      const sprite = this.image('hero_stone', x, y + 20, 0.2, 10.4);
      const { combat } = this;
      this.add({
        sprite,
        life: 2600 * c.time + i * 40,
        every: 90,
        move: (_dt, _t, me) => {
          const up = Math.min(1, me.age / 180);
          sprite.setScale(1, up).setY(y + 20 * (1 - up));
        },
        tick: () => {
          combat.blockEnemyProjectilesNear(x, y, 30);
          for (const e of this.living(this.near(x, y, 38))) if (!e.isBoss) e.applyKnockback(c.x, c.y, 150);
        },
        end: () => this.blast(x, y, 62 * c.area, c.damage, c, { stunMs: 400, silent: i % 2 === 1 })
      });
    }
  }

  seismic_fist(c) {
    const steps = 5 + c.level;
    for (const dir of c.top ? [0, Math.PI] : [0]) {
      let n = 0;
      this.add({
        life: steps * 60,
        every: 60,
        tick: () => {
          n += 1;
          const x = c.x + Math.cos(c.angle + dir) * n * 48;
          const y = c.y + Math.sin(c.angle + dir) * n * 48;
          this.hit(x, y, 46 * c.area, c.damage, c, { knockback: 150 });
          this.crack(x, y, c.angle + dir);
        }
      });
    }
  }

  crack(x, y, angle) {
    const sprite = this.image('hero_crack', x, y, 1, LAYER.zone + 0.5).setRotation(angle);
    this.scene.impactFx?.puff(x, y, 2);
    this.add({ sprite, life: 620, move: (_dt, t) => sprite.setAlpha(this.combat.getVfxAlpha(1 - t)) });
  }

  // ------------------------------------------------------------- Ignis

  ember_trail(c) {
    const last = this.lastEmber;
    if (this.actors.includes(last?.ember) && Math.hypot(last.x - c.x, last.y - c.y) < 34) return false;
    const embers = this.actors.filter((a) => a.isEmber);
    if (embers.length >= MAX_EMBERS) this.finish(embers[0]);
    const at = (this.lastEmber = { x: c.x, y: c.y + 18 });
    const sprite = this.image('hero_ember', at.x, at.y, 0.9 * c.area, LAYER.zone + 0.6);
    const ember = this.add({
      sprite,
      life: 3000 * c.time,
      every: 380,
      move: (_dt, t, me) => sprite.setScale(0.9 * c.area * (1 + 0.08 * Math.sin(me.age * 0.012)), 0.9 * c.area * (1 + 0.16 * Math.sin(me.age * 0.017))).setAlpha(this.combat.getVfxAlpha(Math.min(0.9, (1 - t) * 3))),
      tick: () => this.hit(at.x, at.y, 44 * c.area, c.damage, c, { knockback: 0 }),
      end: () => c.top && this.blast(at.x, at.y, 58 * c.area, c.damage * 2, c)
    });
    ember.isEmber = true;
    at.ember = ember;
  }

  lesser_phoenix(c) {
    const birds = c.top ? 2 : 1;
    for (let b = 0; b < birds; b++) {
      const side = b ? -1 : 1;
      const sprite = this.image('hero_phoenix', c.x, c.y, 1.1 + c.level * 0.06, 15.5);
      const hits = new Map();
      this.add({
        sprite,
        life: 1500,
        every: 60,
        move: (_dt, t) => {
          // vai e volta em arco: na volta persegue o mago onde ele estiver
          const out = Math.sin(Math.PI * t);
          const home = t < 0.5 ? c : this.player.sprite;
          const bend = Math.sin(TAU * t) * 120 * side;
          const x = home.x + (c.tx - home.x) * out - Math.sin(c.angle) * bend;
          const y = home.y + (c.ty - home.y) * out + Math.cos(c.angle) * bend;
          sprite.setRotation(Math.atan2(y - sprite.y, x - sprite.x)).setPosition(x, y);
          sprite.scaleY = sprite.scaleX * (0.75 + 0.35 * Math.abs(Math.sin(t * 26)));
        },
        tick: (me) => {
          this.scene.impactFx?.burst(sprite.x, sprite.y, c.color, 1);
          this.scene.spawnSystem.damageInteractablesNear(sprite.x, sprite.y, 52 * c.area, c.damage);
          for (const e of this.living(this.near(sprite.x, sprite.y, 52 * c.area))) {
            if (me.age - (hits.get(e) ?? -999) < 320) continue;
            hits.set(e, me.age);
            this.combat.dealDamageToEnemy(e, c.damage, { element: 'fire', slotRef: c.slot, knockback: 60, fromX: sprite.x, fromY: sprite.y });
          }
        }
      });
    }
  }

  // ------------------------------------------------------------- Crya

  ice_garden(c) {
    const count = Math.min(11, 3 + c.level + c.extra);
    for (let i = 0; i < count; i++) {
      // o primeiro nasce sob o grupo mais denso; os outros cercam o mago
      const a = i ? (i / count) * TAU + Math.random() : c.angle;
      const r = i ? 70 + Math.random() * 150 : Math.min(220, Math.hypot(c.tx - c.x, c.ty - c.y));
      const x = c.x + Math.cos(a) * r;
      const y = c.y + Math.sin(a) * r;
      const sprite = this.image('hero_crystal', x, y, 0.1, 9.4);
      // anel na base: separa a magia dos cristais do cenário
      const base = this.scene.add.ellipse(x, y + 14, 42, 18).setStrokeStyle(2, 0xbff0ff, 0.75).setDepth(LAYER.zone + 0.6);
      this.add({
        sprite,
        base,
        life: 4200 * c.time,
        every: 110,
        move: (_dt, _t, me) => sprite.setScale(Math.min(1, me.age / 200)),
        tick: (me) => {
          if (me.age < 200 || !this.near(x, y, 34).length) return;
          this.blast(x, y, 66 * c.area, c.damage, c, { stunMs: 700 });
          if (c.top) for (const e of this.living(this.near(x, y, 170).slice(0, 4))) this.combat.fireBeamStrike(x, y, e.sprite.x, e.sprite.y, Math.round(c.damage * 0.4), 'ice', { slotRef: c.slot });
          me.life = 0;
        }
      });
    }
  }

  blizzard_breath(c) {
    this.breath = (this.breath || 0) + 0.3;
    const reach = 175 * Math.min(1.7, c.area);
    for (const dir of c.top ? [0, Math.PI] : [0]) {
      const angle = this.breath + dir;
      const sprite = this.image('hero_snow', c.x, c.y, 1, 9.5).setRotation(angle).setOrigin(0, 0.5);
      sprite.setDisplaySize(reach, reach * 0.95);
      this.add({
        sprite,
        life: 340,
        move: (_dt, t) => sprite.setPosition(this.player.sprite.x, this.player.sprite.y).setAlpha(this.combat.getVfxAlpha(0.55 * Math.sin(Math.PI * t)))
      });
      this.scene.spawnSystem.damageInteractablesNear(c.x + Math.cos(angle) * reach * 0.55, c.y + Math.sin(angle) * reach * 0.55, reach * 0.4, c.damage);
      for (const e of this.living(this.near(c.x, c.y, reach))) {
        const off = Math.atan2(e.sprite.y - c.y, e.sprite.x - c.x) - angle;
        if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > 0.5) continue;
        this.combat.dealDamageToEnemy(e, c.damage, { element: 'ice', slotRef: c.slot, knockback: 24, fromX: c.x, fromY: c.y });
      }
    }
  }

  // ------------------------------------------------------------- Volt

  lightning_rod(c) {
    const x = c.x + (c.tx - c.x) * 0.55;
    const y = c.y + (c.ty - c.y) * 0.55;
    const sprite = this.image('hero_rod', x, y, 1, 10.2).setOrigin(0.5, 0.85);
    this.add({
      sprite,
      life: 5200 * c.time,
      every: Math.max(380, 760 - c.level * 60),
      tick: () => this.combat.castChainLightning(x, y - 34, 1 + Math.floor(c.extra / 2), c.damage, 3 + c.level, 'lightning', c.slot),
      end: () => c.top && this.blast(x, y, 150 * c.area, c.damage * 3, c, { stunMs: 900 })
    });
  }

  thunder_fist(c) {
    const foe = this.combat.findNearestEnemy(c.x, c.y, 260);
    if (!foe) return false;
    const angle = Math.atan2(foe.sprite.y - c.y, foe.sprite.x - c.x);
    const length = (150 + c.level * 14) * Math.min(1.6, c.area);
    const sprite = this.image('hero_fist', c.x, c.y, 1.1 + c.level * 0.08, 15.4).setRotation(angle);
    this.add({
      sprite,
      life: 190,
      move: (_dt, t) => {
        const d = length * (1 - (1 - t) ** 3);
        sprite.setPosition(this.player.sprite.x + Math.cos(angle) * d, this.player.sprite.y + Math.sin(angle) * d).setAlpha(this.combat.getVfxAlpha(1 - t * t));
      }
    });
    this.scene.areaFx.bolt([{ x: c.x, y: c.y }, { x: c.x + Math.cos(angle) * length, y: c.y + Math.sin(angle) * length }], c.color, 9);
    let ends = { x: c.x, y: c.y };
    for (const e of this.living(this.near(c.x, c.y, length + 30))) {
      const dx = e.sprite.x - c.x;
      const dy = e.sprite.y - c.y;
      const along = dx * Math.cos(angle) + dy * Math.sin(angle);
      if (along < -10 || Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) > 44) continue;
      ends = { x: e.sprite.x, y: e.sprite.y };
      this.combat.dealDamageToEnemy(e, c.damage, { element: 'lightning', slotRef: c.slot, knockback: 330, fromX: c.x, fromY: c.y });
    }
    this.scene.spawnSystem.damageInteractablesNear(c.x + Math.cos(angle) * length * 0.6, c.y + Math.sin(angle) * length * 0.6, 60, c.damage);
    if (c.top) this.combat.castChainLightning(ends.x, ends.y, 1, Math.round(c.damage * 0.5), 7, 'lightning', c.slot);
  }

  // ------------------------------------------------------------- Sylas

  hungry_roots(c) {
    const spots = [[c.tx, c.ty]];
    if (c.top) {
      const other = this.near(c.x, c.y, 480).find((e) => Math.hypot(e.sprite.x - c.tx, e.sprite.y - c.ty) > 180);
      if (other) spots.push([other.sprite.x, other.sprite.y]);
    }
    for (const [x, y] of spots) {
      const radius = 84 * c.area;
      const sprite = this.image('hero_roots', x, y, 0.1, 9.3);
      this.add({
        sprite,
        life: 2400 * c.time,
        every: 400,
        move: (_dt, t, me) => sprite.setScale((radius / 44) * Math.min(1, me.age / 220)).setAlpha(this.combat.getVfxAlpha(Math.min(0.9, (1 - t) * 4))),
        tick: () => {
          const held = this.near(x, y, radius);
          if (held.length) this.player.heal(Math.min(2, 0.5 + held.length * 0.15));
          this.hit(x, y, radius, c.damage, c, { knockback: 0, stunMs: 420 });
        }
      });
    }
  }

  pack_call(c) {
    const count = Math.min(9, 2 + c.level + c.extra);
    const run = (angle) => {
      for (let i = 0; i < count; i++) {
        const side = (i - (count - 1) / 2) * 62;
        const x = c.x - Math.cos(angle) * 480 - Math.sin(angle) * side;
        const y = c.y - Math.sin(angle) * 480 + Math.cos(angle) * side;
        const sprite = this.scene.add.sprite(x, y, 'pet_wolf').setDepth(9.8).setFlipX(Math.cos(angle) < 0).setTint(0x9ffff0).setScale(1.15);
        sprite.play('pet_wolf_walk');
        const bitten = new Set();
        this.add({
          sprite,
          life: 1700 + i * 60,
          every: 70,
          move: (dt, t) => {
            sprite.x += Math.cos(angle) * 640 * dt;
            sprite.y += Math.sin(angle) * 640 * dt;
            sprite.setAlpha(this.combat.getVfxAlpha(0.75 * Math.min(1, t * 6, (1 - t) * 6)));
          },
          tick: () => {
            this.scene.spawnSystem.damageInteractablesNear(sprite.x, sprite.y, 42, c.damage);
            for (const e of this.living(this.near(sprite.x, sprite.y, 42))) {
              if (bitten.has(e)) continue;
              bitten.add(e);
              this.combat.dealDamageToEnemy(e, c.damage, { element: 'wind', slotRef: c.slot, knockback: 110, fromX: sprite.x, fromY: sprite.y });
            }
          }
        });
      }
    };
    run(c.angle);
    if (c.top) this.add({ life: 1100, end: () => run(c.angle + Math.PI) });
  }

  // ------------------------------------------------------------- Zephyr

  wandering_tornado(c) {
    for (let i = 0; i < (c.top ? 2 : 1); i++) {
      const sprite = this.image('hero_tornado', c.x, c.y, 1 + c.level * 0.07, 11.4).setOrigin(0.5, 0.8);
      let heading = c.angle + i * Math.PI;
      const radius = 96 * c.area;
      this.add({
        sprite,
        life: 5200 * c.time,
        every: 300,
        move: (dt, t, me) => {
          const home = Math.atan2(this.player.sprite.y - sprite.y, this.player.sprite.x - sprite.x);
          const far = Math.hypot(this.player.sprite.x - sprite.x, this.player.sprite.y - sprite.y) > 300;
          const turn = far ? Math.atan2(Math.sin(home - heading), Math.cos(home - heading)) * 2.4 : Math.sin(me.age * 0.0017 + i * 2) * 1.7;
          heading += turn * dt;
          sprite.x += Math.cos(heading) * 130 * dt;
          sprite.y += Math.sin(heading) * 130 * dt;
          sprite.setFlipX(Math.floor(me.age / 90) % 2 === 0).setAngle(Math.sin(me.age * 0.009) * 5).setAlpha(this.combat.getVfxAlpha(0.8 * Math.min(1, (1 - t) * 6)));
          this.combat.pullEnemiesToward(sprite.x, sprite.y, radius * 1.5, 120 * dt);
        },
        tick: () => this.hit(sprite.x, sprite.y, radius, c.damage, c, { knockback: 0 })
      });
    }
  }

  thousand_cuts(c, slashes = 3 + c.level) {
    const radius = (c.top ? 175 : 115) * c.area;
    this.add({
      life: slashes * 70,
      every: 70,
      tick: () => {
        const foes = this.near(this.player.sprite.x, this.player.sprite.y, radius);
        const foe = foes[Math.floor(Math.random() * foes.length)];
        const a = Math.random() * TAU;
        const x = foe ? foe.sprite.x : this.player.sprite.x + Math.cos(a) * radius * 0.6;
        const y = foe ? foe.sprite.y : this.player.sprite.y + Math.sin(a) * radius * 0.6;
        const sprite = this.image('hero_slash', x, y, 1.1, 12).setRotation(a);
        this.add({ sprite, life: 150, move: (_dt, t) => sprite.setScale(0.7 + t, 1.2 - t).setAlpha(this.combat.getVfxAlpha(1 - t)) });
        this.hit(x, y, 48, c.damage, c, { knockback: 30 });
      }
    });
  }

  // ------------------------------------------------------------- Nyx

  void_eye(c) {
    for (let i = 0; i < (c.top ? 2 : 1); i++) {
      const a = c.angle + (i ? 2.2 : 0);
      const x = c.x + Math.cos(a) * 110;
      const y = c.y + Math.sin(a) * 110;
      const sprite = this.image('hero_eye', x, y, 1, 11.5);
      this.add({
        sprite,
        life: 5600 * c.time,
        every: Math.max(260, 560 - c.level * 50),
        move: (_dt, t, me) => sprite.setScale(Math.min(1, me.age / 200, (1 - t) * 10)).setY(y + Math.sin(me.age * 0.004) * 5),
        tick: () => {
          this.scene.spawnSystem.damageInteractablesNear(x, y, 120, c.damage);
          const foes = this.near(x, y, 290 * c.area).sort((p, q) => Math.hypot(p.sprite.x - x, p.sprite.y - y) - Math.hypot(q.sprite.x - x, q.sprite.y - y));
          for (const e of this.living(foes.slice(0, 1 + c.extra))) {
            this.scene.areaFx.bolt([{ x, y: sprite.y }, { x: e.sprite.x, y: e.sprite.y }], c.color, 4);
            this.combat.dealDamageToEnemy(e, c.damage, { element: 'arcane', slotRef: c.slot, knockback: 70, fromX: x, fromY: y });
          }
        }
      });
    }
  }

  twin_portal(c) {
    const a = { x: c.x + (c.tx - c.x) * 0.6, y: c.y + (c.ty - c.y) * 0.6 };
    const b = { x: c.x - Math.cos(c.angle) * 330, y: c.y - Math.sin(c.angle) * 330 };
    const out = this.image('hero_portal', b.x, b.y, 1, 9.2).setFlipX(true);
    const sprite = this.image('hero_portal', a.x, a.y, 1, 9.2);
    for (const portal of [out, sprite]) portal.setAlpha(this.combat.getVfxAlpha(0.55)); // tiros dentro dele continuam visíveis
    const reach = 62 * c.area;
    const gone = new Set();
    this.add({
      sprite,
      life: 4200 * c.time,
      every: 90,
      move: (dt, t, me) => {
        const s = Math.min(1, me.age / 180, (1 - t) * 10) * (reach / 34);
        sprite.setScale(s).setRotation(me.age * 0.003);
        out.setScale(s).setRotation(-me.age * 0.003);
        this.combat.pullEnemiesToward(a.x, a.y, reach * 2.2, 70 * dt);
      },
      tick: () => {
        for (const e of this.living(this.near(a.x, a.y, reach).filter((e) => !gone.has(e)).slice(0, 4))) {
          gone.add(e);
          if (!e.isBoss && !e.isMiniBoss) {
            const r = Math.random() * TAU;
            e.sprite.setPosition(b.x + Math.cos(r) * 26, b.y + Math.sin(r) * 26);
          }
          this.combat.dealDamageToEnemy(e, c.damage, { element: 'arcane', slotRef: c.slot, stunMs: 1100 });
          if (c.top) this.blast(b.x, b.y, 80 * c.area, Math.round(c.damage * 0.5), c, { silent: true });
        }
      },
      end: () => out.destroy()
    });
  }

  // ------------------------------------------------------------- Solarius

  dawn_lance(c) {
    const sweep = c.top ? TAU : 1.5 + c.level * 0.2;
    const length = 430 * Math.min(1.5, c.area);
    const from = c.angle - sweep / 2;
    const sprite = this.image('hero_beam', c.x, c.y, 1, 9.6).setOrigin(0, 0.5);
    sprite.setDisplaySize(length, 58);
    const burned = new Set();
    this.add({
      sprite,
      life: c.top ? 1500 : 850,
      every: 33,
      move: (_dt, t) => sprite.setPosition(this.player.sprite.x, this.player.sprite.y).setRotation(from + sweep * t).setAlpha(this.combat.getVfxAlpha(0.8 * Math.min(1, t * 10, (1 - t) * 8))),
      tick: (me) => {
        const angle = from + sweep * Math.min(1, me.age / me.life);
        const { x, y } = this.player.sprite;
        for (const e of this.living(this.near(x, y, length))) {
          if (burned.has(e)) continue;
          const off = Math.atan2(e.sprite.y - y, e.sprite.x - x) - angle;
          if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > 0.15) continue;
          burned.add(e);
          this.combat.dealDamageToEnemy(e, c.damage, { element: 'fire', slotRef: c.slot, knockback: 90, fromX: x, fromY: y });
        }
        this.scene.spawnSystem.damageInteractablesNear(x + Math.cos(angle) * length * 0.6, y + Math.sin(angle) * length * 0.6, 60, Math.round(c.damage / 6));
      }
    });
  }

  solar_shield(c) {
    const radius = 78 * Math.min(1.6, c.area);
    const sprite = this.image('hero_shield', c.x, c.y, radius / 40, 15.6);
    this.add({
      sprite,
      life: 2600 * c.time,
      every: 50,
      move: (_dt, t, me) => sprite.setPosition(this.player.sprite.x, this.player.sprite.y).setRotation(me.age * 0.0016).setAlpha(this.combat.getVfxAlpha(0.6 * Math.min(1, (1 - t) * 6))),
      tick: (me) => {
        const { x, y } = this.player.sprite;
        const before = this.combat.enemyProjectiles.length;
        this.combat.blockEnemyProjectilesNear(x, y, radius);
        for (let i = before - this.combat.enemyProjectiles.length; i > 0; i--) {
          const foe = this.combat.findNearestEnemy(x, y, 640);
          if (foe) this.combat.fireBeamStrike(x, y, foe.sprite.x, foe.sprite.y, c.damage * 2, 'fire', { slotRef: c.slot });
        }
        if (me.age % 400 < 50) this.hit(x, y, radius, Math.round(c.damage * 0.6), c, { knockback: 120 });
      },
      end: () => c.top && this.blast(this.player.sprite.x, this.player.sprite.y, 190 * c.area, c.damage * 3, c)
    });
  }

  // ------------------------------------------------------------- Alchemius

  unstable_grenade(c) {
    const throws = Math.min(4, 1 + Math.floor(c.level / 3) + Math.floor(c.extra / 2));
    for (let i = 0; i < throws; i++) {
      const x = c.tx + (i ? (Math.random() - 0.5) * 220 : 0);
      const y = c.ty + (i ? (Math.random() - 0.5) * 220 : 0);
      const sprite = this.image('hero_grenade', c.x, c.y, 1, 15.4);
      this.add({
        sprite,
        life: 340 + i * 90,
        move: (_dt, t) => sprite.setPosition(c.x + (x - c.x) * t, c.y + (y - c.y) * t - Math.sin(Math.PI * t) * 90).setRotation(t * 9),
        end: () => {
          const bag = [...GRENADE_EFFECTS].sort(() => Math.random() - 0.5);
          for (const effect of bag.slice(0, c.top ? 2 : 1)) this.explodeGrenade(effect, x, y, c);
        }
      });
    }
  }

  explodeGrenade(effect, x, y, c) {
    const r = 105 * c.area;
    if (effect === 'fire') this.blast(x, y, r * 1.25, Math.round(c.damage * 1.5), c, { element: 'fire' });
    if (effect === 'ice') this.blast(x, y, r, c.damage, c, { element: 'ice', stunMs: 1300 });
    if (effect === 'vacuum') {
      this.combat.pullEnemiesToward(x, y, r * 2.4, 190);
      this.blast(x, y, r, Math.round(c.damage * 1.2), c, { element: 'arcane', knockback: 1 });
    }
    if (effect === 'gold') {
      this.blast(x, y, r, c.damage, c, { element: 'earth' });
      this.earn(4);
    }
    if (effect === 'poison') {
      this.combat.spawnGroundZone({ x, y, radius: r * 0.9, duration: 3000 * c.time, tickInterval: 450, damagePerTick: Math.round(c.damage * 0.4), element: 'poison', color: c.color, slotRef: c.slot });
    }
  }

  plague_mist(c) {
    const spread = (host, life) => {
      const sprite = this.image('hero_mist', host.sprite.x, host.sprite.y, 1, 11.3);
      const seen = new Set([host]);
      const radius = 74 * c.area;
      let clock = 0;
      this.add({
        sprite,
        life,
        every: 330,
        move: (dt, t, me) => {
          if (host.isDead || !host.sprite?.active || me.age - clock > 1100) {
            const next = this.near(sprite.x, sprite.y, 330).find((e) => !seen.has(e));
            clock = me.age;
            if (next) seen.add((host = next));
          }
          if (host.sprite?.active) {
            const pull = 1 - Math.exp(-7 * dt);
            sprite.x += (host.sprite.x - sprite.x) * pull;
            sprite.y += (host.sprite.y - sprite.y) * pull;
          }
          sprite.setScale((radius / 40) * (1 + 0.07 * Math.sin(me.age * 0.006))).setRotation(me.age * 0.0007).setAlpha(this.combat.getVfxAlpha(0.55 * Math.min(1, (1 - t) * 5)));
        },
        tick: () => this.hit(sprite.x, sprite.y, radius, c.damage, c, { knockback: 0 })
      });
    };
    const hosts = this.near(c.x, c.y, 560).sort(() => Math.random() - 0.5);
    if (!hosts.length) return false;
    for (const host of hosts.slice(0, c.top ? 2 : 1)) spread(host, 5000 * c.time);
  }

  // ------------------------------------------------------------- Chronos

  /** Guarda o último ataque comum, para o Eco Temporal repetir. */
  remember(slot, x, y) {
    this.lastCast = { slot, x, y };
  }

  temporal_echo(c) {
    const repeats = c.top ? 3 : c.level >= 3 ? 2 : 1;
    const echo = this.lastCast;
    for (let i = 0; i < repeats; i++) {
      this.add({
        life: 500 + i * 350,
        end: () => {
          const { x, y } = echo || c;
          this.scene.areaFx.ring(x, y, 60, c.color, 420);
          if (echo && this.player.activeSkills.has(echo.slot.id)) {
            this.combat.castSkillFromOrigin(x, y, this.player, echo.slot, this.scene.gameTimeMs, false, 0.55 + c.level * 0.09);
          }
          this.hit(x, y, 80 * c.area, c.damage, c);
        }
      });
    }
  }

  still_zone(c) {
    const radius = 125 * c.area;
    const x = (c.x + c.tx) / 2;
    const y = (c.y + c.ty) / 2;
    const sprite = this.image('hero_clock', x, y, radius / 60, LAYER.zone + 0.7);
    this.add({
      sprite,
      life: 3600 * c.time,
      every: 300,
      move: (dt, t, me) => {
        sprite.setRotation(me.age * 0.0004).setAlpha(this.combat.getVfxAlpha(0.6 * Math.min(1, t * 10, (1 - t) * 8)));
        const now = this.scene.gameTimeMs;
        if (now < (this.scene.enemiesFrozenUntil || 0)) return;
        for (const p of this.combat.enemyProjectiles) {
          if (p.slowedAt === now || Math.hypot(p.x - x, p.y - y) > radius) continue; // duas bolhas não somam
          p.slowedAt = now;
          p.x -= p.vx * dt * 0.9;
          p.y -= p.vy * dt * 0.9;
        }
      },
      tick: () => this.hit(x, y, radius, c.damage, c, { knockback: 0, slowPct: 0.78 }),
      end: () => {
        if (!c.top) return;
        this.combat.pullEnemiesToward(x, y, radius * 1.3, 120);
        this.blast(x, y, radius, c.damage * 4, c);
      }
    });
  }

  // ------------------------------------------------------------- passivas

  updatePassives(timeMs, deltaMs) {
    const { player } = this;
    const speed = Math.hypot(player.moveVel.x, player.moveVel.y);
    this.stillMs = speed < 20 ? Math.min(2000, this.stillMs + deltaMs) : Math.max(0, this.stillMs - deltaMs * 3);

    if (this.level('overcharge') && timeMs >= this.surgeUntil && speed > 60) {
      this.charge += deltaMs / (9500 - this.level('overcharge') * 1000);
      if (this.charge >= 1) {
        this.charge = 0;
        this.surgeUntil = timeMs + 3000;
        this.combat.spawnFloatingText(player.sprite.x, player.sprite.y - 40, 'Sobrecarga!', '#fde047');
        this.scene.areaFx.ring(player.sprite.x, player.sprite.y, 90, 0xfacc15, 400);
      }
    }

    if (this.level('rewind')) {
      if (this.rewindSpent && this.scene.gameTimeMs >= this.nextRewindAt) {
        this.rewindSpent = false;
        soundManager.playPassiveReady();
      }
      this.pastTimer -= deltaMs;
      if (this.pastTimer <= 0) {
        this.pastTimer = 250;
        this.past.push({ x: player.sprite.x, y: player.sprite.y, hp: player.hp });
        if (this.past.length > REWIND_MS / 250) this.past.shift();
      }
    }

    this.statTimer -= deltaMs;
    if (this.statTimer > 0) return;
    this.statTimer = 300;
    let bonus = this.level('dark_pact') * 0.09;
    if (this.level('wild_bond')) bonus += this.scene.spawnSystem.pets.length * this.level('wild_bond') * 0.015;
    if (this.level('combustion')) bonus += Math.min(20, this.foes.filter((e) => e.activeElement === 'fire').length) * this.level('combustion') * 0.004;
    const armor = this.level('basalt_skin') * 0.07 * Math.min(1, this.stillMs / 2000);
    if (bonus === player.heroDamage && armor === player.heroArmor) return;
    player.heroDamage = bonus;
    player.heroArmor = armor;
    player.recalculateStats();
  }

  get attackSpeed() {
    return this.scene.gameTimeMs < this.surgeUntil ? 2 : 1;
  }

  onDash() {
    const slot = this.player.activeSkills.get('thousand_cuts');
    if (!slot) return;
    this.cast(slot, this.scene.gameTimeMs);
    slot.cooldownTimer = Math.max(slot.cooldownTimer, 500);
  }

  dodges() {
    const chance = this.level('tailwind') * 0.05;
    if (!chance || Math.hypot(this.player.moveVel.x, this.player.moveVel.y) < 60 || Math.random() > chance) return false;
    this.combat.spawnFloatingText(this.player.sprite.x, this.player.sprite.y - 34, 'Escapou!', '#99f6e4');
    return true;
  }

  onKill(x, y, element, maxHp) {
    const shatter = this.level('shatter');
    if (shatter && element === 'ice' && this.scene.gameTimeMs >= this.shardAt) {
      this.shardAt = this.scene.gameTimeMs + 90; // uma horda inteira morrendo junta não vira cascata
      const force = getForceMultiplier(this.scene.runSeconds / 60, this.player.kills);
      this.combat.triggerAoEExplosion(x, y, 60 + shatter * 10, Math.round(Math.min(maxHp * 0.25, 60 * force) * (0.4 + shatter * 0.15)), 'ice', { silent: true });
    }
    if (element === 'poison' && Math.random() < this.level('transmutation') * 0.04) {
      this.earn(1);
      this.player.heal(2);
      this.scene.impactFx?.burst(x, y, 0xfcd34d, 4);
    }
  }

  /** Barras das passivas que carregam, para a HUD. */
  get meters() {
    const now = this.scene.gameTimeMs;
    const list = [];
    if (this.level('overcharge')) list.push({ label: 'Sobrecarga', fill: now < this.surgeUntil ? 1 : this.charge });
    const rewind = this.level('rewind');
    if (rewind) list.push({ label: 'Rebobinar', fill: 1 - Math.max(0, this.nextRewindAt - now) / rewindCooldown(rewind) });
    return list;
  }

  /** O ouro é guardado de 10 em 10, porque salvar a cada moeda travaria a partida. */
  earn(amount) {
    this.player.goldEarned += amount;
    this.gold += amount;
    if (this.gold < 10) return;
    this.flushGold();
  }

  /** Precisa rodar antes de sair do modo zoeira, senão o resto cairia no progresso de verdade. */
  flushGold() {
    if (this.gold) saveManager.addGold(this.gold);
    this.gold = 0;
  }

  /** Fim de partida: o que ainda estava no ar some junto com a queda. */
  fadeOut() {
    const targets = this.actors.flatMap((a) => [a.sprite, a.base]).filter(Boolean);
    if (targets.length) this.scene.tweens.add({ targets, alpha: 0, duration: 450 });
  }

  /** Devolve true quando a morte foi desfeita. */
  tryRewind(timeMs) {
    const level = this.level('rewind');
    if (!level || timeMs < this.nextRewindAt) return false;
    const { player } = this;
    const then = this.past[0] || { x: player.sprite.x, y: player.sprite.y, hp: 0 };
    this.nextRewindAt = timeMs + rewindCooldown(level);
    this.rewindSpent = true;
    player.hp = Math.max(Math.round(player.maxHp * 0.45), Math.min(player.maxHp, then.hp));
    player.sprite.setPosition(then.x, then.y);
    player.invincibleUntil = timeMs + 2200;
    this.past = [];
    for (const e of this.living(this.near(then.x, then.y, 260))) {
      e.applyStun(1500, timeMs);
      e.applyKnockback(then.x, then.y, 320);
    }
    this.scene.areaFx.ring(then.x, then.y, 260, 0xfcd34d, 700);
    soundManager.playRewind();
    this.scene.uiManager?.showBanner('O tempo voltou: você escapou da morte', '#fcd34d', { important: true });
    return true;
  }

  destroy() {
    for (const actor of this.actors) {
      actor.sprite?.destroy();
      actor.base?.destroy();
    }
    this.actors = [];
  }
}

export default HeroSkills;
