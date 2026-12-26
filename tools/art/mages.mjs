// Os dez magos, virados para a direita, numa caixa de 64 x 64 com os pés em y = 57.
const TAU = Math.PI * 2;

const CAST = [
  { cast: -0.55, hand: [37, 30], off: [27, 37], tilt: -0.45, lean: -0.08, bob: 1.2, step: 0.5, flow: -1 },
  { cast: -1, hand: [32, 23], off: [31, 36], tilt: -1, lean: -0.17, bob: 2.4, step: 1, flow: -3.5 },
  { cast: 0.35, hand: [42, 20], off: [27, 36], tilt: -0.1, lean: 0.04, bob: 0, step: 2.5, flow: 1.5 },
  { cast: 1, hand: [47, 31], off: [21, 36], tilt: 0.66, lean: 0.2, bob: 1.4, step: 4.5, flow: 7, fly: 4, smear: 1 },
  { cast: 0.65, hand: [45, 37], off: [21, 39], tilt: 0.86, lean: 0.15, bob: 1.8, step: 4, flow: 8, fly: 3 },
  { cast: 0.25, hand: [44, 40], off: [23, 40], tilt: 0.4, lean: 0.07, bob: 0.6, step: 1.5, flow: 4.5, fly: 1 }
];
const DASH = [
  { hand: [36, 40], off: [20, 36], tilt: -0.7, lean: 0.3, bob: 2.5, sw: 0.8, cw: 0.5, flow: 7, fly: 4 },
  { hand: [30, 41], off: [17, 35], tilt: -1.15, lean: 0.52, bob: 3.5, sw: 1.35, cw: -0.3, flow: 13, fly: 11 },
  { hand: [44, 38], off: [22, 34], tilt: -0.2, lean: -0.14, bob: 2.5, sw: 1, cw: 0, flow: 5, fly: 5 }
];
const HURT = [
  { hand: [42, 27], off: [20, 31], tilt: -0.5, lean: -0.3, bob: 1, flow: -5 },
  { hand: [42, 37], off: [22, 37], tilt: 0.14, lean: -0.14, bob: 1.6, flow: -1 }
];
// down vai de 0 (em pé) a 1 (caído); root move o desenho inteiro em volta dos pés
const FALL = {
  back: [
    { hand: [45, 23], off: [18, 27], tilt: -0.5, lean: -0.3, bob: 1, flow: -4, down: 0.1 },
    { hand: [44, 29], off: [19, 31], tilt: -0.2, lean: -0.2, bob: 5.5, flow: -2, down: 0.3, root: { rot: -0.16 } },
    { hand: [45, 20], off: [21, 24], tilt: 0.5, lean: -0.1, bob: 3, step: 1.5, flow: -7, down: 0.65, root: { rot: -0.85, x: 10, y: -4 } },
    { hand: [42, 21], off: [27, 23], tilt: 1.1, lean: 0.12, bob: 1, step: 3, flow: -4, down: 1, root: { rot: -1.5, x: 23, y: -8 } },
    { hand: [43, 41], off: [24, 43], tilt: 0.15, bob: 0, step: 1, flow: 0, down: 1, root: { rot: -1.53, x: 23, y: -7 } }
  ],
  // chefes: um joelho no chão e tombam para a frente
  slump: [
    { hand: [43, 27], off: [20, 31], tilt: -0.5, lean: -0.28, bob: 1, flow: -4, down: 0.1 },
    { hand: [44, 40], off: [24, 42], tilt: 0.3, lean: 0.16, bob: 6, step: 2, flow: 3, down: 0.4 },
    { hand: [44, 38], off: [27, 40], tilt: 0.1, lean: 0.2, bob: 5, step: 2, flow: 6, fly: 3, down: 0.75, root: { rot: 0.7, x: -10, y: -3 } },
    { hand: [39, 25], off: [29, 26], tilt: 0, lean: 0.05, bob: 2, flow: 2, down: 1, root: { rot: 1.45, x: -24, y: -9 } }
  ],
  // pedra e osso desmontam: quem desenha separa as peças conforme down
  crumble: [
    { hand: [44, 28], off: [19, 31], tilt: -0.4, lean: -0.22, bob: 1, down: 0.1 },
    { hand: [44, 38], off: [22, 40], tilt: 0.5, lean: 0.12, bob: 3, down: 0.4 },
    { hand: [45, 44], off: [21, 44], tilt: 1, lean: 0.05, bob: 3, down: 0.75 },
    { hand: [46, 46], off: [20, 46], tilt: 1.4, bob: 3, down: 1 }
  ],
  // quadrúpede: empina e cai de costas
  flip: [
    { lean: -0.2, down: 0.1, root: { rot: -0.45, y: -3 } },
    { down: 0.4, root: { rot: -1.5, x: 6, y: -12, py: 42 } },
    { down: 0.8, root: { rot: -2.7, x: 2, y: -6, py: 42 } },
    { down: 1, root: { rot: -3.14, y: 1, py: 42 } }
  ],
  // seres do vazio: a própria escuridão os engole
  implode: [
    { hand: [43, 27], off: [20, 31], tilt: -0.4, lean: -0.2, flow: -5, down: 0.1, root: { sx: 1.08, sy: 1.04, py: 30 } },
    { hand: [40, 30], off: [24, 32], lean: 0.1, flow: -9, down: 0.4, root: { sx: 0.82, sy: 1.02, rot: 0.12, py: 30 } },
    { hand: [38, 34], off: [26, 34], flow: -12, down: 0.75, root: { sx: 0.5, sy: 0.72, rot: 0.4, py: 30 } },
    { hand: [36, 36], off: [28, 36], flow: -12, down: 1, root: { sx: 0.22, sy: 0.24, rot: 0.9, py: 30 } }
  ],
  // dragão: as patas cedem e o pescoço cai
  sink: [
    { cast: -0.5, lean: -0.1, bob: 0, down: 0.1 },
    { bob: 5, lean: 0.05, down: 0.4 },
    { bob: 10, lean: 0.1, down: 0.75 },
    { bob: 13, lean: 0.12, down: 1 }
  ]
};
const REST = { cast: 0, hand: [41, 41], off: [24, 41], tilt: 0.08, lean: 0, bob: 0, step: 0, flow: 1, fly: 0, sw: 0, cw: 0, smear: 0, down: 0, root: {} };

/** Balanço das pernas; panos e cabelo chegam um pouco depois do corpo. */
function stride(ph) {
  const sw = Math.sin(ph * TAU);
  const cw = Math.cos(ph * TAU);
  return {
    walk: true, sw, cw,
    bob: 0.7 - Math.abs(cw) * 2.4,
    lean: 0.09 + Math.sin(ph * TAU * 2 - 0.6) * 0.025,
    flow: 5.5 + Math.sin(ph * TAU * 2 - 1.1) * 2,
    fly: 1 + Math.sin(ph * TAU * 2 - 1.4),
    tilt: 0.08 + Math.sin(ph * TAU - 0.5) * 0.12,
    hand: [41 - sw * 5, 41 - Math.max(0, -sw) * 2],
    off: [24 + sw * 5, 41 - Math.abs(sw) * 1.5]
  };
}

/**
 * Pose do quadro i de count: deslocamentos prontos para pernas, braços, tronco e panos.
 * cast vai de -1 (braço todo atrás) a 1 (golpe esticado); fall escolhe o jeito de cair.
 */
export function pose({ anim, i, count, fall = 'back' }) {
  const ph = i / count;
  const breathe = Math.sin(ph * TAU);
  const p = { ...REST, anim, ph, wave: Math.sin(ph * TAU + 1) };
  if (anim === 'idle') {
    const late = Math.sin(ph * TAU - 1);
    Object.assign(p, { bob: breathe * 0.9, lean: late * 0.012, flow: 1.2 + late * 1.3, tilt: 0.08 + late * 0.03, hand: [41 + late * 0.4, 41 + breathe * 0.8], off: [24 - late * 0.4, 41 + late * 0.7] });
  } else if (anim === 'walk') {
    Object.assign(p, stride(ph));
  } else if (anim === 'cast' || anim === 'castwalk') {
    // folhas com cinco quadros pulam a passagem do braço por cima da cabeça
    const hit = CAST[count < 6 && i > 1 ? i + 1 : i];
    Object.assign(p, hit);
    if (anim === 'castwalk') {
      const { walk, sw, cw, bob, flow } = stride(ph / 2);
      Object.assign(p, { walk, sw, cw, bob: bob + hit.bob * 0.5, flow: hit.flow * 0.6 + flow * 0.6, lean: hit.lean + 0.05 });
    }
  } else if (anim === 'dash') {
    Object.assign(p, DASH[i], { walk: true });
  } else if (anim === 'hurt') {
    Object.assign(p, HURT[i]);
  } else if (anim === 'fall') {
    const keys = FALL[fall];
    Object.assign(p, keys[fall === 'back' && count < 5 && i > 0 ? i + 1 : i]);
  }
  return p;
}

/** Entre repouso, braço atrás e golpe, na medida exata de p.cast. */
export const swing = (p, rest, back, front) => rest + (p.cast < 0 ? (rest - back) * p.cast : (front - rest) * p.cast);

export function legs(g, p, pants, boots, r = 2.6) {
  const crouch = Math.max(0, p.bob);
  for (const side of [-1, 1]) {
    const s = p.sw * side;
    const lift = p.walk ? Math.max(0, p.cw * side) * 5 : 0;
    const fx = p.walk ? 32 + s * 8 : 32 + side * (4.2 + p.step);
    const hip = 32 + side * 2;
    const knee = [(hip + fx) / 2 + 1.4 + lift * 0.5 + crouch * 0.7, 50.5 - lift * 0.4 + crouch * 0.25];
    const bias = side < 0 ? -0.18 : 0; // a perna de trás fica na sombra
    g.cap(hip, 44 + p.bob, ...knee, r + 0.4, r, pants, { bias });
    g.cap(...knee, fx, 55 - lift, r, r - 0.5, boots, { bias });
    g.ell(fx + 1.2, 55.8 - lift, 3.4, 2, boots, { bias });
  }
}

/** Tudo da cintura para cima balança e inclina junto. */
export const torso = (g, p, draw) => g.with({ y: p.bob, rot: p.lean, px: 32, py: 46 }, draw);

export const arm = (g, from, to, sleeve, hand, r = 2.7) => {
  const mid = [(from[0] + to[0]) / 2 + (to[0] < from[0] ? -1.5 : 0.5), (from[1] + to[1]) / 2 + 1.6];
  g.cap(...from, ...mid, r, r, sleeve);
  g.cap(...mid, ...to, r, r + 0.3, sleeve, { line: false });
  g.ell(...to, 2.2, 2.2, hand);
};

export function robe(g, p, mat, { hem = 11, y = 55, top = 6.5, open = null } = {}) {
  const f = p.walk ? p.wave * 1.6 : p.wave * 0.6;
  const back = Math.max(-3, (p.flow - 1) * 0.55); // a barra arrasta atrás do corpo
  g.poly([[32 - top, 32 + p.bob], [32 + top, 32 + p.bob], [32 + top + 0.5, 42 + p.bob], [32 + hem - 1 + f * 0.5, y - 0.5], [32 + 3, y + 1 - f * 0.4], [32 - 4 - back * 0.4, y - p.fly * 0.2], [32 - hem - back + f, y - 0.6 - p.fly * 0.6], [32 - top - 1, 42 + p.bob]], mat, { bevel: 5 });
  if (open) g.poly([[32.5, 40 + p.bob], [37, 40 + p.bob], [39 + f * 0.4, y - 1], [32 + f * 0.3, y]], open, { bevel: 3 });
}

export function cape(g, p, mat, { len = 53, w = 9, tatter = 0 } = {}) {
  const f = p.flow;
  g.poly([[26, 30 + p.bob], [37, 30 + p.bob], [34, 44], [31 - f * 0.4, len - p.fly * 0.3], [28 - f * 0.8, len - 2 - tatter - p.fly * 0.6], [25 - f, len + 0.5 - p.fly * 0.8], [32 - w - f * 1.25, len - 3 - tatter + p.wave - p.fly * 1.2]], mat, { bevel: 5, bias: -0.08 });
}

export function head(g, skin, { x = 33, y = 22, r = 8, eye = '#1b1028', ear = null } = {}) {
  if (ear) g.poly([[x - 3, y - 1], [x - 4, y + 4], [x - 13, y - 5]], ear, { bevel: 2 });
  g.ell(x, y, r, r * 0.98, skin);
  for (const dx of [2.2, 6.2]) {
    g.cap(x + dx, y, x + dx, y + 2, 0.95, 0.95, eye, { line: false });
    g.dot(x + dx - 0.4, y - 0.3, '!#ffffff', 0.55);
  }
}

export const glowEyes = (g, x, y, c, gap = 4.2) => {
  for (const dx of [0, gap]) g.cap(x + dx, y, x + dx + 1, y - 0.5, 0.95, 0.75, `!${c}`, { line: false });
  g.halo(x + gap / 2, y, 6, c, 0.35);
};

/** Cajado reto que passa pela mão; tilt em radianos. */
export function staff(g, [hx, hy], tilt, wood, draw, { up = 22, down = 15 } = {}) {
  g.with({ rot: tilt, px: hx, py: hy }, () => {
    g.cap(hx, hy - up, hx, hy + down, 1.1, 1, wood);
    draw(hx, hy - up);
  });
}

// ------------------------------------------------------------------ elenco

const petrus = (g, p) => {
  const stone = '#8d8478';
  const dark = '#5b524c';
  legs(g, p, dark, '#3f3833', 3.6);
  g.poly([[25, 40 + p.bob], [40, 40 + p.bob], [41, 49 + p.wave], [36, 47], [33, 51 + p.wave], [28, 47], [24, 49]], '#8a4b1f', { bevel: 3 });
  torso(g, p, () => {
    g.poly([[21, 29], [44, 29], [42, 38], [39, 44], [26, 44], [23, 38]], stone, { bevel: 6 });
    g.ell(23, 31, 5, 4.6, dark);
    g.ell(42, 31, 5, 4.6, stone);
    // runa âmbar no peito
    g.line(33, 32, 33, 40, '!#ffb52e', 1.3);
    g.line(33, 35, 29.5, 33, '!#ffb52e', 1.1);
    g.line(33, 36, 36.5, 33.5, '!#ffb52e', 1.1);
    g.line(33, 39, 36, 41, '!#ffb52e', 1);
    g.halo(33, 36, 11 + Math.abs(p.cast) * 6, '#ff9d1f', 0.3 + Math.abs(p.cast) * 0.15);
    head(g, '#a79c8c', { ear: '#8d8478', eye: '#3a1d05' });
    // crista de cristais âmbar
    g.poly([[25, 17], [26, 9], [30, 14]], '#f0a12b', { bevel: 2 });
    g.poly([[29, 15], [32.5, 4], [36, 14]], '#ffc04a', { bevel: 2 });
    g.poly([[35, 15], [40, 8], [41, 18]], '#e08b1c', { bevel: 2 });
    g.cap(27, 27, 37, 29.5, 2.4, 1.6, '#d9d0c0');
    g.cap(33, 29, 34, 34, 2.4, 1.2, '#d9d0c0', { line: false });
  });
};

const ignis = (g, p) => {
  legs(g, p, '#3a1512', '#24100f');
  robe(g, p, '#9c2a1c', { open: '#4a1512' });
  g.line(24, 53.5, 41, 54, '!#ff8a1f', 1);
  torso(g, p, () => {
    arm(g, [26, 33], p.off, '#7a1f17', '#e9a878');
    g.poly([[25, 30], [40, 30], [41, 36], [33, 40], [24, 36]], '#5a1a14', { bevel: 3 });
    g.dot(33, 35, '!#ffd257', 1.7);
    g.cap(26, 42, 39, 42, 1.3, 1.3, '#e0a030');
    g.flame(32, 17, 8.5, 16, p.ph);
    head(g, '#e9a878', { eye: '#5b1200' });
    g.poly([[25, 21], [25, 14], [33, 12], [41, 15], [41.5, 19], [36, 17], [30, 18]], '#d9421c', { bevel: 3 });
    g.poly([[27, 26], [41, 25], [38, 31], [33, 33], [29, 30]], '#5b2015', { bevel: 3 });
    staff(g, p.hand, p.tilt, '#4b2a1a', (x, y) => {
      g.ring(x, y - 3, 4, 4, 1.6, '#c98a2b', { from: Math.PI * 0.05, to: Math.PI * 1.5 });
      g.flame(x, y - 1, 3 + Math.abs(p.cast) * 1.6, 8 + Math.abs(p.cast) * 5, p.ph + 0.3);
      g.halo(x, y - 4, 11 + Math.abs(p.cast) * 4, '#ff7a1f', 0.4);
    });
    arm(g, [39, 33], p.hand, '#9c2a1c', '#e9a878');
  });
};

const crya = (g, p) => {
  cape(g, p, '#2a5fa8', { len: 55, w: 8 });
  legs(g, p, '#bcd9f2', '#5d8fc9', 2.2);
  robe(g, p, '#6fb4ea', { hem: 10, top: 5.5, open: '#e8f5ff' });
  torso(g, p, () => {
    // cabelo comprido
    g.poly([[25, 20], [30, 14], [34, 24], [28 - p.flow * 0.5, 44], [22 - p.flow * 0.8, 42 + p.wave], [23, 30]], '#dceaf7', { bevel: 4 });
    arm(g, [27, 33], p.off, '#a9d4f5', '#f3d9cf', 2.2);
    g.poly([[26, 30], [39, 30], [38, 41], [28, 41]], '#3d86cf', { bevel: 3 });
    g.poly([[33, 31], [35.5, 35], [33, 39], [30.5, 35]], '!#d8f7ff', { line: false });
    head(g, '#f3d9cf', { eye: '#15558f', r: 7.6 });
    g.poly([[24.5, 24], [25, 15], [32, 12.5], [40, 15], [41, 21], [36, 18], [31, 18.5], [27, 26]], '#eef6ff', { bevel: 3 });
    for (const [x, h] of [[28, 6], [33, 10], [38, 6]]) g.poly([[x - 2, 15], [x, 15 - h], [x + 2, 15]], '#8fe3ff', { bevel: 1.5 });
    staff(g, p.hand, p.tilt, '#d6e6f5', (x, y) => {
      g.poly([[x, y - 11], [x + 3.6, y - 3], [x, y + 3], [x - 3.6, y - 3]], '#7fdcff', { bevel: 2 });
      g.line(x, y - 9, x, y, '!#ffffff', 0.9);
      g.halo(x, y - 4, 10 + Math.abs(p.cast) * 5, '#63d2ff', 0.42);
    });
    arm(g, [38, 33], p.hand, '#a9d4f5', '#f3d9cf', 2.2);
  });
};

const volt = (g, p) => {
  // ele soca: um punho recua até a cintura e sai reto, o outro protege
  const hand = p.cast ? [swing(p, 41, 29, 54), swing(p, 40, 36, 32)] : p.hand;
  const off = p.cast ? [swing(p, 24, 40, 21), swing(p, 40, 31, 38)] : p.off;
  legs(g, p, '#27407a', '#e8c23a', 3);
  g.poly([[25, 40 + p.bob], [40, 40 + p.bob], [40, 46 + p.bob], [36, 51 + p.wave * 2], [33, 46], [27 - p.flow * 0.5, 49], [24, 45]], '#1d2f5c', { bevel: 3 });
  torso(g, p, () => {
    g.chain([[29, 30], [23 - p.flow * 0.6, 30 + p.wave], [18 - p.flow, 33 - p.wave * 2], [13 - p.flow * 1.3, 32 + p.wave * 2]], 2.8, 1.6, '#f2c53d');
    arm(g, [26, 33], off, '#c98d62', '#7fe9ff', 2.9);
    g.poly([[24.5, 30], [41, 30], [39, 41], [27, 41]], '#c98d62', { bevel: 5 });
    g.line(29, 33, 32, 36, '!#4fd9ff', 1);
    g.line(32, 36, 30, 38, '!#4fd9ff', 1);
    g.line(37, 33, 35, 36, '!#4fd9ff', 1);
    g.cap(26, 41, 39, 41, 1.8, 1.8, '#f2c53d');
    head(g, '#c98d62', { eye: '#0c5f87' });
    g.poly([[24, 23], [21, 15], [26, 16], [25, 7], [31, 12], [34, 4], [37, 11.5], [43, 8], [41.5, 18], [36, 16.5], [29, 18]], '#fff1a1', { bevel: 3 });
    g.cap(25, 19, 41, 18.5, 1.3, 1.3, '#2c5bb8');
    g.cap(28, 30, 38, 30, 2.4, 2.4, '#f2c53d');
    arm(g, [40, 33], hand, '#c98d62', '#7fe9ff', 2.9);
    for (const [x, y] of [hand, off]) {
      g.halo(x, y, 8 + Math.abs(p.cast) * 5, '#49cfff', 0.45);
      const k = p.ph * TAU;
      g.line(x, y, x + 5 * Math.cos(k), y - 4 + 2 * Math.sin(k), '!#d7fbff', 1);
      g.line(x + 5 * Math.cos(k), y - 4 + 2 * Math.sin(k), x + 3 * Math.cos(k + 1), y - 8, '!#7fe9ff', 1);
    }
  });
};

const sylas = (g, p) => {
  cape(g, p, '#2f6b33', { len: 54, w: 10, tatter: 2 });
  legs(g, p, '#5a4326', '#38281a');
  robe(g, p, '#4d7d3a', { hem: 9, y: 51, open: '#7a5a30' });
  torso(g, p, () => {
    arm(g, [26, 33], p.off, '#3f6a30', '#c69a72');
    g.cap(26, 42, 39, 42, 1.4, 1.4, '#6b4a26');
    g.poly([[23, 29], [42, 29], [44, 35], [38, 38], [33, 35], [27, 38], [21, 35]], '#5f9a41', { bevel: 3 });
    // galhada
    for (const [s, x] of [[-1, 28], [1, 38]]) {
      g.cap(x, 14, x + s * 5, 7, 1.5, 1.1, '#cdb389');
      g.cap(x + s * 5, 7, x + s * 4, 1.5, 1.1, 0.7, '#cdb389', { line: false });
      g.cap(x + s * 4, 9, x + s * 9.5, 5, 1, 0.7, '#cdb389', { line: false });
    }
    g.ell(32, 21, 9.5, 9.5, '#3d7a35');
    g.poly([[27, 13], [36, 11], [42, 17], [43, 26], [39, 30], [36, 16]], '#4f9444', { bevel: 2 });
    g.ell(35.5, 23, 6.2, 6.2, '#2a1c14', { bias: -0.2 });
    glowEyes(g, 34, 23, '#b6ff6a');
    g.poly([[30, 27], [41, 27.5], [37, 36], [33, 34]], '#a5835a', { bevel: 3 });
    staff(g, p.hand, p.tilt, '#7a5630', (x, y) => {
      g.chain([[x, y], [x + 3, y - 4], [x + 1, y - 8], [x - 3, y - 6], [x - 2, y - 3]], 1.6, 1, '#7a5630');
      g.dot(x, y - 5, '!#c9ff7d', 1.8);
      g.ell(x + 4, y - 1, 2.6, 1.4, '#7ecb4d', { rot: 0.6 });
      g.halo(x, y - 5, 9 + Math.abs(p.cast) * 5, '#8dff57', 0.38);
    });
    arm(g, [39, 33], p.hand, '#4d7d3a', '#c69a72');
  });
};

const zephyr = (g, p) => {
  legs(g, p, '#e6f2ee', '#2f8f86', 2.5);
  g.poly([[26, 39 + p.bob], [39, 39 + p.bob], [40, 47 + p.wave], [34, 45], [28 - p.flow, 51 + p.wave * 2], [25 - p.flow * 0.6, 45]], '#3fb8a8', { bevel: 3 });
  torso(g, p, () => {
    const w = p.wave;
    g.chain([[31, 29], [24 - p.flow * 0.7, 28 + w], [17 - p.flow, 31 - w * 2], [11 - p.flow, 28 + w * 2], [6 - p.flow * 0.8, 31 - w * 2]], 2.9, 1.3, '#c8fff2');
    arm(g, [27, 33], p.off, '#2f8f86', '#e2b48f', 2.3);
    blade(g, p.off, swing(p, 2.3 - p.sw * 0.3, 2.9, 2.6));
    g.poly([[26, 30], [40, 30], [38, 41], [28, 41]], '#2f8f86', { bevel: 4 });
    g.line(28, 31, 37, 40, '#e6f2ee', 1.8);
    g.cap(27, 41, 38, 41, 1.3, 1.3, '#d7b45a');
    head(g, '#e2b48f', { eye: '#0d4f49', ear: '#e2b48f', r: 7.6 });
    g.poly([[24.5, 25], [20 - p.flow * 0.5, 17 + w], [25, 14], [32, 11], [40, 13.5], [42, 19], [36, 17], [30, 19], [28, 24]], '#1f3d4d', { bevel: 3 });
    g.cap(28, 30, 38, 30.5, 2.6, 2.4, '#c8fff2');
    arm(g, [39, 33], p.hand, '#2f8f86', '#e2b48f', 2.3);
    blade(g, p.hand, swing(p, p.tilt + 0.42 + p.sw * 0.3, -2.1, 0.45));
  });
};
const blade = (g, [x, y], a) =>
  g.with({ rot: a, px: x, py: y }, () => {
    g.poly([[x + 1, y - 1.5], [x + 9, y - 3], [x + 16, y - 6], [x + 11, y + 1], [x + 1, y + 1.5]], '#dff7f2', { bevel: 1.5 });
    g.cap(x - 2, y, x + 1.5, y, 1.2, 1.2, '#d7b45a');
  });

const nyx = (g, p) => {
  legs(g, p, '#241238', '#180b28', 2.2);
  robe(g, p, '#4c2a80', { hem: 12, top: 5.5, open: '#1f1038' });
  g.line(23, 53, 42, 53.6, '!#c77dff', 0.9);
  torso(g, p, () => {
    g.poly([[25, 22], [31, 18], [33, 30], [27 - p.flow * 0.5, 45], [20 - p.flow * 0.6, 43 + p.wave * 1.5], [23, 32]], '#2b1a4a', { bevel: 4 });
    arm(g, [27, 33], p.off, '#6a3db0', '#d8b9d9', 2.4);
    g.poly([[26, 30], [40, 30], [38, 41], [28, 41]], '#6a3db0', { bevel: 3 });
    g.ring(33, 35.5, 3, 3, 1.1, '#e7c65a');
    g.dot(33, 35.5, '!#f1b6ff', 1.4);
    head(g, '#d8b9d9', { eye: '#5b1a8c', r: 7.5 });
    g.poly([[25, 27], [26, 19], [31, 18], [28, 28]], '#2b1a4a', { bevel: 2 });
    // chapéu de bruxa com a ponta caída
    g.poly([[24, 17], [27, 9], [23, 3], [16 - p.flow * 0.4, 4 + p.wave], [24, -0.5], [33, 3], [40, 15.5]], '#3c2170', { bevel: 4 });
    g.ell(32.5, 16.5, 14, 3.4, '#4c2a80', { rot: -0.08 });
    g.cap(24.5, 14.6, 39.5, 13.6, 1.5, 1.5, '#e7c65a');
    arm(g, [38, 33], p.hand, '#6a3db0', '#d8b9d9', 2.4);
    const [x, y] = [p.hand[0] + 5, p.hand[1] - 6 + p.wave];
    const r = 3.8 + Math.max(0, p.cast) * 2.5;
    g.dot(x, y, '!#7a2fd0', r);
    g.dot(x, y, '!#120420', r * 0.68);
    g.dot(x - 1, y - 1.2, '!#f1b6ff', 0.8);
    g.ring(x, y, r + 3, (r + 3) * 0.35, 0.9, '!#e0a3ff');
    g.halo(x, y, r + 8, '#a64dff', 0.45);
  });
};

const solarius = (g, p) => {
  g.halo(33, 20, 18, '#ffcf4a', 0.28);
  g.with({ y: p.bob }, () => {
    g.ring(32, 18, 12.5, 12.5, 1.7, '#ffd65c');
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + (i * Math.PI) / 8;
      g.cap(32 + Math.cos(a) * 14, 18 + Math.sin(a) * 14, 32 + Math.cos(a) * 17, 18 + Math.sin(a) * 17, 1, 0.5, '#ffd65c');
    }
  });
  cape(g, p, '#b0361f', { len: 53, w: 9 });
  legs(g, p, '#cfc7b8', '#d99a26', 3.3);
  g.poly([[25, 40 + p.bob], [40, 40 + p.bob], [41, 47 + p.wave], [33, 51], [24, 47]], '#f4ead6', { bevel: 3 });
  torso(g, p, () => {
    arm(g, [25, 33], p.off, '#cfc7b8', '#d99a26', 3.2);
    g.poly([[23.5, 29], [42, 29], [40, 42], [26, 42]], '#efe6d3', { bevel: 5 });
    g.ell(33, 35, 3.6, 3.6, '#f2b632');
    for (let i = 0; i < 4; i++) g.line(33, 35, 33 + Math.cos((i * TAU) / 4) * 5.4, 35 + Math.sin((i * TAU) / 4) * 5.4, '#f2b632', 1);
    g.dot(33, 35, '!#fff4b8', 1.5);
    g.cap(25, 42, 40, 42, 1.5, 1.5, '#d99a26');
    g.ell(24, 31, 4.6, 4, '#f2b632');
    // elmo com fenda de luz
    g.poly([[25, 29], [24, 18], [28, 13], [34, 11.5], [40, 14.5], [42, 21], [40, 30], [33, 31]], '#efe6d3', { bevel: 5 });
    g.poly([[33, 11], [35.5, 11], [36, 30], [34, 30.5]], '#f2b632', { bevel: 1.5 });
    g.cap(31, 21.5, 40.5, 21, 1.5, 1.5, '#1a1020', { line: false });
    glowEyes(g, 32.5, 21.4, '#ffe27a', 5.2);
    g.with({ rot: p.tilt * 1.15 + 0.15, px: p.hand[0], py: p.hand[1] }, () => {
      const [x, y] = p.hand;
      g.cap(x, y - 15, x, y + 8, 1.3, 1.3, '#8a5a2a');
      g.poly([[x - 7, y - 21], [x + 7, y - 21], [x + 8, y - 13], [x - 8, y - 13]], '#f2b632', { bevel: 3 });
      g.cap(x - 6, y - 17, x + 6, y - 17, 0.9, 0.9, '!#fff4b8', { line: false });
      g.halo(x, y - 17, 11 + Math.abs(p.cast) * 5, '#ffcf4a', 0.36);
    });
    arm(g, [40, 33], p.hand, '#efe6d3', '#d99a26', 3.2);
    g.ell(41, 31, 4.8, 4.2, '#f2b632');
  });
};

const alchemius = (g, p) => {
  legs(g, p, '#2d2a22', '#1f1a16');
  // mochila de frascos
  torso(g, p, () => {
    g.poly([[16, 28], [26, 27], [26, 43], [17, 42]], '#6b4a2a', { bevel: 3 });
    g.cap(18.5, 27, 18.5, 22, 2.2, 1.6, '#a8ff5c');
    g.cap(23, 26, 23, 20, 2, 1.4, '#ff7a6b');
    g.halo(19, 23, 8, '#9dff4a', 0.32);
  });
  robe(g, p, '#4b5a2c', { hem: 10, y: 53, open: '#2b331b' });
  torso(g, p, () => {
    arm(g, [26, 33], p.off, '#3f4c25', '#8a6a42');
    g.poly([[24, 29], [41, 29], [42, 35], [33, 38], [24, 35]], '#5f7236', { bevel: 3 });
    g.line(26, 31, 39, 42, '#8a5a2a', 2);
    for (const [x, y, c] of [[30, 37, '#ff7a6b'], [34, 40, '#6bd0ff'], [38, 43, '#a8ff5c']]) g.ell(x, y, 1.8, 2.2, c);
    g.ell(32.5, 21.5, 8, 8, '#4a3a2c');
    // máscara de bico
    g.poly([[34, 18], [40, 19.5], [52, 28.5], [38, 27.5], [33, 27]], '#d8c39a', { bevel: 3 });
    g.line(41, 25.6, 50, 28, '#5b4630', 0.8);
    g.ell(36, 20.5, 3.1, 3.1, '#3a2c1c');
    g.dot(36, 20.5, '!#b9ff57', 2.1);
    g.dot(35.3, 19.7, '!#ffffff', 0.7);
    g.halo(36, 20.5, 7, '#9dff4a', 0.32);
    // chapéu de abas largas
    g.ell(32, 14.5, 14.5, 3.2, '#2f281e', { rot: 0.05 });
    g.poly([[24.5, 14], [26, 4.5], [39, 4.5], [41, 14]], '#3d3427', { bevel: 4 });
    g.cap(25.5, 12, 40, 12, 1.4, 1.4, '#8fbf3a');
    arm(g, [39, 33], p.hand, '#4b5a2c', '#8a6a42');
    const [x, y] = [p.hand[0] + 2, p.hand[1] - 5];
    g.cap(x, y - 5, x, y - 1, 1.3, 1.5, '#dfeee0');
    g.ell(x, y + 1, 3.9, 3.7, '#9be84a');
    g.dot(x - 1.2, y, '!#f1ffd0', 0.9);
    g.halo(x, y, 9 + Math.abs(p.cast) * 6, '#9dff4a', 0.42);
    if (p.cast) for (let i = 0; i < 3; i++) g.dot(x + (i - 1) * 3, y - 8 - ((p.ph * 9 + i * 3) % 7), '!#c8ff7d', 1.1);
  });
};

const chronos = (g, p) => {
  const spin = p.ph * (TAU / 12);
  g.with({ y: p.bob }, () => {
    g.halo(32, 22, 21, '#ffd257', 0.2);
    g.ring(32, 21, 15, 15, 2.4, '#d9a434');
    for (let i = 0; i < 12; i++) {
      const a = spin + (i * TAU) / 12;
      g.cap(32 + Math.cos(a) * 16, 21 + Math.sin(a) * 16, 32 + Math.cos(a) * 18.5, 21 + Math.sin(a) * 18.5, 1.3, 1, '#f0c45a');
    }
  });
  legs(g, p, '#1f2a52', '#141a35', 2.2);
  robe(g, p, '#2b3a75', { hem: 11.5, open: '#d9cfae' });
  g.line(23, 52.8, 42, 53.6, '#e3b445', 1.4);
  torso(g, p, () => {
    arm(g, [26, 33], p.off, '#3a4d95', '#dcb193');
    g.poly([[24, 29], [41, 29], [42, 36], [33, 40], [23, 36]], '#3a4d95', { bevel: 3 });
    g.line(24, 36, 33, 40, '#e3b445', 1.3);
    g.line(33, 40, 42, 36, '#e3b445', 1.3);
    head(g, '#dcb193', { eye: '#27408b' });
    // sobrancelha, cabelo e barba longa
    g.poly([[24.5, 25], [24, 16], [30, 12], [38, 13], [41, 18], [34, 16.5], [29, 19], [28, 26]], '#eceff5', { bevel: 3 });
    g.cap(34, 19.5, 41, 19, 0.9, 0.9, '#ffffff');
    g.poly([[29, 25], [41, 25], [41, 31], [37 - p.flow * 0.3, 42 + p.wave], [33 - p.flow * 0.3, 39], [29, 32]], '#eceff5', { bevel: 4 });
    g.cap(26, 14, 40, 13.6, 1.3, 1.3, '#e3b445');
    g.dot(33.5, 13, '!#8fe9ff', 1.5);
    // cajado em forma de ponteiro
    staff(g, p.hand, p.tilt, '#c99a3a', (x, y) => {
      g.ring(x, y - 3, 3.6, 3.6, 1.4, '#f0c45a');
      g.poly([[x - 2, y - 6], [x, y - 14], [x + 2, y - 6]], '#fff0b8', { bevel: 1.5 });
      g.dot(x, y - 3, '!#8fe9ff', 1.7);
      g.halo(x, y - 5, 10 + Math.abs(p.cast) * 5, '#7fe0ff', 0.36);
    });
    arm(g, [39, 33], p.hand, '#2b3a75', '#dcb193');
  });
};

/** Rastro do braço no quadro do golpe, na cor de cada mago. */
const trail = (draw, color) => (g, p) => {
  draw(g, p);
  if (!p.smear) return;
  g.ring(38, 34, 25, 23, 2.6, `!${color}`, { from: 4.75, to: 6.05 });
  g.ring(38, 34, 22, 20, 1, '!#ffffff', { from: 5.2, to: 6 });
};

export const MAGES = {
  char_petrus: petrus, char_ignis: trail(ignis, '#ffb347'), char_crya: trail(crya, '#8fe3ff'), char_volt: volt,
  char_sylas: trail(sylas, '#a8ff6a'), char_zephyr: trail(zephyr, '#b7fff0'), char_nyx: trail(nyx, '#c77dff'),
  char_solarius: trail(solarius, '#ffd65c'), char_alchemius: trail(alchemius, '#b9ff57'), char_chronos: trail(chronos, '#8fe9ff')
};
