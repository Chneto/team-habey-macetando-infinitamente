// Regressões de controle, pausa, chefes, janela, modo zoeira, final da partida e Desafio do Dia.
// Cada teste usa um navegador isolado e todos rodam ao mesmo tempo.
import assert from 'node:assert/strict';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { warmUpWebGL } from './warm_browser.mjs';

const PORT = Number(process.env.QA_REGRESSION_PORT || 5181);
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

const tests = {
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
    assert.match(await page.textContent('#gameover-modal-title'), /VITÓRIA/);
    const [best] = (await readSave(page)).records.normal.petrus;
    assert.deepEqual([best.victory, best.bosses >= 1], [true, true]);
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

  const queue = Object.entries(tests);
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, run] = next;
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      try {
        await page.goto(URL);
        await page.waitForSelector('#char-grid .char-card');
        await page.click('#btn-start-game');
        await page.waitForFunction(() => window.__HABEY_SCENE__?.runSeconds > 0);
        await run(page);
        assert.deepEqual(pageErrors, [], 'erros não tratados na página');
        console.log(`✔ ${name}`);
      } catch (err) {
        failures += 1;
        console.error(`✖ ${name}: ${err.message.split('\n')[0]}`);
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

console.log(`=== [qa-regression] ${Object.keys(tests).length - failures}/${Object.keys(tests).length} passaram ===`);
process.exit(failures ? 1 : 0);
