// Desenhos de cenário vivo (64x64) e marcos raros grandes (128x128) por bioma (Ciclo 7).
// Usa o mesmo motor Pixel de tools/art/pixel.mjs. Paletas calmas e ZERO #ff2e63 (reservado a perigos).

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

/** Enfeites médios de cenário por bioma (quadros de 64x64 unidades). */
export const BIOME_DECOR = {
  aethelgard: [
    (g) => {
      g.poly([[8, 56], [10, 22], [19, 14], [27, 16], [23, 25], [20, 56]], '#8f8370', { bevel: 5 });
      g.poly([[44, 56], [43, 28], [52, 24], [56, 56]], '#7c705e', { bevel: 5 });
      g.poly([[5, 54], [24, 54], [26, 60], [4, 60]], '#6f6454', { bevel: 2 });
      g.poly([[41, 54], [59, 54], [60, 60], [39, 60]], '#6f6454', { bevel: 2 });
      tuft(g, 16, 16, '#5e7e3c', 5, 7);
      tuft(g, 33, 57, '#516f33', 6, 9);
    },
    (g) => {
      g.poly([[14, 56], [16, 36], [48, 36], [50, 56]], '#867b69', { bevel: 4 });
      g.poly([[11, 54], [53, 54], [56, 60], [8, 60]], '#6d6354', { bevel: 3 });
      g.line(22, 42, 42, 42, '#5e5548', 1.4);
      g.line(25, 48, 39, 48, '#5e5548', 1.2);
      stone(g, 32, 36, 11, 12, '#9a8e7a');
      tuft(g, 14, 59, '#5e7e3c', 4, 8);
    },
    (g) => {
      g.chain([[32, 58], [31, 44], [33, 30]], 4.4, 2.2, '#5a4938');
      g.ell(32, 26, 13, 17, '#3c5936');
      g.ell(28, 22, 9, 11, '#4e7042');
      g.ell(37, 29, 8, 10, '#324a2d');
      tuft(g, 24, 58, '#4e7042', 4, 7);
    },
    (g) => {
      g.poly([[23, 56], [24, 20], [32, 12], [40, 20], [41, 56]], '#7f7a88', { bevel: 5 });
      g.line(32, 23, 32, 41, '!#b8a0e8', 1.4);
      g.line(28, 29, 36, 29, '!#b8a0e8', 1.2);
      g.halo(32, 32, 13, '#8f6fd8', 0.16);
      g.poly([[18, 54], [46, 54], [48, 60], [16, 60]], '#6a6573', { bevel: 2 });
    },
    (g) => {
      g.poly([[10, 52], [28, 44], [46, 49], [36, 58], [14, 58]], '#7d7363', { bevel: 3 });
      g.poly([[32, 41], [52, 38], [56, 47], [38, 49]], '#8f8472', { bevel: 3 });
      tuft(g, 22, 46, '#5c7c3a', 5, 9);
      for (const [x, y] of [[19, 38], [25, 39], [46, 44]]) g.dot(x, y, '#d9ba62', 1.6);
    },
    (g) => {
      g.poly([[20, 56], [24, 38], [40, 38], [44, 56]], '#706875', { bevel: 4 });
      g.ell(32, 36, 15, 6, '#5c5462');
      g.ell(32, 35, 11, 3.6, '#2a2430', { line: false });
      g.dot(30, 35, '#8c7a68', 2.4);
      g.dot(35, 34.5, '#7a6959', 2);
    },
    // 7. Bandeira rasgada da Academia
    (g) => {
      stone(g, 24, 58, 12, 8, '#6e6456');
      g.cap(24, 56, 26, 14, 2.2, 1.8, '#5c4b3b');
      g.cap(24, 18, 46, 20, 1.5, 1.3, '#5c4b3b');
      g.poly([[27, 20], [45, 21], [43, 40], [37, 35], [32, 43], [27, 38]], '#5b4e73', { bevel: 2 });
      g.line(31, 25, 41, 25.5, '!#c9b072', 1.2);
      tuft(g, 38, 58, '#516f33', 4, 7);
    },
    // 8. Pilha de livros petrificados
    (g) => {
      g.poly([[14, 54], [48, 54], [50, 60], [12, 60]], '#696052', { bevel: 2 });
      g.poly([[16, 46], [46, 46], [47, 54], [15, 54]], '#7c7264', { bevel: 2 });
      g.line(18, 50, 44, 50, '#b59d65', 1.2);
      g.poly([[20, 38], [44, 39], [43, 46], [19, 46]], '#6b6375', { bevel: 2 });
      g.line(22, 42.5, 41, 42.5, '#c9b072', 1.1);
      tuft(g, 16, 59, '#567438', 4, 7);
    },
    // 9. Brasão quebrado no chão
    (g) => {
      g.poly([[14, 48], [24, 38], [40, 38], [50, 48], [44, 58], [20, 58]], '#7a7062', { bevel: 3 });
      g.poly([[21, 48], [28, 42], [36, 42], [43, 48], [39, 54], [25, 54]], '#5e5566', { bevel: 2 });
      g.line(26, 45, 38, 53, '#332c38', 1.5);
      g.dot(32, 47, '!#c9b072', 2.2);
      tuft(g, 45, 57, '#516f33', 4, 7);
    },
    // 10. Ampulheta rachada na pedra
    (g) => {
      stone(g, 32, 58, 16, 8, '#696052');
      g.with({ rot: 0.22, px: 32, py: 42 }, () => {
        g.poly([[22, 26], [42, 26], [40, 30], [24, 30]], '#8c7a52', { bevel: 2 });
        g.poly([[22, 52], [42, 52], [40, 56], [24, 56]], '#8c7a52', { bevel: 2 });
        g.poly([[25, 30], [39, 30], [33, 41], [39, 52], [25, 52], [31, 41]], '#6a7482', { bevel: 2 });
        g.poly([[28, 50], [36, 50], [32, 43]], '!#d4ba74', { line: false });
      });
    }
  ],
  crystal: [
    (g) => {
      g.halo(32, 36, 24, '#4fa8e0', 0.18);
      crystalSpike(g, 19, 56, 6.5, 34, '#478fc4', -0.26);
      crystalSpike(g, 45, 56, 6.5, 32, '#478fc4', 0.28);
      crystalSpike(g, 32, 57, 7.5, 22, '#6cbde8', 0.04);
      stone(g, 32, 58, 18, 10, '#3e4c6d');
    },
    (g) => {
      g.ell(32, 42, 20, 15, '#3d4a68');
      g.ell(32, 42, 14, 10, '#232c44', { line: false });
      crystalSpike(g, 27, 47, 3.2, 11, '#7fc8f0', -0.2);
      crystalSpike(g, 33, 48, 3.6, 13, '#9ad9ff', 0.05);
      crystalSpike(g, 38, 46, 3, 10, '#7fc8f0', 0.24);
      g.halo(32, 42, 14, '#7fd8ff', 0.16);
    },
    (g) => {
      stone(g, 24, 56, 11, 26, '#48587a');
      stone(g, 42, 57, 9, 19, '#55678c');
      g.line(21, 37, 25, 48, '!#bceeff', 1.1);
      g.line(40, 44, 43, 52, '!#bceeff', 1);
    },
    (g) => {
      g.cap(32, 58, 32, 43, 3.2, 2.4, '#4a556e');
      g.poly([[32, 12], [46, 31], [18, 31]], '#486b8a', { bevel: 4 });
      g.poly([[32, 22], [49, 44], [15, 44]], '#3d5c78', { bevel: 4 });
      g.line(24, 29, 32, 16, '!#d8f4ff', 1.2);
      g.line(20, 42, 28, 31, '!#d8f4ff', 1.1);
    },
    (g) => {
      g.cap(32, 57, 32, 26, 2.2, 1.8, '#55637d');
      g.poly([[25, 26], [39, 26], [36, 14], [28, 14]], '#687996', { bevel: 2 });
      g.ell(32, 21, 4.2, 5, '!#9be2ff');
      g.halo(32, 21, 15, '#72c8f5', 0.22);
      g.ell(32, 57, 9, 3.5, '#3c4862');
    },
    (g) => {
      g.ell(32, 45, 22, 10, '#3a4e73');
      g.ell(32, 44.5, 17, 7, '#4f8ec4', { line: false });
      g.line(22, 43, 35, 42, '!#cfefff', 1.2);
      g.line(28, 46, 41, 45.5, '!#cfefff', 0.9);
    },
    // 7. Arco pequeno de cristal
    (g) => {
      g.halo(32, 34, 20, '#58b2e5', 0.16);
      stone(g, 18, 58, 10, 8, '#3a4868');
      stone(g, 46, 58, 10, 8, '#3a4868');
      crystalSpike(g, 19, 55, 6, 32, '#4f98cc', 0.42);
      crystalSpike(g, 45, 55, 6, 32, '#4f98cc', -0.42);
      crystalSpike(g, 32, 32, 4.5, 10, '#8ad5f7', 0.05);
    },
    // 8. Lanterna de gelo semienterrada
    (g) => {
      g.ell(32, 54, 18, 6, '#364462');
      g.with({ rot: 0.28, px: 32, py: 42 }, () => {
        g.poly([[24, 50], [40, 50], [38, 30], [26, 30]], '#56688a', { bevel: 3 });
        g.ell(32, 40, 4.6, 6, '!#9be2ff');
        g.poly([[22, 30], [42, 30], [32, 22]], '#475775', { bevel: 2 });
      });
      g.halo(34, 41, 14, '#72c8f5', 0.18);
    },
    // 9. Cristal suspenso em pedra
    (g) => {
      stone(g, 32, 58, 17, 11, '#3b4969');
      g.halo(32, 32, 16, '#64c2f0', 0.2);
      g.poly([[32, 18], [39, 32], [32, 44], [25, 32]], '#74c6ed', { bevel: 3 });
      g.line(30, 24, 30, 36, '!#ddf7ff', 1.2);
    },
    // 10. Cratera congelada
    (g) => {
      g.ell(32, 46, 23, 11, '#36476b');
      g.ell(32, 46, 17, 7.5, '#253352', { line: false });
      g.ell(32, 46, 11, 4.5, '#4b86bd', { line: false });
      g.line(18, 44, 26, 46, '!#cceeff', 1.1);
      g.line(38, 47, 46, 44, '!#cceeff', 1.1);
    }
  ],
  swamp: [
    (g) => {
      g.chain([[30, 58], [28, 42], [33, 28], [31, 16]], 5.5, 2.6, '#4d4130');
      g.ell(32, 20, 17, 11, '#3b542c');
      g.ell(25, 23, 11, 8, '#4a6635');
      for (const x of [20, 26, 37, 43]) g.line(x, 25, x + 1.5, 42, '#5a783d', 1.2);
      for (const x of [22, 39]) g.cap(30, 56, x, 60, 2.4, 1.1, '#3f3527');
    },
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
    (g) => {
      g.chain([[26, 58], [27, 34], [29, 18], [41, 18]], 2.6, 1.8, '#534330');
      g.poly([[37, 22], [45, 22], [44, 32], [38, 32]], '#3d4f33', { bevel: 2 });
      g.dot(41, 27, '!#d8f57a', 2.6);
      g.halo(41, 27, 14, '#a8d84e', 0.2);
    },
    (g) => {
      stone(g, 32, 54, 15, 28, '#4e5940');
      g.ell(30, 32, 11, 5, '#5f7e34');
      tuft(g, 20, 55, '#4b6b2b', 5, 10);
      tuft(g, 43, 56, '#5c7c35', 4, 8);
    },
    (g) => {
      g.ell(34, 48, 19, 8, '#2b3a22');
      g.ell(28, 47, 7, 3.2, '#5c8432');
      g.ell(40, 49, 6, 2.8, '#52782d');
      tuft(g, 19, 50, '#4e702a', 6, 18);
      g.cap(18, 29, 18, 35, 1.6, 1.6, '#6e4526');
    },
    (g) => {
      g.poly([[10, 48], [48, 40], [52, 50], [14, 57]], '#544432', { bevel: 4 });
      g.ell(12, 52.5, 4.5, 5, '#241c14', { line: false });
      for (const [x, y, w] of [[28, 41, 5.4], [38, 39, 4.4]]) {
        g.cap(x, y + 4, x, y, 1.4, 1.2, '#cfc6a8');
        g.ell(x, y - 1, w, w * 0.55, '#8c7a4a');
      }
    },
    // 7. Toco com cogumelos luminosos
    (g) => {
      g.poly([[18, 56], [22, 36], [42, 36], [46, 56]], '#4e4130', { bevel: 4 });
      g.ell(32, 36, 11, 4.2, '#69573f');
      for (const [x, y, r] of [[25, 34, 4.2], [35, 32, 5], [40, 44, 3.6]]) {
        g.cap(x, y + 5, x, y, 1.3, 1.1, '#c8c0a0');
        g.ell(x, y - 1, r, r * 0.6, '!#bce86b');
      }
      g.halo(33, 34, 15, '#9ed14b', 0.16);
      tuft(g, 20, 57, '#4c6d2b', 4, 8);
    },
    // 8. Poste de sinais torto
    (g) => {
      g.cap(30, 58, 34, 16, 2.8, 2.2, '#534330');
      g.with({ rot: -0.14, px: 34, py: 26 }, () => {
        g.poly([[18, 22], [46, 22], [51, 26], [46, 30], [18, 30]], '#635038', { bevel: 2 });
      });
      g.with({ rot: 0.12, px: 32, py: 38 }, () => {
        g.poly([[14, 35], [44, 35], [44, 42], [14, 42], [10, 38.5]], '#584732', { bevel: 2 });
      });
      g.line(42, 29, 43, 39, '#58783b', 1.3);
      tuft(g, 30, 58, '#4e702a', 5, 9);
    },
    // 9. Poça de esporos luminosos
    (g) => {
      g.ell(32, 48, 21, 9, '#243320');
      g.ell(32, 48, 15, 6, '#334d2c', { line: false });
      g.halo(32, 46, 16, '#96cc48', 0.18);
      for (const [x, y, r] of [[25, 46, 2.2], [32, 44, 2.6], [39, 48, 2], [30, 51, 1.8]]) {
        g.dot(x, y, '!#cff57a', r);
      }
    },
    // 10. Raiz em arco com musgo
    (g) => {
      g.chain([[14, 56], [22, 36], [34, 32], [48, 42], [52, 56]], 4.2, 3.4, '#4f402e');
      g.ell(32, 32, 10, 4.2, '#4d6e2e');
      for (const x of [24, 31, 39]) g.line(x, 35, x + 1, 46, '#5c7e38', 1.3);
      tuft(g, 16, 57, '#4c6d2b', 4, 8);
      tuft(g, 48, 57, '#4c6d2b', 4, 7);
    }
  ]
};

/**
 * Marcos raros e grandes por bioma (quadros de 128x128 unidades).
 * Servem como pontos de referência memoráveis no mapa sem parecer inimigo ou perigo.
 */
export const BIOME_LANDMARKS = {
  aethelgard: [
    // 1. Portal Quebrado da Academia
    (g) => {
      g.ell(64, 106, 52, 14, '#2b2630', { line: false });
      g.poly([[16, 108], [20, 34], [38, 22], [46, 36], [40, 108]], '#8d816e', { bevel: 7 });
      g.poly([[88, 108], [84, 40], [96, 28], [112, 42], [112, 108]], '#7d7260', { bevel: 7 });
      g.poly([[28, 28], [58, 16], [64, 28], [40, 38]], '#998c78', { bevel: 5 });
      g.poly([[10, 104], [48, 104], [52, 116], [8, 116]], '#6b6152', { bevel: 4 });
      g.poly([[80, 104], [118, 104], [120, 116], [76, 116]], '#6b6152', { bevel: 4 });
      g.ring(64, 62, 18, 24, 2, '!#9b82d6');
      g.halo(64, 62, 26, '#8465c9', 0.14);
      tuft(g, 32, 24, '#567438', 7, 12);
      tuft(g, 64, 112, '#4c6932', 8, 13);
    },
    // 2. Relógio Solar Partido (ligado à história do Eclipse)
    (g) => {
      g.ell(64, 78, 52, 28, '#6e6456');
      g.ell(64, 76, 44, 22, '#877b6a');
      g.ring(64, 76, 34, 16, 2, '#5c5347');
      // Ponteiro central quebrado apontando para 14h
      g.poly([[60, 78], [64, 36], [74, 42], [68, 78]], '#9c8f7b', { bevel: 4 });
      g.line(64, 76, 86, 66, '!#d8b86a', 2);
      g.line(40, 70, 56, 84, '#363038', 2);
      stone(g, 92, 92, 12, 10, '#7c7160');
      tuft(g, 28, 92, '#557337', 6, 11);
    },
    // 3. Estátua Caída do Reitor da Academia
    (g) => {
      g.ell(64, 102, 54, 16, '#2b2630', { line: false });
      // Pedestal tombado à esquerda
      g.poly([[16, 102], [20, 62], [48, 62], [52, 102]], '#7c7262', { bevel: 5 });
      g.poly([[12, 98], [56, 98], [58, 108], [10, 108]], '#685f52', { bevel: 3 });
      // Estátua de pedra deitada à direita (chapéu pontudo + cajado quebrado)
      g.poly([[52, 92], [86, 80], [96, 96], [60, 104]], '#998e7c', { bevel: 6 });
      g.ell(96, 86, 10, 9, '#a69a87');
      g.poly([[102, 82], [118, 72], [106, 92]], '#7d7262', { bevel: 3 });
      g.cap(56, 90, 86, 82, 2.6, 2.2, '#6d6253');
      g.dot(55, 90, '!#c9b072', 3.4);
      tuft(g, 34, 62, '#567438', 6, 10);
      tuft(g, 74, 104, '#4c6932', 7, 11);
    },
    // 4. Estante de Grimórios em Ruínas
    (g) => {
      g.ell(64, 106, 50, 14, '#2b2630', { line: false });
      g.poly([[22, 108], [24, 28], [104, 28], [106, 108]], '#706658', { bevel: 6 });
      g.poly([[30, 102], [32, 36], [96, 36], [98, 102]], '#38303b', { line: false });
      // Prateleiras de pedra
      for (const y of [56, 78]) {
        g.poly([[28, y], [100, y], [100, y + 5], [28, y + 5]], '#847968', { bevel: 2 });
      }
      // Lombadas de grimórios antigos (tons calmos: roxo, ocre, cinza-azulado)
      for (const [x, h, col] of [[36, 16, '#645480'], [44, 14, '#8c7a52'], [52, 17, '#58687a'], [64, 15, '#7a6856'], [74, 16, '#62527d'], [86, 14, '#8a7854']]) {
        g.poly([[x, 56], [x, 56 - h], [x + 6, 56 - h], [x + 6, 56]], col, { bevel: 1 });
      }
      for (const [x, h, col] of [[38, 16, '#58687a'], [48, 14, '#645480'], [60, 17, '#8c7a52'], [72, 15, '#5b6e5c'], [82, 16, '#7a6856']]) {
        g.poly([[x, 78], [x, 78 - h], [x + 7, 78 - h], [x + 7, 78]], col, { bevel: 1 });
      }
      // Tomo aberto brilhando suavemente na base
      g.poly([[48, 96], [64, 92], [80, 96], [78, 102], [50, 102]], '#c9bfa6', { bevel: 2 });
      g.halo(64, 94, 16, '#9b82d6', 0.16);
      tuft(g, 28, 30, '#567438', 6, 10);
      tuft(g, 96, 108, '#4c6932', 6, 11);
    },
    // 5. Torre de Relógio Tombada (marca das 14:00)
    (g) => {
      g.ell(64, 104, 54, 16, '#2b2630', { line: false });
      g.with({ rot: -0.18, px: 64, py: 76 }, () => {
        // Corpo da torre deitada
        g.poly([[18, 96], [22, 46], [94, 46], [98, 96]], '#847968', { bevel: 6 });
        // Telhado pontudo à direita
        g.poly([[94, 42], [118, 70], [94, 98]], '#5e5566', { bevel: 4 });
        // Mostrador do relógio parado às 14:00
        g.ell(58, 70, 17, 17, '#423b47');
        g.ring(58, 70, 15, 15, 2, '!#c9b072');
        g.line(58, 70, 58, 59, '!#d8c080', 2);
        g.line(58, 70, 68, 65, '!#d8c080', 1.8);
      });
      tuft(g, 28, 102, '#516f33', 6, 11);
      tuft(g, 82, 104, '#4c6932', 6, 10);
    }
  ],
  crystal: [
    // 1. Catedral de Quartzo
    (g) => {
      g.ell(64, 108, 50, 14, '#1b2640', { line: false });
      g.halo(64, 62, 46, '#4fa8e0', 0.18);
      stone(g, 64, 110, 44, 20, '#3a4868');
      crystalSpike(g, 34, 104, 12, 66, '#488cc2', -0.22);
      crystalSpike(g, 94, 104, 12, 62, '#488cc2', 0.24);
      crystalSpike(g, 64, 106, 16, 84, '#72c2eb', 0.02);
      crystalSpike(g, 48, 108, 9, 42, '#91d6f7', -0.1);
      crystalSpike(g, 80, 108, 9, 38, '#91d6f7', 0.12);
    },
    // 2. Fonte Congelada
    (g) => {
      g.ell(64, 86, 52, 24, '#3b4e70');
      g.ell(64, 84, 42, 18, '#4e8bc2', { line: false });
      g.ell(64, 72, 24, 10, '#5a7299');
      g.cap(64, 72, 64, 44, 6, 4.5, '#6d88b0');
      g.ell(64, 44, 16, 7, '#7ca0cc');
      g.halo(64, 58, 28, '#89dcff', 0.16);
      g.line(42, 82, 58, 80, '!#d8f5ff', 1.6);
      g.line(70, 86, 88, 84, '!#d8f5ff', 1.4);
    },
    // 3. Obelisco de Gelo Rúnico
    (g) => {
      g.ell(64, 108, 44, 14, '#1b2640', { line: false });
      g.poly([[30, 108], [38, 92], [90, 92], [98, 108]], '#3d4f72', { bevel: 4 });
      g.poly([[44, 94], [48, 28], [64, 14], [80, 28], [84, 94]], '#5a8ab8', { bevel: 7 });
      g.line(64, 28, 64, 78, '!#bceeff', 2.2);
      g.line(54, 44, 74, 44, '!#bceeff', 1.8);
      g.line(56, 62, 72, 62, '!#9cdcf5', 1.5);
      g.halo(64, 52, 34, '#6ec8f0', 0.18);
      crystalSpike(g, 34, 106, 7, 26, '#7ecbf0', -0.22);
      crystalSpike(g, 94, 106, 7, 24, '#7ecbf0', 0.24);
    },
    // 4. Ponte de Gelo Partida
    (g) => {
      g.ell(64, 96, 54, 18, '#1b2640', { line: false });
      g.ell(64, 96, 42, 12, '#2d4b73', { line: false });
      // Pilar esquerdo e metade da ponte
      g.poly([[12, 98], [16, 60], [54, 48], [58, 60], [34, 72], [32, 98]], '#527da8', { bevel: 5 });
      g.line(18, 62, 52, 51, '!#d4f3ff', 1.8);
      // Pilar direito e metade partida
      g.poly([[116, 98], [112, 60], [74, 52], [70, 62], [94, 72], [96, 98]], '#497199', { bevel: 5 });
      g.line(76, 55, 110, 62, '!#d4f3ff', 1.8);
      // Estalactites de gelo penduradas diretamente sob a ponte e névoa fria no vão
      crystalSpike(g, 48, 61, 4, 12, '#8cd6f7', 3.14);
      crystalSpike(g, 80, 63, 4, 11, '#8cd6f7', 3.14);
      g.halo(64, 80, 22, '#72c8f5', 0.16);
      stone(g, 22, 102, 14, 8, '#3a4868');
      stone(g, 106, 102, 14, 8, '#3a4868');
    },
    // 5. Trono de Gelo Vazio (antigo assento de Kryos)
    (g) => {
      g.ell(64, 108, 48, 14, '#1b2640', { line: false });
      g.halo(64, 62, 38, '#58b2e5', 0.16);
      // Base de pedra e degraus
      g.poly([[24, 108], [30, 92], [98, 92], [104, 108]], '#3a4868', { bevel: 4 });
      // Encosto alto com pontas de gelo
      g.poly([[38, 92], [34, 34], [50, 20], [64, 32], [78, 20], [94, 34], [90, 92]], '#4d8bc2', { bevel: 6 });
      g.poly([[44, 92], [44, 68], [84, 68], [84, 92]], '#64a8db', { bevel: 4 });
      // Braços do trono
      g.poly([[32, 92], [32, 60], [44, 60], [44, 92]], '#5a99cc', { bevel: 3 });
      g.poly([[84, 92], [84, 60], [96, 60], [96, 92]], '#5a99cc', { bevel: 3 });
      g.line(50, 26, 50, 62, '!#d8f5ff', 1.6);
      g.line(78, 26, 78, 62, '!#d8f5ff', 1.6);
    }
  ],
  swamp: [
    // 1. Árvore Ancestral do Pântano
    (g) => {
      g.ell(64, 108, 48, 14, '#1e281a', { line: false });
      g.chain([[62, 112], [58, 82], [66, 56], [62, 34]], 14, 7, '#4d4130');
      g.chain([[60, 62], [36, 44], [24, 34]], 6, 2.6, '#4d4130');
      g.chain([[66, 58], [92, 42], [104, 34]], 6, 2.6, '#4d4130');
      g.ell(64, 34, 42, 22, '#364d29');
      g.ell(44, 38, 24, 15, '#446032');
      g.ell(84, 38, 22, 14, '#2f4424');
      for (const x of [30, 42, 54, 76, 88, 98]) g.line(x, 44, x + 2, 74, '#56743a', 1.8);
      // Lampião de vaga-lumes pendurado num galho
      g.line(88, 48, 88, 60, '#3a3024', 1.4);
      g.dot(88, 63, '!#d8f57a', 4);
      g.halo(88, 63, 18, '#a8d84e', 0.22);
    },
    // 2. Santuário Submerso
    (g) => {
      g.ell(64, 84, 54, 26, '#233425', { line: false });
      g.ell(64, 82, 44, 20, '#314a34', { line: false });
      g.poly([[36, 86], [42, 48], [86, 48], [92, 86]], '#535e47', { bevel: 6 });
      g.poly([[44, 48], [64, 30], [84, 48]], '#606d52', { bevel: 5 });
      g.ell(64, 62, 10, 12, '#242e22', { line: false });
      g.dot(64, 62, '!#b8e86b', 3);
      g.halo(64, 62, 18, '#88c948', 0.16);
      tuft(g, 30, 88, '#4e702c', 6, 14);
      tuft(g, 96, 86, '#4e702c', 6, 12);
    },
    // 3. Barco Afundado do Pântano
    (g) => {
      g.ell(64, 92, 56, 22, '#233425', { line: false });
      g.ell(64, 90, 48, 16, '#2e4531', { line: false });
      // Casco inclinado meio submerso
      g.with({ rot: -0.14, px: 64, py: 78 }, () => {
        g.poly([[18, 74], [108, 72], [96, 94], [30, 96]], '#5c4832', { bevel: 5 });
        g.poly([[26, 76], [98, 75], [90, 86], [34, 87]], '#3a2d1f', { line: false });
        for (const x of [44, 64, 84]) g.cap(x, 76, x, 86, 2, 2, '#6b553c');
      });
      // Remo quebrado e vitórias-régias
      g.cap(76, 82, 108, 60, 2, 1.6, '#6e573e');
      g.ell(36, 98, 9, 4, '#567c32');
      g.ell(94, 96, 8, 3.6, '#4d702c');
      tuft(g, 24, 94, '#4e702a', 6, 15);
    },
    // 4. Caldeirão Ancestral do Pântano
    (g) => {
      g.ell(64, 98, 52, 18, '#1e281a', { line: false });
      g.ell(64, 96, 44, 14, '#293d2b', { line: false });
      // Corpo do caldeirão antigo de ferro e pedra
      g.ell(64, 72, 34, 28, '#414a44');
      g.ell(64, 52, 32, 12, '#535e56');
      g.ell(64, 52, 24, 8, '#3d6630', { line: false });
      // Caldo luminoso suave + bolhas (zero #ff2e63)
      g.ell(64, 52, 18, 5.5, '#6ca83b', { line: false });
      g.dot(56, 48, '!#c9f07a', 3.4);
      g.dot(70, 44, '!#b8e86b', 2.8);
      g.dot(63, 36, '!#d8f58a', 2.2);
      g.halo(64, 46, 26, '#88c948', 0.18);
      // Alças laterais e musgo na base
      g.ring(30, 66, 6, 8, 2.2, '#5a665e');
      g.ring(98, 66, 6, 8, 2.2, '#5a665e');
      tuft(g, 34, 100, '#4e702a', 6, 13);
      tuft(g, 92, 98, '#5a7c32', 5, 11);
    },
    // 5. Monólito do Eclipse Afundado
    (g) => {
      g.ell(64, 98, 52, 18, '#1e281a', { line: false });
      g.ell(64, 96, 42, 13, '#2b422e', { line: false });
      g.with({ rot: 0.14, px: 64, py: 72 }, () => {
        g.poly([[44, 98], [46, 28], [64, 14], [82, 28], [84, 98]], '#4c5942', { bevel: 6 });
        g.ring(64, 48, 10, 10, 2, '!#b8e86b');
        g.line(64, 62, 64, 84, '!#9cd454', 1.8);
      });
      g.halo(66, 48, 26, '#88c948', 0.18);
      g.dot(40, 64, '!#d8f57a', 2.4);
      g.dot(88, 56, '!#d8f57a', 2.2);
      tuft(g, 32, 98, '#4e702a', 6, 14);
      tuft(g, 92, 98, '#4e702a', 5, 12);
    }
  ]
};

export default { BIOME_DECOR, BIOME_LANDMARKS };
