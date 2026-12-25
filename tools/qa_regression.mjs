// Regressões de controle, pausa, chefes, janela e modo zoeira.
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

const tests = {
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
