/**
 * Formato das folhas de sprites. O gerador (tools/art/build.mjs) e o jogo leem daqui,
 * então mudar um número aqui e rodar `npm run sprites` mantém os dois de acordo.
 *
 * box: caixa em que o desenho foi feito · margin: folga em volta, para golpes não cortarem
 * px: pixels por unidade (chefes têm o dobro, porque aparecem ampliados)
 */
export const SHEETS = {
  mage: { box: 64, margin: 16, px: 1 },
  enemy: { box: 64, margin: 16, px: 1 },
  boss: { box: 96, margin: 16, px: 2 },
  pet: { box: 48, margin: 8, px: 1 }
};

export const frameSize = ({ box, margin, px }) => (box + margin * 2) * px;

/** Quadros de cada animação, na ordem em que aparecem na folha. */
export const ANIMS = {
  idle: { from: 0, count: 4, fps: 5, repeat: -1 },
  walk: { from: 4, count: 6, fps: 11, repeat: -1 },
  cast: { from: 10, count: 3, fps: 13, repeat: 0 },
  hurt: { from: 13, count: 1, fps: 8, repeat: 0 }
};
export const FRAME_COUNT = 14;

/** Área de colisão, medida na caixa do desenho. */
export function setBody(sprite, { margin, px }, { w, h, x, y }) {
  sprite.body.setSize(w * px, h * px);
  sprite.body.setOffset((x + margin) * px, (y + margin) * px);
}
