// Ícones de 32×32 da interface. Armas reaproveitam o desenho do próprio projétil;
// evoluções e fusões são montadas com os ícones da receita, então dá para "ler" do que são feitas.
import { PROPS } from './props.mjs';
import { HERO_ICONS, HERO_PROPS } from './hero.mjs';
import { ICON_ORDER } from '../../src/config/icons.js';
import { DUAL_FUSIONS, SYNERGY_EVOLUTIONS } from '../../src/config/skillsData.js';

const TAU = Math.PI * 2;
const GOLD = '#f2b632';
const STEEL = '#9fb0c4';
const LEATHER = '#8a4f26';
const BONE = '#e9e0cf';

const prop = (key, rot = 0, scale = 1) => (g) => {
  const [w, h, fn] = PROPS[key] || HERO_PROPS[key];
  const k = (29 / Math.max(w, h)) * scale;
  g.with({ px: w / 2, py: h / 2, x: 16 - w / 2, y: 16 - h / 2, sx: k, sy: k, rot }, () => fn(g));
};
const bolt = (g, color = '#ffd84a') => {
  g.poly([[18, 2], [7, 18], [14, 18], [11, 30], [25, 13], [17.5, 13], [22, 2]], color, { bevel: 3 });
  g.line(17, 5, 11.6, 14, '!#ffffff', 1.2);
};
const star = (g, x, y, r, color) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * TAU) / 10;
    const d = i % 2 ? r * 0.46 : r;
    return [x + Math.cos(a) * d, y + Math.sin(a) * d];
  });
  g.poly(pts, color, { bevel: r * 0.4 });
};
const arrowHead = (g, pts, color) => g.poly(pts, color, { bevel: 2 });

const BASE = {
  rock_barrage: prop('proj_rock'),
  igneous_bombardment: prop('proj_fireball', -0.6, 1.15),
  ice_lance: prop('proj_icelance', -0.78, 1.15),
  electric_chain: (g) => {
    g.halo(16, 16, 16, '#ffd84a', 0.3);
    bolt(g);
  },
  thorn_swarm: prop('proj_thorn', -0.6, 1.1),
  gale_chakram: prop('proj_chakram'),
  abyssal_orb: prop('proj_void_orb'),
  solar_hammer: prop('proj_solar_hammer', 0.5),
  acid_flask: prop('proj_acid_flask'),
  temporal_needle: prop('proj_temporal_needle', -0.6, 1.1),
  meteor_rain: prop('proj_meteor'),
  spirit_totem: prop('proj_totem', 0, 1.05),

  titan_glove: (g) => {
    g.poly([[9, 21], [23, 21], [24, 30], [8, 30]], GOLD, { bevel: 3 });
    g.poly([[6, 9], [24, 7], [27, 14], [25, 22], [8, 22], [5, 15]], '#b5553a', { bevel: 4 });
    for (const x of [9, 14, 19, 24]) g.ell(x, 8.6, 3, 3.8, '#d06a48');
    g.cap(6, 17, 13, 16, 2.6, 2.8, '#d06a48');
  },
  reach_ring: (g) => {
    g.ring(16, 19, 9, 9, 4.6, GOLD);
    g.poly([[16, 2], [22, 7], [16, 13], [10, 7]], '#57b9ea', { bevel: 3 });
    g.dot(14.4, 6.4, '!#ffffff', 1);
  },
  hawk_eye: (g) => {
    g.poly([[2, 16], [9, 8], [17, 6], [25, 9], [30, 16], [24, 23], [16, 25], [8, 23]], BONE, { bevel: 3 });
    g.ell(16, 16, 7, 7, '#e8912c');
    g.dot(16, 16, '#1b1020', 3.4);
    g.dot(13.8, 13.6, '!#ffffff', 1.4);
    g.chain([[3, 11], [10, 5], [22, 4], [29, 9]], 1.5, 1.2, '#7a4a28');
  },
  wisdom_tome: (g) => {
    g.poly([[5, 4], [25, 4], [27, 7], [27, 28], [7, 28], [5, 25]], '#2f6fb8', { bevel: 3 });
    g.poly([[8, 25], [27, 25], [27, 28], [8, 28]], BONE, { bevel: 1 });
    star(g, 16, 14, 6, GOLD);
  },
  duplicator_crystal: (g) => {
    for (const [x, c] of [[11, '#3fc4b2'], [21, '#8fe9ff']]) g.poly([[x, 3], [x + 7, 12], [x, 29], [x - 7, 12]], c, { bevel: 4 });
    g.line(18.5, 9, 17, 14, '!#ffffff', 1.2);
  },
  hermes_boots: (g) => {
    g.poly([[9, 4], [18, 4], [18, 17], [27, 21], [28, 27], [8, 27]], '#a9632f', { bevel: 4 });
    g.cap(8, 28, 28, 28, 1.6, 1.6, '#5a3320');
    g.cap(9, 5.6, 18, 5.6, 1.8, 1.8, GOLD);
    for (const [y, l] of [[9, 9], [13, 7], [17, 5]]) g.cap(11, y, 11 - l, y - 3, 1.8, 0.7, '#f4f0ff');
  },
  astral_magnet: (g) => {
    g.ring(16, 15, 9, 9, 6, '#d8433f', { from: Math.PI, to: TAU });
    for (const x of [7, 25]) {
      g.cap(x, 15, x, 22, 3, 3, '#d8433f');
      g.poly([[x - 3, 22], [x + 3, 22], [x + 3, 28], [x - 3, 28]], BONE, { bevel: 2 });
    }
    g.dot(16, 22, '!#8fe9ff', 1.6);
    g.dot(13, 27, '!#8fe9ff', 1);
    g.dot(19.6, 28, '!#8fe9ff', 1);
  },
  dragon_heart: (g) => heart(g, '#d8433f', true),
  eternal_hourglass: (g) => {
    g.poly([[8, 5], [24, 5], [17, 16], [24, 27], [8, 27], [15, 16]], '#bfe6f5', { bevel: 3 });
    g.poly([[11, 9], [21, 9], [16, 15]], '#f2c65c', { bevel: 1 });
    g.poly([[16, 19], [21, 26], [11, 26]], '#f2c65c', { bevel: 1 });
    for (const y of [4, 28]) g.cap(7, y, 25, y, 2, 2, LEATHER);
  },
  kinetic_accelerator: (g) => {
    for (const x of [3, 11, 19]) arrowHead(g, [[x, 6], [x + 10, 16], [x, 26], [x + 3, 16]], ['#c2410c', '#ff8a3c', '#ffd27a'][(x - 3) / 8]);
  },
  crown_of_greed: (g) => crown(g),
  thorn_armor: (g) => {
    for (const [x, y, dx, dy] of [[5, 9, -4, -4], [27, 9, 4, -4], [5, 18, -4, 1], [27, 18, 4, 1]]) g.cap(x, y, x + dx, y + dy, 2, 0.5, '#8fdc5c');
    shield(g, '#4f8a4a');
  },

  earth: (g) => {
    g.poly([[2, 27], [11, 8], [16, 14], [20, 5], [30, 27]], '#a08358', { bevel: 5 });
    g.poly([[16, 13], [20, 5], [24, 14], [20, 12]], BONE, { bevel: 1 });
  },
  fire: (g) => g.flame(16, 26, 9, 23, 0.1),
  ice: (g) => {
    for (let i = 0; i < 3; i++) {
      g.with({ px: 16, py: 16, rot: (i * Math.PI) / 3 }, () => {
        g.cap(16, 3, 16, 29, 1.6, 1.6, '#8fdcff');
        for (const [y, d] of [[7, 1], [25, -1]]) g.chain([[12, y - d * 2], [16, y + d * 2], [20, y - d * 2]], 1.1, 1.1, '#d9f6ff');
      });
    }
  },
  lightning: (g) => bolt(g),
  poison: (g) => {
    g.poly([[16, 2], [25, 16], [23, 26], [16, 30], [9, 26], [7, 16]], '#6fbf3f', { bevel: 5 });
    g.dot(13, 19, '#17301a', 2.2);
    g.dot(19.4, 19, '#17301a', 2.2);
    g.line(13, 25, 19, 25, '#17301a', 1.4);
  },
  wind: (g) => wind(g, '#7fe3cf'),
  arcane: (g) => {
    g.halo(16, 16, 16, '#a64dff', 0.35);
    g.poly([[16, 1], [20, 12], [31, 16], [20, 20], [16, 31], [12, 20], [1, 16], [12, 12]], '#b06bff', { bevel: 4 });
    g.dot(16, 16, '!#ffffff', 2.4);
  },

  heart: (g) => heart(g, '#e0483e'),
  skull: (g) => {
    g.poly([[9, 19], [23, 19], [22, 28], [10, 28]], BONE, { bevel: 3 });
    g.ell(16, 13.6, 11.4, 10.6, BONE);
    g.ell(11.6, 15, 3, 3.4, '#1b1020');
    g.ell(20.4, 15, 3, 3.4, '#1b1020');
    g.dot(16, 20.4, '#1b1020', 1.3);
    for (const x of [13.4, 18.6]) g.line(x, 24, x, 28, '#1b1020', 1.1);
  },
  coin: (g) => {
    g.ell(16, 16, 12.4, 12.4, '#c98a1c');
    g.ell(15.4, 15.2, 9.6, 9.6, GOLD);
    g.poly([[13.4, 9], [17.4, 9], [17.4, 21.6], [13.4, 21.6]], '#fff0b8', { bevel: 1.4 });
  },
  clock: (g) => {
    g.ell(16, 16, 13, 13, GOLD);
    g.ell(16, 16, 10, 10, BONE);
    g.line(16, 16, 16, 9, '#1b1020', 2);
    g.line(16, 16, 21, 19, '#1b1020', 2);
  },
  star: (g) => star(g, 16, 17, 14.6, GOLD),
  trophy: (g) => {
    g.ring(16, 11, 11.6, 6, 2.6, '#c98a1c');
    g.poly([[7, 3], [25, 3], [23, 15], [18, 20], [14, 20], [9, 15]], GOLD, { bevel: 4 });
    g.cap(16, 20, 16, 25, 1.8, 1.8, '#c98a1c');
    g.poly([[9, 25], [23, 25], [24, 30], [8, 30]], LEATHER, { bevel: 2 });
  },
  crown: (g) => crown(g),
  lock: (g) => {
    g.ring(16, 13, 6.4, 8, 3.2, STEEL);
    g.poly([[6, 14], [26, 14], [26, 29], [6, 29]], GOLD, { bevel: 3 });
    g.dot(16, 20, '#3a1d12', 2.4);
    g.line(16, 20, 16, 25, '#3a1d12', 2);
  },
  check: (g) => g.chain([[6, 17], [13, 24], [27, 8]], 2.8, 2.8, '#7cc35a'),
  close: (g) => {
    g.cap(8, 8, 24, 24, 2.8, 2.8, BONE);
    g.cap(24, 8, 8, 24, 2.8, 2.8, BONE);
  },
  pause: (g) => {
    for (const x of [7, 19]) g.poly([[x, 5], [x + 7, 5], [x + 7, 27], [x, 27]], BONE, { bevel: 2 });
  },
  gear: (g) => {
    for (let i = 0; i < 8; i++) g.with({ px: 16, py: 16, rot: (i * TAU) / 8 }, () => g.poly([[13, 2], [19, 2], [20, 9], [12, 9]], STEEL, { bevel: 2 }));
    g.ring(16, 16, 7.4, 7.4, 6, STEEL);
  },
  sound: (g) => {
    speaker(g);
    for (const r of [5, 10]) g.ring(19, 16, r, r, 2.2, '#f5c451', { from: TAU - 0.8, to: TAU });
    for (const r of [5, 10]) g.ring(19, 16, r, r, 2.2, '#f5c451', { from: 0, to: 0.8 });
  },
  mute: (g) => {
    speaker(g);
    g.cap(21, 11, 29, 21, 1.6, 1.6, '#e0483e');
    g.cap(29, 11, 21, 21, 1.6, 1.6, '#e0483e');
  },
  chest: prop('treasure_chest', 0, 1.25),
  paw: (g) => {
    for (const [x, y] of [[6.4, 13], [12, 6.6], [20, 6.6], [25.6, 13]]) g.ell(x, y, 3.2, 4.2, '#c98f5a');
    g.poly([[16, 13], [23, 19], [24.4, 26], [16, 27.6], [7.6, 26], [9, 19]], '#c98f5a', { bevel: 4 });
  },
  book: (g) => {
    g.poly([[2, 7], [15, 9], [16, 28], [2, 25]], BONE, { bevel: 3 });
    g.poly([[30, 7], [17, 9], [16, 28], [30, 25]], BONE, { bevel: 3 });
    for (const y of [13, 17, 21]) {
      g.line(5, y - 0.6, 12.6, y + 0.6, '#8a7b66', 1.1);
      g.line(27, y - 0.6, 19.4, y + 0.6, '#8a7b66', 1.1);
    }
    g.cap(16, 8, 16, 28, 1.4, 1.4, '#a13a34');
  },
  bag: (g) => {
    g.poly([[11, 10], [21, 10], [28, 21], [25, 29], [7, 29], [4, 21]], '#a9632f', { bevel: 5 });
    g.poly([[9, 3], [23, 3], [20, 10], [12, 10]], '#c98350', { bevel: 2 });
    g.cap(11, 10.4, 21, 10.4, 1.6, 1.6, GOLD);
    g.ell(16, 20, 4.6, 4.6, GOLD);
  },
  sword: (g) => {
    g.poly([[27, 2], [30, 5], [15, 22], [10, 17]], '#cfdbe8', { bevel: 2 });
    g.cap(7, 15, 17, 25, 1.9, 1.9, GOLD);
    g.cap(10, 22, 4, 28, 2, 2.2, LEATHER);
  },
  shield: (g) => shield(g, '#4f7fb0'),
  calendar: (g) => {
    g.poly([[4, 6], [28, 6], [28, 29], [4, 29]], BONE, { bevel: 2 });
    g.poly([[4, 6], [28, 6], [28, 13], [4, 13]], '#d8433f', { bevel: 2 });
    for (const x of [10, 22]) g.cap(x, 4, x, 9, 1.5, 1.5, STEEL);
    star(g, 16, 21.4, 6, GOLD);
  },
  dice: (g) => {
    g.poly([[5, 7], [25, 5], [28, 24], [8, 28]], '#f3ead6', { bevel: 4 });
    for (const [x, y] of [[11, 11.6], [20.6, 10.6], [16.6, 16.6], [12.6, 22.6], [22.4, 20.8]]) g.dot(x, y, '#a13a34', 1.9);
  },
  ban: (g) => {
    g.ring(16, 16, 11, 11, 4, '#e0483e');
    g.cap(9, 9, 23, 23, 1.9, 1.9, '#e0483e');
  },
  skip: (g) => {
    for (const x of [4, 14]) arrowHead(g, [[x, 6], [x + 11, 16], [x, 26]], BONE);
    g.cap(27, 7, 27, 25, 1.8, 1.8, BONE);
  },
  clover: (g) => {
    g.chain([[16, 17], [17, 24], [21, 30]], 1.4, 1.2, '#3f7a34');
    for (const [x, y] of [[10.6, 10.6], [21.4, 10.6], [10.6, 20], [21.4, 20]]) g.ell(x, y, 5.4, 5.4, '#5fb548');
  },
  arrow: (g) => {
    g.cap(5, 27, 23, 9, 1.5, 1.5, LEATHER);
    g.poly([[30, 2], [27, 14], [18, 5]], '#cfdbe8', { bevel: 2 });
    g.poly([[9, 23], [9, 30], [2, 30], [2, 23]], '#d8433f', { bevel: 2 });
  },
  dash: (g) => wind(g, '#d9ecff'),
  clones: (g) => {
    for (const [x, c] of [[21, '#5a4a8c'], [12, '#a98bff']]) {
      g.poly([[x - 8, 29], [x - 6, 16], [x, 11], [x + 6, 16], [x + 8, 29]], c, { bevel: 4 });
      g.ell(x, 9, 5.6, 6, c);
      g.line(x - 2, 9, x - 2, 10, '!#ffffff', 1.5);
      g.line(x + 2, 9, x + 2, 10, '!#ffffff', 1.5);
    }
  },
  eye: (g) => BASE.hawk_eye(g),
  share: (g) => {
    g.cap(9, 16, 23, 7, 1.5, 1.5, STEEL);
    g.cap(9, 16, 23, 25, 1.5, 1.5, STEEL);
    for (const [x, y] of [[8, 16], [24, 7], [24, 25]]) g.ell(x, y, 5, 5, '#57b9ea');
  },
  mage: (g) => {
    g.poly([[17, 1], [24, 17], [8, 17]], '#6a4ab8', { bevel: 3 });
    g.ell(16, 18, 13.6, 3.6, '#7d5ccf');
    g.cap(10, 16, 22, 16, 1.5, 1.5, GOLD);
    g.poly([[9, 20], [23, 20], [21, 28], [16, 31], [11, 28]], BONE, { bevel: 3 });
  },
  play: (g) => g.poly([[8, 3], [28, 16], [8, 29]], BONE, { bevel: 4 }),
  retry: (g) => {
    g.ring(16, 17, 9.6, 9.6, 4, BONE, { from: 0.2, to: 5 });
    arrowHead(g, [[16, 1], [26, 8], [15, 14]], BONE);
  }
};

function heart(g, color, dragon) {
  if (dragon) for (const d of [-1, 1]) g.poly([[16 + d * 8, 6], [16 + d * 14, 1], [16 + d * 14, 10]], '#5a1f2a', { bevel: 1 });
  g.poly([[16, 29], [4, 17], [3, 10], [8, 5], [13, 5.4], [16, 9], [19, 5.4], [24, 5], [29, 10], [28, 17]], color, { bevel: 5 });
  g.line(8, 9, 7, 13, '!#ffffff', 1.8);
}
function crown(g) {
  g.poly([[4, 26], [2, 9], [10, 16], [16, 4], [22, 16], [30, 9], [28, 26]], GOLD, { bevel: 4 });
  g.cap(5, 27, 27, 27, 1.9, 1.9, '#c98a1c');
  g.dot(16, 21, '#d8433f', 2.5);
  for (const x of [8.6, 23.4]) g.dot(x, 21.6, '#57b9ea', 1.8);
}
function shield(g, color) {
  g.poly([[16, 2], [27, 6], [27, 17], [16, 30], [5, 17], [5, 6]], STEEL, { bevel: 3 });
  g.poly([[16, 6], [23.6, 9], [23.6, 16], [16, 25.6], [8.4, 16], [8.4, 9]], color, { bevel: 3 });
}
function speaker(g) {
  g.poly([[3, 11], [9, 11], [17, 4], [17, 28], [9, 21], [3, 21]], BONE, { bevel: 3 });
}
function wind(g, color) {
  g.chain([[3, 12], [18, 12], [23, 8], [19, 4], [15, 6]], 1.9, 1.3, color);
  g.chain([[2, 18], [24, 18], [29, 22], [25, 27], [20, 25]], 2.1, 1.3, color);
  g.chain([[6, 24], [13, 24], [15, 28]], 1.7, 1, color);
}

const small = (g, id, x, y, k) => g.with({ px: 16, py: 16, x: x - 16, y: y - 16, sx: k, sy: k }, () => BASE[id](g));
const RECIPES = Object.fromEntries([
  ...SYNERGY_EVOLUTIONS.map((e) => [e.id, (g) => {
    g.halo(16, 16, 16, '#ffcf4a', 0.55);
    for (let i = 0; i < 8; i++) {
      g.with({ px: 16, py: 16, rot: (i * TAU) / 8 }, () => g.poly([[14, 5], [16, 0.5], [18, 5]], '!#ffd65c', { line: false }));
    }
    small(g, e.activeId, 16, 16, 0.78);
  }]),
  ...DUAL_FUSIONS.map((f) => [f.id, (g) => {
    g.halo(16, 16, 16, '#ff6b9a', 0.5);
    small(g, f.activeBId, 21.5, 21, 0.64);
    small(g, f.activeAId, 10.5, 11, 0.64);
  }])
]);

export const ICONS = ICON_ORDER.map((id) => {
  const hero = HERO_ICONS[id];
  const fn = BASE[id] || RECIPES[id] || (typeof hero === 'function' ? hero : hero && prop(...[hero].flat()));
  if (!fn) throw new Error(`Ícone sem desenho: ${id}`);
  return fn;
});
