// Regressões de controle, pausa, chefes, janela, modo zoeira, final da partida e Desafio do Dia.
// Cada teste usa um navegador isolado e todos rodam ao mesmo tempo.
import assert from 'node:assert/strict';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { warmUpWebGL } from './warm_browser.mjs';
import { getFreePort } from './free_port.mjs';

const PORT = Number(process.env.QA_REGRESSION_PORT) || (await getFreePort());
const URL = `http://127.0.0.1:${PORT}/`;
const SAVE_KEY = 'team_habey_save_v1';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isHidden = (page, id) => page.evaluate((x) => document.getElementById(x).classList.contains('hidden'), id);
const readSave = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY);

async function advancesBy(page, ms) {
  const before = await page.evaluate(() => window.__HABEY_SCENE__.runSeconds);
  await sleep(ms);
  return (await page.evaluate(() => window.__HABEY_SCENE__.runSeconds)) - before;
}

// Espera o resultado, não um tempo fixo: em máquina lenta um quadro pode passar de 500 ms
async function assertRuns(page, message) {
  const start = await page.evaluate(() => window.__HABEY_SCENE__.runSeconds);
  await page
    .waitForFunction((t) => window.__HABEY_SCENE__.runSeconds > t, start, { timeout: 15000 })
    .catch(() => assert.fail(message));
}

// Adianta o relógio da partida até a fala de abertura: em máquina lenta, esperar por ela estoura o prazo
const greet = (page) =>
  page.evaluate(() => {
    const s = window.__HABEY_SCENE__;
    s.gameTimeMs = Math.max(s.gameTimeMs, 1600);
    s.story.update(16, s.player);
    return s.story.greeted && !document.getElementById('speech').hidden;
  });

const waitForTitan = (page, level) =>
  page
    .waitForFunction(
      (lv) => window.__HABEY_SCENE__.spawnSystem.enemies.some((e) => e.milestoneLevel === lv && e.isMilestoneBoss),
      level,
      { timeout: 15000 }
    )
    .catch(() => assert.fail(`o Titã do nível ${level} não apareceu`));

const livingTitans = (page) =>
  page.evaluate(() => window.__HABEY_SCENE__.spawnSystem.enemies.filter((e) => e.isMilestoneBoss).map((e) => e.milestoneLevel));

async function startDaily(page) {
  await page.click('#btn-pause-game');
  await page.click('#btn-pause-select-char');
  await page.click('#btn-daily-challenge');
  await page.waitForFunction(() => window.__HABEY_SCENE__.daily && window.__HABEY_SCENE__.runSeconds > 0, null, { timeout: 15000 });
}

// O que a seed deve igualar. `noise` simula jogadores que agem de forma diferente.
const drawSequence = (page, noise) =>
  page.evaluate(async (noise) => {
    const { RunRandom } = await import('/src/systems/RunRandom.js');
    const s = window.__HABEY_SCENE__;
    const sp = s.spawnSystem;
    s.isPausedByDebug = true;
    s.rng = new RunRandom(s.daily.seed);
    s.player.luckMult = 1;
    const at = (o) => [Math.round(o.x - s.player.sprite.x), Math.round(o.y - s.player.sprite.y)];
    const out = { mage: s.player.characterData.id, mobs: [], chests: [], affixes: [], loot: [], cards: [] };
    for (let i = 0; i < 25; i++) {
      for (let k = 0; k < noise; k++) Math.random();
      const mob = sp.spawnRandomMobAroundPlayer(s.player, 3, 0);
      out.mobs.push([mob.typeData.id, ...at(mob.sprite)]);
      // Um jogador sofre mais perigos no mapa que o outro
      if (noise) sp.spawnEnvironmentalHazard(s.player);
    }
    for (let i = 0; i < 4; i++) out.chests.push(at(sp.spawnTreasureChestAtRandom(s.player)));
    for (let i = 0; i < 4; i++) out.affixes.push(sp.spawnMainBossNow().getAffixLabel());
    for (let i = 0; i < 6; i++) out.loot.push(s.rng.pick('itens-do-bau', [1, 2, 3, 4, 5, 6]));
    for (let i = 0; i < 6; i++) {
      s.levelUpsDone = i;
      s.uiManager.cardRerolls = 0;
      s.uiManager.generateAndRenderLevelUpCards();
      out.cards.push(s.uiManager.currentChoices.map((c) => [c.id, c.rarity.id]));
    }
    return out;
  }, noise);

// Congela a cena e avança só o chefe, quadro a quadro, para o resultado não depender da máquina
const withBoss = (page, templateId, scenario) =>
  page.evaluate(
    async ([templateId, source]) => {
      const { default: Boss } = await import('/src/entities/Boss.js');
      const { MAIN_BOSS_TEMPLATES } = await import('/src/config/enemiesData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      s.spawnSystem.killAllEnemiesOnScreen(false);
      const p = s.player;
      p.maxHp = p.hp = 1e6;
      const template = MAIN_BOSS_TEMPLATES.find((b) => b.id === templateId);
      const boss = new Boss(s, p.sprite.x + 300, p.sprite.y, { ...template, affixIds: [] }, 5, 0, true);
      s.spawnSystem.enemies.push(boss);
      const seen = [];
      s.events.on('boss:telegraph', (e) => seen.push(e.attackId));
      const tick = (ms) => {
        for (let t = 0; t < ms; t += 33) {
          s.gameTimeMs += 33;
          boss.kit.update(s.gameTimeMs, 33);
        }
      };
      return new Function('ctx', `return (${source})(ctx)`)({ s, p, boss, kit: boss.kit, seen, tick });
    },
    [templateId, scenario.toString()]
  );

// Cena congelada com uma arma exclusiva; alvos resistentes em volta. Avança só o combate.
const withHeroSkill = (page, id, level, targets, scenario) =>
  page.evaluate(
    async ([id, level, targets, source]) => {
      const { getSkillById } = await import('/src/config/skillsData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const data = getSkillById(id);
      const { getCharacterById } = await import('/src/config/charactersData.js');
      const p = s.player;
      p.characterData = getCharacterById(data.heroId);
      s.spawnSystem.killAllEnemiesOnScreen(false);
      s.combatSystem.enemyProjectiles.length = 0;
      p.activeSkills.clear();
      p.passiveSkills.clear();
      p.isGodMode = false;
      const foes = targets.map(({ d, a = 0 }) => {
        const e = s.spawnSystem.spawnRandomMobAroundPlayer(p, 3, 0);
        e.sprite.setPosition(p.sprite.x + Math.cos(a) * d, p.sprite.y + Math.sin(a) * d);
        e.hp = e.maxHp = 1e6;
        return e;
      });
      const slot = data.category === 'hero' ? p.addOrUpgradePassiveSkill(id, level) : p.addOrUpgradeActiveSkill(id, level);
      const tick = (ms) => {
        for (let t = 0; t < ms; t += 16) {
          s.gameTimeMs += 16;
          s.combatSystem.update(s.gameTimeMs, 16, p);
        }
      };
      return new Function('ctx', `return (${source})(ctx)`)({ s, p, slot, foes, tick, hero: s.combatSystem.heroSkills });
    },
    [id, level, targets, scenario.toString()]
  );

// Cena congelada, só com a suprema testada; cada alvo é { d: distância, a: ângulo }
const withSupreme = (page, id, targets, scenario) =>
  page.evaluate(
    async ([id, targets, source]) => {
      const { getSkillById } = await import('/src/config/skillsData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const { player: p, combatSystem: c, spawnSystem: sp } = s;
      for (const e of [...sp.enemies]) e.destroy();
      sp.enemies.length = 0;
      p.critChance = 0;
      p.maxHp = 1000;
      p.hp = 500;
      p.activeSkills.clear();
      const slot = { id, level: 5, data: getSkillById(id), isEvolution: true, cooldownTimer: 1e9, totalDamage: 0 };
      p.activeSkills.set(id, slot);
      const foes = targets.map(({ d, a = 0 }) => {
        sp.spawnEnemyAt(p.sprite.x + Math.cos(a) * d, p.sprite.y + Math.sin(a) * d);
        const e = sp.enemies.at(-1);
        e.maxHp = e.hp = 1e7;
        e.typeData = { ...e.typeData, resistances: {}, vulnerabilities: {} };
        return e;
      });
      const tick = (ms) => {
        for (let t = 0; t < ms; t += 33) c.update((s.gameTimeMs += 33), 33, p);
      };
      const hit = (e, damage = 100) => c.dealDamageToEnemy(e, damage, { element: slot.data.element, slotRef: slot });
      const lost = () => foes.map((e) => Math.round(1e7 - e.hp));
      return new Function('ctx', `return (${source})(ctx)`)({ s, p, c, sp, slot, foes, tick, hit, lost });
    },
    [id, targets, scenario.toString()]
  );

const tests = {
  async 'Orbe Abissal não detona uma explosão por inimigo tocado'(page) {
    const blasts = await withSupreme(page, 'abyssal_orb', Array.from({ length: 20 }, (_, i) => ({ d: 60 + i })), ({ p, c, slot, s }) => {
      let n = 0;
      const blast = c.triggerAoEExplosion;
      c.triggerAoEExplosion = function (...a) {
        n += a[5]?.slotRef === slot && !a[5].asReaction ? 1 : 0;
        return blast.apply(this, a);
      };
      slot.level = 1;
      c.castSkillFromOrigin(p.sprite.x, p.sprite.y, p, slot, s.gameTimeMs);
      const orb = c.playerProjectiles.at(-1);
      orb.x = p.sprite.x + 70;
      orb.y = p.sprite.y;
      c.checkProjectileHits(orb, s.gameTimeMs);
      return n;
    });
    assert.equal(blasts, 1);
  },

  async 'Barreira da Nyx: 25 gemas, no máximo uma a cada 18 s'(page) {
    const out = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const p = s.player;
      p.characterData = { ...p.characterData, id: 'nyx' };
      const collect = (n) => {
        for (let i = 0; i < n; i++) p.onGemCollected();
        return p.barrierCharges;
      };
      const seen = [collect(24), collect(1), collect(200)];
      s.gameTimeMs += 18000;
      return [...seen, collect(1)];
    });
    assert.deepEqual(out, [0, 1, 1, 2]);
  },

  async 'Iluminação cobre a tela com uma máscara pequena'(page) {
    const out = await page.evaluate(() => {
      const { lightSprite: l, canvasTex: c } = window.__HABEY_SCENE__.lightingSystem;
      return { covers: l.displayWidth >= 1280 && l.displayHeight >= 720, pixels: c.width * c.height };
    });
    assert(out.covers, 'a penumbra precisa cobrir a tela toda');
    assert(out.pixels <= (1280 * 720) / 15, `máscara com ${out.pixels} pixels`);
  },

  async 'Projétil de suprema usa a arte própria'(page) {
    const key = await withSupreme(page, 'evo_absolute_zero_icicle', [{ d: 200 }], ({ s, p, c, slot }) => {
      c.castSkillFromOrigin(p.sprite.x, p.sprite.y, p, slot, s.gameTimeMs);
      s.isPausedByDebug = false;
      s.lightingSystem.supremeVfx.update();
      return c.playerProjectiles.find((b) => b.slotRef?.data.stars)?.sprite.texture.key;
    });
    assert.equal(key, 'proj_evo_absolute_zero_icicle');
  },

  async 'Biomas: cada região troca piso, inimigos e chefe'(page) {
    const out = await page.evaluate(async () => {
      const { pickMob, BIOMES } = await import('/src/config/biomesData.js');
      const { ENEMY_TYPES } = await import('/src/config/enemiesData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      s.tweens.add = (cfg) => cfg.onYoyo?.();
      const seen = [];
      for (const sec of [150, 300, 600]) {
        s.spawnSystem.killAllEnemiesOnScreen(false);
        s.runSeconds = sec;
        s.spawnSystem.nextMainBossSec = sec;
        s.spawnSystem.nextMiniBossSec = 1e9;
        s.spawnSystem.finalBossSpawned = false;
        s.biomes.update(16, s.player, sec);
        s.spawnSystem.update(s.gameTimeMs, 16, s.player, sec);
        const boss = s.spawnSystem.enemies.find((e) => e.isBoss && !e.isMilestoneBoss);
        seen.push([s.biomes.current.id, s.floorTile.displayTexture.key, boss.typeData.id.split('_')[1]]);
      }
      delete s.tweens.add;
      const share = (b, id) => Array.from({ length: 1000 }, (_, i) => pickMob(ENEMY_TYPES, b, i / 1000).id).filter((x) => x === id).length;
      return { seen, stalkers: share(BIOMES[1], 'lightning_stalker') > 2 * share(BIOMES[0], 'lightning_stalker') };
    });
    assert.deepEqual(out, {
      seen: [
        ['aethelgard', 'floor_aethelgard', 'malakor'],
        ['crystal', 'floor_crystal', 'kryos'],
        ['swamp', 'floor_swamp', 'vorath']
      ],
      stalkers: true
    });
  },

  async 'Biomas: coluna avisa, machuca quem fica e vira cobertura'(page) {
    const out = await withSupreme(page, 'evo_blade_cyclone', [], ({ s, p, c }) => {
      const b = s.biomes;
      const tick = (ms) => {
        for (let t = 0; t < ms; t += 33) {
          s.gameTimeMs += 33;
          b.timer = 1e9;
          b.update(33, p, 10);
        }
      };
      p.lastMoveDir = { x: 0, y: 0 };
      p.invincibleUntil = 0;
      b.dropPillar(p);
      tick(1000);
      const warned = p.hp;
      tick(300);
      const hit = p.hp < warned;
      const rubble = b.spots.find((v) => v.kind === 'rubble');
      p.sprite.setPosition(rubble.x + 5, rubble.y);
      c.spawnEnemyProjectile(rubble.x, rubble.y, rubble.x + 9, rubble.y, 1, 5);
      tick(40);
      return { warned, hit, pushed: Math.round(Math.hypot(p.sprite.x - rubble.x, p.sprite.y - rubble.y)), blocked: c.enemyProjectiles.at(-1).elapsed === Infinity };
    });
    assert.deepEqual(out, { warned: 500, hit: true, pushed: 46, blocked: true });
  },

  async 'Biomas: gelo escorrega, lama prende os dois lados e corrói'(page) {
    const out = await withSupreme(page, 'evo_blade_cyclone', [{ d: 40 }], ({ s, p, foes }) => {
      const b = s.biomes;
      const { x, y } = p.sprite;
      const put = (kind) => (b.spots = [{ kind, x, y, radius: 120, left: 1e9 }]);
      put('ice');
      b.steer(p, 0, 0, 33);
      for (let i = 0; i < 90; i++) b.steer(p, 200, 0, 33);
      const fast = b.slide.x > 250;
      b.steer(p, 0, 0, 33);
      const slides = b.slide.x > 200;
      put('mud');
      const slow = Math.round(b.steer(p, 200, 0, 33).x);
      p.invincibleUntil = 0;
      const hp = p.hp;
      b.timer = 1e9;
      for (let t = 0; t < 900; t += 33) { s.gameTimeMs += 33; b.update(33, p, 10); }
      const tolerated = p.hp === hp;
      for (let t = 0; t < 300; t += 33) { s.gameTimeMs += 33; b.update(33, p, 10); }
      const out = { fast, slides, slow, tolerated, burned: p.hp < hp, enemy: foes[0].slowPct };
      b.spots = [];
      return { ...out, free: b.steer(p, 200, 0, 33).x };
    });
    assert.deepEqual(out, { fast: true, slides: true, slow: 110, tolerated: true, burned: true, enemy: 0.45, free: 200 });
  },

  async 'Tela cheia: magia embaixo da horda, tiro inimigo por cima e nada se acumula'(page) {
    const out = await page.evaluate(async () => {
      const { LAYER } = await import('/src/config/layers.js');
      const s = window.__HABEY_SCENE__;
      const { combatSystem: cs, areaFx: fx, floatingTextSystem: ft, player: p } = s;
      const full = cs.getVfxAlpha(1);
      const objects = s.children.list.length;
      for (let i = 0; i < 200; i++) cs.triggerAoEExplosion(p.sprite.x + i * 40, p.sprite.y, 90, 1, 'fire', { silent: true });
      for (let i = 0; i < 50; i++) cs.spawnDamageNumber(500, 500, 10);
      for (let i = 0; i < 20; i++) cs.spawnFloatingText(i * 90, 0, 'Erupção de Magma!', '#f00');
      const born = s.children.list.length - objects;
      const amount = ft.active.find((r) => r.x === 500).amount;
      for (let i = 0; i < 60; i++) fx.update(16);
      for (let i = 0; i < 60; i++) fx.ring(i * 200, 0, 90, 0xffffff, 9000);
      for (let i = 0; i < 200; i++) fx.update(16);
      const crowded = cs.getVfxAlpha(1);
      cs.spawnEnemyProjectile(0, 0, 100, 0, 1, 1, 0x00ff00);
      const shot = cs.enemyProjectiles.at(-1).sprite;
      return {
        born, amount, labels: ft.labels.length, dims: crowded < full * 0.7,
        order: [LAYER.blast < 10, LAYER.playerShot < 10, shot.depth > 25, !shot.isTinted]
      };
    });
    assert.deepEqual(out, { born: 0, amount: 500, labels: 1, dims: true, order: [true, true, true, true] });
  },

  async 'Exclusivas: as 20 armas ferem, limpam o que criam e pertencem a um mago só'(page) {
    const list = await page.evaluate(async () => {
      const { HERO_ACTIVES, HERO_PASSIVES } = await import('/src/config/heroSkills.js');
      const { CHARACTERS_DATA } = await import('/src/config/charactersData.js');
      const count = (l, id) => l.filter((s) => s.heroId === id).length;
      return { ids: HERO_ACTIVES.map((s) => s.id), per: CHARACTERS_DATA.map((c) => [count(HERO_ACTIVES, c.id), count(HERO_PASSIVES, c.id)].join()) };
    });
    assert.deepEqual(list.per, Array(10).fill('2,1'));
    const ring = Array.from({ length: 24 }, (_, i) => ({ d: 50 + (i % 6) * 32, a: i * 2.4 }));
    for (const id of list.ids) {
      for (const level of [1, 5]) {
        const out = await withHeroSkill(page, id, level, ring, ({ s, p, slot, hero, tick }) => {
          if (slot.id === 'temporal_echo') p.addOrUpgradeActiveSkill('temporal_needle', 1);
          tick(3500);
          const dealt = slot.totalDamage;
          p.activeSkills.clear();
          tick(12000);
          return { dealt, left: hero.actors.length, zone: s.children.list.filter((o) => o.texture?.key.startsWith('hero_')).length };
        });
        assert(out.dealt > 0, `${id} nível ${level} não feriu ninguém`);
        assert.deepEqual([out.left, out.zone], [0, 0], `${id} nível ${level} deixou restos na tela`);
      }
    }
  },

  async 'Exclusivas: maldição respeita o Rebobinar, bolhas não invertem tiros e o basalto cansa'(page) {
    const out = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const { player: p, combatSystem: c } = s;
      const h = c.heroSkills;
      s.spawnSystem.killAllEnemiesOnScreen(false);
      p.addOrUpgradePassiveSkill('basalt_skin', 1);
      p.moveVel = { x: 0, y: 0 };
      for (let i = 0; i < 600; i++) h.updatePassives(s.gameTimeMs, 100);
      const still = h.stillMs;

      // duas bolhas sobre o mesmo tiro: ele segue adiante, só que devagar
      const { x, y } = p.sprite;
      c.spawnEnemyProjectile(x + 60, y, x + 400, y, 200, 1);
      const shot = c.enemyProjectiles.at(-1);
      const cast = { slot: null, element: 'arcane', x, y, tx: x + 100, ty: y, area: 1, time: 1, damage: 0, top: false };
      h.still_zone(cast);
      h.still_zone(cast);
      const from = shot.x;
      for (let i = 0; i < 10; i++) c.update((s.gameTimeMs += 16), 16, p);
      const moved = shot.x - from;

      p.addOrUpgradePassiveSkill('rewind', 1);
      s.spawnSystem.spawnFinalBossNow();
      const boss = s.spawnSystem.enemies.find((e) => e.isFinalBoss);
      return { still, slow: moved > 0 && moved < 12, meters: h.meters.map((m) => m.label), hasBoss: Boolean(boss), hp: (() => {
        boss.suddenDeathRemainingSec = 0;
        boss.bloodCurseTickAccum = 0;
        p.hp = 1;
        p.isGodMode = false;
        boss.update((s.gameTimeMs += 1000), 1000, p);
        return !p.isDead && p.hp > 1;
      })() };
    });
    assert.deepEqual(out, { still: 2000, slow: true, meters: ['Rebobinar'], hasBoss: true, hp: true });
  },

  async 'Exclusivas: horda que morre em cadeia não derruba o jogo'(page) {
    const ids = await page.evaluate(async () => (await import('/src/config/heroSkills.js')).HERO_ACTIVES.map((s) => s.id));
    const crowd = Array.from({ length: 60 }, (_, i) => ({ d: 40 + (i % 12) * 18, a: i * 2.4 }));
    for (const id of ids) {
      const left = await withHeroSkill(page, id, 5, crowd, ({ s, p, foes, tick }) => {
        p.addOrUpgradePassiveSkill('shatter', 5);
        p.addOrUpgradePassiveSkill('transmutation', 5);
        // metade em chamas e metade gelada: explosões do Ignis e lascas da Crya se misturam
        p.characterData = { ...p.characterData, id: 'ignis' };
        foes.forEach((e, i) => {
          e.hp = 1;
          e.maxHp = 400;
          e.activeElement = i % 2 ? 'fire' : 'ice';
          e.elementExpiresAt = Infinity;
        });
        s.gemManager.spawnGem = () => {};
        tick(6000);
        return foes.filter((e) => !e.isDead).length;
      });
      assert(left < 60, `${id} não derrubou ninguém`);
    }
  },

  async 'Exclusivas: passivas defendem, fortalecem e desfazem a morte'(page) {
    const near = [{ d: 60 }];
    const armor = await withHeroSkill(page, 'basalt_skin', 5, [], ({ p, tick }) => {
      const before = p.armor;
      tick(2600);
      return p.armor - before;
    });
    assert(armor > 0.3, `parado, a pele de basalto dá armadura (${armor})`);
    const pact = await withHeroSkill(page, 'dark_pact', 5, [], ({ p, tick }) => {
      const base = p.damageMult;
      tick(400);
      return [p.damageMult / base, p.maxHp / p.characterData.stats.hp, p.hp <= p.maxHp];
    });
    assert(pact[0] > 1.3 && pact[1] < 0.8 && pact[2], `pacto troca vida por dano (${pact})`);
    const oath = await withHeroSkill(page, 'oath', 5, [], ({ s, p }) => {
      p.hp = p.maxHp;
      p.heal(30);
      const shield = p.oathShield;
      p.invincibleUntil = 0;
      p.takeDamage(20, s.gameTimeMs);
      return [shield, p.oathShield, p.hp === p.maxHp];
    });
    assert.deepEqual(oath, [30, 10, true]);
    const surge = await withHeroSkill(page, 'overcharge', 5, [], ({ p, hero, tick }) => {
      p.moveVel = { x: 190, y: 0 };
      tick(4700);
      return hero.attackSpeed;
    });
    assert.equal(surge, 2);
    const rewind = await withHeroSkill(page, 'rewind', 1, near, ({ s, p, tick }) => {
      p.hp = p.maxHp;
      tick(1000);
      const die = () => {
        p.invincibleUntil = 0;
        p.takeDamage(99999, s.gameTimeMs);
        return p.isDead;
      };
      s.handleGameOver = () => {};
      return [die(), p.hp > 0, die()];
    });
    assert.deepEqual(rewind, [false, true, true], 'volta no tempo uma vez; a segunda morte vale');
  },

  async 'Cartas: toda escolha traz algo do mago e nunca a exclusiva de outro'(page) {
    const out = await page.evaluate(async () => {
      const { getCharacterById, CHARACTERS_DATA } = await import('/src/config/charactersData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      const p = s.player;
      const bad = [];
      let own = 0;
      for (const { id } of CHARACTERS_DATA) {
        p.characterData = getCharacterById(id);
        p.activeSkills.clear();
        p.addOrUpgradeActiveSkill(p.characterData.starterSkillId, 1);
        for (let n = 0; n < 30; n++) {
          s.levelUpsDone = n;
          s.uiManager.generateAndRenderLevelUpCards();
          const cards = s.uiManager.currentChoices;
          if (!cards.some((c) => c.data.heroId === id || c.data.element === p.characterData.element)) bad.push(`${id}:${n} sem carta dele`);
          if (cards.some((c) => c.data.heroId && c.data.heroId !== id)) bad.push(`${id}:${n} com carta alheia`);
          own += cards.some((c) => c.data.heroId === id);
        }
      }
      return { bad, own, marked: document.querySelectorAll('.lvl-card.is-hero .owner').length === document.querySelectorAll('.lvl-card.is-hero').length };
    });
    assert.deepEqual(out.bad, []);
    assert(out.own > 90, `exclusivas aparecem pouco: ${out.own} de 300`);
    assert(out.marked, 'a exclusiva mostra o retrato do dono');
  },

  async 'História: o chefe fala, o mago responde, e a Tríade muda o discurso a cada forma'(page) {
    await startDaily(page);
    assert(await greet(page), 'a fala de abertura não apareceu');
    const out = await page.evaluate(async () => {
      const { BOSS_LINES, MAGE_LINES } = await import('/src/config/storyData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const said = () => document.querySelector('#speech p').textContent;
      const lines = MAGE_LINES[s.player.characterData.id];
      const daily = said() === lines.dailyOpening;
      s.spawnSystem.killAllEnemiesOnScreen(false);
      s.spawnSystem.spawnMainBossNow('boss_kryos_eternal_winter');
      s.story.update(16, s.player);
      const intro = said() === BOSS_LINES.boss_kryos_eternal_winter.intro;
      s.story.update(5000, s.player);
      const reply = said() === lines.bosses.boss_kryos_eternal_winter;
      s.spawnSystem.onEnemyKilled(s.spawnSystem.getActiveBoss());
      const defeat = said() === BOSS_LINES.boss_kryos_eternal_winter.defeat;
      s.spawnSystem.spawnFinalBossNow();
      s.story.update(16, s.player);
      s.story.update(5000, s.player);
      const triad = said() === lines.bosses.boss_final_triad;
      s.spawnSystem.getActiveBoss().assumeForm(1);
      s.story.update(16, s.player);
      const phase2 = said() === BOSS_LINES.boss_final_triad.phase2;
      const all = Object.values(MAGE_LINES).every((l) => l.dailyOpening && Object.keys(l.bosses).length === 4);
      return { daily, intro, reply, defeat, triad, phase2, all };
    });
    assert.deepEqual(out, { daily: true, intro: true, reply: true, defeat: true, triad: true, phase2: true, all: true });
  },

  async 'História: o mago comenta cada bioma novo, depois de terminar a fala anterior'(page) {
    assert(await greet(page), 'a fala de abertura não apareceu');
    const out = await page.evaluate(async () => {
      const { BIOME_ENTER_LINES, MAGE_LINES } = await import('/src/config/storyData.js');
      const { BIOMES } = await import('/src/config/biomesData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      s.spawnSystem.killAllEnemiesOnScreen(false);
      const said = () => document.querySelector('#speech p').textContent;
      const id = s.player.characterData.id;
      s.biomes.enter(BIOMES.findIndex((b) => b.id === 'crystal'));
      s.story.update(16, s.player);
      const waits = said() === MAGE_LINES[id].opening;
      s.story.update(5000, s.player);
      const crystal = said() === BIOME_ENTER_LINES[id].crystal;
      const all = Object.keys(MAGE_LINES).every((m) => BIOMES.slice(1).every((b) => BIOME_ENTER_LINES[m]?.[b.id]));
      return { waits, crystal, all };
    });
    assert.deepEqual(out, { waits: true, crystal: true, all: true });
  },

  async 'História: evolução e primeiro pet rendem um comentário por partida'(page) {
    assert(await greet(page), 'a fala de abertura não apareceu');
    const out = await page.evaluate(async () => {
      const { MAGE_LINES, MILESTONE_LINES } = await import('/src/config/storyData.js');
      const { DUAL_FUSIONS, SYNERGY_EVOLUTIONS } = await import('/src/config/skillsData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      s.spawnSystem.killAllEnemiesOnScreen(false);
      const said = () => document.querySelector('#speech p').textContent;
      const mine = MILESTONE_LINES[s.player.characterData.id];
      s.player.applyEvolutionOrFusion(SYNERGY_EVOLUTIONS[0]);
      s.player.applyEvolutionOrFusion(DUAL_FUSIONS[0]);
      s.story.remark('petRescue');
      s.story.update(5000, s.player);
      const evolution = said() === mine.evolution;
      s.story.update(5000, s.player);
      const pet = said() === mine.petRescue;
      s.story.remark('petRescue');
      return { evolution, pet, left: s.story.queue.length, all: Object.keys(MAGE_LINES).every((m) => MILESTONE_LINES[m]?.evolution && MILESTONE_LINES[m].petRescue) };
    });
    assert.deepEqual(out, { evolution: true, pet: true, left: 0, all: true });
  },

  async 'História: comenta a primeira horda e a última página de um bioma'(page) {
    assert(await greet(page), 'a fala de abertura não apareceu');
    const out = await page.evaluate(async () => {
      const { BIOME_FRAGMENTS, HORDE_AND_LORE_LINES, MAGE_LINES } = await import('/src/config/storyData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      s.spawnSystem.killAllEnemiesOnScreen(false);
      const said = () => document.querySelector('#speech p').textContent;
      const mine = HORDE_AND_LORE_LINES[s.player.characterData.id];
      for (let i = 0; i < 2; i++) s.events.emit('horde:warning', { angle: null, leadMs: 1000 });
      s.story.update(5000, s.player);
      const horde = said() === mine.horde && !s.story.queue.length;
      let early = 0;
      const total = BIOME_FRAGMENTS[s.biomes.current.id].length;
      for (let i = 1; i <= total; i++) {
        s.story.dropPage(s.player);
        s.player.sprite.setPosition(s.story.page.x, s.story.page.y);
        s.story.updatePage(s.player);
        if (i < total) early += s.story.queue.length;
      }
      const reading = said() === BIOME_FRAGMENTS[s.biomes.current.id][total - 1];
      s.story.update(7000, s.player);
      const lore = said() === mine.biomeLoreComplete;
      const all = Object.keys(MAGE_LINES).every((m) => HORDE_AND_LORE_LINES[m]?.horde && HORDE_AND_LORE_LINES[m].biomeLoreComplete);
      return { horde, early, reading, lore, all };
    });
    assert.deepEqual(out, { horde: true, early: 0, reading: true, lore: true, all: true });
  },

  async 'História: comenta o primeiro Arconte derrotado e a matilha de seis; pausa tem dois sons'(page) {
    assert(await greet(page), 'a fala de abertura não apareceu');
    const out = await page.evaluate(async () => {
      const { ARCHON_AND_PACK_LINES, BOSS_LINES, MAGE_LINES, MILESTONE_LINES } = await import('/src/config/storyData.js');
      const { soundManager } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const { spawnSystem: q } = s;
      q.killAllEnemiesOnScreen(false);
      const id = s.player.characterData.id;
      const mine = ARCHON_AND_PACK_LINES[id];
      const heard = [];
      const speak = s.uiManager.speak;
      s.uiManager.speak = function (text, who) { heard.push(text); speak.call(this, text, who); };
      for (let i = 0; i < 2; i++) {
        q.spawnMainBossNow('boss_malakor_ash_titan');
        q.onEnemyKilled(q.getActiveBoss());
        for (let k = 0; k < 3; k++) s.story.update(5000, s.player);
      }
      for (let i = 0; i < 40; i++) {
        const cage = q.spawnPetCageNearPlayer();
        q.breakPetCage(q.cages.indexOf(cage));
      }
      for (let k = 0; k < 4; k++) s.story.update(5000, s.player);
      delete s.uiManager.speak;
      const paused = [];
      soundManager.playPauseToggle = (on) => paused.push(on);
      s.uiManager.togglePause(true);
      s.uiManager.togglePause(false);
      const { defeat } = BOSS_LINES.boss_malakor_ash_titan;
      const all = Object.keys(MAGE_LINES).every((m) => ARCHON_AND_PACK_LINES[m]?.archonDown && ARCHON_AND_PACK_LINES[m].fullPack);
      return { ok: JSON.stringify(heard) === JSON.stringify([defeat, mine.archonDown, defeat, MILESTONE_LINES[id].petRescue, mine.fullPack]), heard, paused, all };
    });
    assert(out.ok, out.heard.join(' | '));
    assert.deepEqual([out.paused, out.all], [[true, false], true]);
  },

  async 'História: fala, página perdida guardada e Grimório na frente da pausa'(page) {
    assert(await greet(page), 'a fala de abertura não apareceu');
    const read = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      s.story.dropPage(s.player);
      const { id, x, y, text } = s.story.page;
      s.player.sprite.setPosition(x, y);
      s.story.update(16, s.player);
      const said = document.querySelector('#speech p').textContent === text;
      s.story.dropPage(s.player);
      const next = s.story.page.id;
      s.isPausedByDebug = false;
      s.syncPause();
      return { id, said, next };
    });
    assert(read.said && read.next !== read.id, 'a página lida não volta a aparecer');
    assert((await readSave(page)).grimoireDiscovered.includes(read.id));
    await page.click('#btn-pause-game');
    await page.click('#btn-pause-grimoire');
    await page.locator('#grimoire-content .tab', { hasText: 'História' }).click({ timeout: 5000 });
    assert.equal(await page.locator('.grimoire-section:not([hidden]) .grimoire-item:not(.undiscovered)').count(), 1);
  },

  async 'Cenário: marcos acompanham o mago e a passiva mostra quanto falta'(page) {
    const out = await page.evaluate(async () => {
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const { sprite } = s.player;
      const near = [];
      for (const [x, y] of [[0, 0], [9000, -7000], [-4000, 5000]]) {
        sprite.setPosition(x, y);
        for (let i = 0; i < 6; i++) s.updateGroundPropsAndWeather(16);
        near.push(s.landmarks.every((m) => Math.abs(m.x - x) <= 1500 && Math.abs(m.y - y) <= 1300));
      }
      const [mark] = s.landmarks;
      sprite.setPosition(mark.x, mark.y - 60);
      for (let i = 0; i < 40; i++) s.updateGroundPropsAndWeather(16);
      const seeThrough = mark.alpha < 0.6 && mark.depth > sprite.depth;
      const meter = (id, set) => {
        s.player.characterData = { ...s.player.characterData, id };
        Object.assign(s.player, set);
        s.uiManager.updateHud();
        const el = document.querySelector('.hud-trait');
        return el && [el.querySelector('b').style.width, el.classList.contains('is-full')];
      };
      return {
        near,
        seeThrough,
        petrus: meter('petrus', {}),
        volt: meter('volt', { voltWalkCharge: 100 }),
        solarius: meter('solarius', { cumulativeHpLost: s.player.maxHp * 0.1 })
      };
    });
    assert.deepEqual(out, { near: [true, true, true], seeThrough: true, petrus: null, volt: ['100%', true], solarius: ['50%', false] });
  },

  async 'Pets: seis vagas, repetido sobe de nível e jaula cheia nunca trava'(page) {
    const out = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      const { spawnSystem: q, player: p } = s;
      const rescue = () => {
        const cage = q.spawnPetCageNearPlayer();
        q.breakPetCage(q.cages.indexOf(cage));
      };
      const room = q.getMaxPetsAllowed(p) - (p.characterData.stats.petLimitBonus || 0) - (p.talentBonuses?.petLimitBonus || 0);
      const weak = (rescue(), q.pets[0].getPowerMultiplier());
      for (let i = 0; i < 60; i++) rescue();
      const ids = q.pets.map((x) => x.petData.id);
      return { room, unique: new Set(ids).size === ids.length, pets: ids.length, levels: [...new Set(q.pets.map((x) => x.level))], gain: +(q.pets[0].getPowerMultiplier() / weak).toFixed(2) };
    });
    assert.deepEqual(out, { room: 6, unique: true, pets: 6, levels: [5], gain: 2.4 });
  },

  async 'Baús e jaulas: aparecem sempre e os abandonados são recolhidos'(page) {
    const out = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      const { spawnSystem: q, player: p } = s;
      const run = (sec) => { for (let i = 0; i < sec * 10; i++) q.update(s.gameTimeMs, 100, p, 1); };
      s.isPausedByDebug = true;
      p.isGodMode = true;
      for (const e of [...q.enemies]) e.destroy();
      q.spawnTimer = 1e9;
      run(100);
      const full = [q.chests.length, q.cages.length];
      const first = q.chests[0];
      p.sprite.x += 5000;
      run(16);
      return { full, still: q.chests.length, recycled: !q.chests.includes(first) && !first.sprite.active };
    });
    assert.deepEqual(out, { full: [5, 3], still: 5, recycled: true });
  },

  async 'Horda avisa três segundos antes e o radar mostra o que há por perto'(page) {
    const out = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      const { spawnSystem: q, player: p, uiManager: ui } = s;
      s.isPausedByDebug = true;
      p.isGodMode = true;
      const warnings = [];
      s.events.on('horde:warning', (w) => warnings.push(w));
      const at = (sec) => {
        const before = q.enemies.length;
        q.spawnTimer = 1e9;
        q.update(s.gameTimeMs, 1, p, sec);
        return q.enemies.length - before > 10;
      };
      const banner = document.getElementById('event-banner');
      const early = [at(41), warnings.length];
      const warned = [at(42.1), warnings.length, banner.textContent.startsWith('Horda chegando')];
      at(43);
      const arrived = [at(45), warnings.length];
      at(87.1);
      q.spawnTreasureChestAtRandom(p);
      q.spawnPetCageAtRandom(p);
      ui.updateHud();
      const map = document.getElementById('minimap');
      const ink = map.getContext('2d').getImageData(0, 0, map.width, map.height).data.some((v) => v > 0);
      return { early, warned, arrived, angles: warnings.map((w) => w.angle), blips: ui.minimap.blips === q.chests.length + q.cages.length, ink };
    });
    assert.deepEqual(out, { early: [false, 0], warned: [false, 1, true], arrived: [true, 1], angles: [null, Math.PI], blips: true, ink: true });
  },

  async 'Avisos: um por vez, chefe passa na frente e fila curta'(page) {
    const out = await page.evaluate(() => {
      const ui = window.__HABEY_SCENE__.uiManager;
      const el = document.getElementById('event-banner');
      ui.clearBanners();
      for (const t of ['um', 'dois', 'dois', 'três', 'quatro']) ui.showBanner(t);
      const first = el.textContent;
      const queue = ui.bannerQueue.map((b) => b.text);
      ui.showBanner('chefe', '#fff', { important: true });
      return { first, queue, boss: el.textContent, height: el.getBoundingClientRect().height < 50, low: el.getBoundingClientRect().bottom < innerHeight * 0.35 };
    });
    assert.deepEqual(out, { first: 'um', queue: ['três', 'quatro'], boss: 'chefe', height: true, low: true });
  },

  async 'Efeitos de chefe: música, nome e avisos batem com o golpe real'(page) {
    const out = await page.evaluate(async () => {
      const { default: sound } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      const seen = {};
      for (const [i, id] of ['malakor', 'vorath', 'kryos'].entries()) {
        s.spawnSystem.killAllEnemiesOnScreen(false);
        s.spawnSystem.mainBossIndex = i;
        const boss = s.spawnSystem.spawnMainBossNow();
        s.lightingSystem.bossVfx.update();
        s.events.emit('boss:phase', { bossId: boss.typeData.id, phase: 2 });
        seen[id] = [sound.musicTheme, document.getElementById('event-banner').textContent.toLowerCase().includes(id)];
      }
      const added = (emit) => {
        const before = new Set(s.children.list);
        emit();
        return s.children.list.find((c) => !before.has(c));
      };
      const line = added(() => s.events.emit('boss:telegraph', { shape: 'line', x: 50, y: 60, angle: 0, length: 600, width: 60, durationMs: 900 })).getBounds();
      const wall = added(() => s.events.emit('boss:wall', { x: 0, y: 0, angle: 0, durationMs: 900 }));
      s.spawnSystem.killAllEnemiesOnScreen(false);
      const triad = s.spawnSystem.spawnFinalBossNow();
      s.lightingSystem.bossVfx.update();
      return { ...seen, lineFrom: Math.round(line.left), tallWall: wall.height > wall.width, final: [sound.musicTheme, triad.sprite.texture.key] };
    });
    assert.deepEqual(out, {
      malakor: ['malakor', true], vorath: ['vorath', true], kryos: ['kryos', true],
      lineFrom: 50, tallWall: true, final: ['final', 'boss_triad']
    });
  },

  async 'Quatro Punhos: atordoa comuns, poupa chefes e racha o solo'(page) {
    const out = await withSupreme(page, 'evo_four_fists_cataclysm', [{ d: 100 }, { d: 300 }], ({ s, c, foes, hit }) => {
      foes[1].isBoss = true;
      hit(foes[0]);
      hit(foes[1]);
      return [foes[0].stunnedUntil > s.gameTimeMs, foes[1].stunnedUntil > s.gameTimeMs, c.groundZones.length];
    });
    assert.deepEqual(out, [true, false, 1]);
  },

  async 'Sol Interior: a explosão salta para outros grupos'(page) {
    const lost = await withSupreme(page, 'evo_inner_blazing_sun', [{ d: 50 }, { d: 300 }, { d: 300, a: 2 }], ({ foes, hit, tick, lost }) => {
      hit(foes[0]);
      tick(500);
      return lost();
    });
    assert(lost[1] > 0 && lost[2] > 0, `dano ${lost}`);
  },

  async 'Zero Absoluto: crítico garantido e rosa de cristal'(page) {
    const out = await withSupreme(page, 'evo_absolute_zero_icicle', [{ d: 100 }, { d: 160 }], ({ p, foes, hit, lost }) => {
      const dealt = hit(foes[0]);
      return { crit: dealt === Math.round(100 * p.critDamageMult), rose: lost()[1] > 0 };
    });
    assert.deepEqual(out, { crit: true, rose: true });
  },

  async 'Tempestade de Thor: trovões caem em alvos longe do raio'(page) {
    const lost = await withSupreme(page, 'evo_infinite_thor_storm', [{ d: 450 }], ({ p, c, slot, tick, lost }) => {
      c.supremes.onCast(slot, { x: p.sprite.x, y: p.sprite.y, damage: 100 });
      tick(500);
      return lost();
    });
    assert(lost[0] > 0);
  },

  async 'Floresta Carnívora: enraíza e cura, com limite por segundo'(page) {
    const out = await withSupreme(page, 'evo_carnivorous_forest', [{ d: 100 }], ({ s, p, foes, hit }) => {
      for (let i = 0; i < 50; i++) hit(foes[0]);
      return { hp: p.hp, held: foes[0].stunnedUntil > s.gameTimeMs };
    });
    assert.deepEqual(out, { hp: 515, held: true });
  },

  async 'Ciclone de Lâminas: as lâminas giram em volta do mago'(page) {
    const out = await withSupreme(page, 'evo_blade_cyclone', [], ({ s, p, c, slot, tick }) => {
      c.castSkillFromOrigin(p.sprite.x, p.sprite.y, p, slot, s.gameTimeMs, true);
      p.sprite.x += 400;
      tick(600);
      const d = c.playerProjectiles.map((b) => Math.hypot(b.x - p.sprite.x, b.y - p.sprite.y));
      return { count: d.length, near: d.every((v) => v < 330) };
    });
    assert(out.count >= 5 && out.near, JSON.stringify(out));
  },

  async 'Horizonte de Eventos: suga gemas de XP'(page) {
    const pulled = await withSupreme(page, 'evo_event_horizon', [], ({ s, p, c, slot, tick }) => {
      p.lastMoveDir = { x: 1, y: 0 };
      const gem = s.gemManager.spawnGem(p.sprite.x + 300, p.sprite.y, 5);
      const far = s.gemManager.spawnGem(p.sprite.x - 900, p.sprite.y, 5);
      c.castSkillFromOrigin(p.sprite.x, p.sprite.y, p, slot, s.gameTimeMs, true);
      tick(700);
      return [gem.magnetized, far.magnetized];
    });
    assert.deepEqual(pulled, [true, false]);
  },

  async 'Deus Sol: cura a cada 4 s e gira em dois anéis'(page) {
    const out = await withSupreme(page, 'evo_sun_god_judgment', [], ({ p, c, slot, tick }) => {
      tick(3900);
      const hp = p.hp;
      const radii = c.orbitalSprites.get(slot.id).map((h) => Math.round(Math.hypot(h.x - p.sprite.x, h.y - p.sprite.y)));
      tick(300);
      return { hp, later: p.hp, rings: new Set(radii).size };
    });
    assert.deepEqual(out, { hp: 550, later: 600, rings: 2 });
  },

  async 'Dilúvio Bioquímico: dissolve metade da armadura no primeiro toque'(page) {
    const armor = await withSupreme(page, 'evo_biochemical_deluge', [{ d: 100 }], ({ foes, hit }) => {
      hit(foes[0]);
      return foes[0].armorReduction;
    });
    assert.equal(armor, 0.5);
  },

  async 'Espaço-Tempo: os ecos somam dano triplo'(page) {
    const out = await withSupreme(page, 'evo_spacetime_collapse', [{ d: 100 }], ({ s, foes, hit, tick, lost }) => {
      const dealt = hit(foes[0]);
      const held = foes[0].stunnedUntil > s.gameTimeMs;
      tick(700);
      return { times: lost()[0] / dealt, held };
    });
    assert.deepEqual(out, { times: 3, held: true });
  },

  async 'Apocalipse Dourado: cada abate vale 1 de ouro, até 400'(page) {
    const gold = await withSupreme(page, 'evo_golden_stellar_apocalypse', [], ({ p, c, slot }) => {
      const before = p.goldEarned;
      for (let i = 0; i < 450; i++) c.supremes.onKill(slot, 0, 0);
      return p.goldEarned - before;
    });
    assert.equal(gold, 400);
  },

  async 'Avatar dos Ancestrais: o terremoto alcança a tela toda'(page) {
    const lost = await withSupreme(page, 'evo_ancestors_avatar', [{ d: 600 }, { d: 600, a: 3 }], ({ tick, lost }) => {
      tick(100);
      return lost();
    });
    assert(lost.every((v) => v > 0), `dano ${lost}`);
  },

  async 'Titã Vulcânico: abre uma fenda com três erupções'(page) {
    const xs = await withSupreme(page, 'fusion_volcanic_tectonic_titan', [{ d: 100 }], ({ p, c, foes, hit, tick }) => {
      hit(foes[0]);
      const own = () => c.groundZones.filter((z) => z.slotRef);
      tick(400);
      return own().map((z) => Math.round(z.x - p.sprite.x));
    });
    assert.deepEqual(xs, [100, 220, 340]);
  },

  async 'Nove Ventos: congela, e quem morre estilhaça nos vizinhos'(page) {
    const out = await withSupreme(page, 'fusion_nine_winds_blizzard', [{ d: 200 }, { d: 290 }], ({ s, foes, c, slot }) => {
      const strike = (damage) => c.dealDamageToEnemy(foes[0], damage, { slotRef: slot });
      strike(10);
      const held = foes[0].stunnedUntil > s.gameTimeMs;
      const before = foes[1].hp;
      strike(1e8);
      return { held, dead: foes[0].isDead, shattered: foes[1].hp < before };
    });
    assert.deepEqual(out, { held: true, dead: true, shattered: true });
  },

  async 'Plasma Corrosivo: a nuvem eletrocuta quem está fora dela'(page) {
    const out = await withSupreme(page, 'fusion_corrosive_plasma_cloud', [{ d: 100 }, { d: 300 }], ({ foes, hit, tick, lost }) => {
      hit(foes[0]);
      const armor = foes[0].armorReduction;
      const before = lost()[1];
      tick(600);
      return { armor, shocked: lost()[1] > before };
    });
    assert.deepEqual(out, { armor: 0.4, shocked: true });
  },

  async 'Singularidade Paradoxal: congela e abre raios em cruz'(page) {
    const out = await withSupreme(page, 'fusion_paradox_singularity', [{ d: 0 }, { d: 290, a: 0.5 }, { d: 290, a: 1.28 }], ({ s, c, foes, slot, lost }) => {
      c.dealDamageToEnemy(foes[0], 100, { slotRef: slot });
      const [, onRay, between] = lost();
      return { held: foes[0].stunnedUntil > s.gameTimeMs, onRay: onRay > 0, between: between > 0 };
    });
    assert.deepEqual(out, { held: true, onRay: true, between: false });
  },

  async 'Fúria de Gaia: o totem vivo dispara raízes em volta'(page) {
    const out = await withSupreme(page, 'fusion_primordial_gaia_wrath', [], ({ s, p, c, slot, tick }) => {
      c.castSkillFromOrigin(p.sprite.x, p.sprite.y, p, slot, s.gameTimeMs, true);
      const totem = c.groundZones.find((z) => z.slotRef === slot);
      const before = c.playerProjectiles.length;
      tick(totem.tickInterval * 0.3);
      return c.playerProjectiles.length - before;
    });
    assert.equal(out, 6);
  },

  async 'Firmamento Solar: os martelos chamam meteoros'(page) {
    const meteors = await withSupreme(page, 'fusion_solar_firmament_wrath', [], ({ s, p, c, slot }) => {
      let n = 0;
      c.castMeteorStrike = () => n++;
      c.castSkillFromOrigin(p.sprite.x, p.sprite.y, p, slot, s.gameTimeMs, true);
      delete c.castMeteorStrike;
      return n;
    });
    assert.equal(meteors, 3);
  },

  async 'Relatório: arma mais reações é igual ao dano sofrido'(page) {
    const wrong = await withSupreme(page, 'rock_barrage', [{ d: 100 }, { d: 140 }], ({ c, slot, foes, lost }) => {
      const elements = ['fire', 'ice', 'lightning', 'poison', 'earth', 'wind', 'arcane'];
      const bad = [];
      let reacted = 0;
      for (const a of elements) {
        for (const b of elements) {
          for (const e of foes) Object.assign(e, { hp: 1e7, activeElement: null, armorReduction: 0, vulnerabilityBonus: 0 });
          foes[0].activeElement = a;
          slot.totalDamage = 0;
          c.reactionDamageTotal = 0;
          c.dealDamageToEnemy(foes[0], 200, { element: b, slotRef: slot });
          const suffered = lost()[0] + lost()[1];
          if (c.reactionDamageTotal > 0) reacted++;
          if (suffered !== slot.totalDamage + c.reactionDamageTotal) bad.push(`${a}+${b}: ${suffered} x ${slot.totalDamage + c.reactionDamageTotal}`);
        }
      }
      return { bad, reacted: reacted > 5 };
    });
    assert.deepEqual(wrong, { bad: [], reacted: true });
  },

  async 'Cada chefe tem golpes próprios e um terceiro na fase 2'(page) {
    const kits = {};
    for (const id of ['boss_malakor_ash_titan', 'boss_vorath_void_sovereign', 'boss_kryos_eternal_winter']) {
      kits[id] = await withBoss(page, id, ({ boss, kit, tick }) => {
        const used = { base: new Set(), enraged: new Set() };
        for (const name of kit.attacks.enraged) {
          const run = kit[name];
          kit[name] = function () {
            used[this.enraged ? 'enraged' : 'base'].add(name);
            return run.call(this);
          };
        }
        tick(12000);
        boss.hp = boss.maxHp * 0.4;
        tick(16000);
        boss.destroy();
        return { base: [...used.base], enraged: [...used.enraged] };
      });
      assert.deepEqual([kits[id].base.length, kits[id].enraged.length], [2, 3], id);
    }
    const all = Object.values(kits).flatMap((k) => k.enraged);
    assert.equal(new Set(all).size, 9, 'nenhum golpe pode se repetir entre chefes');
  },

  async 'Malakor: desviar da lança abre a guarda, ser atingido não'(page) {
    const out = await withBoss(page, 'boss_malakor_ash_titan', ({ s, p, boss, kit, tick }) => {
      const normal = boss.getElementMultiplier(null);
      kit.timer = 1e9;
      p.invincibleUntil = 0;
      kit.lance();
      tick(1100);
      const afterHit = { hurt: p.hp < 1e6, open: s.gameTimeMs < boss.exposedUntil };
      kit.lance();
      p.sprite.y += 200;
      tick(1100);
      return { afterHit, open: s.gameTimeMs < boss.exposedUntil, bonus: boss.getElementMultiplier(null) / normal };
    });
    assert.deepEqual(out, { afterHit: { hurt: true, open: false }, open: true, bonus: 1.5 });
  },

  async 'Vorath: a singularidade puxa, solta, e a luz volta se ele cair no eclipse'(page) {
    const out = await withBoss(page, 'boss_vorath_void_sovereign', ({ s, p, boss, kit, tick }) => {
      kit.timer = 1e9;
      const light = s.lightingSystem.darknessAlpha;
      const x = p.sprite.x;
      kit.singularity();
      tick(700);
      const pulled = Math.round(p.sprite.x - x);
      p.sprite.x -= 400;
      tick(1400);
      const open = s.gameTimeMs < boss.exposedUntil;
      kit.eclipse();
      const dark = s.lightingSystem.darknessAlpha > light;
      boss.destroy();
      return { pulled, released: kit.pull === null, open, dark, restored: s.lightingSystem.darknessAlpha === light };
    });
    assert(out.pulled > 40, `puxou só ${out.pulled} px`);
    assert.deepEqual({ ...out, pulled: 0 }, { pulled: 0, released: true, open: true, dark: true, restored: true });
  },

  async 'Kryos: a muralha segura projéteis e a investida contra ela o atordoa'(page) {
    const out = await withBoss(page, 'boss_kryos_eternal_winter', ({ s, boss, kit, tick }) => {
      kit.timer = 1e9;
      kit.wall();
      const w = kit.walls[2];
      s.combatSystem.spawnEnemyProjectile(w.x, w.y, w.x + 10, w.y, 1, 5, 0xffffff);
      const bolt = s.combatSystem.enemyProjectiles.at(-1);
      tick(40);
      const blocked = bolt.elapsed >= 4000;
      kit.charge();
      tick(900);
      // A física está parada: move o chefe como ela faria
      for (let i = 0; i < 40 && kit.charging; i++) {
        boss.sprite.x += (kit.charging.vx * 33) / 1000;
        boss.sprite.y += (kit.charging.vy * 33) / 1000;
        tick(33);
      }
      return { blocked, walls: kit.walls.length, open: s.gameTimeMs < boss.exposedUntil };
    });
    assert.deepEqual(out, { blocked: true, walls: 0, open: true });
  },

  async 'Abertura encurta a luta e vencer um Arconte devolve 40% da vida'(page) {
    const out = await withBoss(page, 'boss_malakor_ash_titan', ({ s, p, boss, kit }) => {
      kit.timer = 1e9;
      boss.affixTimer = 1e9;
      const perSecond = () => {
        boss.damageBudget = 0;
        boss.update(s.gameTimeMs, 1000, p);
        return boss.limitDamage(1e9);
      };
      const closed = perSecond();
      boss.exposedUntil = s.gameTimeMs + 5000;
      const open = perSecond();
      p.hp = p.maxHp * 0.1;
      s.spawnSystem.onEnemyKilled(boss);
      return { ratio: +(open / closed).toFixed(2), hp: +(p.hp / p.maxHp).toFixed(2) };
    });
    assert.deepEqual(out, { ratio: 2.5, hp: 0.5 });
  },

  async 'Chefe derrotado leva seus golpes embora'(page) {
    const left = await withBoss(page, 'boss_malakor_ash_titan', ({ s, p, boss, kit, tick }) => {
      kit.timer = 1e9;
      const before = s.children.length;
      kit.embers();
      tick(1100);
      kit.lance();
      const during = s.children.length;
      kit.destroy();
      s.spawnSystem.enemies.length = 0;
      s.lightingSystem.bossVfx.update();
      return { grew: during > before, left: s.children.length - before, hp: p.hp > 0, alive: !boss.isDead };
    });
    assert.deepEqual(left, { grew: true, left: 0, hp: true, alive: true });
  },

  async 'Mesma seed gera a mesma sequência em dois navegadores'(page) {
    await startDaily(page);
    const other = await page.context().browser().newContext({ viewport: { width: 900, height: 600 } });
    try {
      const page2 = await other.newPage();
      await page2.goto(URL);
      await page2.waitForSelector('#char-grid .char-card');
      await page2.click('#btn-start-game');
      await page2.waitForFunction(() => window.__HABEY_SCENE__?.runSeconds > 0);
      await startDaily(page2);
      const [a, b] = [await drawSequence(page, 0), await drawSequence(page2, 7)];
      assert.deepEqual(a, b);
      assert(new Set(a.mobs.map(String)).size > 20, 'as ondas devem variar ao longo da partida');
    } finally {
      await other.close();
    }
  },

  async 'Desafio do Dia ignora talentos e guarda o recorde do dia'(page) {
    await page.evaluate(async () => {
      const { saveManager } = await import('/src/systems/SaveManager.js');
      for (const id of Object.keys(saveManager.data.talents)) saveManager.data.talents[id] = 3;
      saveManager.save();
    });
    await startDaily(page);
    const run = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      const out = { clones: s.player.clones.length, extra: s.player.extraProjectiles, dateKey: s.runDateKey };
      s.handleGameOver();
      return { ...out, score: s.result.score };
    });
    assert.deepEqual([run.clones, run.extra], [0, 0]);
    assert.equal((await readSave(page)).records.daily[run.dateKey].score, run.score);
    await page.click('#btn-gameover-restart');
    await page.waitForFunction(() => window.__HABEY_SCENE__.isGameOver === false && window.__HABEY_SCENE__.runSeconds > 0, null, { timeout: 15000 });
    assert.equal(await page.evaluate(() => Boolean(window.__HABEY_SCENE__.daily)), true, 'jogar novamente deve repetir o Desafio');
  },

  async 'Som: cada fim de partida toca um som só, e evolução e fusão são diferentes'(page) {
    const out = await page.evaluate(async () => {
      const { soundManager } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      let played = [];
      for (const name of ['playVictoryFanfare', 'playNewRecord', 'playBossSpawn', 'playEvolution']) soundManager[name] = (arg) => played.push(arg === true ? name + ':fusao' : name);
      const end = (victory, isRecord) => {
        played = [];
        s.isVictory = victory;
        s.result = s.buildResult();
        s.uiManager.showGameOverAnalytics();
        s.events.emit('run:ended', { result: { ...s.result, victory }, isRecord, isZoeira: false });
        return played.join();
      };
      const ends = [end(true, true), end(false, true), end(false, false)];
      const { SYNERGY_EVOLUTIONS, DUAL_FUSIONS } = await import('/src/config/skillsData.js');
      played = [];
      s.player.applyEvolutionOrFusion(SYNERGY_EVOLUTIONS[0]);
      s.player.applyEvolutionOrFusion(DUAL_FUSIONS[0]);
      return [...ends, ...played];
    });
    assert.deepEqual(out, ['playVictoryFanfare', 'playNewRecord', 'playBossSpawn', 'playEvolution', 'playEvolution:fusao']);
  },

  async 'Som: Grimório, carta e o aviso único do Eclipse aos 12:00'(page) {
    assert(await greet(page), 'a fala de abertura não apareceu');
    const out = await page.evaluate(async () => {
      const { ECLIPSE_12M_LINES, MAGE_LINES } = await import('/src/config/storyData.js');
      const { soundManager } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const played = [];
      for (const name of ['playGrimoireOpen', 'playEclipseWarning', 'playCardSelect']) soundManager[name] = () => played.push(name);
      s.runSeconds = 719;
      s.story.update(16, s.player);
      const early = played.length;
      s.runSeconds = 720;
      s.story.update(16, s.player);
      s.story.update(16, s.player);
      s.story.update(5000, s.player);
      const spoke = document.querySelector('#speech p').textContent === ECLIPSE_12M_LINES[s.player.characterData.id];
      const all = Object.keys(MAGE_LINES).every((m) => ECLIPSE_12M_LINES[m]);
      s.queueLevelUp();
      s.uiManager.selectLevelUpCard(s.uiManager.currentChoices.find((c) => c.choiceType === 'active' || c.choiceType === 'passive'));
      document.getElementById('btn-pause-grimoire').click();
      return { early, spoke, all, played };
    });
    assert.deepEqual(out, { early: 0, spoke: true, all: true, played: ['playEclipseWarning', 'playCardSelect', 'playGrimoireOpen'] });
  },

  async 'Som: baú, troca de cartas e Rebobinar pronto de novo'(page) {
    const out = await page.evaluate(async () => {
      const { soundManager } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const { player: p } = s;
      const h = s.combatSystem.heroSkills;
      const played = [];
      for (const name of ['playChestOpen', 'playReroll', 'playPassiveReady']) soundManager[name] = () => played.push(name);
      s.spawnSystem.createTreasureChest(p.sprite.x + 200, p.sprite.y);
      s.spawnSystem.breakTreasureChest(s.spawnSystem.chests.length - 1);
      p.rerollsRemaining = 1;
      s.queueLevelUp();
      s.uiManager.handleReroll();
      s.uiManager.handleReroll();
      p.addOrUpgradePassiveSkill('rewind', 1);
      h.tryRewind(s.gameTimeMs);
      h.updatePassives(s.gameTimeMs, 16);
      const waiting = played.length;
      s.gameTimeMs = h.nextRewindAt;
      h.updatePassives(s.gameTimeMs, 16);
      h.updatePassives(s.gameTimeMs, 16);
      return { waiting, played };
    });
    assert.deepEqual(out, { waiting: 2, played: ['playChestOpen', 'playReroll', 'playPassiveReady'] });
  },

  async 'Som: Arconte derrotado e troca de forma da Tríade têm som próprio'(page) {
    const out = await page.evaluate(async () => {
      const { soundManager } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const played = [];
      for (const name of ['playBossDefeated', 'playTriadFormShift', 'playBossPhaseShift']) soundManager[name] = () => played.push(name);
      s.spawnSystem.killAllEnemiesOnScreen(false);
      s.spawnSystem.spawnMainBossNow('boss_malakor_ash_titan');
      const boss = s.spawnSystem.enemies.find((e) => e.isBoss);
      s.events.emit('boss:phase', { bossId: boss.typeData.id, phase: 2 });
      s.spawnSystem.onEnemyKilled(boss);
      s.events.emit('boss:phase', { bossId: 'boss_final_triad', phase: 2, formId: 'boss_malakor_ash_titan' });
      return played;
    });
    assert.deepEqual(out, ['playBossPhaseShift', 'playBossDefeated', 'playTriadFormShift']);
  },

  async 'Chefe final passa por três formas e derrotá-lo vence a partida'(page) {
    await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.player.isGodMode = true;
      window.__phases = [];
      s.events.on('boss:phase', (e) => window.__phases.push(e.phase));
      s.runSeconds = 840;
    });
    await page.waitForFunction(() => window.__HABEY_SCENE__.spawnSystem.enemies.some((e) => e.isFinalBoss), null, { timeout: 15000 });
    const boss = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      const b = s.spawnSystem.enemies.find((e) => e.isFinalBoss);
      s.combatSystem.dealDamageToEnemy(b, 1e9, {});
      return { alive: !b.isDead, left: b.hp / b.maxHp };
    });
    assert(boss.alive && boss.left > 0.9, 'um golpe enorme não pode encerrar a luta');
    for (const [left, phase] of [[0.5, 2], [0.2, 3]]) {
      await page.evaluate((x) => {
        const b = window.__HABEY_SCENE__.spawnSystem.enemies.find((e) => e.isFinalBoss);
        b.hp = b.maxHp * x;
      }, left);
      await page.waitForFunction((n) => window.__phases.includes(n), phase, { timeout: 15000 });
    }
    await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.spawnSystem.onEnemyKilled(s.spawnSystem.enemies.find((e) => e.isFinalBoss));
    });
    assert.equal(await isHidden(page, 'gameover-modal'), false);
    assert.match(await page.textContent('#gameover-modal-title'), /Vitória/);
    const [best] = (await readSave(page)).records.normal.petrus;
    assert.deepEqual([best.victory, best.bosses >= 1], [true, true]);
    assert.match(await page.locator('#gameover-epilogue:visible').textContent(), /14:01/);
    const epilogue = await page.evaluate(async () => {
      const { EPILOGUE_LINES } = await import('/src/config/storyData.js');
      const { default: save } = await import('/src/systems/SaveManager.js');
      const { uiManager } = window.__HABEY_SCENE__;
      const read = () => {
        uiManager.renderGrimoire();
        const text = document.getElementById('grimoire-content').textContent;
        return Object.values(EPILOGUE_LINES).filter((line) => text.includes(line)).length;
      };
      const won = read();
      save.data.grimoireDiscovered = save.data.grimoireDiscovered.filter((id) => id !== 'epilogue');
      return [won, read()];
    });
    assert.deepEqual(epilogue, [4, 0], 'o epílogo só aparece no Grimório depois da vitória');
  },

  async 'Som: Super Gema e ouro de Titã têm som próprio, sem repetir o da gema comum'(page) {
    const out = await page.evaluate(async () => {
      const { soundManager } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const tones = [];
      soundManager.playTone = (t) => tones.push(t.freq);
      soundManager.playGemPickup(false);
      const common = tones.splice(0).length;
      soundManager.playGemPickup(true);
      const superGem = tones.splice(0).length;
      const played = [];
      soundManager.playGoldBurst = () => played.push('ouro');
      s.spawnSystem.spawnMainBossNow('boss_malakor_ash_titan');
      s.spawnSystem.onEnemyKilled(Object.assign(s.spawnSystem.getActiveBoss(), { isMilestoneBoss: true }));
      return { common, superGem, played };
    });
    assert.deepEqual(out, { common: 1, superGem: 4, played: ['ouro'] });
  },

  async 'Código de resultado volta igual e recusa erro de digitação'(page) {
    const out = await page.evaluate(async () => {
      const m = await import('/src/systems/RunResult.js');
      const base = { mode: 'daily', dateKey: '20261225', characterId: 'nyx', victory: true, clockSec: 840, timeSec: 1102, level: 187, kills: 15230, bosses: 21 };
      const result = { ...base, score: m.computeScore(base) };
      const code = m.encodeResult(result);
      const typos = [...code].filter((c, i) => c !== '-' && m.decodeResult(code.slice(0, i) + (c === '7' ? '8' : '7') + code.slice(i + 1)));
      return { result, back: m.decodeResult(`olha isso:\n${m.buildShareText(result).toLowerCase()}`), typos: typos.length, junk: m.decodeResult('oi') };
    });
    assert.deepEqual(out.back, out.result);
    assert.equal(out.typos, 0, 'toda troca de um caractere deve ser recusada');
    assert.equal(out.junk, null);
  },

  async 'Recorde guarda os cinco melhores e sobrevive a dados estragados'(page) {
    await page.evaluate(async (key) => {
      const { saveManager } = await import('/src/systems/SaveManager.js');
      const run = (kills) => ({ mode: 'normal', dateKey: '20261225', characterId: 'petrus', victory: false, clockSec: 60, timeSec: 60, level: 5, kills, bosses: 0, score: 0 });
      for (const kills of [10, 70, 30, 60, 20, 50, 40]) saveManager.recordResult(run(kills));
      const save = JSON.parse(localStorage.getItem(key));
      save.records.normal.petrus.push({ kills: 'muitos' }, null);
      save.records.normal.fantasma = [run(9)];
      save.records.daily = { abc: 1 };
      localStorage.setItem(key, JSON.stringify(save));
    }, SAVE_KEY);
    await page.reload();
    await page.waitForSelector('#char-grid .char-card');
    const { records } = await readSave(page);
    assert.deepEqual(records.normal.petrus.map((r) => r.kills), [70, 60, 50, 40, 30]);
    assert.deepEqual([Object.keys(records.normal), records.daily], [['petrus'], {}]);
  },

  async 'Espaço apertado na luta não escolhe carta, e os números escolhem'(page) {
    await page.keyboard.down('Space');
    await page.evaluate(() => window.__HABEY_SCENE__.queueLevelUp());
    await sleep(120); // o foco já está na primeira carta
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    assert.equal(await isHidden(page, 'levelup-modal'), false, 'a barra de espaço não pode escolher sem ler');
    const wanted = await page.evaluate(() => window.__HABEY_SCENE__.uiManager.currentChoices[1].id);
    await page.keyboard.press('2');
    assert.equal(await isHidden(page, 'levelup-modal'), true, 'a tecla 2 deve escolher a segunda carta');
    const got = await page.evaluate((id) => {
      const p = window.__HABEY_SCENE__.player;
      return p.activeSkills.has(id) || p.passiveSkills.has(id);
    }, wanted);
    assert(got, 'o poder da segunda carta deve ser aprendido');
    await assertRuns(page, 'a partida deve continuar');
  },

  async 'Setas percorrem o elenco e mago bloqueado só é comprado no botão'(page) {
    await page.click('#btn-pause-game');
    await page.click('#btn-pause-select-char');
    await page.focus('.char-card[data-char-id="petrus"]');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    // a cena do menu termina de abrir depois do clique e desenha o elenco outra vez
    await page.evaluate(() => window.__HABEY_GAME__.scene.getScene('GameScene').uiManager.renderMainMenu());
    const look = () => page.evaluate(async () => {
      const { default: save } = await import('/src/systems/SaveManager.js');
      const visible = (id) => !document.getElementById(id).classList.contains('hidden');
      return [document.querySelector('#hero-text h2').textContent.split(',')[0], save.getSelectedCharacterId(), save.getGold(), visible('btn-start-game')];
    });
    assert.deepEqual(await look(), ['Ignis', 'petrus', 250, false], 'olhar um mago bloqueado não pode gastar ouro');
    assert.equal(await page.isDisabled('#btn-unlock-char'), true, 'com 250 de ouro não dá para liberar o Ignis');
    await page.evaluate(async () => {
      const { default: save } = await import('/src/systems/SaveManager.js');
      save.data.gold = 1000;
      window.__HABEY_GAME__.scene.getScene('GameScene').uiManager.refreshCharacterSelection();
    });
    await page.click('#btn-unlock-char');
    assert.deepEqual(await look(), ['Ignis', 'ignis', 700, true]);
  },

  async 'Controle move o mago, esquiva, pausa e navega na pausa'(page) {
    await page.evaluate(() => {
      window.pad = { axes: [1, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
      Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] });
      window.dispatchEvent(new Event('gamepadconnected'));
    });
    const x = await page.evaluate(() => window.__HABEY_SCENE__.player.sprite.x);
    await page.waitForFunction((from) => window.__HABEY_SCENE__.player.sprite.x > from + 40, x, { timeout: 15000 });
    const tap = async (i) => {
      for (const on of [true, false]) {
        await page.evaluate(([n, v]) => { window.pad.buttons[n].pressed = v; }, [i, on]);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      }
    };
    const charges = await page.evaluate(() => window.__HABEY_SCENE__.player.dashCharges);
    await tap(0);
    assert.equal(await page.evaluate(() => window.__HABEY_SCENE__.player.dashCharges), charges - 1, 'A deve esquivar');
    await page.evaluate(() => { window.pad.axes = [0, 0]; });
    await tap(9);
    assert.equal(await isHidden(page, 'pause-modal'), false, 'Start deve pausar');
    await page.waitForFunction(() => document.activeElement.id === 'btn-pause-resume');
    await tap(13);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'btn-pause-shop', 'para baixo vai ao próximo botão');
    await tap(1);
    assert.equal(await isHidden(page, 'pause-modal'), true, 'B deve voltar ao jogo');
  },

  async 'Cada bioma troca a música, e o tema do chefe tem prioridade'(page) {
    const r = await page.evaluate(async () => {
      const { default: sound } = await import('/src/systems/SoundManager.js');
      const s = window.__HABEY_SCENE__;
      const start = sound.biomeTheme;
      s.events.emit('biome:change', { biomeId: 'swamp', index: 2 });
      const swamp = [sound.biomeTheme, sound.musicTheme];
      s.events.emit('boss:final', { bossId: 'boss_final_triad' });
      return { start, swamp, final: sound.musicTheme };
    });
    assert.deepEqual(r, { start: 'aethelgard', swamp: ['swamp', 'normal'], final: 'final' });
  },

  async 'Trocar de janela pausa a partida'(page) {
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await isHidden(page, 'pause-modal'), false);
    assert.equal(await advancesBy(page, 300), 0, 'o relógio deve parar');
  },

  async 'Inimigos caídos são reaproveitados e a colisão acompanha o desenho'(page) {
    const r = await page.evaluate(async () => {
      const s = window.__HABEY_SCENE__;
      const sp = s.spawnSystem;
      s.isPausedByDebug = true;
      const p = s.player.sprite;
      const type = sp.spawnRandomMobAroundPlayer(s.player, 3, 0).typeData;
      const fallen = [];
      for (let i = 0; i < 90; i++) {
        const e = sp.spawnEnemyAt(p.x + 200, p.y, type);
        if (i === 0) {
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          fallen.push([e.sprite.body.sourceWidth, e.sprite.body.offset.x + 14 - e.sprite.frame.width / 2]);
        }
        sp.onEnemyKilled(e, s.player);
      }
      const boss = sp.spawnMainBossNow();
      return {
        corpses: s.impactFx.corpses.length,
        visible: s.impactFx.corpses.some((c) => c.visible),
        fallen,
        bossSize: boss.sprite.body.sourceWidth * boss.artScale,
        frame: [p.frame.width, boss.sprite.frame.width]
      };
    });
    assert.equal(r.corpses, 36, 'noventa quedas usam no máximo 36 corpos');
    assert.equal(r.visible, true);
    assert.deepEqual(r.frame, [96, 256], 'a arte nova deve ter carregado');
    assert.equal(r.fallen[0][0], 28);
    assert(Math.abs(r.fallen[0][1]) < 1, 'a colisão deve ficar no centro do desenho');
    assert.equal(r.bossSize, 48);
  },

  async 'Esquiva apertada cedo demais fica guardada por um instante'(page) {
    const r = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const p = s.player;
      const right = { x: 1, y: 0 };
      let now = s.gameTimeMs + 5000;
      const run = (ms) => {
        for (let t = 0; t < ms; t += 10) p.update((now += 10), 10, right);
      };
      p.maxDashCharges = p.dashCharges = 3;
      const first = p.tryDash(now);
      const pose = p.sprite.anims.currentAnim.key;
      run(150);
      const early = p.tryDash(now);
      run(100);
      const chained = [p.isDashing, p.dashCharges];
      run(400);
      const once = p.dashCharges;
      p.dashCharges = 0;
      p.dashRechargeProgress = 0;
      p.tryDash(now);
      run(200);
      p.dashCharges = 1;
      run(100);
      return { first, pose, early, chained, once, expired: p.isDashing };
    });
    assert.equal(r.first, true);
    assert.match(r.pose, /_dash$/, 'a esquiva deve usar a pose própria');
    assert.equal(r.early, false);
    assert.deepEqual(r.chained, [true, 1], 'o comando guardado deve sair ao fim da primeira esquiva');
    assert.equal(r.once, 1, 'o comando guardado vale uma vez só');
    assert.equal(r.expired, false, 'depois de 140 ms o comando perde a validade');
  },

  async 'Horda abre espaço sem chegar antes nem depois ao mago'(page) {
    const r = await page.evaluate(async () => {
      const { spreadCrowd } = await import('/src/systems/Crowd.js');
      const { ENEMY_TYPES } = await import('/src/config/enemiesData.js');
      const s = window.__HABEY_SCENE__;
      s.isPausedByDebug = true;
      s.syncPause();
      const sp = s.spawnSystem;
      for (const e of [...sp.enemies]) e.destroy();
      sp.enemies.length = 0;
      const { x: px, y: py } = s.player.sprite;
      const golem = ENEMY_TYPES.find((e) => e.id === 'stone_golem');
      for (let i = 0; i < 12; i++) sp.spawnEnemyAt(px + 600 + (i % 3), py + (i % 4), golem);
      const foes = sp.enemies;
      const far = () => foes.reduce((sum, e) => sum + Math.hypot(e.sprite.x - px, e.sprite.y - py), 0) / foes.length;
      const gap = () =>
        foes.reduce((sum, a) => sum + Math.min(...foes.filter((b) => b !== a).map((b) => Math.hypot(a.sprite.x - b.sprite.x, a.sprite.y - b.sprite.y))), 0) / foes.length;
      const before = { far: far(), gap: gap() };
      let now = s.gameTimeMs;
      for (let t = 0; t < 3000; t += 20) {
        now += 20;
        spreadCrowd(foes, px, py, 20);
        for (const e of foes) {
          e.update(now, 20, s.player);
          e.sprite.x += e.sprite.body.velocity.x * 0.02;
          e.sprite.y += e.sprite.body.velocity.y * 0.02;
        }
      }
      const walked = before.far - far();
      const after = gap();
      const expected = foes[0].baseSpeed * 3;
      while (foes.length < 220) sp.spawnEnemyAt(px + 300, py, golem);
      const start = performance.now();
      for (let i = 0; i < 100; i++) spreadCrowd(foes, px, py, 16);
      return { before: before.gap, after, walked, expected, cost: (performance.now() - start) / 100 };
    });
    assert(r.before < 3 && r.after > 10, `distância ao vizinho mais próximo foi de ${r.before} para ${r.after}`);
    assert(Math.abs(r.walked / r.expected - 1) < 0.04, `andaram ${r.walked} de ${r.expected}`);
    assert(r.cost < 3, `220 inimigos no mesmo ponto custam ${r.cost} ms`);
  },

  async 'Cada um cai do seu jeito, e o mago cai antes da tela de fim'(page) {
    const r = await page.evaluate(async () => {
      const { SHEETS, frameCount, frameSize } = await import('/src/config/spriteSheets.js');
      const s = window.__HABEY_SCENE__;
      const sheet = (key, spec) => {
        const { width, height } = s.textures.get(key).source[0];
        const anims = Object.entries(spec.anims).map(([n, a]) => [n, s.anims.get(`${key}_${n}`)?.frames.length === a.count]);
        return { width, enough: (width * height) / frameSize(spec) ** 2 >= frameCount(spec), missing: anims.filter(([, ok]) => !ok) };
      };
      const sheets = [
        sheet('char_petrus', SHEETS.mage), sheet('enemy_golem', SHEETS.enemy), sheet('boss_triad', SHEETS.boss), sheet('pet_wolf', SHEETS.pet)
      ];
      const foe = s.spawnSystem.spawnEnemyAt(s.player.sprite.x + 300, s.player.sprite.y);
      s.spawnSystem.onEnemyKilled(foe);
      const corpse = s.impactFx.corpses[0].anims.currentAnim.key;
      const p = s.player;
      p.isGodMode = false;
      p.barrierCharges = p.fairyShieldHp = p.armor = p.invincibleUntil = 0;
      p.takeDamage(1e7);
      return { sheets, corpse, over: s.isGameOver, mage: p.sprite.anims.currentAnim.key };
    });
    for (const { width, enough, missing } of r.sheets) {
      assert(width <= 4096 && enough, 'folha larga demais ou sem quadros');
      assert.deepEqual(missing, [], 'toda animação da folha deve existir no jogo');
    }
    assert.match(r.corpse, /^enemy_\w+_fall$/);
    assert.equal(r.over, true);
    assert.equal(r.mage, 'char_petrus_fall');
    assert.equal(await isHidden(page, 'gameover-modal'), true, 'a tela de fim espera a queda');
    await page.waitForFunction(() => !document.getElementById('gameover-modal').classList.contains('hidden'), null, { timeout: 15000 });
    const last = await page.evaluate(() => {
      const { currentFrame, currentAnim, isPlaying } = window.__HABEY_SCENE__.player.sprite.anims;
      return [currentFrame.index, currentAnim.frames.length, isPlaying];
    });
    assert.deepEqual(last, [5, 5, false], 'o mago termina deitado, no último quadro');
  },

  async 'Câmera olha para onde o mago anda, igual em 30 e 120 quadros por segundo'(page) {
    const look = () =>
      page.evaluate(() => {
        const s = window.__HABEY_SCENE__;
        s.isPausedByDebug = true;
        s.syncPause();
        const { followOffset } = s.cameras.main;
        const after = (ms, step) => {
          followOffset.set(0, 0);
          s.player.moveVel = { x: s.player.moveSpeed, y: 0 };
          for (let t = 0; t < ms; t += step) s.updateCamera(step);
          return followOffset.x;
        };
        return { slow: after(600, 30), fast: after(600, 7.5), full: after(6000, 15) };
      });
    const r = await look();
    assert(Math.abs(r.slow - r.fast) < 0.5, `30 fps: ${r.slow}, 120 fps: ${r.fast}`);
    assert(Math.abs(r.full + 60) < 1, `deslocou ${r.full}`);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('habey:start-run')));
    await page.waitForFunction(() => window.__HABEY_SCENE__.runSeconds > 0 && !window.__HABEY_SCENE__.isPausedByDebug, null, { timeout: 15000 });
    assert.equal(Math.abs((await look()).full), 0, 'com movimento reduzido a câmera não se adianta');
  },

  async 'ESC abre e fecha a pausa'(page) {
    await page.keyboard.press('Escape');
    await sleep(150);
    assert.equal(await isHidden(page, 'pause-modal'), false, 'o primeiro ESC deve abrir a pausa');
    assert.equal(await advancesBy(page, 300), 0, 'o relógio deve parar');
    await page.keyboard.press('Escape');
    await sleep(150);
    assert.equal(await isHidden(page, 'pause-modal'), true, 'o segundo ESC deve fechar a pausa');
    await assertRuns(page, 'a partida deve continuar');
  },

  async 'ESC na loja aberta pela pausa fecha só a loja'(page) {
    await page.click('#btn-pause-game');
    await page.click('#btn-pause-shop');
    await page.keyboard.press('Escape');
    await sleep(150);
    assert.equal(await isHidden(page, 'shop-modal'), true, 'a loja deve fechar');
    assert.equal(await isHidden(page, 'pause-modal'), false, 'a pausa deve continuar aberta');
  },

  async 'ESC no level-up não congela a partida'(page) {
    await page.evaluate(() => window.__HABEY_SCENE__.queueLevelUp());
    await page.keyboard.press('Escape');
    await sleep(150);
    assert.equal(await isHidden(page, 'pause-modal'), true, 'a pausa não deve abrir sobre o level-up');
    await page.locator('#levelup-cards-container .lvl-card').first().click();
    await assertRuns(page, 'a partida deve continuar após a escolha');
  },

  async 'Painel DEV não religa a física de um jogo pausado'(page) {
    await page.click('#btn-pause-game');
    await page.keyboard.press('KeyP');
    await sleep(100);
    assert.equal(await isHidden(page, 'debug-modal'), false, 'P deve abrir o painel');
    await page.keyboard.press('KeyP');
    await sleep(100);
    assert.equal(await isHidden(page, 'debug-modal'), true, 'P deve fechar o painel');
    const paused = await page.evaluate(() => window.__HABEY_SCENE__.physics.world.isPaused);
    assert.equal(paused, true, 'a física deve continuar parada');
    await page.click('#btn-pause-resume');
    await assertRuns(page, 'a partida deve continuar');
  },

  async 'Buffs não expiram durante a pausa'(page) {
    const active = await page.evaluate(async () => {
      const s = window.__HABEY_SCENE__;
      s.spawnSystem.applyChestDropItem({ id: 'fury_chalice', name: 'x', icon: '', color: '#fff' }, 0, 0);
      const clock = () => s.gameTimeMs ?? performance.now();
      const left = s.player.furyBuffUntil - clock();
      s.uiManager.togglePause(true);
      await new Promise((r) => setTimeout(r, 700));
      return { before: left, after: s.player.furyBuffUntil - clock() };
    });
    assert(active.before - active.after < 100, `o buff perdeu ${Math.round(active.before - active.after)} ms na pausa`);
  },

  async 'Golpe de chefe não acerta durante o level-up'(page) {
    const result = await page.evaluate(async () => {
      const s = window.__HABEY_SCENE__;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const boss = s.spawnSystem.spawnMiniBossNow();
      s.queueLevelUp();
      s.player.invincibleUntil = 0;
      const hp = s.player.hp;
      boss.castGroundTelegraph(s.player);
      await wait(1500);
      return { hp, hpAfter: s.player.hp };
    });
    assert.equal(result.hpAfter, result.hp, 'o jogador não pode perder vida com a tela de escolha aberta');
  },

  async 'Titã do nível 10 aparece mesmo pulando do 5 ao 15'(page) {
    await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.player.isGodMode = true;
      s.player.level = 5;
      s.player.gainInstantLevels(10);
      while (s.pendingLevelUps > 0) s.uiManager.selectLevelUpCard(s.uiManager.currentChoices[0]);
    });
    await waitForTitan(page, 10);
    assert.deepEqual(await livingTitans(page), [10]);
  },

  async 'Dois marcos pulados geram um Titã por vez'(page) {
    await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.player.isGodMode = true;
      s.player.level = 25;
    });
    await waitForTitan(page, 10);
    assert.deepEqual(await livingTitans(page), [10]);
    await page.evaluate(() => {
      const { spawnSystem } = window.__HABEY_SCENE__;
      spawnSystem.enemies.filter((e) => e.isBoss || e.isMiniBoss).forEach((e) => spawnSystem.onEnemyKilled(e));
    });
    await waitForTitan(page, 20);
    assert.deepEqual(await livingTitans(page), [20]);
  },

  async 'Lança de Gelo insiste no mesmo alvo em vez de espalhar dano'(page) {
    const same = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.spawnSystem.killAllEnemiesOnScreen(false);
      const { x, y } = s.player.sprite;
      const type = { id: 'alvo', name: 'Alvo', spriteKey: 'enemy_golem', hp: 100, speed: 10, damage: 1, xp: 1 };
      const near = s.spawnSystem.spawnEnemyAt(x + 100, y, type);
      s.spawnSystem.spawnEnemyAt(x + 300, y, type);
      const first = s.combatSystem.findHighestHpEnemy(x, y);
      near.hp -= 30;
      return first === near && s.combatSystem.findHighestHpEnemy(x, y) === near;
    });
    assert.equal(same, true, 'um alvo ferido deve continuar sendo o alvo');
  },

  async 'Redimensionar a janela ajusta piso e iluminação'(page) {
    await page.setViewportSize({ width: 1800, height: 1000 });
    await page.waitForFunction(() => window.__HABEY_SCENE__.lightingSystem.width === 1800, null, { timeout: 15000 }).catch(() => {});
    const size = await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      return { floor: [s.floorTile.width, s.floorTile.height], light: [s.lightingSystem.width, s.lightingSystem.height] };
    });
    assert(size.floor[0] >= 3600 && size.floor[1] >= 2000, `piso pequeno: ${size.floor}`);
    assert.deepEqual(size.light, [1800, 1000]);
  },

  async 'Modo zoeira não grava ouro, magos nem recordes'(page) {
    const before = await readSave(page);
    await page.keyboard.press('KeyP');
    await page.click('#dbg-btn-10-unlock-all');
    const inMemory = await page.evaluate(() => Number(document.getElementById('hud-gold').textContent.replace(/\D/g, '')));
    assert(inMemory >= 10000, 'o ouro da zoeira deve valer na sessão');
    await page.keyboard.press('KeyP');
    await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.runSeconds = 9999;
      s.handleGameOver();
    });
    const after = await readSave(page);
    assert.equal(after.gold, before.gold);
    assert.deepEqual(after.unlockedCharacters, before.unlockedCharacters);
    assert.deepEqual(after.stats, before.stats);
    assert.deepEqual(after.achievements, before.achievements);
    assert.deepEqual(after.records, before.records);
    assert.equal(await page.isVisible('#btn-share-result'), false, 'zoeira não gera código de resultado');
  },

  async 'Voltar ao menu descarta o ouro da zoeira e mantém as preferências'(page) {
    const before = await readSave(page);
    await page.keyboard.press('KeyP');
    await page.click('#dbg-btn-10-unlock-all');
    await page.keyboard.press('KeyP');
    await page.evaluate(async () => {
      const { saveManager } = await import('/src/systems/SaveManager.js');
      saveManager.setVolume(0.3);
      saveManager.setMuted(true);
    });
    await page.click('#btn-pause-game');
    await page.click('#btn-pause-select-char');
    await page.waitForFunction(() => window.__HABEY_GAME__.scene.isActive('MenuScene'), null, { timeout: 15000 });
    const menu = await page.evaluate(() => ({
      gold: Number(document.querySelector('.menu-gold-amount').textContent),
      unlocked: document.querySelectorAll('#char-grid .char-card.unlocked').length
    }));
    assert.deepEqual(menu, { gold: before.gold, unlocked: before.unlockedCharacters.length });
    const after = await readSave(page);
    assert.equal(after.gold, before.gold);
    assert.equal(after.settings.volume, 0.3);
    assert.equal(after.settings.muted, true);
  },

  async 'Partida seguinte à zoeira volta a salvar'(page) {
    const before = await readSave(page);
    await page.keyboard.press('KeyP');
    await page.click('#dbg-btn-1-godmode');
    await page.keyboard.press('KeyP');
    assert.equal(await page.evaluate(() => window.__HABEY_SCENE__.isZoeira), true);
    await page.click('#btn-pause-game');
    await page.click('#btn-pause-restart');
    await page.waitForFunction(() => !window.__HABEY_SCENE__.isZoeira && window.__HABEY_SCENE__.runSeconds > 0, null, { timeout: 15000 });
    await page.evaluate(() => {
      const s = window.__HABEY_SCENE__;
      s.spawnSystem.breakTreasureChest(0);
    });
    assert.equal(await page.evaluate(() => window.__HABEY_SCENE__.isZoeira), false);
    assert((await readSave(page)).gold > before.gold, 'o ouro honesto deve ser gravado');
  }
};

// Uso: npm run qa:regression -- Biomas (só os testes com esse trecho no nome)
const only = process.argv[2]?.toLowerCase();
const selected = Object.entries(tests).filter(([name]) => !only || name.toLowerCase().includes(only));
assert(selected.length > 0, `nenhum teste com "${only}" no nome`);

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
  { stdio: 'ignore' }
);

let browser;
let failures = 0;
try {
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(URL)).ok) break;
    } catch {
      if (i > 150) throw new Error('O servidor de teste não respondeu');
    }
    await sleep(100);
  }
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader']
  });
  await warmUpWebGL(browser);

  // O Windows às vezes fica sem portas livres por um instante; só esse erro de rede merece nova tentativa
  const noPorts = (r) => r.failure()?.errorText === 'net::ERR_NO_BUFFER_SPACE';
  const openMenu = async (page, lost) => {
    for (let left = 3; left; left--) {
      lost.length = 0;
      const blocked = page.waitForEvent('requestfailed', { predicate: noPorts, timeout: 0 }).then(() => false);
      const ready = page.goto(URL).then(() => page.waitForSelector('#char-grid .char-card'));
      blocked.catch(() => {});
      ready.catch(() => {});
      if (await Promise.race([blocked, ready])) return;
      await sleep(3000);
    }
    throw new Error('o Windows ficou sem portas de rede livres');
  };

  const queue = [...selected];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, run] = next;
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      const lost = [];
      page.on('requestfailed', (r) => lost.push(`${r.url().replace(URL, '')} (${r.failure()?.errorText})`));
      try {
        await openMenu(page, lost);
        await page.click('#btn-start-game');
        await page.waitForFunction(() => window.__HABEY_SCENE__?.runSeconds > 0);
        await run(page);
        assert.deepEqual(pageErrors, [], 'erros não tratados na página');
        console.log(`✔ ${name}`);
      } catch (err) {
        failures += 1;
        console.error(`✖ ${name}: ${err.message}${lost.length ? `\narquivos que não carregaram: ${lost.slice(0, 5).join(', ')}` : ''}`);
      } finally {
        await context.close();
      }
    }
  };
  await Promise.all(Array.from({ length: os.cpus().length >= 8 ? 4 : 2 }, worker));
} finally {
  await browser?.close();
  server.kill();
}

console.log(`=== [qa-regression] ${selected.length - failures}/${selected.length} passaram ===`);
process.exit(failures ? 1 : 0);
