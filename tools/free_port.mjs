import { createServer } from 'node:net';

/** Porta livre: Claude e Antigravity testam ao mesmo tempo, e porta fixa faz um testar o jogo do outro. */
export function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}
