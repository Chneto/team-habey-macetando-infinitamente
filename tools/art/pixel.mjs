// Motor de pixel art: formas simples com a mesma luz, a mesma rampa de cores e o mesmo contorno.
// As coordenadas são em "unidades"; o mesmo desenho sai em qualquer resolução (sprite ou retrato).
import { deflateSync } from 'node:zlib';
import fs from 'node:fs';

const LIGHT = [-0.52, -0.85];
const INK = [12, 8, 22];

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Rampa de 5 tons: sombras puxam para o roxo, luzes para o creme. */
export function ramp(hex) {
  const c = rgb(hex);
  const shade = [26, 14, 52];
  const light = [255, 244, 214];
  return [mix(c, shade, 0.72), mix(c, shade, 0.4), c, mix(c, light, 0.26), mix(c, light, 0.58)];
}

const ramps = new Map();
/** '#rrggbb' = material comum; '!#rrggbb' = material que brilha (sem sombra nem contorno). */
function material(name) {
  if (!ramps.has(name)) {
    const glow = name[0] === '!';
    ramps.set(name, { glow, tones: glow ? null : ramp(name), flat: glow ? rgb(name.slice(1)) : null });
  }
  return ramps.get(name);
}

export class Pixel {
  constructor(px, units, py = px) {
    this.w = px;
    this.h = py;
    this.s = px / units;
    this.rgb = new Float32Array(px * py * 3);
    this.a = new Uint8Array(px * py); // 0 vazio, 1 corpo, 2 brilho
    this.halos = [];
    this.m = [1, 0, 0, 1, 0, 0];
    this.stack = [];
  }

  // ---------------------------------------------------------------- transformações
  with({ x = 0, y = 0, rot = 0, px = 0, py = 0, sx = 1, sy = 1 }, draw) {
    this.stack.push(this.m);
    const c = Math.cos(rot);
    const n = Math.sin(rot);
    // move até o pivô, gira, escala e volta
    const t = [c * sx, n * sx, -n * sy, c * sy, 0, 0];
    t[4] = px + x - (t[0] * px + t[2] * py);
    t[5] = py + y - (t[1] * px + t[3] * py);
    const m = this.m;
    this.m = [
      m[0] * t[0] + m[2] * t[1], m[1] * t[0] + m[3] * t[1],
      m[0] * t[2] + m[2] * t[3], m[1] * t[2] + m[3] * t[3],
      m[0] * t[4] + m[2] * t[5] + m[4], m[1] * t[4] + m[3] * t[5] + m[5]
    ];
    draw();
    this.m = this.stack.pop();
  }

  pt(x, y) {
    const m = this.m;
    return [(m[0] * x + m[2] * y + m[4]) * this.s, (m[1] * x + m[3] * y + m[5]) * this.s];
  }

  get k() {
    const m = this.m;
    return this.s * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
  }

  // ---------------------------------------------------------------- pintura
  /** fn(x, y) devolve [distância ao contorno (negativa por dentro), nx, ny] */
  paint(x0, y0, x1, y1, mat, fn, { line = true, bias = 0 } = {}) {
    const { glow, tones, flat } = material(mat);
    const lw = Math.max(1, this.s * 0.85);
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(this.w - 1, Math.ceil(x1)); x++) {
        const r = fn(x + 0.5, y + 0.5);
        if (r[0] > 0) continue;
        const i = y * this.w + x;
        let c = flat;
        if (!glow) {
          const lum = (r[1] * LIGHT[0] + r[2] * LIGHT[1]) * 0.5 + 0.5 + bias;
          let tone = Math.max(0, Math.min(4, Math.floor(lum * 5)));
          // linha interna só onde uma peça passa por cima de outra
          if (line && r[0] > -lw && this.a[i] === 1) tone = 0;
          c = tones[tone];
        }
        this.rgb.set(c, i * 3);
        this.a[i] = glow ? 2 : 1;
      }
    }
  }

  ell(cx, cy, rx, ry, mat, opts = {}) {
    const [x, y] = this.pt(cx, cy);
    const rot = (opts.rot || 0) + Math.atan2(this.m[1], this.m[0]);
    const a = rx * this.k;
    const b = ry * this.k;
    const c = Math.cos(rot);
    const n = Math.sin(rot);
    const R = Math.max(a, b);
    this.paint(x - R, y - R, x + R, y + R, mat, (px, py) => {
      const u = ((px - x) * c + (py - y) * n) / a;
      const v = (-(px - x) * n + (py - y) * c) / b;
      const d = Math.hypot(u, v);
      return [(d - 1) * Math.min(a, b), u * c - v * n, u * n + v * c];
    }, opts);
  }

  cap(x1, y1, x2, y2, r1, r2, mat, opts) {
    const [ax, ay] = this.pt(x1, y1);
    const [bx, by] = this.pt(x2, y2);
    const ra = r1 * this.k;
    const rb = r2 * this.k;
    const R = Math.max(ra, rb);
    const dx = bx - ax;
    const dy = by - ay;
    const len = dx * dx + dy * dy || 1;
    this.paint(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, mat, (px, py) => {
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len));
      const r = ra + (rb - ra) * t;
      const qx = px - ax - dx * t;
      const qy = py - ay - dy * t;
      return [Math.hypot(qx, qy) - r, qx / r, qy / r];
    }, opts);
  }

  /** Cadeia de cápsulas: caudas, cachecóis, tentáculos. */
  chain(points, r1, r2, mat, opts) {
    const n = points.length - 1;
    for (let i = 0; i < n; i++) {
      this.cap(...points[i], ...points[i + 1], r1 + ((r2 - r1) * i) / n, r1 + ((r2 - r1) * (i + 1)) / n, mat, { line: i === 0, ...opts });
    }
  }

  poly(points, mat, opts = {}) {
    const P = points.map(([x, y]) => this.pt(x, y));
    const xs = P.map((p) => p[0]);
    const ys = P.map((p) => p[1]);
    const mx = xs.reduce((a, b) => a + b) / P.length;
    const my = ys.reduce((a, b) => a + b) / P.length;
    const bevel = (opts.bevel ?? 4) * this.k;
    this.paint(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), mat, (px, py) => {
      let inside = false;
      let best = Infinity;
      let nx = 0;
      let ny = 0;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [ax, ay] = P[j];
        const [bx, by] = P[i];
        if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
        const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
        const qx = ax + (bx - ax) * t - px;
        const qy = ay + (by - ay) * t - py;
        const d = Math.hypot(qx, qy);
        if (d < best) {
          best = d;
          nx = qx / (d || 1);
          ny = qy / (d || 1);
        }
      }
      if (!inside) return [1, 0, 0];
      const w = Math.max(0, 1 - best / bevel);
      // leve luz de cima para baixo no miolo, para peças grandes não ficarem chapadas
      const g = ((py - my) / (Math.max(...ys) - Math.min(...ys) || 1)) * 0.5;
      return [-best, nx * w + ((px - mx) / (Math.max(...xs) - Math.min(...xs) || 1)) * 0.35, ny * w + g];
    }, opts);
  }

  ring(cx, cy, rx, ry, width, mat, { from = 0, to = Math.PI * 2, ...opts } = {}) {
    const [x, y] = this.pt(cx, cy);
    const a = rx * this.k;
    const b = ry * this.k;
    const w = Math.max(0.7, (width * this.k) / 2);
    this.paint(x - a - w, y - b - w, x + a + w, y + b + w, mat, (px, py) => {
      const u = (px - x) / a;
      const v = (py - y) / b;
      const ang = (Math.atan2(v, u) + Math.PI * 4) % (Math.PI * 2);
      if (ang < from || ang > to) return [1, 0, 0];
      const d = (Math.hypot(u, v) - 1) * Math.min(a, b);
      return [Math.abs(d) - w, u * (d / w), v * (d / w)];
    }, opts);
  }

  line(x1, y1, x2, y2, mat, w = 1) {
    this.cap(x1, y1, x2, y2, w / 2, w / 2, mat, { line: false });
  }

  dot(x, y, mat, r = 0.8) {
    this.ell(x, y, r, r, mat, { line: false });
  }

  /** Chama em camadas; t de 0 a 1 faz as línguas dançarem. */
  flame(x, y, w, h, t, colors = ['!#e8431f', '!#ff8a1f', '!#ffe27a']) {
    colors.forEach((c, i) => {
      const k = 1 - i * 0.3;
      const sway = Math.sin(t * Math.PI * 2 + i) * w * 0.22;
      const tip = h * k * (1 + 0.14 * Math.sin(t * Math.PI * 4 + i * 2));
      const pts = [];
      for (const [px, py] of [[-1, 0], [-1.05, -0.35], [-0.6, -0.55], [-0.72, -0.86], [-0.25, -0.64], [0, -1], [0.3, -0.6], [0.7, -0.78], [0.62, -0.45], [1.05, -0.3], [1, 0], [0, 0.35]]) {
        pts.push([x + px * w * k + sway * -py, y + py * tip]);
      }
      this.poly(pts, c, { line: false });
    });
  }

  halo(x, y, r, hex, alpha = 0.3) {
    const [cx, cy] = this.pt(x, y);
    this.halos.push([cx, cy, r * this.k, rgb(hex), alpha]);
  }

  // ---------------------------------------------------------------- acabamento
  finish({ outline = true } = {}) {
    const { w, h, a } = this;
    const out = Buffer.alloc(w * h * 4);
    const col = this.rgb;
    const put = (i, c, alpha) => {
      out[i * 4] = c[0];
      out[i * 4 + 1] = c[1];
      out[i * 4 + 2] = c[2];
      out[i * 4 + 3] = alpha;
    };
    if (outline) {
      for (let pass = 0; pass < Math.max(1, Math.round(this.s * 0.8)); pass++) {
        const add = [];
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (a[i]) continue;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
              const j = ny * w + nx;
              if (a[j] !== 1) continue;
              add.push([i, mix([col[j * 3], col[j * 3 + 1], col[j * 3 + 2]], INK, pass ? 0 : 0.84)]);
              break;
            }
          }
        }
        for (const [i, c] of add) {
          a[i] = 1;
          col.set(c, i * 3);
        }
      }
    }
    for (let i = 0; i < w * h; i++) {
      if (a[i]) {
        put(i, [col[i * 3], col[i * 3 + 1], col[i * 3 + 2]], 255);
        continue;
      }
      const x = (i % w) + 0.5;
      const y = Math.floor(i / w) + 0.5;
      for (const [cx, cy, r, c, alpha] of this.halos) {
        const d = Math.hypot(x - cx, y - cy) / r;
        if (d >= 1) continue;
        const step = Math.ceil((1 - d) * 4) / 4; // degraus, para continuar pixel art
        const v = Math.round(alpha * step * 255);
        if (v > out[i * 4 + 3]) put(i, c, v);
      }
    }
    return { w, h, data: out };
  }
}

/** Cola quadros iguais lado a lado, em quantas linhas precisar. */
export function sheet(frames, columns = frames.length) {
  const { w, h } = frames[0];
  const wide = w * columns;
  const tall = h * Math.ceil(frames.length / columns);
  const data = Buffer.alloc(wide * tall * 4);
  frames.forEach((f, n) => {
    const at = Math.floor(n / columns) * h * wide + (n % columns) * w;
    for (let y = 0; y < h; y++) f.data.copy(data, (at + y * wide) * 4, y * w * 4, (y + 1) * w * 4);
  });
  return { w: wide, h: tall, data };
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type, body) {
  const buf = Buffer.alloc(12 + body.length);
  buf.writeUInt32BE(body.length, 0);
  buf.write(type, 4, 'latin1');
  body.copy(buf, 8);
  let c = 0xffffffff;
  for (let i = 4; i < 8 + body.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
  buf.writeUInt32BE((c ^ 0xffffffff) >>> 0, 8 + body.length);
  return buf;
}

export function savePng(file, { w, h, data }) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]));
}
