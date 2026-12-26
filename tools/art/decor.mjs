// Desenhos de cenário vivo e pontos de referência por bioma (Ciclo 7).
// Usa o mesmo motor Pixel de tools/art/pixel.mjs, com paletas calmas que nunca parecem inimigo ou perigo.

const stone = (g, x, y, w, h, color) =>
  g.poly(
    [
      [x - w, y],
      [x - w * 0.88, y - h * 0.58],
      [x - w * 0.3, y - h],
      [x + w * 0.42, y - h * 0.9],
      [x + w, y - h * 0.42],
      [x + w * 0.88, y + h * 0.08]
    ],
    color,
    { bevel: 4 }
  );

const crystalSpike = (g, x, y, w, h, color, tilt = 0) =>
  g.with({ rot: tilt, px: x, py: y }, () => {
    g.poly(
      [
        [x - w, y],
        [x - w * 0.78, y - h * 0.68],
        [x, y - h],
        [x + w * 0.78, y - h * 0.6],
        [x + w, y]
      ],
      color,
      { bevel: w * 0.85 }
    );
    g.line(x - w * 0.22, y - h * 0.78, x - w * 0.22, y - h * 0.24, '!#d8f6ff', 0.8);
  });

const tuft = (g, x, y, color, n = 5, h = 10) => {
  for (let i = 0; i < n; i++) {
    const s = i - (n - 1) / 2;
    g.cap(x + s * 1.7, y, x + s * 3.1, y - h + Math.abs(s) * 1.9, 1, 0.45, color, { line: false });
  }
};

/**
 * Enfeites e marcos de cenário por bioma (quadros de 64x64 unidades).
 * Cada bioma traz 6 peças novas: ruínas, árvores, cristais e pontos de referência sem conflito visual com combate.
 */
export const BIOME_DECOR = {
  aethelgard: [
    // 1. Arco de ruína quebrado com musgo
    (g) => {
      g.poly([[8, 56], [10, 22], [19, 14], [27, 16], [23, 25], [20, 56]], '#8f8370', { bevel: 5 });
      g.poly([[44, 56], [43, 28], [52, 24], [56, 56]], '#7c705e', { bevel: 5 });
      g.poly([[5, 54], [24, 54], [26, 60], [4, 60]], '#6f6454', { bevel: 2 });
      g.poly([[41, 54], [59, 54], [60, 60], [39, 60]], '#6f6454', { bevel: 2 });
      tuft(g, 16, 16, '#5e7e3c', 5, 7);
      tuft(g, 33, 57, '#516f33', 6, 9);
    },
    // 2. Pedestal de estátua antiga caído
    (g) => {
      g.poly([[14, 56], [16, 36], [48, 36], [50, 56]], '#867b69', { bevel: 4 });
      g.poly([[11, 54], [53, 54], [56, 60], [8, 60]], '#6d6354', { bevel: 3 });
      g.line(22, 42, 42, 42, '#5e5548', 1.4);
      g.line(25, 48, 39, 48, '#5e5548', 1.2);
      stone(g, 32, 36, 11, 12, '#9a8e7a');
      tuft(g, 14, 59, '#5e7e3c', 4, 8);
    },
    // 3. Cipreste antigo de pedra e folhagem escura
    (g) => {
      g.chain([[32, 58], [31, 44], [33, 30]], 4.4, 2.2, '#5a4938');
      g.ell(32, 26, 13, 17, '#3c5936');
      g.ell(28, 22, 9, 11, '#4e7042');
      g.ell(37, 29, 8, 10, '#324a2d');
      tuft(g, 24, 58, '#4e7042', 4, 7);
    },
    // 4. Marco rúnico de estrada (ponto de referência suave)
    (g) => {
      g.poly([[23, 56], [24, 20], [32, 12], [40, 20], [41, 56]], '#7f7a88', { bevel: 5 });
      g.line(32, 23, 32, 41, '!#b8a0e8', 1.4);
      g.line(28, 29, 36, 29, '!#b8a0e8', 1.2);
      g.halo(32, 32, 13, '#8f6fd8', 0.16);
      g.poly([[18, 54], [46, 54], [48, 60], [16, 60]], '#6a6573', { bevel: 2 });
    },
    // 5. Lajes tombadas com flores silvestres
    (g) => {
      g.poly([[10, 52], [28, 44], [46, 49], [36, 58], [14, 58]], '#7d7363', { bevel: 3 });
      g.poly([[32, 41], [52, 38], [56, 47], [38, 49]], '#8f8472', { bevel: 3 });
      tuft(g, 22, 46, '#5c7c3a', 5, 9);
      for (const [x, y] of [[19, 38], [25, 39], [46, 44]]) g.dot(x, y, '#d9ba62', 1.6);
    },
    // 6. Braseiro apagado de templo
    (g) => {
      g.poly([[20, 56], [24, 38], [40, 38], [44, 56]], '#706875', { bevel: 4 });
      g.ell(32, 36, 15, 6, '#5c5462');
      g.ell(32, 35, 11, 3.6, '#2a2430', { line: false });
      g.dot(30, 35, '#8c7a68', 2.4);
      g.dot(35, 34.5, '#7a6959', 2);
    }
  ],

  crystal: [
    // 1. Arco de cristais azul-índigo (marco de caverna)
    (g) => {
      g.halo(32, 36, 24, '#4fa8e0', 0.18);
      crystalSpike(g, 19, 56, 6.5, 34, '#478fc4', -0.26);
      crystalSpike(g, 45, 56, 6.5, 32, '#478fc4', 0.28);
      crystalSpike(g, 32, 57, 7.5, 22, '#6cbde8', 0.04);
      stone(g, 32, 58, 18, 10, '#3e4c6d');
    },
    // 2. Geodo aberto com núcleo suave de quartzo
    (g) => {
      g.ell(32, 42, 20, 15, '#3d4a68');
      g.ell(32, 42, 14, 10, '#232c44', { line: false });
      crystalSpike(g, 27, 47, 3.2, 11, '#7fc8f0', -0.2);
      crystalSpike(g, 33, 48, 3.6, 13, '#9ad9ff', 0.05);
      crystalSpike(g, 38, 46, 3, 10, '#7fc8f0', 0.24);
      g.halo(32, 42, 14, '#7fd8ff', 0.16);
    },
    // 3. Estalagmite congelada dupla
    (g) => {
      stone(g, 24, 56, 11, 26, '#48587a');
      stone(g, 42, 57, 9, 19, '#55678c');
      g.line(21, 37, 25, 48, '!#bceeff', 1.1);
      g.line(40, 44, 43, 52, '!#bceeff', 1);
    },
    // 4. Pinheiro nevado de cristal
    (g) => {
      g.cap(32, 58, 32, 43, 3.2, 2.4, '#4a556e');
      g.poly([[32, 12], [46, 31], [18, 31]], '#486b8a', { bevel: 4 });
      g.poly([[32, 22], [49, 44], [15, 44]], '#3d5c78', { bevel: 4 });
      g.line(24, 29, 32, 16, '!#d8f4ff', 1.2);
      g.line(20, 42, 28, 31, '!#d8f4ff', 1.1);
    },
    // 5. Lanterna prismática de mina antiga
    (g) => {
      g.cap(32, 57, 32, 26, 2.2, 1.8, '#55637d');
      g.poly([[25, 26], [39, 26], [36, 14], [28, 14]], '#687996', { bevel: 2 });
      g.ell(32, 21, 4.2, 5, '!#9be2ff');
      g.halo(32, 21, 15, '#72c8f5', 0.22);
      g.ell(32, 57, 9, 3.5, '#3c4862');
    },
    // 6. Espelho d'água glacial com borda de pedra
    (g) => {
      g.ell(32, 45, 22, 10, '#3a4e73');
      g.ell(32, 44.5, 17, 7, '#4f8ec4', { line: false });
      g.line(22, 43, 35, 42, '!#cfefff', 1.2);
      g.line(28, 46, 41, 45.5, '!#cfefff', 0.9);
    }
  ],

  swamp: [
    // 1. Salgueiro retorcido com cipós pendentes
    (g) => {
      g.chain([[30, 58], [28, 42], [33, 28], [31, 16]], 5.5, 2.6, '#4d4130');
      g.ell(32, 20, 17, 11, '#3b542c');
      g.ell(25, 23, 11, 8, '#4a6635');
      for (const x of [20, 26, 37, 43]) {
        g.line(x, 25, x + 1.5, 42, '#5a783d', 1.2);
      }
      for (const x of [22, 39]) g.cap(30, 56, x, 60, 2.4, 1.1, '#3f3527');
    },
    // 2. Tábuas de píer afundado no pântano
    (g) => {
      for (const [y, tilt] of [[36, -0.05], [44, 0.04], [52, -0.03]]) {
        g.with({ rot: tilt, px: 32, py: y }, () => {
          g.poly([[12, y - 3], [52, y - 3], [51, y + 3], [13, y + 3]], '#5f4b34', { bevel: 2 });
        });
      }
      g.cap(16, 32, 16, 56, 2.2, 2.2, '#473826');
      g.cap(48, 32, 48, 56, 2.2, 2.2, '#473826');
      tuft(g, 49, 55, '#53732c', 4, 8);
    },
    // 3. Poste de madeira com lampião de vaga-lumes
    (g) => {
      g.chain([[26, 58], [27, 34], [29, 18], [41, 18]], 2.6, 1.8, '#534330');
      g.poly([[37, 22], [45, 22], [44, 32], [38, 32]], '#3d4f33', { bevel: 2 });
      g.dot(41, 27, '!#d8f57a', 2.6);
      g.halo(41, 27, 14, '#a8d84e', 0.2);
    },
    // 4. Marco de pedra coberto de musgo
    (g) => {
      stone(g, 32, 54, 15, 28, '#4e5940');
      g.ell(30, 32, 11, 5, '#5f7e34');
      tuft(g, 20, 55, '#4b6b2b', 5, 10);
      tuft(g, 43, 56, '#5c7c35', 4, 8);
    },
    // 5. Moita de taboas e vitória-régia calma
    (g) => {
      g.ell(34, 48, 19, 8, '#2b3a22');
      g.ell(28, 47, 7, 3.2, '#5c8432');
      g.ell(40, 49, 6, 2.8, '#52782d');
      tuft(g, 19, 50, '#4e702a', 6, 18);
      g.cap(18, 29, 18, 35, 1.6, 1.6, '#6e4526');
    },
    // 6. Tronco caído oco com cogumelos pálidos
    (g) => {
      g.poly([[10, 48], [48, 40], [52, 50], [14, 57]], '#544432', { bevel: 4 });
      g.ell(12, 52.5, 4.5, 5, '#241c14', { line: false });
      for (const [x, y, w] of [[28, 41, 5.4], [38, 39, 4.4]]) {
        g.cap(x, y + 4, x, y, 1.4, 1.2, '#cfc6a8');
        g.ell(x, y - 1, w, w * 0.55, '#8c7a4a');
      }
    }
  ]
};

export default BIOME_DECOR;
