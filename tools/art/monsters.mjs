// Inimigos comuns (caixa 64), chefes (caixa 96) e companheiros (caixa 48), todos virados para a direita.
import { arm, cape, glowEyes, legs, robe, staff, swing, torso } from './mages.mjs';
const TAU = Math.PI * 2;

// ------------------------------------------------------------------ inimigos

const goblin = (g, p) => {
  g.with({ y: 6 }, () => {
    legs(g, { ...p, bob: p.bob }, '#5a4a2a', '#3a2c1a', 2.4);
    torso(g, p, () => {
      // saco de pilhagem
      g.ell(21, 33 + p.wave, 8.5, 9, '#a07a45');
      g.cap(25, 24, 28, 27, 2, 1.6, '#c09a5c');
      g.dot(18, 30, '!#ffd257', 1.1);
      arm(g, [27, 35], p.off, '#5d9438', '#6fae42', 2.2);
      g.poly([[26, 32], [39, 32], [40, 45], [26, 45]], '#7a4a2a', { bevel: 4 });
      g.cap(26, 42, 40, 42, 1.3, 1.3, '#3a2417');
      // cabeça grande, orelhas pontudas
      g.poly([[29, 20], [28, 26], [13, 17 - p.wave]], '#5d9438', { bevel: 2 });
      g.ell(34.5, 23.5, 9.5, 8.3, '#78b848');
      g.poly([[37, 19], [38, 25], [49, 13 + p.wave]], '#78b848', { bevel: 2 });
      g.cap(41, 25, 47, 27.5, 2.2, 1.2, '#8fcf57');
      g.cap(34, 29.5, 42, 29.5, 1, 1, '#2a1410', { line: false });
      g.dot(36, 28.8, '!#fff3cf', 0.9);
      g.dot(40.5, 28.8, '!#fff3cf', 0.9);
      glowEyes(g, 34.5, 22.5, '#ffe14a', 5);
      const h = p.hand;
      g.with({ rot: swing(p, -0.35, -2, 0.4) + p.down * 0.8, px: h[0], py: h[1] }, () => {
        g.poly([[h[0] + 1, h[1] - 1.8], [h[0] + 12, h[1] - 0.5], [h[0] + 1, h[1] + 1.8]], '#c9d2da', { bevel: 1.5 });
        g.cap(h[0] - 2, h[1], h[0] + 1, h[1], 1.3, 1.3, '#6b4426');
      });
      arm(g, [38, 35], h, '#78b848', '#8fcf57', 2.2);
    });
  });
};

const skeleton = (g, p) => {
  const bone = '#dcd3bd';
  const back = '#a89d88';
  if (p.down > 0.5) return bones(g, p, bone, back);
  for (const side of [-1, 1]) {
    const s = p.sw * side;
    const lift = p.walk ? Math.max(0, p.cw * side) * 4.5 : 0;
    const fx = p.walk ? 32 + s * 8 : 32 + side * (4.5 + p.step);
    const m = side < 0 ? back : bone;
    const knee = [(32 + side * 2.5 + fx) / 2 + 1.5 + Math.max(0, p.bob) * 0.7, 50 - lift * 0.4];
    g.cap(32 + side * 2.5, 45 + p.bob, ...knee, 1.2, 1.1, m);
    g.dot(...knee, m, 1.7);
    g.cap(...knee, fx, 55 - lift, 1.1, 1, m);
    g.ell(fx + 1.4, 56 - lift, 3, 1.4, m);
  }
  torso(g, p, () => {
    arm(g, [27, 32], p.off, back, back, 1.3);
    g.poly([[27, 41], [38, 41], [36, 46], [29, 46]], bone, { bevel: 2 });
    g.cap(32.5, 30, 32.5, 42, 1.3, 1.3, back);
    for (let i = 0; i < 3; i++) g.ring(33, 32 + i * 3.4, 6 - i * 0.7, 2.6, 1.3, bone, { from: 0, to: Math.PI });
    g.cap(26, 30, 40, 30, 1.7, 1.7, bone);
    // manto rasgado
    g.poly([[25, 28], [30, 29], [26 - p.flow * 0.5, 40], [20 - p.flow, 46 + p.wave * 2], [21, 36]], '#6b2433', { bevel: 3 });
    // crânio com runa
    g.ell(33.5, 19, 8.6, 8, bone);
    g.poly([[31, 24], [41, 23.5], [40, 28.5], [33, 28.5]], bone, { bevel: 2 });
    for (const x of [35, 37.4]) g.line(x, 26, x, 28, '#4a4038', 0.7);
    g.ell(34, 20.5, 2.3, 2.5, '#1a1020', { line: false });
    g.ell(39.2, 20.3, 1.9, 2.4, '#1a1020', { line: false });
    g.dot(34.4, 20.6, '!#5fe0ff', 1);
    g.dot(39.4, 20.4, '!#5fe0ff', 1);
    g.line(32, 12.5, 35, 15.5, '!#5fe0ff', 0.9);
    g.halo(37, 20, 7, '#4fd0ff', 0.32);
    g.poly([[26, 15], [29, 10], [40, 10], [42, 15], [34, 13.5]], '#7b6a58', { bevel: 2 });
    const h = p.hand;
    g.with({ rot: swing(p, 0.35 + p.sw * 0.1, -1.1, 1.15) + p.down, px: h[0], py: h[1] }, () => {
      g.poly([[h[0] - 1.8, h[1] - 3], [h[0] - 1.6, h[1] - 19], [h[0] + 0.4, h[1] - 23], [h[0] + 2.2, h[1] - 19], [h[0] + 1.8, h[1] - 3]], '#b6c2cc', { bevel: 1.5 });
      g.cap(h[0] - 4, h[1] - 2.5, h[0] + 4, h[1] - 2.5, 1.1, 1.1, '#8a5a2a');
    });
    arm(g, [39, 32], h, bone, bone, 1.4);
    // escudo redondo
    const [sx, sy] = [p.off[0] + 1, p.off[1] - 2];
    g.ell(sx, sy, 6.6, 7.4, '#6b4a2a');
    g.ring(sx, sy, 6, 6.8, 1.5, '#8f9aa3');
    g.ell(sx, sy, 2, 2.1, '#c0cad2');
  });
};

/** O esqueleto desmontado: ossos no chão, o crânio rola para a frente. */
function bones(g, p, bone, back) {
  const drop = (1 - p.down) * 26; // no ar no terceiro quadro, no chão no último
  g.poly([[14, 57], [18, 52 - drop * 0.4], [27, 50 - drop * 0.5], [35, 53 - drop * 0.3], [38, 57]], '#6b2433', { bevel: 3 });
  for (const [x, y, a, m] of [[15, 55, 0.2, back], [22, 52, -0.5, bone], [44, 56, -0.1, bone], [31, 54, 0.7, back], [40, 53, 0.35, back]]) {
    const [dx, dy] = [Math.cos(a) * 5, Math.sin(a) * 5];
    const by = y - drop * (0.3 + (x % 3) * 0.3);
    g.cap(x - dx, by - dy, x + dx, by + dy, 1.2, 1.2, m);
    for (const s of [-1, 1]) g.dot(x + dx * s, by + dy * s, m, 1.7);
  }
  for (let i = 0; i < 3; i++) g.ring(27 + i * 4, 53 - drop * 0.8, 3, 5, 1.3, bone, { from: Math.PI * 0.9, to: Math.PI * 2 });
  g.ell(13, 52 - drop * 0.3, 6.6, 5, '#6b4a2a');
  g.ring(13, 52 - drop * 0.3, 6, 4.4, 1.5, '#8f9aa3');
  g.line(39, 57, 58, 55 - drop * 0.6, '#b6c2cc', 2.6);
  g.with({ rot: 0.5 + p.down * 1.1, px: 47, py: 48 - drop, y: -drop }, () => {
    g.ell(47, 48, 8.2, 7.6, bone);
    g.poly([[44, 53], [54, 52], [53, 57], [46, 57]], bone, { bevel: 2 });
    g.ell(48, 49.5, 2.2, 2.4, '#1a1020', { line: false });
    g.ell(53, 49.3, 1.8, 2.3, '#1a1020', { line: false });
  });
}

/** Colosso de rochas soltas; serve de inimigo e de chefe de magma. */
function rockGiant(g, p, { rock, dark, lava, crown = false }) {
  const step = (side) => (p.walk ? Math.max(0, p.cw * side) * 4 : 0);
  for (const side of [-1, 1]) {
    const x = 32 + side * (7.5 + p.down * 5) + p.sw * side * 4;
    const l = step(side);
    g.cap(32 + side * (6 + p.down * 5), 44 + p.bob + p.down * 6, x, 53 - l, 4.4, 5, side < 0 ? dark : rock);
    g.poly([[x - 6, 57.5 - l], [x - 5, 51 - l], [x + 5, 51 - l], [x + 7.5, 57.5 - l]], side < 0 ? dark : rock, { bevel: 3 });
  }
  const heap = p.down ** 1.5; // as peças se soltam e viram um monte
  torso(g, { ...p, bob: p.bob + heap * 12 }, () => {
    const up = swing(p, 0, -20, 8);
    const fist = (x, y, m) => {
      g.poly([[x - 7, y - 4], [x - 2, y - 7.5], [x + 5, y - 6.5], [x + 7.5, y], [x + 4, y + 6.5], [x - 4, y + 6.5], [x - 7.5, y + 2]], m, { bevel: 4 });
      g.line(x - 4, y + 1, x + 3, y - 2, `!${lava}`, 1.1);
    };
    const bx = 13 + p.sw * 3 - heap * 5;
    g.cap(18, 30, bx, 42 + up * 0.5, 4.5, 4, dark);
    fist(bx, 46 + up * 0.6 - p.sw - heap * 9, dark);
    g.poly([[13, 25], [22, 17], [42, 16], [52, 24], [50, 37], [42, 46], [24, 46], [15, 37]], rock, { bevel: 8 });
    // fissuras incandescentes
    for (const [a, b, c, d] of [[24, 24, 30, 30], [30, 30, 28, 38], [30, 30, 39, 32], [39, 32, 44, 27], [39, 32, 41, 41]]) g.line(a, b, c, d, `!${lava}`, 1.5);
    g.dot(33, 31, '!#fff0b0', 2.4);
    g.halo(33, 31, 17, lava, 0.3);
    g.poly([[13, 27], [15, 17], [25, 16], [26, 25]], rock, { bevel: 4 });
    g.poly([[41, 24], [42, 15], [52, 17], [54, 27]], rock, { bevel: 4 });
    g.with({ rot: heap * 1.3, px: 36, py: 15, x: heap * 17, y: heap * 15 }, () => {
      g.poly([[28, 20], [28, 10], [34, 6], [43, 9], [44, 19], [37, 22]], rock, { bevel: 4 });
      if (crown && heap < 0.5) g.flame(35.5, 9, 7.5 * (1 - heap), 14 * (1 - heap), p.ph);
      if (p.down < 1) glowEyes(g, 35, 14.5, lava, 4.8);
      g.line(35, 18.6, 41, 18.4, `!${lava}`, 1.1);
    });
    const fx = 50 + Math.max(0, p.cast) * 5 - p.sw * 3 + heap * 6;
    g.cap(47, 30, fx, 41 + up, 5, 4.4, rock);
    fist(fx + 1, 45 + up + p.sw - heap * 8, rock);
  });
}
const golem = (g, p) => rockGiant(g, p, { rock: '#7a6c66', dark: '#524745', lava: '#ff7a1f' });

const cultist = (g, p) => {
  robe(g, p, '#3a2358', { hem: 12, y: 57, open: '#1b0f2c' });
  g.line(21.5, 55, 43, 55.6, '!#ff4d6d', 0.9);
  torso(g, p, () => {
    arm(g, [26, 34], p.off, '#4b2f70', '#b9a3c9');
    g.poly([[22, 30], [43, 30], [44, 38], [33, 43], [21, 38]], '#4b2f70', { bevel: 3 });
    g.poly([[33, 34], [36, 38], [33, 42], [30, 38]], '#c9323f', { bevel: 1.5 });
    // capuz com chifres
    g.chain([[27, 15], [21, 11], [19, 4]], 2.6, 0.7, '#cbb99a');
    g.chain([[39, 14], [45, 10], [47, 3]], 2.6, 0.7, '#e2d3b4');
    g.poly([[22, 32], [22, 20], [27, 12], [34, 10], [41, 14], [44, 22], [44, 32], [36, 34]], '#4b2f70', { bevel: 5 });
    g.ell(35.5, 23.5, 6.5, 8, '#0f0818', { bias: -0.3 });
    // três olhos
    for (const [x, y] of [[33, 25], [38.6, 25], [36, 19.6]]) g.ell(x, y, 1.5, 1.1, '!#ff3d5e', { line: false });
    g.halo(36, 23, 9, '#ff3d5e', 0.36);
    staff(g, p.hand, p.tilt, '#5a4632', (x, y) => {
      g.ell(x, y - 3, 4.2, 4, '#dcd3bd');
      g.poly([[x - 2, y], [x + 3, y], [x + 2.4, y + 2.4], [x - 1.4, y + 2.4]], '#dcd3bd', { bevel: 1 });
      g.dot(x - 0.6, y - 2.6, '!#c77dff', 1.2);
      g.dot(x + 2.4, y - 2.6, '!#c77dff', 1);
      g.halo(x, y - 3, 10 + Math.abs(p.cast) * 5, '#a64dff', 0.42);
    });
    arm(g, [39, 34], p.hand, '#3a2358', '#b9a3c9');
  });
};

const stalker = (g, p) => {
  const hide = '#3b56a8';
  const dark = '#25356e';
  const run = p.walk ? 1 : 0;
  const a = p.ph * TAU;
  const y = 40 + (run ? Math.sin(a * 1) * 2.2 : p.bob);
  const leg = (x, phase, m) => {
    const s = run ? Math.sin(a + phase) * 8 : (x < 32 ? swing(p, 0, 4, -8) : swing(p, 0, -3, 9)) * (p.down ? 0 : 1);
    const l = run ? Math.max(0, Math.cos(a + phase)) * 5 : 0;
    g.cap(x, y + 3, x + s * 0.4 - 2, y + 10 - l * 0.5, 3, 1.9, m);
    g.cap(x + s * 0.4 - 2, y + 10 - l * 0.5, x + s, 56 - l, 1.9, 1.4, m, { line: false });
    g.ell(x + s + 1.5, 56.6 - l, 2.6, 1.3, m);
  };
  const pounce = swing(p, -p.lean * 0.8, 0.2, -0.24);
  g.with({ rot: pounce, px: 32, py: 48, x: swing(p, 0, -4, 5), y: swing(p, 0, 2, -4) }, () => {
    leg(21, 2.4, dark);
    leg(43, 0.6, dark);
    g.chain([[17, y - 1], [10, y - 5 + p.wave * 2], [5, y - 11 + p.wave * 3], [2, y - 9 + p.wave * 4]], 2.6, 0.8, hide);
    g.dot(2, y - 9 + p.wave * 4, '!#fff08a', 1.7);
    g.cap(20, y, 42, y - 2, 7, 8, hide);
    g.poly([[19, y + 4], [44, y + 4], [38, y + 7], [24, y + 7]], '#7d93d8', { bevel: 2, line: false });
    for (let i = 0; i < 5; i++) {
      const x = 17 + i * 6;
      const h = 8 + Math.sin(i * 1.3) * 2 + Math.abs(p.cast) * 3;
      g.poly([[x - 2.6, y - 6], [x - 3.6, y - 7 - h], [x + 2.8, y - 7]], '#ffd23d', { bevel: 1.5 });
    }
    leg(18, 0, hide);
    leg(40, 3.5, hide);
    // cabeça de lobo
    g.poly([[43, y - 9], [41, y - 18], [47, y - 12]], dark, { bevel: 1.5 });
    g.ell(47.5, y - 6, 7, 6.2, hide);
    g.poly([[49, y - 9], [61, y - 4.5], [60, y - 1.5], [50, y - 1]], hide, { bevel: 2 });
    g.poly([[49, y - 0.5], [58, y - 0.5], [55, y + 1.8 + Math.abs(p.cast) * 2.6], [49, y + 2]], dark, { bevel: 1 });
    for (const x of [53, 56]) g.poly([[x, y - 1.4], [x + 1.6, y - 1.4], [x + 0.8, y + 1.2]], '!#ffffff', { line: false });
    g.poly([[46, y - 11], [47, y - 20], [51, y - 10]], hide, { bevel: 1.5 });
    glowEyes(g, 50.5, y - 7, '#fff08a', 0.6);
    const k = Math.floor(p.ph * 6);
    for (let i = 0; i < 2; i++) {
      const x = 18 + ((k * 7 + i * 14) % 26);
      g.line(x, y - 10, x + 3, y - 14, '!#d9f6ff', 0.9);
      g.line(x + 3, y - 14, x + 1, y - 17, '!#d9f6ff', 0.9);
    }
    g.halo(32, y - 8, 17, '#ffe14a', 0.18);
  });
};

const assassin = (g, p) => {
  legs(g, p, '#2a2238', '#1b1526', 2.5);
  torso(g, p, () => {
    g.chain([[30, 29], [22 - p.flow, 28 + p.wave * 2], [14 - p.flow, 32 - p.wave * 2], [7 - p.flow, 29 + p.wave * 3]], 2.8, 1, '#d42a3c');
    const katar = ([x, y], a) => g.with({ rot: a, px: x, py: y }, () => {
      g.poly([[x + 1, y - 2.4], [x + 15, y], [x + 1, y + 2.4]], '#cfd8e6', { bevel: 1.5 });
      g.cap(x, y - 3, x, y + 3, 1.2, 1.2, '#8a6a3a');
    });
    arm(g, [26, 33], p.off, '#2f2742', '#4a3f63', 2.3);
    katar(p.off, swing(p, 2.5, 3, 2.8));
    g.poly([[25, 30], [40, 30], [38, 43], [27, 43]], '#3a3052', { bevel: 4 });
    g.line(27, 31, 38, 41, '#d42a3c', 1.7);
    g.cap(26.5, 42, 38.5, 42, 1.3, 1.3, '#d42a3c');
    g.ell(32.5, 21, 8.4, 8.4, '#2a2238');
    // máscara oni
    g.poly([[29, 16], [41, 16], [42, 24], [37, 30], [31, 27]], '#d8323f', { bevel: 3 });
    g.poly([[30, 16], [28, 7], [34, 14.5]], '#f1e3c2', { bevel: 1.5 });
    g.poly([[37, 15], [43, 6], [41.5, 16]], '#f1e3c2', { bevel: 1.5 });
    glowEyes(g, 33, 20, '#fff08a', 5);
    g.cap(33, 25.4, 40, 25, 1.3, 1.1, '#1a0d14', { line: false });
    for (const x of [34, 38.6]) g.poly([[x - 0.9, 26.5], [x, 22.6], [x + 0.9, 26.5]], '!#fff3cf', { line: false });
    arm(g, [39, 33], p.hand, '#3a3052', '#4a3f63', 2.3);
    katar(p.hand, swing(p, 0.2 + p.sw * 0.2 + p.down, -1.7, 0.05));
  });
};

export const ENEMIES = {
  enemy_goblin: goblin, enemy_skeleton: skeleton, enemy_golem: golem,
  enemy_cultist: cultist, enemy_stalker: stalker, enemy_assassin: assassin
};

/** Jeito de cair de cada um (tabela FALL em mages.mjs); quem não está aqui cai de costas. */
export const FALLS = {
  enemy_skeleton: 'crumble', enemy_golem: 'crumble', enemy_stalker: 'flip',
  boss_magma_colossus: 'crumble', boss_frost_warden: 'slump', boss_plague_alchemist: 'slump',
  boss_malakor: 'slump', boss_kryos: 'sink', boss_vorath: 'implode', boss_triad: 'implode'
};

// ------------------------------------------------------------------ chefes (caixa 96, pés em y = 88)

/** Usa um desenho da caixa 64 na caixa 96. */
const big = (draw) => (g, p) => g.with({ sx: 1.42, sy: 1.42, px: 0, py: 0, x: 2.5, y: 7 }, () => draw(g, p));

const frostWarden = big((g, pose) => {
  // a alabarda é comprida: no golpe a mão fica mais perto do corpo
  const p = { ...pose, hand: [pose.hand[0] - Math.max(0, pose.cast) * 11, pose.hand[1]] };
  cape(g, p, '#1f4f8a', { len: 57, w: 12, tatter: 3 });
  legs(g, p, '#5f8fc0', '#3f6ea5', 4);
  torso(g, p, () => {
    arm(g, [23, 33], p.off, '#5f8fc0', '#bfe9ff', 3.8);
    g.poly([[20, 28], [45, 28], [42, 40], [40, 47], [25, 47], [22, 40]], '#8fc4ea', { bevel: 6 });
    g.poly([[33, 31], [37, 37], [33, 43], [29, 37]], '!#e6fbff', { line: false });
    g.halo(33, 37, 11, '#7fe0ff', 0.36);
    g.cap(25, 46, 41, 46, 1.6, 1.6, '#2f5f95');
    for (const [x, y, s] of [[22, 29, -1], [44, 29, 1]]) {
      g.ell(x, y, 6, 5, '#a8d8f5');
      g.poly([[x - 3, y - 3], [x + s * 5, y - 14], [x + 3, y - 2]], '#d5f4ff', { bevel: 2 });
    }
    g.ell(33, 20, 8, 8.6, '#6fa8d8');
    g.poly([[29, 18], [42, 18], [41, 25], [36, 30], [30, 27]], '#12233f', { bevel: 2, bias: -0.2 });
    glowEyes(g, 33.5, 21.5, '#b8f4ff', 4.8);
    for (const [x, h] of [[26, 7], [30, 11], [34.5, 14], [39, 10], [42, 6]]) g.poly([[x - 2.2, 15], [x, 15 - h], [x + 2.2, 15]], '#d5f4ff', { bevel: 1.5 });
    g.with({ rot: p.tilt + 0.05, px: p.hand[0], py: p.hand[1] }, () => {
      const [x, y] = p.hand;
      g.cap(x, y - 26, x, y + 15, 1.4, 1.4, '#3a4f78');
      g.poly([[x, y - 28], [x + 5, y - 33], [x + 12, y - 25], [x + 9, y - 15], [x + 1, y - 18]], '#c4efff', { bevel: 3 });
      g.poly([[x - 2, y - 27], [x, y - 40], [x + 2, y - 27]], '#eafaff', { bevel: 1.5 });
      g.poly([[x, y - 25], [x - 7, y - 22], [x, y - 19]], '#8fc4ea', { bevel: 1.5 });
      g.halo(x + 4, y - 25, 14, '#7fe0ff', 0.32);
    });
    arm(g, [42, 33], p.hand, '#8fc4ea', '#bfe9ff', 3.8);
  });
});

const magmaColossus = big((g, p) => rockGiant(g, p, { rock: '#4a3a3a', dark: '#2f2426', lava: '#ff6a14', crown: true }));

const plagueAlchemist = big((g, p) => {
  // tanques dorsais de ácido
  torso(g, p, () => {
    for (const [x, h, c] of [[11, 24, '#a8ff3d'], [19, 29, '#d2ff5a']]) {
      g.cap(x, 41, x, 41 - h * 0.62, 4.6, 4.6, '#51612c');
      g.cap(x, 38, x, 41 - h * 0.5, 2.8, 2.8, c);
      g.dot(x - 0.8, 36 - ((p.ph * 10) % 9), '!#fbffe0', 0.9);
      g.cap(x - 3, 41 - h * 0.62 - 3, x + 3, 41 - h * 0.62 - 3, 1.4, 1.4, '#c79a3a');
    }
    g.halo(15, 32, 16, '#a8ff3d', 0.3);
    g.chain([[19, 22], [24, 17], [28, 24]], 1.4, 1.4, '#7a5a2a');
  });
  robe(g, p, '#3f4a24', { hem: 14, y: 57, top: 9, open: '#20260f' });
  torso(g, p, () => {
    arm(g, [24, 34], p.off, '#333d1c', '#9bbf5a', 3.4);
    g.poly([[20, 29], [44, 29], [46, 38], [33, 43], [20, 38]], '#56652c', { bevel: 4 });
    g.line(22, 32, 42, 46, '#7a4a22', 2.4);
    g.ell(33, 21, 9.4, 9.4, '#2c2a18');
    g.poly([[35, 16], [42, 18], [58, 31], [41, 29], [34, 27]], '#c9b588', { bevel: 3 });
    g.line(43, 27, 55, 30.4, '#4a3820', 1);
    for (const [x, r] of [[37, 3.4], [43, 2.2]]) {
      g.ell(x, 20, r, r, '#1f180c');
      g.dot(x, 20, '!#c8ff3d', r * 0.66);
    }
    g.halo(39, 20, 10, '#a8ff3d', 0.36);
    g.poly([[22, 30], [23, 16], [31, 9], [40, 11], [42, 16], [33, 16], [29, 23], [28, 31]], '#56652c', { bevel: 3 });
    g.poly([[24, 14], [20, 5], [30, 10]], '#8a7a4a', { bevel: 1.5 });
    // incensário balançando
    const [x, y] = p.hand;
    const s = swing(p, p.wave * 3, -8, 10);
    g.line(x, y, x + 3 + s, y + 11, '#c79a3a', 1);
    g.ell(x + 3 + s, y + 13, 4, 3.6, '#c79a3a');
    g.dot(x + 3 + s, y + 13, '!#c8ff3d', 1.8);
    for (let i = 0; i < 3; i++) g.halo(x + 3 + s + Math.sin(i * 2 + p.ph * TAU) * 3, y + 9 - i * 5, 5 - i, '#a8ff3d', 0.34);
    arm(g, [42, 34], p.hand, '#56652c', '#9bbf5a', 3.4);
  });
});

/** Asa de morcego: dedos a partir do ombro, com membrana entre eles. */
function wing(g, x, y, dir, flap, bone, skin, span = 40) {
  const tip = (a, l) => [x + dir * Math.cos(a) * l, y - Math.sin(a) * l];
  const f = [tip(1.15 + flap, span), tip(0.62 + flap * 0.8, span * 1.08), tip(0.12 + flap * 0.5, span), tip(-0.4 + flap * 0.2, span * 0.72)];
  const mid = (a, b, k) => [(a[0] + b[0]) / 2 + (x - (a[0] + b[0]) / 2) * k, (a[1] + b[1]) / 2 + (y - (a[1] + b[1]) / 2) * k];
  g.poly([[x, y - 3], f[0], mid(f[0], f[1], 0.28), f[1], mid(f[1], f[2], 0.28), f[2], mid(f[2], f[3], 0.28), f[3], [x, y + 9]], skin, { bevel: 5 });
  for (const t of f) g.cap(x, y, ...t, 1.7, 0.6, bone, { line: false });
}
const flapOf = (p) => (p.down ? -0.5 * p.down : swing(p, Math.sin(p.ph * TAU) * (p.walk ? 0.24 : 0.12), 0.5, -0.35));

const malakor = (g, p) => {
  const f = flapOf(p);
  g.halo(48, 40, 44, '#ff4a14', 0.16);
  g.with({ y: p.bob }, () => {
    wing(g, 38, 40, -1, f, '#3a1a1a', '#a52a14', 40 - p.down * 12);
    wing(g, 58, 40, 1, f, '#3a1a1a', '#8a2010', 36 - p.down * 14);
  });
  for (const side of [-1, 1]) {
    const lift = p.walk ? Math.max(0, p.cw * side) * 6 : 0;
    const x = 48 + side * 7 + p.sw * side * 8;
    g.cap(48 + side * 5, 62 + p.bob, x + 1, 74 - lift, 5.6, 4.4, side < 0 ? '#2a1a1e' : '#3d2a2e');
    g.cap(x + 1, 74 - lift, x, 84 - lift, 4.4, 3.8, side < 0 ? '#2a1a1e' : '#3d2a2e');
    g.poly([[x - 5, 88 - lift], [x - 4, 82 - lift], [x + 4, 82 - lift], [x + 9, 88 - lift]], '#5a3a36', { bevel: 2 });
  }
  g.with({ y: p.bob, rot: p.lean * 0.7, px: 48, py: 64 }, () => {
    g.poly([[37, 58], [60, 58], [62, 74 + p.wave], [54, 70], [49, 79 + p.wave], [43, 70], [35, 75 - p.wave]], '#7a1a12', { bevel: 4 });
    arm(g, [34, 41], [swing(p, 28 + p.sw * 3, 33, 23), swing(p, 60, 52, 54)], '#3d2a2e', '#5a3a36', 5);
    g.poly([[30, 36], [66, 36], [62, 50], [58, 62], [39, 62], [34, 50]], '#4a3236', { bevel: 9 });
    for (const [a, b, c, d] of [[40, 42, 47, 48], [47, 48, 56, 43], [47, 48, 47, 58], [47, 53, 41, 57], [47, 53, 54, 57]]) g.line(a, b, c, d, '!#ff7a1f', 1.6);
    g.dot(47.5, 48, '!#fff0b0', 3);
    g.halo(47.5, 48, 17, '#ff6a14', 0.4);
    for (const [x, s] of [[31, -1], [65, 1]]) {
      g.ell(x, 38, 8, 6.6, '#5a3a36');
      for (const k of [0, 1]) g.poly([[x - 3 + k * 5, 35], [x + s * (4 + k * 4), 23 + k * 3], [x + 2 + k * 5, 35]], '#2a1a1e', { bevel: 1.6 });
    }
    // cabeça em chamas, com chifres
    g.flame(48, 23, 10, 19, p.ph);
    g.ell(49, 27, 8.6, 9, '#2f1f24');
    g.chain([[42, 22], [34, 17], [32, 7], [36, 1]], 3.6, 0.8, '#d9b48a');
    g.chain([[56, 22], [64, 16], [66, 6], [62, 0]], 3.6, 0.8, '#efcfa2');
    glowEyes(g, 49, 26, '#ffd23d', 5.6);
    g.poly([[48, 31], [57, 30.5], [55, 35], [50, 35]], '!#ff7a1f', { line: false });
    for (const x of [50, 53, 55.6]) g.line(x, 30.6, x, 32.6, '#2f1f24', 1);
    const h = [swing(p, 66 - p.sw * 3, 58, 62), swing(p, 56, 36, 50) - p.down * 6];
    g.with({ rot: swing(p, 0.16, -0.6, 0.95), px: h[0], py: h[1] }, () => {
      const [x, y] = h;
      g.cap(x, y - 34, x, y + 26, 1.7, 1.7, '#3a1a1a');
      g.poly([[x - 5, y - 33], [x, y - 53], [x + 5, y - 33], [x, y - 28]], '#ffb347', { bevel: 3 });
      g.line(x, y - 48, x, y - 32, '!#fff6c8', 1.6);
      g.poly([[x, y - 32], [x - 9, y - 38], [x - 3, y - 27]], '#c9541c', { bevel: 1.5 });
      g.poly([[x, y - 32], [x + 9, y - 38], [x + 3, y - 27]], '#c9541c', { bevel: 1.5 });
      g.halo(x, y - 40, 15, '#ffb347', 0.4);
    });
    arm(g, [62, 41], h, '#4a3236', '#5a3a36', 5);
  });
};

const vorath = (g, p) => {
  const y = p.bob * 1.4;
  g.halo(48, 34, 44, '#8a3dff', 0.2);
  g.with({ y }, () => {
    // eclipse nas costas
    g.dot(48, 30, '!#0a0316', 25);
    g.ring(48, 30, 25.5, 25.5, 2.4, '!#c77dff');
    g.ring(48, 30, 28.5, 28.5, 1, '!#7a2fd0');
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10 + (p.ph * TAU) / 10;
      const l = 32 + (i % 2) * 4;
      g.cap(48 + Math.cos(a) * 28, 30 + Math.sin(a) * 28, 48 + Math.cos(a) * l, 30 + Math.sin(a) * l, 1.2, 0.5, '!#e6b8ff', { line: false });
    }
    // manto dimensional em tiras
    for (let i = 0; i < 6; i++) {
      const x = 33 + i * 6;
      const s = Math.sin(p.ph * TAU + i) * 3 - p.flow * 0.5;
      g.poly([[x - 4, 56], [x + 5, 56], [x + 3 + s, 74], [x + s * 1.6, 88 - (i % 2) * 6], [x - 3 + s * 0.6, 73]], i % 2 ? '#3a1f66' : '#2a154d', { bevel: 3 });
    }
    arm(g, [36, 42], [swing(p, 27, 32, 20), swing(p, 57 + p.wave, 46, 36)], '#3a1f66', '#b79ad9', 3.6);
    g.poly([[33, 36], [63, 36], [60, 52], [64, 62], [32, 62], [36, 52]], '#4a2a80', { bevel: 7 });
    g.poly([[43, 38], [54, 38], [51, 60], [46, 60]], '#1a0c30', { bevel: 2 });
    for (let i = 0; i < 3; i++) g.dot(48.5, 43 + i * 6, '!#e6b8ff', 1.5 - i * 0.2);
    for (const [x, s] of [[33, -1], [63, 1]]) g.poly([[x - s * 7, 40], [x - s * 5, 32], [x + s * 6, 33], [x + s * 15, 22], [x + s * 9, 42]], '#6a3db0', { bevel: 3 });
    // coroa e rosto vazio
    g.poly([[39, 36], [38, 23], [43, 16], [50, 14], [57, 18], [59, 26], [57, 36], [49, 39]], '#4a2a80', { bevel: 4 });
    g.ell(50, 27, 6.6, 8.4, '#08030f', { bias: -0.4 });
    glowEyes(g, 47.5, 27, '#f0c8ff', 5);
    for (const [x, h] of [[40, 11], [45, 15], [50, 19], [55, 15], [59, 10]]) g.poly([[x - 2, 18], [x, 18 - h], [x + 2, 18]], '#d9b45a', { bevel: 1.2 });
    const h = [swing(p, 66, 58, 73), swing(p, 54 + p.wave, 33, 42)];
    g.with({ rot: swing(p, 0.1, -0.5, 0.55), px: h[0], py: h[1] }, () => {
      const [x, yy] = h;
      g.cap(x, yy - 22, x, yy + 24, 1.5, 1.2, '#d9b45a');
      const r = 5.4 + Math.max(0, p.cast) * 3;
      g.ring(x, yy - 28, r + 3.4, r + 3.4, 1.6, '#d9b45a', { from: 1.9, to: 7 });
      g.dot(x, yy - 28, '!#b14dff', r);
      g.dot(x, yy - 28, '!#0a0316', r * 0.66);
      g.halo(x, yy - 28, r + 12, '#a64dff', 0.45);
    });
    arm(g, [60, 42], h, '#4a2a80', '#b79ad9', 3.6);
  });
};

const kryos = (g, p) => {
  const f = flapOf(p) * 1.3;
  const ice = '#5fb0e8';
  const dark = '#2f6db0';
  g.halo(50, 44, 44, '#63d2ff', 0.16);
  const leg = (x, side, m) => {
    const lift = p.walk ? Math.max(0, p.cw * side) * 5 : 0;
    const fx = x + p.sw * side * 6;
    g.cap(x, 66 + p.bob, fx - 2, 77 - lift, 6, 4, m);
    g.cap(fx - 2, 77 - lift, fx, 85 - lift, 4, 3.2, m, { line: false });
    g.ell(fx + 2.5, 86.4 - lift, 6, 2.6, m);
    for (let i = 0; i < 3; i++) g.poly([[fx + 3 + i * 2.4, 85 - lift], [fx + 6 + i * 2.4, 88.5 - lift], [fx + 2 + i * 2.4, 88 - lift]], '#eafaff', { bevel: 1, line: false });
  };
  g.with({ y: p.bob }, () => wing(g, 50, 44, 1, f, '#a9dcf7', '#3a7fc4', 38));
  leg(37, -1, dark);
  leg(59, 1, dark);
  g.with({ y: p.bob, rot: p.lean * 0.5, px: 46, py: 70 }, () => {
    g.chain([[30, 62], [18, 66 + p.wave * 2], [8, 60 + p.wave * 3], [4, 48 + p.wave * 4]], 7, 1.6, ice);
    g.poly([[4, 50 + p.wave * 4], [-1, 38 + p.wave * 4], [10, 42 + p.wave * 4]], '#d5f4ff', { bevel: 2 });
    g.ell(45, 58, 20, 14, ice);
    g.poly([[36, 66], [62, 60], [60, 70], [42, 73]], '#bfe6fa', { bevel: 3, line: false });
    for (let i = 0; i < 5; i++) {
      const x = 26 + i * 7.5;
      g.poly([[x - 3, 49 - i * 0.8], [x - 5, 36 - i * 1.4], [x + 4, 47 - i]], '#d5f4ff', { bevel: 1.6 });
    }
    // pescoço e cabeça
    const r = [swing(p, p.wave, -8, 8) + p.down * 8, swing(p, 0, -6, 7) + p.down * 30];
    const hx = 68 + r[0];
    const hy = 28 + r[1];
    g.chain([[58, 52], [64 + r[0] * 0.4, 44], [hx - 3, hy + 6]], 9, 6.4, ice);
    g.chain([[61, 55], [67 + r[0] * 0.4, 46], [hx + 1, hy + 9]], 4.4, 3, '#bfe6fa', { line: false });
    g.chain([[hx - 5, hy - 4], [hx - 14, hy - 12], [hx - 17, hy - 22]], 3.2, 0.8, '#eafaff');
    g.chain([[hx, hy - 6], [hx - 6, hy - 16], [hx - 6, hy - 26]], 3.2, 0.8, '#ffffff');
    g.ell(hx, hy, 9, 8, ice);
    const jaw = swing(p, 1 + p.down * 3, 3, 7);
    g.poly([[hx, hy + 3], [hx + 17, hy + 4 + jaw], [hx + 14, hy + 8 + jaw], [hx - 2, hy + 8]], dark, { bevel: 2 });
    g.poly([[hx + 1, hy - 6], [hx + 14, hy - 3], [hx + 21, hy + 1], [hx + 19, hy + 5], [hx + 2, hy + 5]], ice, { bevel: 3 });
    for (let i = 0; i < 4; i++) g.poly([[hx + 6 + i * 3.6, hy + 4], [hx + 8.6 + i * 3.6, hy + 4], [hx + 7.3 + i * 3.6, hy + 7.6]], '!#ffffff', { line: false });
    glowEyes(g, hx + 5, hy - 1.6, '#fff6b0', 0.8);
    if (p.cast > 0.5) {
      g.poly([[hx + 14, hy + 6], [hx + 28, hy], [hx + 30, hy + 15], [hx + 16, hy + 10]], '!#c4f3ff', { line: false });
      g.halo(hx + 22, hy + 7, 16, '#8fe9ff', 0.5);
    }
  });
  leg(33, 1, ice);
  leg(55, -1, ice);
  g.with({ y: p.bob }, () => wing(g, 42, 48, -1, f, '#d5f4ff', ice, 42));
};

const triad = (g, p) => {
  const y = p.bob * 1.5;
  const orbit = p.ph * TAU;
  g.halo(48, 40, 46, '#ffcf5a', 0.16);
  g.with({ y }, () => {
    g.ring(48, 34, 34, 34, 2.6, '#e0b04a');
    g.ring(48, 34, 29, 29, 1, '!#fff0b8');
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12 + orbit / 12;
      const l = i % 3 ? 39 : 43;
      g.cap(48 + Math.cos(a) * 35, 34 + Math.sin(a) * 35, 48 + Math.cos(a) * l, 34 + Math.sin(a) * l, 1.8, 0.5, '#ffd97a');
    }
    for (let i = 0; i < 7; i++) {
      const x = 29 + i * 6.4;
      const s = Math.sin(orbit + i * 0.9) * 3;
      g.poly([[x - 4.4, 56], [x + 5, 56], [x + 3 + s, 74], [x + s * 1.4, 90 - Math.abs(i - 3) * 4], [x - 3 + s * 0.6, 73]], ['#7a2416', '#2f5f95', '#4a2a80'][i % 3], { bevel: 3 });
    }
    // três pares de mãos
    for (const [s, k] of [[-1, 0], [-1, 1], [1, 0], [1, 1]]) {
      const lift = swing(p, Math.sin(orbit + k + s) * 2, -16, 8);
      arm(g, [48 + s * 13, 42 + k * 7], [48 + s * (30 - k * 4), 36 + k * 18 + lift], '#2a2038', '#e8d9b8', 3);
    }
    g.poly([[30, 38], [66, 38], [62, 52], [66, 62], [30, 62], [34, 52]], '#2a2038', { bevel: 7 });
    g.poly([[48, 40], [56, 50], [48, 60], [40, 50]], '#e0b04a', { bevel: 3 });
    g.dot(48, 50, '!#ffffff', 2.4);
    g.halo(48, 50, 13, '#fff0b8', 0.4);
    // três máscaras: fogo, gelo e vazio
    const mask = (x, yy, c, eye, r) => {
      g.ell(x, yy, r, r * 1.2, c);
      g.cap(x - r * 0.3, yy, x - r * 0.1, yy - 0.5, 1.2, 1, `!${eye}`, { line: false });
      g.cap(x + r * 0.45, yy, x + r * 0.65, yy - 0.5, 1.2, 1, `!${eye}`, { line: false });
      g.line(x - r * 0.2, yy + r * 0.62, x + r * 0.55, yy + r * 0.58, '#1a1020', 1.1);
    };
    g.chain([[33, 22], [26, 15], [26, 6]], 2.6, 0.7, '#ffb36b');
    mask(35, 29, '#d9532c', '#ffe27a', 7.5);
    for (const [x, h] of [[57, 9], [61, 12], [65, 8]]) g.poly([[x - 2, 23], [x + 1, 23 - h], [x + 2, 23]], '#d5f4ff', { bevel: 1.2 });
    mask(61, 29, '#6fb8ea', '#ffffff', 7.5);
    for (const [x, h] of [[43, 9], [48, 14], [53, 9]]) g.poly([[x - 2.2, 17], [x, 17 - h], [x + 2.2, 17]], '#e0b04a', { bevel: 1.2 });
    mask(48, 25, '#7a4ac0', '#ffd6ff', 9);
    [['#ff7a1f', '#fff0b0'], ['#5fd0ff', '#ffffff'], ['#b14dff', '#ffd6ff']].forEach(([c, core], i) => {
      const a = orbit / 3 + (i * TAU) / 3 - 0.5;
      const R = swing(p, 35, 24, 41);
      const [x, yy] = [48 + Math.cos(a) * R, 46 + Math.sin(a) * R * 0.55];
      g.dot(x, yy, `!${c}`, 4.6);
      g.dot(x - 0.8, yy - 0.8, `!${core}`, 2.2);
      g.halo(x, yy, 11, c, 0.45);
    });
  });
};

export const BOSSES = {
  boss_frost_warden: frostWarden, boss_magma_colossus: magmaColossus, boss_plague_alchemist: plagueAlchemist,
  boss_malakor: malakor, boss_vorath: vorath, boss_kryos: kryos, boss_triad: triad
};

// ------------------------------------------------------------------ companheiros (caixa 48, centro em 24)

const flap = (p) => Math.sin(p.ph * TAU);
const eyes = (g, x, y, gap = 4.6, r = 1.3) => {
  for (const dx of [0, gap]) {
    g.dot(x + dx, y, '#1b1028', r);
    g.dot(x + dx - 0.4, y - 0.5, '!#ffffff', r * 0.42);
  }
};

const fairy = (g, p) => {
  const f = flap(p);
  g.halo(24, 24, 18, '#fff08a', 0.3);
  g.with({ y: f * 1.5 }, () => {
    for (const s of [-1, 1]) {
      g.ell(24 + s * 8, 18 - f * 2, 7.5, 5, '#d8f6ff', { rot: s * (-0.6 - f * 0.35) });
      g.ell(24 + s * 6.5, 27 + f, 5, 3.4, '#b4e8ff', { rot: s * (0.5 + f * 0.25) });
    }
    g.poly([[21, 24], [28, 24], [31, 34], [24.5, 36], [18, 34]], '#ffd84a', { bevel: 3 });
    g.ell(24.5, 18, 6, 5.8, '#ffe3c2');
    g.poly([[18, 19], [19, 11], [26, 10], [31, 14], [30, 17], [24, 14.5], [20, 21]], '#fff1a1', { bevel: 2 });
    eyes(g, 25, 18.4, 3.6, 1);
    g.ring(24.5, 8.6, 4.2, 1.4, 1, '!#fff6b8');
  });
};
const wolf = (g, p) => {
  const a = p.ph * TAU;
  const y = 27 + (p.walk ? Math.sin(a) * 1.6 : p.bob);
  const leg = (x, ph, m) => {
    const s = p.walk ? Math.sin(a + ph) * 5 : 0;
    g.cap(x, y + 2, x + s, 39 - (p.walk ? Math.max(0, Math.cos(a + ph)) * 3 : 0), 2.4, 1.5, m);
  };
  g.halo(24, 26, 19, '#5fffd0', 0.22);
  leg(17, 2.4, '#3f9d96');
  leg(31, 0.6, '#3f9d96');
  g.chain([[13, y - 1], [7, y - 5 + p.wave], [3, y - 11 + p.wave * 2]], 3.6, 1.4, '#a8fff0');
  g.cap(15, y, 30, y - 1, 5.6, 6.2, '#6fd8cc');
  leg(15, 0, '#6fd8cc');
  leg(29, 3.5, '#6fd8cc');
  g.poly([[31, y - 9], [31, y - 17], [36, y - 11]], '#6fd8cc', { bevel: 1.2 });
  g.ell(34.5, y - 6, 5.6, 5.2, '#8ff0e2');
  g.poly([[35, y - 8], [45, y - 4], [44, y - 1.6], [36, y - 1]], '#c4fff5', { bevel: 1.6 });
  g.dot(44.4, y - 4, '#163a3a', 1);
  g.dot(37.4, y - 7, '!#ffffff', 1.2);
};
const petGolem = (g, p) => {
  const y = p.bob;
  for (const s of [-1, 1]) g.cap(24 + s * 4.5, 33, 24 + s * 4.5 + p.sw * s * 3, 39 - (p.walk ? Math.max(0, p.cw * s) * 2.5 : 0), 3, 3.2, '#6b625c');
  g.with({ y }, () => {
    g.poly([[13, 16], [22, 11], [34, 14], [36, 27], [30, 34], [17, 34], [12, 26]], '#8d8478', { bevel: 6 });
    for (const [x, m] of [[10, '#6b625c'], [38, '#8d8478']]) g.ell(x, 27 - p.sw * (x > 20 ? 2 : -2) - Math.max(0, p.cast) * 5, 4.6, 5, m);
    g.ell(23, 12, 7, 2.6, '#6ab04a');
    g.poly([[27, 11], [31, 4], [33, 11]], '#8fd860', { bevel: 1.2 });
    for (const x of [22, 29]) g.dot(x, 21, '!#ffc04a', 1.9);
    g.line(22, 27, 29, 27, '!#ffc04a', 1.1);
    g.halo(25, 21, 9, '#ffb52e', 0.26);
  });
};
const owl = (g, p) => {
  const f = flap(p);
  g.with({ y: f * 1.4 }, () => {
    for (const s of [-1, 1]) g.poly([[24 + s * 6, 20], [24 + s * 21, 14 - f * 8], [24 + s * 20, 21 - f * 6], [24 + s * 15, 27 - f * 3], [24 + s * 6, 30]], s < 0 ? '#3d6fc4' : '#4f8ae0', { bevel: 3 });
    g.ell(24, 25, 8.6, 10.5, '#5f9cf0');
    g.ell(24.6, 29, 5.4, 6, '#dcecff');
    g.poly([[17, 17], [15, 8], [22, 13]], '#3d6fc4', { bevel: 1.4 });
    g.poly([[27, 13], [34, 8], [32, 17]], '#5f9cf0', { bevel: 1.4 });
    for (const x of [21, 28.4]) {
      g.ell(x, 19, 3.7, 3.7, '#ffffff');
      g.dot(x + 0.5, 19, '!#ffb52e', 2.2);
      g.dot(x + 0.5, 19, '#1b1028', 1.2);
    }
    g.poly([[23.4, 21], [26.4, 21], [25, 25]], '#ffa52e', { bevel: 1 });
    g.halo(24, 20, 17, '#7fb8ff', 0.2);
  });
};
const imp = (g, p) => {
  legs2(g, p, '#9c7a1c');
  g.with({ y: p.bob }, () => {
    g.ell(14, 27 + p.wave, 7, 7.4, '#a07a45');
    g.dot(12.4, 24, '!#ffe27a', 1.2);
    g.dot(15.6, 26, '!#7fe9ff', 1.1);
    g.ell(24, 28, 6.4, 7.4, '#c9a02e');
    for (const s of [-1, 1]) g.poly([[24 + s * 5, 16], [24 + s * 17, 11 - p.wave], [24 + s * 6, 21]], '#e8bf3d', { bevel: 1.6 });
    g.ell(25, 18, 7.6, 7, '#f2cc4a');
    for (const [x, s] of [[21, -1], [29, 1]]) g.poly([[x - 1.6, 12], [x + s * 2, 5], [x + 1.6, 12]], '#7a4a22', { bevel: 1 });
    eyes(g, 24.6, 17.6, 4.8, 1.6);
    g.cap(25, 22, 30, 21.4, 0.8, 0.8, '#5a2a12', { line: false });
    g.cap(29, 27, 35, 24 - Math.max(0, p.cast) * 4, 1.6, 1.8, '#f2cc4a');
  });
};
const legs2 = (g, p, m) => {
  for (const s of [-1, 1]) g.cap(24 + s * 3, 33, 24 + s * 3.4 + p.sw * s * 4, 40 - (p.walk ? Math.max(0, p.cw * s) * 3 : 0), 1.8, 2, m);
};
const drake = (g, p) => {
  const f = flap(p);
  g.halo(26, 24, 18, '#ff6a3d', 0.2);
  g.with({ y: f * 1.4 }, () => {
    g.poly([[24, 20], [34, 6 - f * 7], [38, 15 - f * 5], [32, 24]], '#a52a1c', { bevel: 3 });
    g.chain([[17, 29], [9, 32 + p.wave], [4, 27 + p.wave * 2]], 3.4, 1, '#e0482e');
    g.poly([[4, 28 + p.wave * 2], [0.5, 21 + p.wave * 2], [8, 24 + p.wave * 2]], '#ffb347', { bevel: 1 });
    g.ell(22, 27, 8.6, 7, '#e0482e');
    g.ell(24, 30, 5.6, 3.6, '#ffc97a');
    g.poly([[20, 21], [10, 6 - f * 8], [3, 14 - f * 6], [12, 26]], '#d43a24', { bevel: 3 });
    g.poly([[30, 15], [27, 6], [33, 12]], '#ffd98a', { bevel: 1 });
    g.ell(32, 19, 6.6, 6, '#f05a38');
    g.poly([[34, 17], [44, 20], [43, 24], [34, 24]], '#f05a38', { bevel: 1.8 });
    eyes(g, 34.4, 17.6, 0.1, 1.5);
    if (p.cast > 0) g.with({ rot: Math.PI / 2, px: 44, py: 22 }, () => g.flame(44, 22, 3.4, 8, p.ph));
  });
};

const jelly = (g, p) => {
  const f = flap(p);
  g.halo(24, 21, 19, '#ffe45c', 0.26);
  g.with({ y: f * 2 }, () => {
    for (const [i, x] of [15, 20, 25, 30, 34].entries()) {
      const sway = Math.sin(p.ph * TAU + i * 1.1) * 2.6;
      g.chain([[x, 25], [x + sway, 32], [x - sway * 0.7, 37], [x + sway, 42 - (i % 2) * 3]], 1.9, 0.7, i % 2 ? '#d9a91c' : '#8f7bff');
    }
    g.poly([[10, 25], [11, 15], [17, 9 - f], [25, 7 - f], [32, 9 - f], [38, 15], [39, 25], [33, 28], [29, 25.5], [24.5, 28], [20, 25.5], [15, 28]], '#f6d043', { bevel: 6 });
    g.ell(19, 14 - f, 3.6, 2.4, '!#fff8cf', { rot: -0.5 });
    g.line(29, 12, 26, 16, '!#ffffff', 1.1);
    g.line(26, 16, 31, 17, '!#ffffff', 1.1);
    g.line(31, 17, 28, 21, '!#ffffff', 1.1);
    eyes(g, 21, 21.5, 7, 1.6);
    if (p.cast > 0) g.halo(24.5, 18, 15, '#ffffff', 0.5 * p.cast);
  });
};

/** Bichinhos atacam com o corpo todo: encolhem para trás e saltam para a frente. */
const lunge = (draw) => (g, p) =>
  g.with({ x: swing(p, 0, -4, 3.5), y: swing(p, 0, 0, -2.5), rot: swing(p, 0, -0.14, 0.12), sx: swing(p, 1, 0.9, 1.07), sy: swing(p, 1, 0.92, 0.97), px: 24, py: 40 }, () => draw(g, p));

export const PETS = Object.fromEntries(
  Object.entries({ pet_fairy: fairy, pet_wolf: wolf, pet_golem: petGolem, pet_owl: owl, pet_imp: imp, pet_drake: drake, pet_jelly: jelly })
    .map(([key, draw]) => [key, lunge(draw)])
);
