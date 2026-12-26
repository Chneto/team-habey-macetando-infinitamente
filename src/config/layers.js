/** Cor de tudo que machuca o jogador. Nenhuma magia, gema ou baú pode usá-la. */
export const DANGER = 0xff2e63;

/** Ordem de leitura da tela: magia do jogador embaixo da horda, perigo por cima de tudo. */
export const LAYER = {
  zone: 3,
  blast: 4,
  playerShot: 9.6,
  bolt: 9.7,
  spark: 12,
  enemyShot: 27 // acima da penumbra (25)
};
