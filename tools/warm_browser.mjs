/**
 * O Chromium pode reiniciar o processo gráfico logo após abrir, derrubando o WebGL das páginas que
 * já estavam carregando (o Phaser não se recupera disso). Uma página descartável absorve o reinício.
 */
export async function warmUpWebGL(browser) {
  const page = await browser.newPage();
  await page.evaluate(async () => {
    let stable = 0;
    for (let i = 0; i < 100 && stable < 5; i++) {
      const gl = document.createElement('canvas').getContext('webgl');
      gl?.clear(gl.COLOR_BUFFER_BIT);
      gl?.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      await new Promise((r) => setTimeout(r, 100));
      stable = gl && !gl.isContextLost() ? stable + 1 : 0;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    }
  });
  await page.close();
}