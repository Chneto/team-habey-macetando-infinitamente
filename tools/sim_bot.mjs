// Simulador: um bot joga partidas aceleradas, sem renderizar, para medir a dificuldade.
// Uso: npm run sim -- --runs=4 --mages=petrus,ignis --minutes=6 --seed=1 --min-median=5 --talents=max
// A mesma semente repete a mesma partida. O bot foge, coleta e desvia
// de golpes anunciados com reflexo mediano (300 ms); não planeja rotas nem escolhe cartas.
import os from 'node:os';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { warmUpWebGL } from './warm_browser.mjs';
import { getFreePort } from './free_port.mjs';

const ALL = ['petrus', 'ignis', 'crya', 'volt', 'sylas', 'zephyr', 'nyx', 'solarius', 'alchemius', 'chronos'];
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const mages = args.mages ? args.mages.split(',') : ALL;
const runs = Number(args.runs || 4);
const capSec = Number(args.minutes || 6) * 60;
const seed = Number(args.seed || 1);
const minMedian = Number(args['min-median'] || 0) * 60;
// Deixa núcleos livres para o computador continuar utilizável
const workers = Number(args.workers || Math.max(1, os.cpus().length - 4));
const talents = args.talents === 'max'
  ? { elemental_power: 5, arcane_luck: 5, base_speed: 5, casting_speed: 5, extra_shot: 3, supreme_tamer: 3, ethereal_breath: 3, elemental_cloning: 3 }
  : {};
const PORT = Number(args.port) || (await getFreePort());
const URL = `http://127.0.0.1:${PORT}/`;

function playMatch({ mage, matchSeed, capSec }) {
  const game = window.__HABEY_GAME__;
  const s = window.__HABEY_SCENE__;
  const STEP = 33;
  game.loop.stop();

  // Aleatoriedade e relógio determinísticos (os tweens do Phaser usam Date.now)
  let r = matchSeed >>> 0;
  Math.random = () => {
    r = (r + 0x6d2b79f5) | 0;
    let t = Math.imul(r ^ (r >>> 15), 1 | r);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.__clock ??= Date.now();
  Date.now = () => window.__clock;
  const step = () => {
    window.__clock += STEP;
    game.headlessStep(window.__clock, STEP);
  };

  s.scene.restart({ characterId: mage });
  do step(); while (s.player?.characterData.id !== mage || s.isGameOver || s.gameTimeMs > STEP * 2);
  s.uiManager.updateHud = () => {};
  s.lightingSystem?.destroy();
  s.lightingSystem = null;

  let titanAt = null;
  const duels = new Map(); // chefe com golpes próprios -> { from, to }
  s.__finalAt = null;
  s.events.off('boss:final').on('boss:final', () => (s.__finalAt = Math.round(s.gameTimeMs / 1000)));
  let telegraphs = [];
  s.events.off('boss:telegraph').on('boss:telegraph', (t) => {
    telegraphs.push({ ...t, reactAt: s.gameTimeMs + 300, endsAt: s.gameTimeMs + t.durationMs });
  });
  s.events.off('biome:telegraph').on('biome:telegraph', (t) => {
    telegraphs.push({ ...t, reactAt: s.gameTimeMs + 300, endsAt: s.gameTimeMs + t.durationMs });
  });
  let zones = [];
  s.events.off('biome:zone').on('biome:zone', (z) => zones.push({ ...z, isBiome: true, endsAt: s.gameTimeMs + z.durationMs }));
  s.events.off('boss:zone').on('boss:zone', (z) => zones.push({ ...z, endsAt: s.gameTimeMs + z.durationMs }));
  const hurt = {}; // dano recebido por origem
  const takeDamage = s.player.takeDamage;
  s.player.takeDamage = function (...a) {
    const hp = this.hp;
    const out = takeDamage.apply(this, a);
    if (this.hp < hp) {
      const stack = new Error().stack;
      let source = 'golpe de área';
      if (stack.includes('detonateHazard')) source = 'cristal/gêiser';
      else if (stack.includes('BiomeSystem')) source = 'bioma';
      else if (stack.includes('BossKit')) source = 'golpe próprio de chefe';
      else if (stack.includes('CombatSystem.update')) source = 'projétil';
      else if (stack.includes('SpawnSystem.update')) {
        const touching = s.spawnSystem.enemies.find((e) => e.sprite && e.damage === a[0] && Math.hypot(e.sprite.x - this.sprite.x, e.sprite.y - this.sprite.y) < 38);
        source = `contato ${touching?.isBoss || touching?.isMiniBoss ? 'chefe' : touching?.typeData.id || '?'}`;
      }
      hurt[source] = (hurt[source] || 0) + hp - this.hp;
    }
    return out;
  };

  return new Promise((done) => {
    const chunk = () => {
      for (let i = 0; i < 300; i++) {
        const p = s.player;
        const enemies = s.spawnSystem.enemies;
        if (titanAt === null && enemies.some((e) => e.isMilestoneBoss)) titanAt = Math.round(s.gameTimeMs / 1000);
        for (const e of enemies) if (e.kit && !duels.has(e)) duels.set(e, { from: s.gameTimeMs });
        for (const [e, d] of duels) if (e.isDead) d.to ??= s.gameTimeMs;
        if (s.isGameOver || s.gameTimeMs >= capSec * 1000) {
          return done({
            mage,
            died: s.isGameOver && !s.isVictory,
            won: s.isVictory,
            finalAt: s.__finalAt,
            sec: Math.round(s.gameTimeMs / 1000),
            level: p.level,
            kills: p.kills,
            titanAt,
            boss: enemies.find((e) => e.isFinalBoss) ? 'FINAL' : enemies.find((e) => e.isMilestoneBoss) ? 'Titã' : enemies.find((e) => e.isBoss) ? 'Chefe' : enemies.find((e) => e.isMiniBoss) ? 'Mini' : '-',
            duels: [...duels].map(([e, d]) => ({
              name: e.isMilestoneBoss ? 'Titãs' : e.template.name.split(',')[0],
              beaten: Boolean(d.to),
              sec: ((d.to ?? s.gameTimeMs) - d.from) / 1000
            })),
            hurt
          });
        }
        if (s.isPausedByLevelUp) {
          const ui = s.uiManager;
          const cards = ui.currentChoices;
          ui.selectLevelUpCard(
            cards.find((c) => c.choiceType === 'evolution' || c.choiceType === 'fusion') ||
              cards[Math.floor(Math.random() * cards.length)]
          );
          continue;
        }
        let ax = 0;
        let ay = 0;
        for (const e of enemies) {
          if (!e.sprite) continue;
          const dx = p.sprite.x - e.sprite.x;
          const dy = p.sprite.y - e.sprite.y;
          const d2 = dx * dx + dy * dy || 1;
          if (d2 < 67600) {
            ax += dx / d2;
            ay += dy / d2;
          }
        }
        const gem = s.gemManager.findNearestGem(p.sprite.x, p.sprite.y, 400);
        if (gem) {
          const dx = gem.x - p.sprite.x;
          const dy = gem.y - p.sprite.y;
          const d = Math.hypot(dx, dy) || 1;
          ax += (dx / d) * 0.012;
          ay += (dy / d) * 0.012;
        }
        // Projétil a menos de 130 px vindo na direção do bot: passo para o lado
        for (const b of s.combatSystem.enemyProjectiles) {
          const dx = p.sprite.x - b.x;
          const dy = p.sprite.y - b.y;
          const speed = Math.hypot(b.vx, b.vy) || 1;
          const ahead = (dx * b.vx + dy * b.vy) / speed;
          const side = (dy * b.vx - dx * b.vy) / speed;
          if (ahead < 0 || ahead > 130 || Math.abs(side) > 34) continue;
          const dir = side >= 0 ? 1 : -1;
          ax += ((-b.vy / speed) * dir) * 0.05;
          ay += ((b.vx / speed) * dir) * 0.05;
        }
        // Círculo no chão: sai pelo lado mais curto
        telegraphs = telegraphs.filter((t) => t.endsAt > s.gameTimeMs);
        for (const t of telegraphs) {
          const dx = p.sprite.x - t.x;
          const dy = p.sprite.y - t.y;
          const d = Math.hypot(dx, dy) || 1;
          if (t.shape === 'line') {
            // Faixa no chão: sai de lado
            const along = dx * Math.cos(t.angle) + dy * Math.sin(t.angle);
            const side = dy * Math.cos(t.angle) - dx * Math.sin(t.angle);
            if (s.gameTimeMs < t.reactAt || along < 0 || along > t.length || Math.abs(side) > t.width / 2 + 20) continue;
            const dir = side >= 0 ? 0.08 : -0.08;
            ax -= Math.sin(t.angle) * dir;
            ay += Math.cos(t.angle) * dir;
            continue;
          }
          if (s.gameTimeMs < t.reactAt || d > t.radius + 10) continue;
          ax += (dx / d) * 0.08;
          ay += (dy / d) * 0.08;
        }
        zones = zones.filter((z) => z.endsAt > s.gameTimeMs && (z.isBiome ? z.biomeId === s.biomes.current.id : s.spawnSystem.getActiveBoss()));
        for (const z of zones) {
          const dx = p.sprite.x - z.x;
          const dy = p.sprite.y - z.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > z.radius + 15) continue;
          ax += (dx / d) * 0.05;
          ay += (dy / d) * 0.05;
        }
        const len = Math.hypot(ax, ay);
        s.joystickVec.x = len > 1e-4 ? ax / len : 0;
        s.joystickVec.y = len > 1e-4 ? ay / len : 0;
        if (len > 0.04) p.tryDash(s.gameTimeMs);
        step();
      }
      setTimeout(chunk, 0);
    };
    chunk();
  });
}

const vite = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
  { stdio: 'ignore' }
);
const started = Date.now();
const results = [];
let browser;
try {
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(URL)).ok) break;
    } catch {
      if (i > 150) throw new Error('O servidor de simulação não respondeu');
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader']
  });
  await warmUpWebGL(browser);
  const queue = [];
  for (let i = 0; i < runs; i++) for (const mage of mages) queue.push({ mage, matchSeed: seed * 1000 + i, capSec });

  await Promise.all(
    Array.from({ length: Math.min(workers, queue.length) }, async () => {
      const page = await (await browser.newContext()).newPage();
      page.on('pageerror', (e) => {
        console.error('ERRO NA PÁGINA:', e.message);
        process.exitCode = 1;
      });
      await page.addInitScript((talents) => {
        localStorage.setItem('team_habey_save_v1', JSON.stringify({ version: 2, talents, settings: { muted: true } }));
      }, talents);
      await page.goto(URL);
      await page.waitForSelector('#char-grid .char-card');
      await page.click('#btn-start-game');
      await page.waitForFunction(() => window.__HABEY_SCENE__?.runSeconds > 0);
      for (let job = queue.shift(); job; job = queue.shift()) results.push(await page.evaluate(playMatch, job));
    })
  );
} finally {
  await browser?.close();
  vite.kill();
}

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

console.log('mago        mediana  pior   melhor  vivos  vitórias  nível  abates  1º Titã  final  chefe vivo na morte');
for (const mage of mages) {
  const r = results.filter((x) => x.mage === mage);
  const secs = r.map((x) => x.sec);
  const med = median(secs);
  const titans = r.map((x) => x.titanAt).filter((x) => x !== null);
  const finals = r.map((x) => x.finalAt).filter((x) => x !== null);
  const bosses = {};
  for (const x of r.filter((y) => y.died)) bosses[x.boss] = (bosses[x.boss] || 0) + 1;
  const low = med < minMedian;
  if (low) process.exitCode = 1;
  console.log(
    mage.padEnd(11),
    clock(med).padStart(6),
    clock(Math.min(...secs)).padStart(6),
    clock(Math.max(...secs)).padStart(7),
    `${r.filter((x) => !x.died).length}/${r.length}`.padStart(6),
    `${r.filter((x) => x.won).length}/${r.length}`.padStart(9),
    String(median(r.map((x) => x.level))).padStart(6),
    String(median(r.map((x) => x.kills))).padStart(7),
    (titans.length ? clock(median(titans)) : '-').padStart(8),
    (finals.length ? clock(median(finals)) : '-').padStart(6),
    ' ',
    Object.entries(bosses).map(([k, v]) => `${k}:${v}`).join(' '),
    low ? '  ABAIXO DA META' : ''
  );
}
const duels = {};
for (const d of results.flatMap((r) => r.duels)) {
  duels[d.name] ??= { met: 0, beaten: 0, secs: [] };
  duels[d.name].secs.push(d.sec);
  duels[d.name].met += 1;
  if (d.beaten) duels[d.name].beaten += 1;
}
console.log('chefes vencidos:', Object.entries(duels).map(([k, v]) => `${k} ${v.beaten}/${v.met} (${Math.round(median(v.secs))} s)`).join(', ') || 'nenhum apareceu');
const sources = {};
for (const r of results) for (const [k, v] of Object.entries(r.hurt)) sources[k] = (sources[k] || 0) + v;
const totalHurt = Object.values(sources).reduce((a, b) => a + b, 0) || 1;
console.log(
  'dano recebido:',
  Object.entries(sources).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / totalHurt)}%`).join(', ')
);
console.log(`mediana geral: ${clock(median(results.map((r) => r.sec)))}`);
console.log(`${results.length} partidas em ${Math.round((Date.now() - started) / 1000)} s (limite de ${clock(capSec)} por partida)`);
