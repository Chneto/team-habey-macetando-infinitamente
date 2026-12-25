// Mede o dano das 12 evoluções e 6 fusões na mesma arena, com alvos que não morrem.
// Uso: node tools/measure_supremes.mjs   (falha se alguma passar do dobro da mediana do seu grupo)
import os from 'node:os';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { warmUpWebGL } from './warm_browser.mjs';

const PORT = 5187;
const URL = `http://127.0.0.1:${PORT}/`;
const SECONDS = 20;

async function measure({ id, seconds }) {
  const { getSkillById } = await import('/src/config/skillsData.js');
  const game = window.__HABEY_GAME__;
  const s = window.__HABEY_SCENE__;
  game.loop.stop();
  let r = 12345;
  Math.random = () => {
    r = (r + 0x6d2b79f5) | 0;
    let t = Math.imul(r ^ (r >>> 15), 1 | r);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.__clock ??= Date.now();
  Date.now = () => window.__clock;
  const step = () => game.headlessStep((window.__clock += 33), 33);

  // Solarius não tem bônus de reação nem de ataque que favoreça uma suprema
  s.scene.restart({ characterId: 'solarius' });
  do step(); while (s.player?.characterData.id !== 'solarius' || s.isGameOver || s.gameTimeMs > 66);
  s.uiManager.updateHud = () => {};
  const p = s.player;
  const sp = s.spawnSystem;
  p.isGodMode = true;
  p.gainXp = () => {};
  sp.update = function (timeMs, deltaMs) {
    for (const e of this.enemies) e.update(timeMs, deltaMs, p);
  };
  for (const e of [...sp.enemies]) e.destroy();
  sp.enemies.length = 0;

  // 36 alvos em três anéis, andando devagar na direção do mago e voltando ao lugar
  const homes = [];
  for (let i = 0; i < 36; i++) {
    const a = i * 2.399963;
    const d = [90, 190, 310][i % 3];
    const x = p.sprite.x + Math.cos(a) * d;
    const y = p.sprite.y + Math.sin(a) * d;
    sp.spawnEnemyAt(x, y);
    const e = sp.enemies.at(-1);
    e.maxHp = e.hp = 1e12;
    e.typeData = { ...e.typeData, ranged: false, resistances: {}, vulnerabilities: {} };
    homes.push({ e, x, y });
  }

  p.activeSkills.clear();
  const slot = { id, level: 5, data: getSkillById(id), isEvolution: true, cooldownTimer: 100, totalDamage: 0 };
  p.activeSkills.set(id, slot);
  s.combatSystem.reactionDamageTotal = 0;
  for (let t = 0; t < seconds * 1000; t += 33) {
    if (Math.floor(t / 2000) !== Math.floor((t - 33) / 2000)) {
      for (const { e, x, y } of homes) e.sprite?.setPosition(x, y);
    }
    step();
  }
  return {
    id,
    name: slot.data.name,
    group: slot.data.type,
    total: Math.round((slot.totalDamage + s.combatSystem.reactionDamageTotal) / seconds),
    reactions: Math.round(s.combatSystem.reactionDamageTotal / seconds)
  };
}

const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const results = [];
let browser;
try {
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(URL)).ok) break;
    } catch {
      if (i > 150) throw new Error('O servidor não respondeu');
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader']
  });
  await warmUpWebGL(browser);
  const open = async () => {
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', (e) => {
      console.error('ERRO NA PÁGINA:', e.message);
      process.exitCode = 1;
    });
    await page.goto(URL);
    await page.waitForSelector('#char-grid .char-card');
    await page.click('#btn-start-game');
    await page.waitForFunction(() => window.__HABEY_SCENE__?.runSeconds > 0);
    return page;
  };
  const first = await open();
  const queue = await first.evaluate(async () => {
    const m = await import('/src/config/skillsData.js');
    return [...m.SYNERGY_EVOLUTIONS, ...m.DUAL_FUSIONS].map((x) => x.id);
  });
  const work = async (page) => {
    for (let id = queue.shift(); id; id = queue.shift()) results.push(await page.evaluate(measure, { id, seconds: SECONDS }));
  };
  const workers = Math.max(1, Math.min(6, os.cpus().length - 4));
  await Promise.all([work(first), ...Array.from({ length: workers - 1 }, async () => work(await open()))]);
} finally {
  await browser?.close();
  vite.kill();
}

for (const group of ['evolution', 'fusion']) {
  const list = results.filter((x) => x.group === group).sort((a, b) => b.total - a.total);
  const sorted = list.map((x) => x.total).sort((a, b) => a - b);
  const m = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
  console.log(`\n${group === 'evolution' ? 'Evoluções' : 'Fusões'}: mediana de ${Math.round(median)} de dano por segundo`);
  for (const x of list) {
    const ratio = x.total / median;
    if (ratio > 2) process.exitCode = 1;
    console.log(`${x.name.padEnd(44)} ${String(x.total).padStart(7)}  ${ratio.toFixed(2)}x  sendo ${x.reactions} de reações${ratio > 2 ? '  ACIMA DO LIMITE' : ''}`);
  }
}
