// Magias exclusivas de cada mago (config/heroSkills.js) e os ícones que não vêm delas.
const TAU = Math.PI * 2;
const polar = (cx, cy, r, a, squash = 1) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r * squash];
/** Sempre o mesmo "acaso": a arte precisa sair igual em toda geração. */
const noise = (i) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const shard = (g, x, y, w, h, color, rot = 0) =>
  g.with({ px: x, py: y, rot }, () => {
    g.poly([[x - w, y], [x - w * 0.8, y - h * 0.66], [x, y - h], [x + w * 0.8, y - h * 0.6], [x + w, y]], color, { bevel: w * 0.9 });
    g.line(x - w * 0.3, y - h * 0.78, x - w * 0.3, y - h * 0.2, '!#ffffff', 0.9);
  });

const swirl = (g, cx, cy, arms, from, to, twist, color, width) => {
  for (let k = 0; k < arms; k++) {
    const pts = Array.from({ length: 12 }, (_, i) => polar(cx, cy, from + ((to - from) * i) / 11, (k / arms) * TAU + (i / 11) * twist));
    g.chain(pts, width, width * 0.3, color, { line: false });
  }
};

export const HERO_PROPS = {
  lore_page: [40, 44, (g) => {
    g.halo(20, 22, 20, '#ffcf4a', 0.42);
    g.poly([[7, 6], [30, 3], [34, 36], [11, 40]], '#e2cf9e', { bevel: 3 });
    g.poly([[24, 4], [30, 3], [31, 10]], '#b59a62', { bevel: 1 });
    for (const y of [13, 18, 23]) g.line(12, y, 27, y - 2, '#7a5a34', 1.3);
    g.ell(25, 31, 4.6, 4.6, '#c23b2e');
    g.dot(24, 30, '!#ffb0a0', 1.4);
  }],
  hero_stone: [46, 56, (g) => {
    g.poly([[5, 53], [4, 28], [10, 11], [21, 3], [34, 9], [41, 27], [42, 53]], '#8d8478', { bevel: 10 });
    g.poly([[2, 54], [6, 45], [14, 48], [13, 55]], '#6b625c', { bevel: 3 });
    g.poly([[32, 55], [35, 46], [44, 47], [45, 54]], '#6b625c', { bevel: 3 });
    g.chain([[20, 13], [26, 22], [19, 30], [25, 42]], 1.3, 0.8, '!#ffb52e');
    g.line(26, 22, 34, 25, '!#ffe27a', 1.2);
    g.line(19, 30, 11, 33, '!#ffb52e', 1.1);
    g.halo(22, 27, 20, '#ff9d1f', 0.18);
  }],
  hero_crack: [72, 34, (g) => {
    g.halo(36, 17, 32, '#ff9d1f', 0.24);
    g.poly([[1, 17], [14, 10], [24, 14], [37, 7], [48, 13], [60, 10], [71, 17], [58, 23], [47, 20], [35, 27], [23, 20], [13, 24]], '!#2a1810', { line: false });
    g.chain([[5, 17], [15, 15], [24, 18], [37, 14], [48, 17], [60, 15], [67, 17]], 2, 1, '!#ffb52e');
    g.chain([[15, 15], [24, 18], [37, 14], [48, 17]], 0.8, 0.8, '!#fff2a8');
    for (const [x, y, r] of [[18, 7, 3.4], [44, 5, 3], [30, 29, 3.4], [55, 27, 2.6]]) g.ell(x, y, r, r * 0.8, '#8d8478');
  }],
  hero_ember: [68, 46, (g) => {
    g.halo(34, 27, 30, '#ff6a14', 0.4);
    g.ell(34, 34, 25, 8, '!#3a120c', { line: false });
    for (let i = 0; i < 9; i++) {
      const [x, y] = polar(34, 34, 20 * (0.35 + noise(i) * 0.65), i * 2.4, 0.3);
      g.dot(x, y, i % 2 ? '!#ff8a1f' : '!#ffcf4a', 1.7);
    }
    for (const [x, y, w, h, t] of [[17, 33, 5, 14, 0.1], [51, 33, 5, 15, 0.6], [27, 36, 6, 21, 0.35], [41, 36, 6, 19, 0.8]]) g.flame(x, y, w, h, t);
  }],
  hero_phoenix: [64, 52, (g) => {
    g.halo(34, 26, 27, '#ff7a1f', 0.45);
    for (const d of [-1, 1]) {
      g.poly([[40, 26], [34, 26 + d * 11], [24, 26 + d * 22], [9, 26 + d * 25], [17, 26 + d * 17], [6, 26 + d * 15], [18, 26 + d * 9], [10, 26 + d * 6], [26, 26 + d * 2]], '!#e8431f', { line: false });
      g.poly([[38, 26], [32, 26 + d * 9], [23, 26 + d * 17], [22, 26 + d * 10], [28, 26 + d * 3]], '!#ffb52e', { line: false });
    }
    g.poly([[28, 26], [12, 21], [2, 26], [12, 31]], '!#ff8a1f', { line: false });
    g.poly([[24, 26], [34, 20], [48, 20], [55, 24], [63, 26], [55, 28], [48, 32], [34, 32]], '!#ffcf4a', { line: false });
    g.ell(43, 26, 9, 4, '!#fff6d0');
    g.dot(51, 24, '#3a120c', 1.4);
    g.dot(51, 28, '#3a120c', 1.4);
  }],
  hero_crystal: [48, 56, (g) => {
    g.halo(24, 32, 23, '#63d2ff', 0.34);
    shard(g, 13, 51, 5.5, 25, '#4fb4e8', -0.32);
    shard(g, 36, 51, 5.5, 22, '#4fb4e8', 0.36);
    shard(g, 24, 53, 8.5, 48, '#8adcff');
    shard(g, 17, 54, 4, 13, '#c4efff', -0.2);
    shard(g, 32, 54, 4, 15, '#c4efff', 0.18);
  }],
  hero_snow: [120, 122, (g) => {
    for (let i = 0; i < 9; i++) g.halo(12 + i * 11, 61, 6 + i * 6, '#9fe2ff', 0.24);
    for (let i = 0; i < 8; i++) {
      const [x, y] = polar(0, 61, 48 + noise(i + 90) * 58, (i / 7 - 0.5) * 0.85);
      for (let k = 0; k < 3; k++) g.line(...polar(x, y, 5.5, k * 1.047), ...polar(x, y, 5.5, k * 1.047 + Math.PI), '!#e4f7ff', 1.5);
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 0.9;
      const [x1, y1] = polar(0, 61, 30 + noise(i) * 24, a);
      const [x2, y2] = polar(0, 61, 82 + noise(i + 9) * 32, a);
      g.line(x1, y1, x2, y2, i % 2 ? '!#bdeaff' : '!#ffffff', 1.3);
    }
    for (let i = 0; i < 26; i++) {
      const r = 26 + noise(i + 30) * 88;
      const [x, y] = polar(0, 61, r, (noise(i + 60) - 0.5) * 0.98);
      const s = 1.2 + r / 42;
      g.line(x - s, y, x + s, y, '!#ffffff', 1.1);
      g.line(x, y - s, x, y + s, '!#ffffff', 1.1);
    }
  }],
  hero_rod: [36, 80, (g) => {
    g.halo(18, 14, 17, '#ffe45c', 0.5);
    g.poly([[7, 72], [29, 72], [33, 78], [3, 78]], '#5a5470', { bevel: 3 });
    g.poly([[14, 20], [22, 20], [25, 73], [11, 73]], '#7d7a96', { bevel: 4 });
    for (const y of [30, 42, 54]) {
      g.cap(9, y, 27, y, 2.4, 2.4, '#d8923a');
      g.line(10, y - 0.8, 24, y - 0.8, '!#ffe0a0', 0.8);
    }
    g.ell(18, 14, 8, 8, '#f2c832');
    g.dot(18, 14, '!#fff6c0', 4.6);
    g.chain([[25, 10], [30, 13], [28, 17], [34, 20]], 1, 0.7, '!#fff27a');
    g.chain([[11, 10], [6, 8], [8, 4], [2, 3]], 1, 0.7, '!#fff27a');
  }],
  hero_fist: [58, 46, (g) => {
    g.halo(34, 23, 23, '#ffe45c', 0.42);
    g.poly([[1, 18], [17, 14], [17, 32], [1, 28], [8, 23]], '!#f2a81f', { line: false });
    g.poly([[16, 11], [38, 7], [50, 11], [55, 20], [54, 31], [46, 38], [26, 38], [15, 33]], '#f2c832', { bevel: 7 });
    for (const y of [12, 19, 26, 33]) g.cap(45, y, 51, y, 3.4, 3.4, '#ffdf5c');
    g.cap(26, 33, 41, 29, 4, 4.4, '#ffdf5c');
    g.chain([[20, 16], [28, 20], [24, 24], [34, 27]], 1.2, 0.8, '!#ffffff');
  }],
  hero_roots: [100, 76, (g) => {
    g.halo(50, 44, 42, '#7dde3a', 0.22);
    g.ell(50, 46, 42, 22, '!#2a1d12', { line: false });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2;
      const [x1, y1] = polar(50, 47, 40, a, 0.52);
      const [x2, y2] = polar(50, 45, 25, a + 0.5, 0.52);
      const lift = 13 + noise(i) * 14;
      g.chain([[x1, y1], [(x1 + x2) / 2, y1 - lift * 0.7], [x2, y2 - lift], [x2 + (50 - x2) * 0.35, y2 - lift * 0.55]], 3.6, 0.9, i % 2 ? '#6b4a2a' : '#7d5a30');
      g.poly([[x2 - 3, y2 - lift - 1], [x2, y2 - lift - 8], [x2 + 4, y2 - lift]], '#8fdc5c', { bevel: 1.4 });
    }
    for (let i = 0; i < 8; i++) {
      const [x, y] = polar(50, 47, 9 + noise(i + 20) * 18, i * 1.9, 0.5);
      g.dot(x, y, '!#c8ff6a', 1.4);
    }
  }],
  hero_tornado: [92, 108, (g) => {
    g.halo(46, 52, 42, '#7ff0d8', 0.2);
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const rx = 7 + t * 34;
      const y = 100 - t * 88;
      const x = 46 + Math.sin(t * 5) * 5;
      g.ring(x, y, rx, 3 + t * 6, 4.2, i % 2 ? '!#8ae8d4' : '!#d9fff6', { from: 0.2 + noise(i) * 0.7, to: 4.4 + noise(i + 5) * 1.4 });
      g.ring(x, y + 3, rx * 0.8, 2 + t * 4, 1.6, '!#3fae9c', { from: 0, to: 3.1 });
    }
    for (const [x, y, r] of [[14, 60, 2.4], [80, 44, 2.8], [70, 80, 2]]) g.ell(x, y, r, r, '#8d8478');
  }],
  hero_slash: [84, 24, (g) => {
    g.halo(42, 12, 30, '#a5fff0', 0.2);
    g.poly([[1, 15], [20, 6], [44, 2], [66, 5], [83, 12], [62, 10], [42, 9], [21, 12]], '!#8ff5e2', { line: false });
    g.poly([[14, 11], [42, 4.6], [68, 8], [42, 7]], '!#ffffff', { line: false });
  }],
  hero_eye: [64, 48, (g) => {
    g.halo(32, 24, 25, '#a64dff', 0.45);
    g.poly([[2, 24], [15, 11], [32, 5], [49, 11], [62, 24], [49, 37], [32, 43], [15, 37]], '#4a1f7a', { bevel: 5 });
    g.poly([[9, 24], [20, 14], [32, 11], [44, 14], [55, 24], [44, 34], [32, 37], [20, 34]], '!#f0d8ff', { line: false });
    g.dot(32, 24, '!#a64dff', 11.6);
    g.dot(32, 24, '!#d49aff', 8);
    g.poly([[32, 14], [35.4, 24], [32, 34], [28.6, 24]], '!#12041f', { line: false });
    g.dot(27.5, 19, '!#ffffff', 2);
    for (const x of [18, 32, 46]) g.poly([[x - 2.6, 9 + Math.abs(x - 32) * 0.16], [x + (x - 32) * 0.18, 0.5 + Math.abs(x - 32) * 0.1], [x + 2.6, 9 + Math.abs(x - 32) * 0.16]], '#7a3fc0', { bevel: 1.5 });
  }],
  hero_portal: [84, 84, (g) => {
    g.halo(42, 42, 41, '#a64dff', 0.4);
    g.dot(42, 42, '!#12041f', 30);
    swirl(g, 42, 42, 5, 5, 30, 2.6, '!#7a35d0', 3);
    swirl(g, 42, 42, 5, 9, 29, 2.6, '!#d49aff', 1.1);
    g.ring(42, 42, 32, 32, 4.4, '#8a45e0');
    for (let i = 0; i < 6; i++) g.dot(...polar(42, 42, 32, (i / 6) * TAU), '!#f0d8ff', 2.4);
  }],
  hero_beam: [256, 48, (g) => {
    for (let i = 0; i < 17; i++) g.halo(8 + i * 15, 24, 11 + i * 0.6, '#ffcf4a', 0.32);
    g.poly([[0, 21], [40, 16], [246, 13], [256, 24], [246, 35], [40, 32], [0, 27]], '!#ffb52e', { line: false });
    g.poly([[4, 23], [44, 19.6], [242, 18], [250, 24], [242, 30], [44, 28.4], [4, 25]], '!#ffe9a0', { line: false });
    g.line(10, 24, 240, 24, '!#ffffff', 5);
    for (let i = 0; i < 9; i++) g.dot(30 + i * 25, 24 + (noise(i) - 0.5) * 34, '!#fff2c0', 1.7);
  }],
  hero_shield: [92, 92, (g) => {
    g.halo(46, 46, 45, '#ffcf4a', 0.3);
    g.ring(46, 46, 40, 40, 3, '!#ffd65c');
    g.ring(46, 46, 35, 35, 1, '!#fff2c0');
    for (let i = 0; i < 12; i++) {
      g.with({ px: 46, py: 46, rot: (i / 12) * TAU }, () => g.poly([[41.6, 7], [46, i % 3 ? 3 : 0], [50.4, 7], [46, 12]], '!#ffb52e', { line: false }));
    }
  }],
  hero_grenade: [30, 34, (g) => {
    g.halo(15, 20, 15, '#c4ff5c', 0.3);
    g.ell(15, 21, 11, 11, '#4d5a3a');
    g.ring(15, 21, 10, 4, 2, '#f2b632');
    for (const [x, c] of [[8.5, '!#ff8a1f'], [15, '!#8aff5c'], [21.5, '!#63d2ff']]) g.dot(x, 24, c, 2.1);
    g.cap(15, 8, 15, 11, 3.6, 3.8, '#8b93a3');
    g.chain([[16, 6], [20, 3], [24, 5]], 1.1, 0.8, '#c9a46a');
    g.dot(25, 5, '!#ffe27a', 2.2);
    g.dot(11, 15.6, '!#ffffff', 1.4);
  }],
  hero_mist: [92, 92, (g) => {
    for (let i = 0; i < 11; i++) {
      const [x, y] = polar(46, 46, i ? 14 + noise(i) * 13 : 0, i * 2.4);
      g.halo(x, y, 17 + noise(i + 4) * 7, i % 3 ? '#8ccf2e' : '#5c9a24', 0.5);
    }
    for (let i = 0; i < 12; i++) g.dot(...polar(46, 46, 10 + noise(i + 40) * 27, i * 2.7), i % 2 ? '!#d9ff7a' : '!#a4e83c', 1.1 + noise(i) * 1.5);
    g.dot(38, 41, '!#24400f', 4.4);
    g.dot(54, 41, '!#24400f', 4.4);
    g.poly([[44, 50], [48, 50], [46, 46]], '!#24400f', { line: false });
    for (const x of [40, 46, 52]) g.line(x, 55, x, 60, '!#24400f', 2);
  }],
  hero_clock: [132, 132, (g) => {
    g.halo(66, 66, 63, '#7fc8ff', 0.26);
    g.ring(66, 66, 60, 60, 2.6, '!#fcd34d');
    g.ring(66, 66, 53, 53, 1, '!#bfe6ff');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.line(...polar(66, 66, i % 3 ? 47 : 41, a), ...polar(66, 66, 52, a), '!#fcd34d', i % 3 ? 1.6 : 3);
    }
    g.line(66, 66, ...polar(66, 66, 38, -TAU / 4), '!#fff2c0', 2.6);
    g.line(66, 66, ...polar(66, 66, 25, 0.5), '!#fff2c0', 3.2);
    g.dot(66, 66, '!#fcd34d', 4);
  }]
};

/** Efeitos de luz ficam sem contorno; objetos sólidos têm. */
export const NO_OUTLINE = /^hero_(snow|beam|mist|slash|crack|clock|shield|ember|tornado)$/;

const GOLD = '#f2b632';
const person = (g, color, x = 16) => {
  g.poly([[x - 9, 31], [x - 7, 17], [x, 13], [x + 7, 17], [x + 9, 31]], color, { bevel: 4 });
  g.ell(x, 9.6, 5.6, 6, '#e9c6a4');
};

export const HERO_ICONS = {
  living_wall: 'hero_stone', seismic_fist: ['hero_crack', -0.7, 1.25], ember_trail: 'hero_ember', lesser_phoenix: ['hero_phoenix', -0.6, 1.1],
  ice_garden: 'hero_crystal', lightning_rod: 'hero_rod', thunder_fist: 'hero_fist',
  hungry_roots: ['hero_roots', 0, 1.15], wandering_tornado: 'hero_tornado', void_eye: 'hero_eye', twin_portal: 'hero_portal',
  solar_shield: 'hero_shield', unstable_grenade: 'hero_grenade', still_zone: 'hero_clock',
  blizzard_breath: (g) => {
    g.halo(16, 16, 16, '#63d2ff', 0.35);
    for (let k = 0; k < 6; k++) {
      g.with({ px: 16, py: 16, rot: (k / 6) * TAU }, () => {
        g.line(16, 16, 16, 3, '#c4efff', 2.4);
        g.line(16, 7.6, 12.4, 4.4, '#c4efff', 1.6);
        g.line(16, 7.6, 19.6, 4.4, '#c4efff', 1.6);
      });
    }
    g.dot(16, 16, '!#ffffff', 2.4);
  },
  plague_mist: (g) => {
    g.halo(16, 16, 16, '#9dff4a', 0.4);
    for (const [x, y, r] of [[7, 20, 6], [25, 20, 6], [16, 23, 7], [10, 12, 7], [22, 12, 7], [16, 10, 8]]) g.ell(x, y, r, r * 0.92, '#7fb82e', { line: false });
    for (const x of [11.4, 20.6]) g.ell(x, 14, 3, 3.6, '!#1c300c');
    g.poly([[14.6, 20], [17.4, 20], [16, 17.4]], '!#1c300c', { line: false });
    for (const x of [12, 16, 20]) g.line(x, 23, x, 26, '!#1c300c', 1.6);
  },
  pack_call: (g) => {
    g.halo(16, 16, 16, '#7ff0d8', 0.3);
    g.poly([[4, 4], [11, 9], [21, 9], [28, 4], [27, 17], [20, 26], [16, 30], [12, 26], [5, 17]], '#8fb8c4', { bevel: 5 });
    g.poly([[12, 20], [20, 20], [16, 29]], '#dff5f5', { bevel: 2 });
    g.poly([[14, 24], [18, 24], [16, 27]], '#241a2e', { line: false });
    for (const x of [10.6, 21.4]) g.dot(x, 16, '!#7dffe0', 1.8);
  },
  thousand_cuts: (g) => {
    for (const [x1, y1, x2, y2] of [[3, 26, 27, 4], [8, 31, 30, 13], [2, 15, 18, 2]]) {
      g.cap(x1, y1, x2, y2, 0.5, 2, '#8ff5e2');
      g.line(x1 + 3, y1 - 3, x2 - 1, y2 + 0.6, '!#ffffff', 1);
    }
  },
  dawn_lance: (g) => {
    g.halo(16, 16, 16, '#ffcf4a', 0.45);
    g.cap(4, 28, 22, 10, 1.6, 1.8, '#b5762a');
    g.poly([[17, 9], [30, 2], [23, 15], [20, 12]], '#ffe27a', { bevel: 2.4 });
    g.line(20, 11, 28, 4, '!#ffffff', 1.2);
    for (const [x, y] of [[8, 9], [23, 24], [13, 4]]) g.dot(x, y, '!#ffe27a', 1.4);
  },
  temporal_echo: (g) => {
    const glass = (x, y, k, frame, sand) => g.with({ px: 16, py: 16, x, y, sx: k, sy: k }, () => {
      g.poly([[9, 5], [23, 5], [17.6, 16], [23, 27], [9, 27], [14.4, 16]], sand, { bevel: 3 });
      for (const cy of [4, 28]) g.cap(8, cy, 24, cy, 2, 2, frame);
    });
    glass(8, -5, 0.62, '#5a4a8c', '#8fb2e0');
    glass(3, -1, 0.74, '#8a6a2a', '#a9d0f2');
    glass(-4.4, 2.6, 0.86, GOLD, '#dff2ff');
  },
  basalt_skin: (g) => {
    g.poly([[16, 2], [28, 7], [27, 19], [16, 30], [5, 19], [4, 7]], '#5d5a63', { bevel: 5 });
    g.chain([[10, 7], [15, 14], [11, 19], [17, 26]], 1.2, 0.9, '!#ffb52e');
    g.line(15, 14, 23, 11, '!#ffb52e', 1.3);
  },
  combustion: (g) => {
    g.halo(16, 18, 16, '#ff6a14', 0.45);
    g.flame(16, 27, 11, 25, 0.2);
    g.flame(6, 28, 4, 11, 0.7);
    g.flame(26, 28, 4, 12, 0.4);
  },
  shatter: (g) => {
    g.halo(16, 16, 15, '#63d2ff', 0.3);
    for (let i = 0; i < 6; i++) g.with({ px: 16, py: 16, rot: (i / 6) * TAU }, () => g.poly([[13.6, 10], [16, 1], [18.4, 10], [16, 12.6]], i % 2 ? '#6fcdf5' : '#c4efff', { bevel: 1.6 }));
    g.dot(16, 16, '!#ffffff', 2.4);
  },
  overcharge: (g) => {
    g.poly([[6, 7], [26, 7], [26, 30], [6, 30]], '#5a5470', { bevel: 3 });
    g.cap(13, 4.6, 19, 4.6, 2.2, 2.2, '#9fb0c4');
    g.poly([[9, 12], [23, 12], [23, 27], [9, 27]], '!#2a2440', { line: false });
    g.poly([[18, 10], [10, 20], [15, 20], [13, 29], [22, 17], [17, 17], [20, 10]], '!#ffe45c', { line: false });
  },
  wild_bond: (g) => {
    g.poly([[16, 30], [4, 18], [3, 11], [8, 6], [13, 6.4], [16, 10], [19, 6.4], [24, 6], [29, 11], [28, 18]], '#5fae3a', { bevel: 5 });
    g.ell(16, 20, 5, 4, '#e9f5cf');
    for (const [x, y] of [[9.6, 15], [13.8, 12], [18.2, 12], [22.4, 15]]) g.ell(x, y, 2.1, 2.7, '#e9f5cf');
  },
  tailwind: (g) => {
    g.poly([[3, 29], [7, 15], [16, 6], [29, 2], [26, 13], [17, 22]], '#a5efe0', { bevel: 3 });
    for (const [x1, y1, x2, y2] of [[10, 22, 24, 7], [9, 17, 13, 18], [15, 11, 18, 13]]) g.line(x1, y1, x2, y2, '#2f8f80', 1.2);
    g.line(3, 29, 12, 20, '#2f8f80', 1.6);
  },
  dark_pact: (g) => {
    g.halo(16, 16, 16, '#a64dff', 0.4);
    g.poly([[8, 3], [27, 5], [25, 29], [6, 27]], '#d9c49a', { bevel: 2.4 });
    for (const y of [10, 14]) g.line(11, y, 22, y + 1, '#6b4a2a', 1.2);
    g.ell(18, 22, 4.6, 4.6, '#8a35c8');
    g.dot(18, 22, '!#f0c8ff', 1.6);
  },
  oath: (g) => {
    g.halo(16, 13, 15, '#ffcf4a', 0.42);
    person(g, '#d99a26');
    g.ring(16, 4, 6.4, 2.2, 1.6, '!#ffe27a');
    g.poly([[16, 17], [22, 19.4], [21, 26], [16, 30], [11, 26], [10, 19.4]], '#fff0b8', { bevel: 2 });
  },
  transmutation: (g) => {
    g.halo(16, 18, 15, '#9dff4a', 0.3);
    g.cap(16, 3, 16, 10, 2.8, 3, '#dfeee0');
    g.poly([[13, 9], [19, 9], [28, 28], [4, 28]], '#7fc92e', { bevel: 5 });
    for (const [x, y, r] of [[12, 24, 3], [20, 24.6, 3], [16, 19.6, 2.8]]) g.ell(x, y, r, r, GOLD);
  },
  rewind: (g) => {
    g.ring(17, 17, 11, 11, 4, '#fcd34d', { from: 0, to: 4.4 });
    g.poly([[10, 1], [12, 13], [1, 8]], '#fcd34d', { bevel: 2 });
    g.line(17, 17, 17, 10.4, '#e9e0cf', 2);
    g.line(17, 17, 22, 19, '#e9e0cf', 2);
  }
};
