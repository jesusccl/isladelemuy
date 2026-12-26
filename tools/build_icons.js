// Genera los íconos del sitio (PNG e ICO) a partir de los SVG de la marca.
// Uso:  node tools/build_icons.js     (requiere el paquete "playwright" y Chromium)
//
// Cada tamaño sale del dibujo ajustado para él: no se reduce el logotipo grande.
//   16 px          docs/marca/propuestas/propuesta-c-16.svg
//   32 y 48 px     assets/favicon.svg
//   96 px o más    assets/logo-lemuy.svg
//   iPhone         propuesta-c-cuadrada.svg (sin esquinas: las recorta el teléfono)
//   Android        propuesta-c-maskable.svg (con margen para cualquier recorte)
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PROPUESTAS = 'docs/marca/propuestas/';
const PNG = [
  ['assets/favicon-16x16.png', PROPUESTAS + 'propuesta-c-16.svg', 16],
  ['assets/favicon-32x32.png', 'assets/favicon.svg', 32],
  ['assets/favicon-48x48.png', 'assets/favicon.svg', 48],
  ['assets/favicon-96x96.png', 'assets/logo-lemuy.svg', 96],
  ['assets/apple-touch-icon.png', PROPUESTAS + 'propuesta-c-cuadrada.svg', 180],
  ['assets/icon-192.png', 'assets/logo-lemuy.svg', 192],
  ['assets/icon-512.png', 'assets/logo-lemuy.svg', 512],
  ['assets/maskable-icon-512.png', PROPUESTAS + 'propuesta-c-maskable.svg', 512],
  ['assets/logo-lemuy-transparente.png', 'assets/logo-lemuy-transparente.svg', 1024],
  ['assets/logo-lemuy-transparente-claro.png', 'assets/logo-lemuy-transparente-claro.svg', 1024]
];
const ICO = ['assets/favicon-16x16.png', 'assets/favicon-32x32.png', 'assets/favicon-48x48.png'];

// Un .ico es un índice seguido de los PNG
function ico(files) {
  const imgs = files.map(f => fs.readFileSync(path.join(ROOT, f)));
  const head = Buffer.alloc(6 + 16 * imgs.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(imgs.length, 4);
  let offset = head.length;
  imgs.forEach((png, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(png.readUInt32BE(16), at);
    head.writeUInt8(png.readUInt32BE(20), at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...imgs]);
}

(async () => {
  const browser = await chromium.launch();
  for (const [out, src, size] of PNG) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const svg = fs.readFileSync(path.join(ROOT, src)).toString('base64');
    await page.setContent(`<body style="margin:0"><img width="${size}" height="${size}" style="display:block" src="data:image/svg+xml;base64,${svg}">`);
    await page.evaluate(() => document.images[0].decode());
    await page.screenshot({ path: path.join(ROOT, out), omitBackground: true });
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(ROOT, 'favicon.ico'), ico(ICO));
  console.log(`Íconos: ${PNG.length} PNG y favicon.ico (16, 32 y 48 px)`);
})();
