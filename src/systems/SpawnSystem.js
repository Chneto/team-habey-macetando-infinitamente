import {
  ENEMY_TYPES,
  HORDE_EVENTS,
  MINI_BOSS_TEMPLATES,
  MAIN_BOSS_TEMPLATES,
  PETS_DATA,
  CHEST_DROP_ITEMS,
  FINAL_BOSS_TEMPLATE,
  getMilestoneScaling
} from '../config/enemiesData.js';
import { ELEMENTS } from '../config/elementsData.js';
import Enemy from '../entities/Enemy.js';
import Boss from '../entities/Boss.js';
import Pet from '../entities/Pet.js';
import AnimationSystem from './AnimationSystem.js';
import { spreadCrowd } from './Crowd.js';
import saveManager from './SaveManager.js';
import soundManager from './SoundManager.js';
import { FINAL_BOSS_SEC } from './RunResult.js';
import { DANGER } from '../config/layers.js';
import { BIOMES, getBiomeIndex, pickMob } from '../config/biomesData.js';

const HORDE_EVERY_SEC = 45;
const HORDE_LEAD_SEC = 3;
const CHEST_EVERY_MS = 15000;
const MAX_CHESTS = 5;
const CAGE_EVERY_MS = 20000;
const MAX_CAGES = 3;
const ABANDONED_AT = 1500; // baú ou jaula que ficou para trás volta a aparecer perto do jogador
const NEW_PET_WEIGHT = 3;

export class SpawnSystem {
  constructor(scene) {
    this.scene = scene;
    this.enemies = [];
    this.chests = [];
    this.cages = [];
    this.hazards = [];
    this.pets = [];

    this.spawnTimer = 400;
    this.chestTimer = 12000;
    this.cageTimer = 18000;
    this.hazardTimer = 14000;

    this.triggeredHordeKeys = new Set();
    this.nextMiniBossSec = 60; // 1.0 minute (fast-paced action)
    this.miniBossIntervalSec = 75; // every 75s after
    this.nextMainBossSec = 150; // 2.5 minutes (first main boss)
    this.mainBossIntervalSec = 150; // every 150s after
    this.miniBossIndex = 0;
    this.mainBossIndex = 0;
    this.lastMilestoneBossLevel = 0;
    this.milestoneBossIndex = 0;
    this.finalBossSpawned = false;
  }

  initStarterPets(player) {
    // Sylas starts the run with his exclusive Spirit Wolf pet
    if (player.characterData.startsWithSpiritWolf) {
      const wolfData = PETS_DATA.find((p) => p.id === 'spirit_wolf');
      if (wolfData) {
        this.pets.push(new Pet(this.scene, player, wolfData, 0));
      }
    }
  }

  getMaxPetsAllowed(player) {
    return (
      6 +
      (player.characterData.stats.petLimitBonus || 0) +
      (player.talentBonuses?.petLimitBonus || 0)
    );
  }

  update(timeMs, deltaMs, player, runSeconds) {
    if (!player || player.isDead) return;

    const minuteT = runSeconds / 60;
    const killsK = player.kills;

    // 1. Check Chest Proximity (< 400px lights up rune circle & spawns extra guardians)
    let nearChestMultiplier = 1.0;
    for (const chest of this.chests) {
      if (!chest.active) continue;
      const dist = Math.hypot(player.sprite.x - chest.x, player.sprite.y - chest.y);
      const isClose = dist < 400;
      chest.runeCircle.setVisible(isClose);
      if (isClose) {
        chest.runeCircle.rotation += (deltaMs / 1000) * 1.5;
        nearChestMultiplier = 1.85;
      }
    }

    // 2. Regular Mob Spawning (fast, dynamic bullet-heaven pressure)
    this.spawnTimer -= deltaMs * nearChestMultiplier;
    if (this.spawnTimer <= 0 && this.enemies.length < 220) {
      const baseInterval = Math.max(130, 480 - minuteT * 50);
      this.spawnTimer = baseInterval;

      const batchCount = nearChestMultiplier > 1 ? 4 : minuteT >= 1 ? 3 : 2;
      for (let i = 0; i < batchCount; i++) {
        this.spawnRandomMobAroundPlayer(player, minuteT, killsK);
      }
    }

    // 3. Dynamic Horde Events (triggering every 45s so combat stays intense and varied)
    this.warnNextHorde(runSeconds);
    const hordeStep = Math.floor(runSeconds / HORDE_EVERY_SEC);
    if (hordeStep > 0) {
      const key = `horde_step_${hordeStep}`;
      if (!this.triggeredHordeKeys.has(key)) {
        this.triggeredHordeKeys.add(key);
        const hordeEvent = HORDE_EVENTS[(hordeStep - 1) % HORDE_EVENTS.length];
        this.triggerHordeEvent(hordeEvent, player, minuteT, killsK);
      }
    }

    // 4. Mini-Bosses (every 75s after 1m) & Main Bosses (every 2.5m)
    // Depois do chefe final nenhum outro chefe aparece: derrotá-lo encerra a partida
    if (runSeconds >= FINAL_BOSS_SEC && !this.finalBossSpawned) this.spawnFinalBossNow();
    if (!this.finalBossSpawned && runSeconds >= this.nextMiniBossSec) {
      this.nextMiniBossSec += this.miniBossIntervalSec;
      this.spawnMiniBossNow();
    }
    if (!this.finalBossSpawned && runSeconds >= this.nextMainBossSec) {
      this.nextMainBossSec += this.mainBossIntervalSec;
      this.spawnMainBossNow(BIOMES[getBiomeIndex(runSeconds)].bossId);
    }

    // 5. Decennial Milestone Apex Boss (spawns every 10 player levels: Lv.10, 20, 30...)
    // Marcos pulados por vários níveis de uma vez entram em fila. O Titã espera qualquer outro chefe cair.
    const nextMilestone = this.lastMilestoneBossLevel + 10;
    if (!this.finalBossSpawned && player.level >= nextMilestone && !this.getActiveBoss()) {
      this.lastMilestoneBossLevel = nextMilestone;
      this.spawnMilestoneBossNow(player, nextMilestone);
    }

    // 5. Periodic Chests, Pet Cages & Environmental Hazards
    this.chestTimer -= deltaMs;
    if (this.chestTimer <= 0 && this.makeRoom(this.chests, MAX_CHESTS, player)) {
      this.chestTimer = CHEST_EVERY_MS;
      this.spawnTreasureChestAtRandom(player);
    }

    this.cageTimer -= deltaMs;
    if (this.cageTimer <= 0 && this.makeRoom(this.cages, MAX_CAGES, player)) {
      this.cageTimer = CAGE_EVERY_MS;
      this.spawnPetCageAtRandom(player);
    }

    this.hazardTimer -= deltaMs;
    if (this.hazardTimer <= 0 && this.hazards.length < 3) {
      this.hazardTimer = 16000;
      this.spawnEnvironmentalHazard(player);
    }

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      if (!hz || !hz.active) continue;
      hz.elapsedMs += deltaMs;
      if (hz.innerRing) {
        const progress = Math.min(1, hz.elapsedMs / hz.fuseMs);
        hz.innerRing.setScale(0.15 + progress * 0.85);
        hz.innerRing.setAlpha(0.2 + progress * 0.55);
      }
      if (hz.elapsedMs >= hz.fuseMs) {
        this.detonateHazard(i);
      }
    }

    // 6. Update Enemies & Contact Damage
    const px = player.sprite.x;
    const py = player.sprite.y;
    spreadCrowd(this.enemies, px, py, deltaMs);
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e || e.isDead || !e.sprite?.active) {
        this.enemies.splice(i, 1);
        continue;
      }
      e.update(timeMs, deltaMs, player);

      if (e.isDead || !e.sprite?.active) {
        continue;
      }

      const dist = Math.hypot(e.sprite.x - px, e.sprite.y - py);
      const hitDist = e.isBoss ? 38 : e.isMiniBoss ? 32 : 24;
      if (dist < hitDist) {
        if (player.takeDamage(e.damage, timeMs) > 0) AnimationSystem.playCastAnimation(e.sprite);
      }
    }

    // Quem está mais embaixo na tela passa na frente
    this.sortTimer = (this.sortTimer || 0) - deltaMs;
    if (this.sortTimer <= 0) {
      this.sortTimer = 100;
      for (const { sprite, isBoss, isMiniBoss } of this.enemies) {
        if (sprite?.active && !isBoss && !isMiniBoss) sprite.depth = 10 + Math.max(0, Math.min(0.99, 0.5 + (sprite.y - py) / 2400));
      }
    }

    // 7. Update Autonomous Pets
    for (const pet of this.pets) {
      pet.update(timeMs, deltaMs);
    }
  }

  /** Avisa a próxima horda três segundos antes, com o lado de onde ela vem. */
  warnNextHorde(runSeconds) {
    const step = Math.floor((runSeconds + HORDE_LEAD_SEC) / HORDE_EVERY_SEC);
    if (step < 1 || step === this.warnedHordeStep || this.triggeredHordeKeys.has(`horde_step_${step}`)) return;
    this.warnedHordeStep = step;
    const horde = HORDE_EVENTS[(step - 1) % HORDE_EVENTS.length];
    this.scene.uiManager?.showBanner(`Horda chegando: ${horde.name}`, horde.bannerColor, { important: true });
    this.scene.events.emit('horde:warning', { angle: horde.id === 'lightning_stampede' ? Math.PI : null, leadMs: HORDE_LEAD_SEC * 1000 });
  }

  /** Cabe mais um? Se não, recolhe o que ficou longe demais para alguém voltar. */
  makeRoom(list, max, player) {
    if (list.length < max) return true;
    const i = list.findIndex((o) => Math.hypot(o.x - player.sprite.x, o.y - player.sprite.y) > ABANDONED_AT);
    if (i === -1) return false;
    const [old] = list.splice(i, 1);
    old.active = false;
    for (const node of [old.sprite, old.runeCircle, old.petPreview, old.glow]) node?.destroy();
    return true;
  }

  spawnRandomMobAroundPlayer(player, minuteT, killsK) {
    const angle = this.scene.rng.next('ondas') * Math.PI * 2;
    const dist = 540 + this.scene.rng.next('ondas') * 140;
    const x = player.sprite.x + Math.cos(angle) * dist;
    const y = player.sprite.y + Math.sin(angle) * dist;

    const poolMax = Math.min(ENEMY_TYPES.length, 2 + Math.floor(minuteT));
    const biome = BIOMES[getBiomeIndex(this.scene.runSeconds)];
    const typeData = pickMob(ENEMY_TYPES.slice(0, poolMax), biome, this.scene.rng.next('ondas'));
    return this.spawnEnemyAt(x, y, typeData, minuteT, killsK);
  }

  spawnEnemyAt(x, y, typeData = null, minuteT = null, killsK = null, extraConfig = {}) {
    let effMinute = minuteT;
    let effExtra = extraConfig;
    if (typeof minuteT === 'object' && minuteT !== null) {
      effExtra = minuteT;
      effMinute = null;
    }
    const resolvedType = typeData || ENEMY_TYPES[Math.floor(Math.random() * ENEMY_TYPES.length)] || ENEMY_TYPES[0];
    const T = effMinute ?? this.scene.runSeconds / 60;
    const K = killsK ?? (this.scene.player?.kills || 0);
    const enemy = new Enemy(this.scene, x, y, resolvedType, T, K, effExtra);
    this.enemies.push(enemy);
    return enemy;
  }

  triggerHordeEvent(eventData, player, minuteT, killsK) {
    const px = player.sprite.x;
    const py = player.sprite.y;
    const enemyType = ENEMY_TYPES.find((e) => e.id === eventData.enemyId) || ENEMY_TYPES[0];

    if (eventData.id === 'iron_ring') {
      // 60 golems & squires in a closed ring contracting slowly
      const count = Math.min(60, Math.max(24, 180 - this.enemies.length));
      const radius = 520;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count;
        this.spawnEnemyAt(
          px + Math.cos(ang) * radius,
          py + Math.sin(ang) * radius,
          enemyType,
          minuteT,
          killsK,
          { speedMult: 0.55, hpMult: 1.25 }
        );
      }
    } else if (eventData.id === 'lightning_stampede') {
      // Red warning lanes on ground followed by ultra-fast stampede
      for (let lane = -2; lane <= 2; lane++) {
        const ly = py + lane * 85;
        const rect = this.scene.add.rectangle(px, ly, 1200, 36, DANGER, 0.2).setDepth(3);
        this.scene.tweens.add({
          targets: rect,
          alpha: 0.05,
          yoyo: true,
          repeat: 2,
          duration: 240,
          onComplete: () => {
            rect.destroy();
            for (let k = 0; k < 5; k++) {
              this.spawnEnemyAt(px - 620 - k * 55, ly, enemyType, minuteT, killsK, {
                stampedeVelocity: { vx: 340, vy: 0 }
              });
            }
          }
        });
      }
    } else if (eventData.id === 'elemental_convergence') {
      const elemKeys = Object.keys(ELEMENTS);
      const chosenElem = elemKeys[Math.floor(this.scene.rng.next('hordas') * elemKeys.length)];
      const elemColor = ELEMENTS[chosenElem].color;
      for (let i = 0; i < 28; i++) {
        const ang = (Math.PI * 2 * i) / 28;
        this.spawnEnemyAt(
          px + Math.cos(ang) * 480,
          py + Math.sin(ang) * 480,
          enemyType,
          minuteT,
          killsK,
          { imbuedElement: chosenElem, imbuedColor: elemColor }
        );
      }
    } else if (eventData.id === 'shadow_siege') {
      for (let i = 0; i < 24; i++) {
        const ang = i * 0.55;
        const dist = 340 + i * 12;
        this.spawnEnemyAt(
          px + Math.cos(ang) * dist,
          py + Math.sin(ang) * dist,
          enemyType,
          minuteT,
          killsK
        );
      }
    }
  }

  spawnMiniBossNow() {
    const player = this.scene.player;
    if (!player) return null;
    const template = MINI_BOSS_TEMPLATES[this.miniBossIndex % MINI_BOSS_TEMPLATES.length];
    this.miniBossIndex += 1;

    const angle = this.scene.rng.next('minichefes') * Math.PI * 2;
    const x = player.sprite.x + Math.cos(angle) * 340;
    const y = player.sprite.y + Math.sin(angle) * 340;
    const minuteT = this.scene.runSeconds / 60;

    const miniBoss = new Boss(this.scene, x, y, template, minuteT, player.kills, false);
    this.enemies.push(miniBoss);
    soundManager.playBossSpawn();
    this.scene.setBossAtmosphere(true, false);
    this.scene.uiManager?.showBanner(`Mini-chefe: ${template.name}`, '#f97316');
    return miniBoss;
  }

  /** Sem bossId, percorre os três em ordem (painel DEV). */
  spawnMainBossNow(bossId = null) {
    const player = this.scene.player;
    if (!player) return null;
    let template = MAIN_BOSS_TEMPLATES.find((b) => b.id === bossId);
    if (!template) {
      template = MAIN_BOSS_TEMPLATES[this.mainBossIndex % MAIN_BOSS_TEMPLATES.length];
      this.mainBossIndex += 1;
    }

    const angle = this.scene.rng.next('chefes') * Math.PI * 2;
    const x = player.sprite.x + Math.cos(angle) * 360;
    const y = player.sprite.y + Math.sin(angle) * 360;
    const minuteT = this.scene.runSeconds / 60;

    const boss = new Boss(this.scene, x, y, template, minuteT, player.kills, true);
    this.enemies.push(boss);

    // Lock the main game clock until the Main Boss is defeated!
    this.scene.isTimerLockedByBoss = true;
    this.scene.setBossAtmosphere(true, true);
    soundManager.playBossSpawn();
    this.scene.uiManager?.showBanner(`${template.name} chegou. O relógio parou.`, '#ef4444');
    return boss;
  }

  spawnFinalBossNow() {
    const player = this.scene.player;
    if (!player) return null;
    this.finalBossSpawned = true;

    const { x, y } = player.sprite;
    const boss = new Boss(this.scene, x + 330, y, FINAL_BOSS_TEMPLATE, this.scene.runSeconds / 60, player.kills, true);
    this.enemies.push(boss);

    this.scene.isTimerLockedByBoss = true;
    this.scene.setBossAtmosphere(true, true);
    soundManager.playBossSpawn();
    this.scene.events.emit('boss:final', { bossId: FINAL_BOSS_TEMPLATE.id });
    return boss;
  }

  spawnMilestoneBossNow(player, milestoneLevel) {
    if (!player) return null;
    const baseTemplate = MAIN_BOSS_TEMPLATES[this.milestoneBossIndex % MAIN_BOSS_TEMPLATES.length];
    this.milestoneBossIndex += 1;

    const angle = this.scene.rng.next('titas') * Math.PI * 2;
    const x = player.sprite.x + Math.cos(angle) * 360;
    const y = player.sprite.y + Math.sin(angle) * 360;
    const minuteT = this.scene.runSeconds / 60;

    const scaling = getMilestoneScaling(milestoneLevel);
    const milestoneTemplate = {
      ...baseTemplate,
      name: `Titã de Ascensão (${baseTemplate.name.split(',')[0]} - Marco Nv.${milestoneLevel})`,
      hp: Math.round(baseTemplate.hp * scaling.hp),
      damage: Math.round(baseTemplate.damage * scaling.damage),
      speed: Math.round(baseTemplate.speed * 1.15),
      xp: Math.round(baseTemplate.xp * 2.2),
      gold: 150 + milestoneLevel * 5,
      scale: (baseTemplate.scale || 2.1) * 1.18,
      weight: 18.0
    };

    const boss = new Boss(this.scene, x, y, milestoneTemplate, minuteT, player.kills, true, {
      isMilestoneBoss: true,
      milestoneLevel
    });
    this.enemies.push(boss);

    this.scene.isTimerLockedByBoss = true;
    this.scene.setBossAtmosphere(true, true);
    soundManager.playBossSpawn();
    this.scene.uiManager?.showBanner(`Um Titã veio testar seu nível ${milestoneLevel}`, '#f59e0b');
    return boss;
  }

  spawnMainBossForced() {
    return this.spawnMainBossNow();
  }

  getActiveBoss() {
    return (
      this.enemies.find((e) => !e.isDead && e.isBoss) ||
      this.enemies.find((e) => !e.isDead && e.isMiniBoss) ||
      null
    );
  }

  spawnTreasureChestAtRandom(player) {
    const angle = this.scene.rng.next('baus') * Math.PI * 2;
    const dist = 580 + this.scene.rng.next('baus') * 260;
    soundManager.playChestSpawn();
    return this.createTreasureChest(
      player.sprite.x + Math.cos(angle) * dist,
      player.sprite.y + Math.sin(angle) * dist
    );
  }

  spawnTreasureChestNearPlayer() {
    const player = this.scene.player;
    if (!player) return null;
    return this.createTreasureChest(player.sprite.x + 110, player.sprite.y + 20);
  }

  createTreasureChest(x, y) {
    const runeCircle = this.scene.add.circle(x, y, 68, 0xfbbf24, 0.14).setDepth(4);
    runeCircle.setStrokeStyle(2, 0xf59e0b, 0.85);
    runeCircle.setVisible(false);

    const sprite = this.scene.add.image(x, y, 'treasure_chest').setDepth(9);
    const chest = {
      id: `chest_${Date.now()}_${this.chests.length}`,
      type: 'chest',
      x,
      y,
      hp: 80,
      maxHp: 80,
      sprite,
      runeCircle,
      active: true
    };
    this.chests.push(chest);
    return chest;
  }

  spawnPetCageAtRandom(player) {
    const angle = this.scene.rng.next('jaulas') * Math.PI * 2;
    const dist = 540 + this.scene.rng.next('jaulas') * 240;
    soundManager.playRadarPing('cage');
    return this.createPetCage(
      player.sprite.x + Math.cos(angle) * dist,
      player.sprite.y + Math.sin(angle) * dist
    );
  }

  spawnPetCageNearPlayer() {
    const player = this.scene.player;
    if (!player) return null;
    return this.createPetCage(player.sprite.x - 110, player.sprite.y + 20);
  }

  /** Com vaga, prefere pets novos. Com a matilha cheia, só os seus, que sobem de nível. */
  pickCagedPet(roll) {
    const owned = new Map(this.pets.map((p) => [p.petData.id, p]));
    const hasRoom = this.pets.length < this.getMaxPetsAllowed(this.scene.player);
    const options = PETS_DATA.flatMap((data) => {
      const pet = owned.get(data.id);
      if (pet) return pet.canLevelUp ? [data] : [];
      return hasRoom && !data.exclusiveTo ? Array(NEW_PET_WEIGHT).fill(data) : [];
    });
    const pool = options.length ? options : this.pets.map((p) => p.petData);
    return pool[Math.floor(roll * pool.length)];
  }

  createPetCage(x, y) {
    const petData = this.pickCagedPet(this.scene.rng.next('pets'));

    const glow = this.scene.add.circle(x, y, 36, 0x10b981, 0.22).setDepth(5);
    const petPreview = this.scene.add.sprite(x, y, petData.spriteKey, 0).setDepth(8).setScale(0.78);
    const sprite = this.scene.add.image(x, y, 'pet_cage').setDepth(9);
    petPreview.play(`${petData.spriteKey}_idle`);

    const cage = {
      id: `cage_${Date.now()}_${this.cages.length}`,
      type: 'cage',
      x,
      y,
      hp: 65,
      maxHp: 65,
      petData,
      sprite,
      petPreview,
      glow,
      active: true
    };
    this.cages.push(cage);
    return cage;
  }

  spawnEnvironmentalHazard(player, forcedKind = null) {
    const angle = this.scene.rng.next('perigos') * Math.PI * 2;
    const dist = 260 + this.scene.rng.next('perigos') * 240;
    const x = player.sprite.x + Math.cos(angle) * dist;
    const y = player.sprite.y + Math.sin(angle) * dist;

    this.hazardCounter = (this.hazardCounter || 0) + 1;
    const kind = forcedKind || (this.hazardCounter % 2 === 0 ? 'mana_geyser' : 'unstable_crystal');
    const isGeyser = kind === 'mana_geyser';
    const color = isGeyser ? 0x38bdf8 : 0xa855f7;
    const strokeColor = isGeyser ? 0x7dd3fc : 0xc084fc;
    const texKey = isGeyser ? 'hazard_mana_geyser' : 'hazard_crystal';

    const ring = this.scene.add.circle(x, y, 95, color, 0.12).setDepth(3);
    ring.setStrokeStyle(2, strokeColor, 0.72);
    const innerRing = this.scene.add.circle(x, y, 95, color, 0.25).setDepth(3).setScale(0.15);
    const sprite = this.scene.add.image(x, y, texKey).setDepth(8);

    const hazard = {
      type: 'hazard',
      kind,
      name: isGeyser ? 'Gêiser de Mana' : 'Cristal Instável',
      color,
      element: isGeyser ? 'ice' : 'arcane',
      x,
      y,
      hp: 40,
      fuseMs: 4200,
      elapsedMs: 0,
      sprite,
      ring,
      innerRing,
      active: true
    };
    this.hazards.push(hazard);
    return hazard;
  }

  damageInteractablesNear(x, y, radius, damage) {
    let hitAny = false;

    for (let i = this.chests.length - 1; i >= 0; i--) {
      const c = this.chests[i];
      if (!c.active) continue;
      if (Math.hypot(c.x - x, c.y - y) <= radius + 24) {
        c.hp -= damage;
        hitAny = true;
        if (c.hp <= 0) {
          this.breakTreasureChest(i);
        }
      }
    }

    for (let i = this.cages.length - 1; i >= 0; i--) {
      const cg = this.cages[i];
      if (!cg.active) continue;
      if (Math.hypot(cg.x - x, cg.y - y) <= radius + 24) {
        cg.hp -= damage;
        hitAny = true;
        if (cg.hp <= 0) {
          this.breakPetCage(i);
        }
      }
    }

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      if (!hz.active) continue;
      if (Math.hypot(hz.x - x, hz.y - y) <= radius + 22) {
        hz.hp -= damage;
        hitAny = true;
        if (hz.hp <= 0) {
          this.detonateHazard(i);
        }
      }
    }

    return hitAny;
  }

  breakTreasureChest(index) {
    const chest = this.chests[index];
    if (!chest || !chest.active) return;
    chest.active = false;
    chest.sprite.destroy();
    chest.runeCircle.destroy();
    this.chests.splice(index, 1);

    soundManager.playChestBreak();
    soundManager.playChestOpen();
    const player = this.scene.player;
    if (!player) return;

    const goldBonus = Math.round((35 + Math.floor(this.scene.rng.next('ouro-do-bau') * 25)) * player.xpGoldMult);
    player.goldEarned += goldBonus;
    saveManager.addGold(goldBonus);

    const drop = this.scene.rng.pick('itens-do-bau', CHEST_DROP_ITEMS);
    this.applyChestDropItem(drop);
  }

  applyChestDropItem(drop) {
    const player = this.scene.player;
    if (!player) return;

    this.scene.uiManager?.showBanner(`No baú: ${drop.name}`, drop.color);

    switch (drop.id) {
      case 'global_magnet':
        this.scene.gemManager?.attractAllGems();
        break;

      case 'phoenix_heart':
        player.heal(Math.round(player.maxHp * 0.50));
        break;

      case 'awakening_tome': {
        const roll = this.scene.rng.next('tomo');
        const levels = roll < 0.15 ? 10 : roll < 0.45 ? 5 : 2;
        player.gainInstantLevels(levels);
        break;
      }

      case 'reaper_scythe':
        this.killAllEnemiesOnScreen(true);
        break;

      case 'chronos_hourglass':
        this.scene.enemiesFrozenUntil = this.scene.gameTimeMs + 6000;
        break;

      case 'fury_chalice':
        player.furyBuffUntil = this.scene.gameTimeMs + 10000;
        break;
    }
  }

  breakPetCage(index) {
    const cage = this.cages[index];
    if (!cage || !cage.active) return;
    cage.active = false;
    cage.sprite.destroy();
    cage.petPreview.destroy();
    cage.glow.destroy();
    this.cages.splice(index, 1);

    soundManager.playChestBreak();
    const player = this.scene.player;
    if (!player) return;

    const { name } = cage.petData;
    const owned = this.pets.find((p) => p.petData.id === cage.petData.id);
    if (owned) {
      if (owned.levelUp()) {
        soundManager.playPetLevelUp(owned.level);
        this.scene.uiManager?.showBanner(`${name} subiu para o nível ${owned.level}`, '#10b981');
      } else {
        player.heal(Math.round(player.maxHp * 0.25));
        this.scene.uiManager?.showBanner(`${name} já está no máximo: você recuperou 25% da vida`, '#10b981');
      }
      return;
    }
    this.pets.push(new Pet(this.scene, player, cage.petData, this.pets.length));
    saveManager.unlockAchievement('pack_rescuer');
    this.scene.story?.remark('petRescue');
    if (this.pets.length === 6) this.scene.story?.remark('fullPack');
    this.scene.uiManager?.showBanner(`${name} agora luta com você`, '#10b981');
  }

  detonateHazard(index) {
    const hz = this.hazards[index];
    if (!hz || !hz.active) return;
    hz.active = false;
    hz.sprite.destroy();
    hz.ring.destroy();
    hz.innerRing?.destroy();
    this.hazards.splice(index, 1);

    // Explodes damaging enemies AND player if inside 95px blast circle
    this.scene.combatSystem?.triggerAoEExplosion(hz.x, hz.y, 95, 85, hz.element || 'arcane', {
      color: hz.color || 0xec4899,
      knockback: 180
    });
    const player = this.scene.player;
    if (player && Math.hypot(player.sprite.x - hz.x, player.sprite.y - hz.y) <= 95) {
      player.takeDamage(22, this.scene.gameTimeMs);
    }
  }

  onEnemyKilled(enemy) {
    if (enemy.isDead) return;
    const ex = enemy.sprite.x;
    const ey = enemy.sprite.y;
    const xpVal = enemy.xpValue;
    const wasMainBoss = enemy.isBoss;
    const wasMiniBoss = enemy.isMiniBoss;
    const goldReward = enemy.template?.gold || 0;

    this.scene.impactFx?.fall(enemy);
    enemy.destroy();
    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) this.enemies.splice(idx, 1);

    const player = this.scene.player;
    if (player) {
      player.kills += 1;
      if (wasMainBoss || wasMiniBoss) player.bossesDefeated += 1;
      if (goldReward > 0) {
        player.goldEarned += goldReward;
        saveManager.addGold(goldReward);
      } else if (player.kills % 12 === 0) {
        player.goldEarned += 5;
        saveManager.addGold(5);
      }
    }

    if (enemy.isFinalBoss) {
      this.scene.handleVictory();
      return;
    }

    this.scene.gemManager?.spawnGem(ex, ey, xpVal, wasMainBoss || wasMiniBoss);
    this.scene.spawnGroundDecal?.(ex, ey, enemy.baseTint || 0x450a0a);

    if (wasMainBoss || wasMiniBoss) {
      this.createTreasureChest(ex, ey);
      if (wasMainBoss && enemy.suddenDeathRemainingSec > 0) {
        saveManager.unlockAchievement('boss_slayer');
      }
      if (enemy.isMilestoneBoss) {
        saveManager.unlockAchievement('boss_slayer');
        soundManager.playGoldBurst();
        this.scene.uiManager?.showBanner(`Titã derrotado: ${goldReward} de ouro`, '#fbbf24');
      } else if (wasMainBoss && player) {
        // A luta é dura; vencê-la devolve fôlego para a onda seguinte
        soundManager.playBossDefeated();
        this.scene.time.delayedCall(550, () => soundManager.playShrineHeal());
        this.scene.story?.bossDefeated(enemy);
        player.heal(Math.round(player.maxHp * 0.4));
        this.scene.uiManager?.showBanner(`${enemy.template.name.split(',')[0]} caiu! Você recuperou 40% da vida`, '#4ade80');
      }
      // Check if any Boss/Mini-Boss remains alive
      const stillHasMainBoss = this.enemies.some((e) => !e.isDead && e.isBoss);
      const stillHasAnyBoss = this.enemies.some((e) => !e.isDead && (e.isBoss || e.isMiniBoss));
      if (!stillHasMainBoss) {
        this.scene.isTimerLockedByBoss = false;
      }
      if (!stillHasAnyBoss) {
        this.scene.setBossAtmosphere(false, false);
      }
    }
  }

  /**
   * Debug Button #11 & Reaper Scythe Chest Drop
   */
  killAllEnemiesOnScreen(isReaperDrop = false) {
    const copy = [...this.enemies];
    for (const e of copy) {
      if (!e || e.isDead) continue;
      if (isReaperDrop && (e.isBoss || e.isMiniBoss)) {
        if (this.scene.rng.next('foice') < 0.05 && !e.isFinalBoss) {
          this.onEnemyKilled(e);
        } else {
          e.hp = Math.max(1, Math.round(e.hp * 0.75));
        }
      } else {
        this.onEnemyKilled(e);
      }
    }
  }
}

export default SpawnSystem;
