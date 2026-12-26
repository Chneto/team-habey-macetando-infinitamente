// Pisos de 512 x 512 que se repetem sem emenda. Escuros e pouco contrastados de propósito:
// quem precisa saltar aos olhos são os personagens.
import { mix, rgb } from './pixel.mjs';
const N = 512;
const hash = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t) => t * t * (3 - 2 * t);
function noise(x, y, cells, seed) {
  const u = (x / N) * cells;
  const v = (y / N) * cells;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fx = smooth(u - i);
  const fy = smooth(v - j);
  const at = (a, b) => hash((a + cells) % cells, (b + cells) % cells, seed);
  return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
}
const fbm = (x, y, cells, seed) => noise(x, y, cells, seed) * 0.55 + noise(x, y, cells * 2, seed + 1) * 0.3 + noise(x, y, cells * 4, seed + 2) * 0.15;

/** Células irregulares: [distância à borda, id, direção da borda]. */
function cell(x, y, cells, seed, jitter = 0.8) {
  const size = N / cells;
  const i = Math.floor(x / size);
  const j = Math.floor(y / size);
  let a = [1e9];
  let b = [1e9];
  for (let dj = -2; dj <= 2; dj++) {
    for (let di = -2; di <= 2; di++) {
      const ci = (i + di + cells) % cells;
      const cj = (j + dj + cells) % cells;
      const px = (i + di + 0.5 + (hash(ci, cj, seed) - 0.5) * jitter) * size;
      const py = (j + dj + 0.5 + (hash(ci, cj, seed + 9) - 0.5) * jitter) * size;
      const d = Math.max(Math.abs(px - x) * 0.94, Math.abs(py - y)) * 0.55 + Math.hypot(px - x, py - y) * 0.45;
      const c = [d, hash(ci, cj, seed + 5), px - x, py - y];
      if (d < a[0]) [a, b] = [c, a];
      else if (d < b[0]) b = c;
    }
  }
  return { edge: b[0] - a[0], id: a[1], dx: a[2], dy: a[3] };
}

const step = (v, n) => Math.floor(v * n) / n;

function slabs({ base, dark, light, grout, moss, mossAt, cells = 9, seed }) {
  return (x, y) => {
    const warp = (fbm(x, y, 16, seed + 30) - 0.5) * 9;
    const c = cell(x + warp, y + warp, cells, seed);
    const soil = fbm(x, y, 4, seed + 50);
    const grain = hash(x, y, seed + 70);
    if (c.edge < 3.4 || soil > 0.68) {
      let col = mix(grout, dark, step(fbm(x, y, 16, seed + 3), 4) * 0.7);
      if (fbm(x, y, 8, seed + 11) > mossAt) col = mix(col, moss, 0.55 + grain * 0.2);
      if (grain > 0.985) col = mix(col, light, 0.3);
      return col;
    }
    let col = mix(dark, base, 0.55 + step(c.id, 5) * 0.55);
    col = mix(col, dark, step(fbm(x, y, 16, seed + 7), 4) * 0.45);
    if (c.edge < 6.2) col = c.dx + c.dy > 0 ? mix(col, light, 0.3) : mix(col, grout, 0.5); // chanfro
    if (grain > 0.975) col = mix(col, grout, 0.5);
    // rachaduras em algumas lajes + entalhe rúnico discreto nas lajes maiores
    if (c.id > 0.62 && Math.abs(noise(x, y, 24, seed + 21) - 0.5) < 0.022) col = mix(col, grout, 0.8);
    if (c.edge > 12 && c.edge < 14.2 && c.id > 0.35 && c.id < 0.7) col = mix(col, grout, 0.32);
    // micro-seixos claros raros no rejunte para dar textura orgânica sem subir o contraste
    if (c.edge > 6.5 && c.edge < 9.5 && grain > 0.992) col = mix(col, light, 0.22);
    if (fbm(x, y, 8, seed + 11) > mossAt + 0.07 && grain > 0.35) col = mix(col, moss, 0.5);
    return col;
  };
}

const c = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? rgb(v) : v]));

export const FLOORS = {
  floor_aethelgard: slabs(c({ base: '#564e4c', dark: '#3a3439', light: '#8a7d6c', grout: '#241f28', moss: '#46552f', mossAt: 0.56, seed: 3 })),
  arcane_floor: slabs(c({ base: '#3d3a55', dark: '#28263c', light: '#6c6890', grout: '#171626', moss: '#3a3470', mossAt: 0.58, seed: 17 })),
  floor_crystal: (() => {
    const p = c({ base: '#33446b', dark: '#1f2a49', light: '#5f86b8', deep: '#141b33', vein: '#3a86b8' });
    return (x, y) => {
      const warp = (fbm(x, y, 8, 91) - 0.5) * 40;
      const k = cell(x + warp, y - warp, 11, 41, 1);
      const n = fbm(x, y, 6, 60);
      const grain = hash(x, y, 77);
      // facetas de rocha: cada célula tem um lado claro e um escuro
      let col = mix(p.dark, p.base, 0.3 + step(k.id, 4) * 0.6);
      col = mix(col, k.dx * 0.6 + k.dy > 0 ? p.light : p.deep, 0.16);
      col = mix(col, p.deep, step(n, 5) * 0.5);
      if (k.edge < 2.2) col = p.deep;
      const vein = Math.abs(fbm(x, y, 5, 130) - 0.5);
      const subVein = Math.abs(fbm(x + 90, y - 40, 8, 151) - 0.5);
      if (vein < 0.006 && n > 0.42) col = mix(p.vein, p.light, 0.35);
      else if (vein < 0.018 && n > 0.42) col = mix(col, p.vein, 0.34);
      else if (subVein < 0.008 && n > 0.48) col = mix(col, p.light, 0.18);
      if (k.edge > 2.2 && k.edge < 3.6 && n > 0.52 && grain > 0.92) col = mix(col, p.light, 0.24);
      if (grain > 0.996) col = mix(col, [210, 240, 255], 0.65);
      return col;
    };
  })(),
  floor_swamp: (() => {
    const p = c({ mud: '#3b3826', dark: '#272719', moss: '#475527', bright: '#6c7d34', water: '#1f332c', shine: '#4f7a5c', leaf: '#6b4a28' });
    return (x, y) => {
      const n = fbm(x, y, 5, 200);
      const m = fbm(x, y, 9, 230);
      const grain = hash(x, y, 240);
      if (n > 0.665) {
        const wave = Math.sin(y * 0.55 + noise(x, y, 16, 250) * 9);
        const ripple = Math.sin(x * 0.14 + y * 0.12 + n * 18);
        if (wave > 0.92 && n > 0.69) return p.shine;
        if (n < 0.676 && ripple > 0.72) return mix(p.water, p.shine, 0.25);
        return mix(p.water, p.dark, n > 0.685 ? (ripple > 0.5 ? 0.1 : 0.25) : 0.6);
      }
      if (n > 0.645) return p.dark;
      // pedras planas afundadas ocasionais no barro
      const k = cell(x, y, 7, 290, 0.75);
      if (k.id > 0.84 && k.edge > 4.5 && n < 0.52) {
        return mix(p.dark, [76, 82, 66], 0.42 + (k.dx + k.dy > 0 ? 0.14 : -0.1));
      }
      let col = mix(p.dark, p.mud, 0.35 + step(m, 5) * 0.9);
      if (m > 0.5) {
        col = mix(p.moss, p.mud, step(1 - m, 4) * 0.8);
        // folhinhas de grama: traços verticais curtos
        if (hash(x, Math.floor((y + hash(x, 0, 3) * 5) / 5), 260) > 0.86) col = mix(col, p.bright, 0.42);
      }
      const l = hash(Math.floor(x / 4), Math.floor(y / 3), 270);
      if (l > 0.991 && (x % 4) + (y % 3) > 0) col = l > 0.995 ? p.leaf : mix(p.leaf, p.bright, 0.5);
      if (grain > 0.97) col = mix(col, p.dark, 0.5);
      return col;
    };
  })()
};

export function renderFloor(fn) {
  const data = Buffer.alloc(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      // pixels de 2 x 2, na mesma escala dos personagens
      const col = fn(x & ~1, y & ~1);
      const i = (y * N + x) * 4;
      data[i] = col[0];
      data[i + 1] = col[1];
      data[i + 2] = col[2];
      data[i + 3] = 255;
    }
  }
  return { w: N, h: N, data };
}
