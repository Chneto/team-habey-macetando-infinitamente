// Gera toda a arte do jogo em public/assets/sprites. Uso: npm run sprites
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pixel, sheet, savePng } from './pixel.mjs';
import { MAGES, pose } from './mages.mjs';
import { ENEMIES, BOSSES, PETS, FALLS } from './monsters.mjs';
import { PROPS, DECOR, patch, torch } from './props.mjs';
import { BIOME_DECOR, BIOME_LANDMARKS } from './decor.mjs';
import { FLOORS, renderFloor } from './floors.mjs';
import { ICONS } from './icons.mjs';
import { HERO_PROPS, NO_OUTLINE } from './hero.mjs';
import { COLUMNS, SHEETS, frameSize } from '../../src/config/spriteSheets.js';

const OUT = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/assets/sprites');
const save = (name, image) => savePng(path.join(OUT, `${name}.png`), image);

function draw(fn, size, units, margin, p, outline) {
  const g = new Pixel(size, units);
  // as poses são medidas na caixa de 64
  const k = (units - margin * 2) / 64;
  const { x = 0, y = 0, px = 32, py = 56, ...turn } = p.root;
  g.with({ x: margin, y: margin }, () => g.with({ x: x * k, y: y * k, px: px * k, py: py * k, ...turn }, () => fn(g, p)));
  return g.finish({ outline });
}

for (const [set, spec] of [[MAGES, SHEETS.mage], [ENEMIES, SHEETS.enemy], [BOSSES, SHEETS.boss], [PETS, SHEETS.pet]]) {
  const units = spec.box + spec.margin * 2;
  for (const [key, fn] of Object.entries(set)) {
    const frames = Object.entries(spec.anims).flatMap(([anim, { count }]) =>
      Array.from({ length: count }, (_, i) => draw(fn, frameSize(spec), units, spec.margin, pose({ anim, i, count, fall: FALLS[key] }))));
    save(key, sheet(frames, COLUMNS));
    // retrato grande, com os quatro quadros de respiração, para menu e bestiário
    const wide = spec.box * 1.125;
    save(`${key}_hd`, sheet([0, 1, 2, 3].map((i) => draw(fn, 216, wide, spec.box / 16, pose({ anim: 'idle', i, count: 4 })))));
  }
}

for (const [key, [w, h, fn]] of Object.entries({ ...PROPS, ...HERO_PROPS })) {
  if (!fn) continue;
  const g = new Pixel(w, w, h);
  fn(g);
  save(key, g.finish({ outline: !/^(particle|decal)/.test(key) && !NO_OUTLINE.test(key) }));
}
save('biome_torch', sheet([0, 1, 2, 3].map((i) => {
  const g = new Pixel(28, 28, 52);
  torch(g, i / 4);
  return g.finish();
})));
for (const kind of ['ice', 'mud']) {
  const g = new Pixel(340, 340);
  patch(g, kind);
  save(`biome_${kind}`, g.finish());
}
for (const [biome, list] of Object.entries(DECOR)) {
  save(`decor_${biome}`, sheet([...list, ...BIOME_DECOR[biome]].map((fn) => {
    const g = new Pixel(64, 64);
    fn(g);
    return g.finish();
  })));
}
for (const [biome, list] of Object.entries(BIOME_LANDMARKS)) {
  save(`landmark_${biome}`, sheet(list.map((fn) => {
    const g = new Pixel(192, 128);
    fn(g);
    return g.finish();
  })));
}
save('ui_icons', sheet(ICONS.map((fn) => {
  const g = new Pixel(32, 32);
  fn(g);
  return g.finish();
})));
for (const [key, fn] of Object.entries(FLOORS)) save(key, renderFloor(fn));
console.log(`Arte gerada em ${OUT}`);
