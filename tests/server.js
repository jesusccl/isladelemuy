// Servidor estático para las pruebas: responde como GitHub Pages.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/vnd.microsoft.icon', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.ics': 'text/calendar; charset=utf-8' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let f = decodeURIComponent(req.url.split('?')[0]);
      if (f.endsWith('/')) f += 'index.html';
      let fp = path.join(ROOT, f);
      if (!fp.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
      if (!fs.existsSync(fp) && fs.existsSync(fp + '.html')) fp += '.html';
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        const nf = path.join(ROOT, '404.html');
        rsp.writeHead(404, { 'content-type': TYPES['.html'] });
        return rsp.end(fs.existsSync(nf) ? fs.readFileSync(nf) : 'no encontrado');
      }
      rsp.writeHead(200, { 'content-type': TYPES[path.extname(fp)] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(rsp);
    }).listen(0, () => res(srv));
  });
}

module.exports = { serve };
