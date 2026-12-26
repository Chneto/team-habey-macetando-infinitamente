/**
 * Os três biomas da partida, um a cada 280 s de relógio, até o chefe final.
 * mobs: peso de cada inimigo no sorteio (1 quando não aparece aqui).
 * Os dois primeiros inimigos do jogo têm o mesmo peso nas Ruínas para não mudar a abertura.
 */
export const BIOME_SEC = 280;

/** Desenhos em cada folha decor_<bioma>; `sway` diz quais são plantas e balançam. */
export const DECOR_FRAMES = 14;

export const BIOMES = [
  {
    id: 'aethelgard',
    name: 'Ruínas de Aethelgard',
    tip: 'Colunas desabam: fuja do círculo e use os destroços como escudo',
    floorKey: 'floor_aethelgard',
    decorKey: 'decor_aethelgard',
    landmarkKey: 'landmark_aethelgard',
    sway: [8],
    color: 0xd6a75c,
    hexColor: '#fbbf24',
    hazard: 'pillar',
    bossId: 'boss_malakor_ash_titan',
    mobs: { stone_golem: 1.6 }
  },
  {
    id: 'crystal',
    name: 'Cavernas de Cristal',
    tip: 'O gelo faz escorregar: mais rápido, mas difícil de frear',
    floorKey: 'floor_crystal',
    decorKey: 'decor_crystal',
    landmarkKey: 'landmark_crystal',
    sway: [9],
    color: 0x7dd3fc,
    hexColor: '#7dd3fc',
    hazard: 'ice',
    bossId: 'boss_kryos_eternal_winter',
    mobs: { lightning_stalker: 2.5, arcane_cultist: 0.8, goblin_runner: 0.6 }
  },
  {
    id: 'swamp',
    name: 'Pântano Corrompido',
    tip: 'A lama prende você e os inimigos: use o Dash para sair',
    floorKey: 'floor_swamp',
    decorKey: 'decor_swamp',
    landmarkKey: 'landmark_swamp',
    sway: [6, 10],
    color: 0x84cc16,
    hexColor: '#a3e635',
    hazard: 'mud',
    bossId: 'boss_vorath_void_sovereign',
    mobs: { shadow_assassin: 1.2, arcane_cultist: 0.6, skeleton_warrior: 2, stone_golem: 0.5 }
  }
];

export function getBiomeIndex(runSeconds) {
  return Math.min(BIOMES.length - 1, Math.floor(Math.max(0, runSeconds) / BIOME_SEC));
}

/** Sorteio com pesos; roll vai de 0 a 1. */
export function pickMob(pool, biome, roll) {
  const weights = pool.map((m) => biome.mobs[m.id] ?? 1);
  let left = roll * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    left -= weights[i];
    if (left < 0) return pool[i];
  }
  return pool[pool.length - 1];
}
