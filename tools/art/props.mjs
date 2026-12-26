// Objetos, projéteis, perigos e enfeites de chão.
const TAU = Math.PI * 2;

const crystal = (g, x, y, w, h, color, tilt = 0) =>
  g.with({ rot: tilt, px: x, py: y }, () => {
    g.poly([[x - w, y], [x - w * 0.8, y - h * 0.7], [x, y - h], [x + w * 0.8, y - h * 0.62], [x + w, y]], color, { bevel: w * 0.9 });
    g.line(x - w * 0.25, y - h * 0.8, x - w * 0.25, y - h * 0.25, '!#ffffff', 0.7);
  });
const stone = (g, x, y, w, h, color) =>
  g.poly([[x - w, y], [x - w * 0.9, y - h * 0.6], [x - w * 0.35, y - h], [x + w * 0.45, y - h * 0.92], [x + w, y - h * 0.45], [x + w * 0.9, y + h * 0.1]], color, { bevel: 4 });
const tuft = (g, x, y, color, n = 5, h = 9) => {
  for (let i = 0; i < n; i++) {
    const s = i - (n - 1) / 2;
    g.cap(x + s * 1.6, y, x + s * 3, y - h + Math.abs(s) * 1.8, 1, 0.45, color, { line: false });
  }
};

/** nome: [largura, altura, desenho] */
export const PROPS = {
  petrus_rock_arm: [32, 32, (g) => {
    g.cap(5, 16, 12, 16, 4, 5.4, '#6b625c');
    g.poly([[10, 9], [17, 6.5], [26, 9], [28, 16], [25, 23], [16, 25], [10, 22]], '#8d8478', { bevel: 5 });
    for (const y of [12, 16.5, 21]) g.line(21, y, 27, y, '#4a433d', 1);
    g.line(13, 9, 13, 23, '!#ffb52e', 1.6);
    g.halo(14, 16, 12, '#ff9d1f', 0.22);
  }],
  treasure_chest: [48, 48, (g) => {
    g.halo(24, 26, 23, '#ffcf4a', 0.24);
    g.poly([[7, 24], [41, 24], [40, 41], [8, 41]], '#8a4f26', { bevel: 5 });
    g.poly([[6, 25], [7, 15], [13, 9], [35, 9], [41, 15], [42, 25]], '#a9632f', { bevel: 6 });
    for (const x of [11, 24, 37]) {
      g.poly([[x - 2.4, 10], [x + 2.4, 10], [x + 2.4, 41], [x - 2.4, 41]], '#f2b632', { bevel: 2 });
    }
    g.cap(6.5, 24.5, 41.5, 24.5, 1.5, 1.5, '#d99a26');
    g.ell(24, 26, 4.4, 5, '#ffd65c');
    g.dot(24, 25.4, '#3a1d12', 1.4);
    g.line(24, 26, 24, 28.6, '#3a1d12', 1.3);
    g.line(9, 23, 39, 23, '!#fff2a8', 0.8);
  }],
  pet_cage: [64, 64, (g) => {
    g.halo(32, 34, 30, '#5fffb0', 0.18);
    g.ell(32, 54, 21, 5, '#4d6b5c');
    for (const x of [13, 22, 32, 42, 51]) g.cap(x, 53, 32 + (x - 32) * 0.86, 22, 1.2, 1.2, '#9fb8ab');
    g.ring(32, 22, 17, 5, 2.4, '#7f9a8c');
    g.chain([[15, 21], [20, 13], [32, 9], [44, 13], [49, 21]], 1.7, 1.7, '#9fb8ab');
    g.ring(32, 6, 3.4, 3.4, 1.6, '#f2b632');
    g.poly([[27, 36], [37, 36], [37, 45], [27, 45]], '#f2b632', { bevel: 3 });
    g.dot(32, 40, '#3a1d12', 1.5);
  }],
  xp_gem: [20, 20, (g) => {
    g.halo(10, 10, 10, '#4fc8ff', 0.3);
    g.poly([[10, 2], [16, 9], [10, 18], [4, 9]], '#3aa8f0', { bevel: 3.4 });
    g.line(8.4, 6, 7, 9, '!#ffffff', 1);
  }],
  super_xp_gem: [32, 32, (g) => {
    g.halo(16, 16, 16, '#a78bff', 0.34);
    g.poly([[9, 5], [23, 5], [29, 12], [16, 29], [3, 12]], '#7c5cf0', { bevel: 5 });
    g.line(3.5, 12, 28.5, 12, '#cfc4ff', 1);
    g.line(11, 7, 8, 10.4, '!#ffffff', 1.4);
    g.ring(16, 15, 14.6, 14.6, 0.9, '!#ffe27a', { from: 0.3, to: 1.4 });
  }],
  proj_rock: [28, 28, (g) => {
    g.poly([[14, 2], [22, 5], [26, 13], [22, 23], [13, 26], [4, 21], [2, 12], [7, 4]], '#8d8478', { bevel: 7 });
    g.line(8, 9, 14, 14, '!#ffb52e', 1.5);
    g.line(14, 14, 12, 21, '!#ffb52e', 1.4);
    g.line(14, 14, 21, 12, '!#ffe27a', 1.4);
  }],
  proj_fireball: [40, 24, (g) => {
    g.halo(28, 12, 12, '#ff7a1f', 0.4);
    g.poly([[2, 12], [12, 8.6], [8, 5], [20, 4.6], [30, 3.6], [37, 12], [30, 20.4], [18, 19.6], [7, 19.6], [13, 15.6]], '!#e8431f', { line: false });
    g.poly([[10, 12], [22, 7], [30, 6.4], [35, 12], [30, 17.6], [20, 17]], '!#ff8a1f', { line: false });
    g.ell(28.4, 12, 4.8, 4, '!#ffe27a');
    g.ell(30, 11.4, 2, 1.8, '!#ffffff');
  }],
  proj_icelance: [42, 18, (g) => {
    g.halo(28, 9, 9, '#63d2ff', 0.34);
    g.poly([[2, 9], [12, 6], [25, 2.4], [40, 9], [25, 15.6], [12, 12]], '#6fcdf5', { bevel: 4 });
    g.line(12, 8.6, 36, 8.6, '!#ffffff', 1.1);
    g.poly([[9, 7], [4, 2.6], [14, 5.6]], '#c4efff', { bevel: 1 });
    g.poly([[9, 11], [4, 15.4], [14, 12.4]], '#c4efff', { bevel: 1 });
  }],
  proj_thorn: [32, 18, (g) => {
    g.poly([[3, 9], [12, 5.4], [30, 9], [12, 12.6]], '#4fa83a', { bevel: 3 });
    for (const [x, d] of [[9, -1], [15, 1], [20, -1]]) g.poly([[x, 9 + d * 2], [x - 3, 9 + d * 7.4], [x + 3.6, 9 + d * 2]], '#8fdc5c', { bevel: 1.2 });
    g.line(8, 8.4, 26, 8.8, '!#d9ff9d', 0.9);
  }],
  proj_chakram: [34, 34, (g) => {
    for (let i = 0; i < 4; i++) {
      g.with({ rot: (i * TAU) / 4, px: 17, py: 17 }, () => g.poly([[19, 10], [27, 4], [33, 9], [27, 11], [24, 16]], '#d9f7f0', { bevel: 2 }));
    }
    g.ring(17, 17, 8.4, 8.4, 3.4, '#3fc4b2');
    g.ring(17, 17, 4.6, 4.6, 0.9, '!#eafffb');
  }],
  proj_void_orb: [32, 32, (g) => {
    g.halo(16, 16, 16, '#a64dff', 0.45);
    g.dot(16, 16, '!#c77dff', 10);
    g.dot(16, 16, '!#5a1fa0', 8.4);
    g.dot(16.6, 16.6, '!#0a0316', 6.4);
    g.ring(16, 16, 14, 4.6, 1.2, '!#f0c8ff');
    g.dot(12.4, 12, '!#ffffff', 1.2);
  }],
  proj_solar_hammer: [36, 36, (g) => {
    g.halo(18, 13, 16, '#ffcf4a', 0.36);
    g.cap(18, 12, 18, 33, 2, 1.8, '#8a5a2a');
    g.poly([[4, 6], [32, 6], [34, 17], [2, 17]], '#f2b632', { bevel: 5 });
    g.ell(18, 11.5, 4.4, 4.4, '#fff0b8');
    g.dot(18, 11.5, '!#ffffff', 2);
    for (const x of [7, 29]) g.line(x, 7, x, 16, '#c98a1c', 1.2);
  }],
  proj_temporal_needle: [42, 18, (g) => {
    g.halo(12, 9, 9, '#7fe0ff', 0.32);
    g.poly([[13, 6.6], [26, 7], [40, 9], [26, 11], [13, 11.4]], '#ffe08a', { bevel: 2 });
    g.ring(9, 9, 5.4, 5.4, 2.4, '#e3b445');
    g.dot(9, 9, '!#8fe9ff', 2);
    g.poly([[24, 4], [29, 8.6], [24, 14], [25.6, 9]], '#e3b445', { bevel: 1.2 });
  }],
  proj_acid_flask: [28, 30, (g) => {
    g.halo(14, 18, 14, '#9dff4a', 0.32);
    g.cap(14, 4, 14, 11, 2.8, 3, '#dfeee0');
    g.cap(14, 2.6, 14, 4.6, 3, 3, '#a9713a');
    g.ell(14, 19, 9.4, 9, '#7fc92e');
    g.ell(14, 21, 7, 5.4, '#c4ff5c', { line: false });
    g.dot(10.4, 15.6, '!#ffffff', 1.5);
    g.dot(17, 20, '!#f4ffd0', 1.2);
    g.dot(13, 23, '!#f4ffd0', 0.9);
  }],
  proj_meteor: [44, 44, (g) => {
    g.halo(18, 28, 17, '#ff6a14', 0.38);
    g.poly([[6, 27], [14, 14], [22, 10], [26, 2], [30, 9], [40, 4], [36, 13], [43, 17], [33, 24], [27, 38]], '!#e8431f', { line: false });
    g.poly([[10, 25], [19, 15], [27, 9], [33, 10], [36, 17], [28, 25], [24, 34]], '!#ff9a2e', { line: false });
    g.poly([[7, 24], [15, 18], [25, 21], [29, 30], [23, 39], [12, 40], [5, 33]], '#5a4644', { bevel: 6 });
    g.line(11, 26, 17, 30, '!#ffd23d', 1.6);
    g.line(17, 30, 16, 36, '!#ffd23d', 1.4);
    g.line(17, 30, 24, 28, '!#ff8a1f', 1.4);
  }],
  proj_totem: [40, 52, (g) => {
    g.halo(20, 24, 20, '#5fffb0', 0.24);
    g.poly([[1, 13], [12, 17], [28, 17], [39, 13], [34, 25], [20, 23], [6, 25]], '#2f8f63', { bevel: 3 });
    g.poly([[11, 8], [29, 8], [30, 48], [10, 48]], '#8a5a34', { bevel: 6 });
    g.poly([[12, 9], [14, 1], [20, 6], [26, 1], [28, 9]], '#c9803a', { bevel: 2 });
    for (const y of [27, 38]) g.line(11, y, 29, y, '#4a2c18', 1.4);
    glow(g, 15.4, 16, '#8dffc4', 2);
    glow(g, 24.6, 16, '#8dffc4', 2);
    g.poly([[16, 21], [24, 21], [22, 25], [18, 25]], '#3a1d12', { line: false });
    g.ring(20, 32.6, 3, 3, 1.4, '!#8dffc4');
    g.line(14, 43, 26, 43, '!#ffd65c', 1.4);
  }],
  // fica quase branco porque o jogo pinta com a cor do atirador
  // Único rosa-choque do jogo (config/layers.js): se tem esta cor, machuca
  enemy_proj_bolt: [30, 18, (g) => {
    g.halo(19, 9, 9, '#ff2e63', 0.55);
    g.poly([[1, 9], [10, 5.4], [8, 1.6], [19, 1.6], [29, 9], [19, 16.4], [8, 16.4], [10, 12.6]], '!#3a0416', { line: false });
    g.poly([[4, 9], [11, 6.6], [11, 3.2], [19, 3.4], [27, 9], [19, 14.6], [11, 14.8], [11, 11.4]], '!#ff2e63', { line: false });
    g.ell(18.6, 9, 4.6, 3.6, '!#ffffff');
  }],
  particle_spark: [12, 12, (g) => {
    g.poly([[6, 0.5], [7.6, 4.4], [11.5, 6], [7.6, 7.6], [6, 11.5], [4.4, 7.6], [0.5, 6], [4.4, 4.4]], '!#ffffff', { line: false });
  }],
  particle_dust: [16, 16, (g) => {
    g.dot(8, 8.6, '!#d8cfc4', 5);
    g.dot(4.6, 9.8, '!#c4b9ac', 3.2);
    g.dot(11, 10, '!#c4b9ac', 3);
  }],
  hazard_crystal: [44, 48, (g) => {
    g.halo(22, 26, 22, '#ff5cc0', 0.3);
    crystal(g, 12, 42, 5, 22, '#c93a92', -0.3);
    crystal(g, 32, 42, 5, 20, '#c93a92', 0.34);
    crystal(g, 22, 45, 8, 41, '#f05cb0');
  }],
  hazard_mana_geyser: [52, 40, (g) => {
    g.halo(26, 20, 26, '#4fc8ff', 0.3);
    stone(g, 9, 30, 8, 10, '#5b6580');
    stone(g, 43, 30, 8, 11, '#5b6580');
    g.ell(26, 24, 18, 9, '#3d4a68');
    g.ell(26, 23, 14, 6.4, '!#2a8fe0');
    g.ell(26, 22.4, 9.6, 4, '!#7fdcff');
    g.ell(26, 22, 4.6, 1.9, '!#ffffff');
    stone(g, 18, 35, 7, 7, '#6f7a96');
    stone(g, 34, 35, 6, 6, '#6f7a96');
  }],

  // ---------------------------------------------------------------- perigos dos biomas
  biome_column: [56, 128, (g) => {
    g.poly([[8, 118], [48, 118], [52, 127], [4, 127]], '#8c7f6b', { bevel: 4 });
    g.poly([[13, 16], [43, 16], [44, 118], [12, 118]], '#b5a68c', { bevel: 9 });
    for (const x of [20, 27, 34]) g.line(x, 20, x, 116, '#7d705c', 1.4);
    g.poly([[5, 6], [51, 6], [45, 18], [11, 18]], '#c9b998', { bevel: 4 });
    g.poly([[3, 0.5], [22, 1], [29, 4], [53, 1], [53, 8], [3, 8]], '#b5a68c', { bevel: 3 });
    g.line(16, 58, 25, 66, '#4a4036', 1.6);
    g.line(25, 66, 22, 78, '#4a4036', 1.4);
    g.line(25, 66, 38, 70, '#4a4036', 1.3);
    g.line(30, 94, 41, 88, '#4a4036', 1.4);
  }],
  biome_rubble: [92, 80, (g) => {
    g.ell(46, 62, 42, 14, '#4a4238', { line: false });
    stone(g, 20, 64, 17, 27, '#a3957c');
    stone(g, 71, 65, 18, 25, '#8c7f6b');
    g.with({ rot: -0.42, px: 46, py: 38 }, () => {
      g.poly([[18, 25], [70, 25], [71, 49], [18, 49]], '#b5a68c', { bevel: 9 });
      for (const y of [31, 37, 43]) g.line(20, y, 69, y, '#7d705c', 1.3);
      g.poly([[67, 20], [75, 20], [75, 54], [67, 54]], '#c9b998', { bevel: 3 });
    });
    stone(g, 34, 73, 13, 17, '#c0b193');
    stone(g, 57, 75, 14, 15, '#a3957c');
    stone(g, 80, 74, 7, 9, '#b5a68c');
    stone(g, 9, 73, 7, 8, '#8c7f6b');
    for (const [x, y] of [[28, 50], [62, 55]]) tuft(g, x, y, '#6f8f3f', 4, 6);
  }],
  biome_torch: [28, 52, null], // desenhada em quadros, abaixo
  decal_splat: [48, 32, (g) => {
    g.ell(24, 17, 14, 8.6, '!#ffffff');
    for (const [x, y, r] of [[8, 14, 3.6], [38, 12, 4.2], [14, 25, 3.4], [34, 26, 3.8], [43, 20, 2], [3, 20, 1.6], [24, 5, 2.2]]) g.ell(x, y, r * 1.3, r * 0.85, '!#ffffff');
  }]
};
const glow = (g, x, y, c, r) => g.dot(x, y, `!${c}`, r);

export const torch = (g, t) => {
  g.halo(14, 15, 14, '#ff9a2e', 0.34);
  g.ell(14, 47, 8.6, 3.4, '#4a4452');
  g.cap(14, 46, 14, 26, 2.2, 2.6, '#6f6678');
  g.poly([[5, 19], [23, 19], [19.6, 28], [8.4, 28]], '#8a7f94', { bevel: 3 });
  g.flame(14, 19, 6.4, 16, t);
};

/** Mancha de chão de borda irregular (gelo e lama), 340 px de diâmetro. */
export function patch(g, kind) {
  const c = 170;
  const blob = (r, wob, squash = 1) => Array.from({ length: 72 }, (_, i) => {
    const a = (i * TAU) / 72;
    const k = r + Math.sin(a * 5 + 1) * wob + Math.sin(a * 9 + 2) * wob * 0.6 + Math.sin(a * 2) * wob * 0.7;
    return [c + Math.cos(a) * k, c + Math.sin(a) * k * squash];
  });
  const rnd = (i) => Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
  if (kind === 'ice') {
    g.poly(blob(163, 4), '!#3f86bd', { line: false });
    g.poly(blob(157, 4), '!#6db6e0', { line: false });
    g.poly(blob(146, 5), '!#8fd0ee', { line: false });
    // reflexos inclinados e rachaduras
    for (let i = 0; i < 9; i++) {
      const a = rnd(i) * TAU;
      const d = rnd(i + 40) * 105;
      const [x, y] = [c + Math.cos(a) * d, c + Math.sin(a) * d];
      const l = 12 + rnd(i + 80) * 22;
      g.line(x - l, y + l * 0.5, x + l, y - l * 0.5, '!#c4ecfb', 3 + rnd(i + 9) * 4);
    }
    for (let i = 0; i < 6; i++) {
      let a = (i * TAU) / 6 + rnd(i + 3);
      let [x, y] = [c + Math.cos(a) * 16, c + Math.sin(a) * 16];
      for (let k = 0; k < 6; k++) {
        a += (rnd(i * 9 + k) - 0.5) * 1.1;
        const [nx, ny] = [x + Math.cos(a) * 20, y + Math.sin(a) * 20];
        g.line(x, y, nx, ny, '!#e9fbff', 1.4);
        [x, y] = [nx, ny];
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12 + rnd(i) * 0.3;
      crystal(g, c + Math.cos(a) * 153, c + Math.sin(a) * 151 + 6, 4 + rnd(i) * 3, 13 + rnd(i + 5) * 13, '#a9e2f7', (rnd(i + 6) - 0.5) * 0.6);
    }
  } else {
    g.poly(blob(163, 5), '!#2b2a14', { line: false });
    g.poly(blob(155, 6), '!#474418', { line: false });
    g.poly(blob(140, 8), '!#5a561c', { line: false });
    for (let i = 0; i < 16; i++) {
      const a = rnd(i) * TAU;
      const d = rnd(i + 40) * 115;
      const [x, y] = [c + Math.cos(a) * d, c + Math.sin(a) * d];
      const r = 7 + rnd(i + 80) * 17;
      g.ell(x, y, r, r * 0.42, '!#6f6a22', { line: false });
      g.ell(x, y + 1.4, r * 0.78, r * 0.28, '!#4d4a18', { line: false });
    }
    for (let i = 0; i < 13; i++) {
      const a = rnd(i + 7) * TAU;
      const d = rnd(i + 70) * 125;
      const r = 2.4 + rnd(i + 2) * 4;
      const [x, y] = [c + Math.cos(a) * d, c + Math.sin(a) * d];
      g.ell(x, y, r, r * 0.9, '#a3b83a');
      g.dot(x - r * 0.3, y - r * 0.35, '!#efffb0', r * 0.26);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * TAU) / 16 + rnd(i) * 0.2;
      tuft(g, c + Math.cos(a) * 152, c + Math.sin(a) * 150 + 4, i % 2 ? '#6a8a2e' : '#4f6e28', 5, 11 + rnd(i) * 6);
    }
  }
}

/** Enfeites de chão, seis por bioma, em quadros de 64 px. */
export const DECOR = {
  aethelgard: [
    (g) => { g.poly([[14, 55], [15, 26], [22, 20], [30, 25], [38, 19], [48, 28], [49, 55]], '#a3957c', { bevel: 8 }); for (const x of [23, 31, 40]) g.line(x, 29, x, 53, '#7d705c', 1.3); g.poly([[9, 53], [54, 53], [57, 60], [6, 60]], '#8c7f6b', { bevel: 3 }); tuft(g, 12, 60, '#6f8f3f', 5, 9); },
    (g) => { stone(g, 24, 48, 16, 20, '#8c7f6b'); stone(g, 44, 51, 11, 13, '#a3957c'); tuft(g, 35, 53, '#6f8f3f', 5, 8); },
    (g) => { g.poly([[22, 56], [22, 30], [32, 22], [42, 30], [42, 56]], '#8f8a96', { bevel: 5 }); g.line(32, 31, 32, 45, '!#c9a2ff', 1.6); g.line(27, 36, 37, 36, '!#c9a2ff', 1.6); g.halo(32, 38, 16, '#a64dff', 0.22); tuft(g, 20, 57, '#5f7f38', 4, 7); },
    (g) => { tuft(g, 24, 46, '#7f9f45', 7, 15); tuft(g, 40, 50, '#5f7f38', 6, 11); for (const [x, y] of [[22, 33], [29, 35], [41, 41]]) g.dot(x, y, '#e8c25a', 1.9); },
    (g) => { g.ell(32, 44, 13, 6, '#6f5a45'); g.poly([[20, 43], [18, 30], [26, 24], [38, 24], [46, 30], [44, 43]], '#b06a3c', { bevel: 6 }); g.cap(24, 24, 40, 24, 2.2, 2.2, '#c98352'); g.line(22, 34, 42, 34, '#f2c26a', 1.8); g.poly([[34, 26], [40, 24], [38, 36]], '#2a1c1a', { line: false }); },
    (g) => { g.ell(26, 46, 7, 6.4, '#d8ceb6'); g.dot(24.4, 46, '#2a1c2a', 1.8); g.dot(29, 46, '#2a1c2a', 1.7); g.cap(36, 51, 50, 45, 1.3, 1.3, '#d8ceb6'); g.dot(50, 44, '#d8ceb6', 2); g.dot(35, 52, '#d8ceb6', 2); }
  ],
  crystal: [
    (g) => { g.halo(32, 38, 27, '#5fd0ff', 0.26); crystal(g, 20, 55, 6, 27, '#4fa8e0', -0.28); crystal(g, 44, 55, 6, 23, '#4fa8e0', 0.32); crystal(g, 32, 58, 8.6, 45, '#7fd8ff'); },
    (g) => { g.halo(32, 44, 20, '#c77dff', 0.24); crystal(g, 26, 53, 5, 24, '#9a5ce0', -0.2); crystal(g, 38, 55, 5.6, 19, '#b98af0', 0.3); },
    (g) => { stone(g, 28, 50, 17, 21, '#4d5a7c'); stone(g, 47, 53, 10, 12, '#5f6d92'); g.line(20, 42, 30, 38, '!#7fdcff', 1.2); },
    (g) => { for (const [x, h, w] of [[24, 16, 7], [36, 23, 9], [46, 11, 5.4]]) { g.cap(x, 54, x, 54 - h, 2, 1.7, '#c4d4ee'); g.ell(x, 53 - h, w, w * 0.58, '#5f7fe0'); g.dot(x - 2, 52 - h, '!#c4f0ff', 1.2); g.halo(x, 53 - h, w * 1.7, '#7fb0ff', 0.3); } },
    (g) => { g.ell(32, 46, 21, 8.6, '#2f4a78'); g.ell(32, 45.4, 17.6, 6.4, '!#3f8fd0'); g.ell(28, 44, 8, 2.2, '!#a9e8ff'); },
    (g) => { for (const [x, y, s] of [[22, 46, 4], [33, 51, 5.4], [43, 44, 3.6]]) crystal(g, x, y, s, s * 2.4, '#a9e2f7', (x - 32) * 0.03); }
  ],
  swamp: [
    (g) => { g.chain([[32, 58], [31, 42], [36, 30], [34, 17]], 6.4, 3, '#5a4a34'); g.chain([[34, 32], [45, 22], [50, 12]], 2.8, 1, '#5a4a34'); g.chain([[32, 38], [21, 28], [17, 17]], 2.6, 0.9, '#5a4a34'); g.chain([[33, 19], [27, 8]], 2, 0.8, '#5a4a34'); for (const x of [23, 42]) g.cap(32, 56, x, 60, 3, 1.3, '#4a3c2a'); g.ell(33, 45, 2.6, 4, '#1c1410', { line: false }); },
    (g) => { for (const [x, h, w] of [[24, 14, 8.6], [38, 22, 11], [49, 10, 5.4]]) { g.cap(x, 55, x, 55 - h, 2.6, 2.2, '#d9cfae'); g.ell(x, 53 - h, w, w * 0.6, '#a8402f'); for (const d of [-0.45, 0.1, 0.5]) g.dot(x + w * d, 52 - h, '#f0e2c0', w * 0.13); } },
    (g) => { tuft(g, 23, 53, '#5f8030', 7, 24); tuft(g, 41, 55, '#4a6a28', 7, 19); for (const [x, y] of [[20, 26], [29, 29], [43, 33]]) g.cap(x, y, x, y + 6, 1.7, 1.7, '#7a4a26'); },
    (g) => { g.ell(32, 46, 22, 9, '#33401c'); g.ell(32, 45.4, 18.6, 6.8, '!#5f7a1f'); for (const [x, y] of [[24, 45], [38, 47]]) g.ell(x, y, 5.4, 2.4, '#7fae3a'); g.dot(39, 45.4, '#f0a0c0', 1.8); },
    (g) => { stone(g, 30, 51, 18, 20, '#55603a'); tuft(g, 22, 40, '#86a83f', 5, 6); tuft(g, 36, 36, '#86a83f', 5, 6); },
    (g) => { for (const [x, y, r] of [[24, 47, 5.4], [36, 50, 7], [44, 43, 4]]) { g.ell(x, y, r, r * 1.1, '#9ab83a'); g.dot(x - r * 0.3, y - r * 0.4, '!#f0ffb8', r * 0.24); } g.halo(35, 46, 18, '#c4ff4a', 0.2); }
  ]
};
