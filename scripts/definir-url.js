'use strict';
/* Define a URL pública do site em todos os arquivos que a usam
   (canonical, og:url, og:image, twitter:image, robots.txt, sitemap.xml).
   Troque SITE_URL abaixo (ou passe a URL como argumento) e rode: node scripts/definir-url.js */
const SITE_URL = 'https://halospark.netlify.app';

const fs = require('fs');
const path = require('path');
const url = (process.argv[2] || SITE_URL).replace(/\/+$/, '');
if (!/^https:\/\/[^/\s"]+$/.test(url)) { console.error('URL inválida:', url); process.exit(1); }

const raiz = path.join(__dirname, '..');
// [arquivo, linhas onde a origem (https://dominio) deve ser trocada]
const alvos = [
  ['index.html', /rel="canonical"|property="og:url"|property="og:image" |name="twitter:image"/],
  ['robots.txt', /^Sitemap:/],
  ['sitemap.xml', /<loc>/],
];
for (const [arquivo, marca] of alvos) {
  const caminho = path.join(raiz, arquivo);
  const linhas = fs.readFileSync(caminho, 'utf8').split('\n').map((l) => (
    marca.test(l) ? l.replace(/https:\/\/[^/\s"<]+/, url) : l));
  fs.writeFileSync(caminho, linhas.join('\n'));
}
console.log('URL do site definida como', url);
