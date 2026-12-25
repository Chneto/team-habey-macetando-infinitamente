// Gera um HTML único que abre com dois cliques, sem servidor: código, estilo e imagens vão dentro dele.
// Uso: npm run jogar -- --out="C:\pasta\JOGAR.html" --root=outra/copia/do/projeto
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split(/=(.*)/s)));
const root = path.resolve(args.root || '.');
const out = path.resolve(args.out || path.join(root, 'JOGAR.html'));
const sprites = path.join(root, 'public/assets/sprites');

// O navegador bloqueia a leitura de arquivos vizinhos em file://, então cada caminho vira um endereço em memória
const inlineSprites = {
  name: 'inline-sprites',
  enforce: 'pre',
  transform(code, id) {
    if (!id.includes('/src/')) return null;
    return code
      .replace(/assets\/sprites\/\$\{([^}]+)\}(_hd)?\.png/g, (_, expr, hd = '') => `\${window.__sprite((${expr}) + '${hd}')}`)
      .replace(/'assets\/sprites\/(\w+)\.png'/g, "window.__sprite('$1')");
  }
};

const result = await build({
  root,
  configFile: false,
  base: './',
  logLevel: 'warn',
  publicDir: false,
  plugins: [inlineSprites],
  build: { write: false, chunkSizeWarningLimit: 5000, rollupOptions: { output: { inlineDynamicImports: true } } }
});
const files = result.output;
const html = String(files.find((f) => f.fileName === 'index.html').source);
const js = files.filter((f) => f.type === 'chunk').map((f) => f.code);
const css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => String(f.source)).join('\n');
if (js.length !== 1) throw new Error(`Esperava 1 arquivo de código, vieram ${js.length}`);
if (/assets\/sprites\//.test(js[0])) throw new Error('Sobrou um caminho de imagem que não abre em arquivo local');

const data = Object.fromEntries(
  fs.readdirSync(sprites).filter((f) => f.endsWith('.png')).map((f) => [f.slice(0, -4), fs.readFileSync(path.join(sprites, f)).toString('base64')])
);
const loader = `
const data = ${JSON.stringify(data)};
const urls = {};
window.__sprite = (key) => {
  if (!data[key]) return 'data:,';
  return (urls[key] ??= URL.createObjectURL(new Blob([Uint8Array.from(atob(data[key]), (c) => c.charCodeAt(0))], { type: 'image/png' })));
};`;

const safe = (code) => code.replace(/<\/script/gi, '<\\/script');
const page = html
  .replace(/<script type="module"[^>]*><\/script>/g, '')
  .replace(/<link rel="(?:stylesheet|modulepreload)"[^>]*href="\.\/[^>]*>/g, '')
  .replace('</head>', () => `<style>${css}</style>\n<script>window.__HABEY_STANDALONE__ = true;</script>\n</head>`)
  .replace('</body>', () => `<script>(() => {${loader}})();</script>\n<script type="module">${safe(js[0])}</script>\n</body>`);

// Sem essa checagem, o aviso de "abra o JOGAR.html" cobriria o próprio JOGAR.html
if (page.includes('file-protocol-warning') && !page.includes('!window.__HABEY_STANDALONE__')) {
  throw new Error('O aviso de file:// do index.html precisa ignorar o JOGAR.html');
}
fs.writeFileSync(out, page);
console.log(`${out} (${(Buffer.byteLength(page) / 1048576).toFixed(1)} MB)`);
