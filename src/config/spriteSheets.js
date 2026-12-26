/** Cada animação é [quadros, quadros por segundo, repetição], na ordem em que aparece na folha. */
function animations(list) {
  let from = 0;
  return Object.fromEntries(
    Object.entries(list).map(([name, [count, fps, repeat = 0]]) => {
      const anim = { from, count, fps, repeat };
      from += count;
      return [name, anim];
    })
  );
}

const MAGE = animations({
  idle: [6, 7, -1],
  walk: [8, 15, -1],
  cast: [6, 20],
  castwalk: [6, 20], // o mesmo golpe com as pernas andando
  dash: [3, 13],
  hurt: [2, 11],
  fall: [5, 8]
});
const PET = { idle: [4, 5, -1], walk: [6, 11, -1], cast: [5, 17], hurt: [1, 8] };
const MONSTER = animations({ ...PET, fall: [4, 13] });

/**
 * Formato das folhas de sprites. O gerador (tools/art/build.mjs) e o jogo leem daqui,
 * então mudar um número aqui e rodar `npm run sprites` mantém os dois de acordo.
 *
 * box: caixa em que o desenho foi feito · margin: folga em volta, para golpes não cortarem
 * px: pixels por unidade (chefes têm o dobro, porque aparecem ampliados)
 */
export const SHEETS = {
  mage: { box: 64, margin: 16, px: 1, anims: MAGE },
  enemy: { box: 64, margin: 16, px: 1, anims: MONSTER },
  boss: { box: 96, margin: 16, px: 2, anims: MONSTER },
  pet: { box: 48, margin: 8, px: 1, anims: animations(PET) }
};

/** Quadros por linha da folha: nenhuma textura passa de 2048 px de largura. */
export const COLUMNS = 8;
/** Quadro do ataque em que o braço está todo para trás; o seguinte já é o golpe. */
export const WINDUP_FRAME = 1;

export const frameSize = ({ box, margin, px }) => (box + margin * 2) * px;
export const frameCount = ({ anims }) => Object.values(anims).reduce((total, { count }) => total + count, 0);

/** Área de colisão, medida na caixa do desenho. */
export function setBody(sprite, { margin, px }, { w, h, x, y }) {
  sprite.body.setSize(w * px, h * px);
  sprite.body.setOffset((x + margin) * px, (y + margin) * px);
}
