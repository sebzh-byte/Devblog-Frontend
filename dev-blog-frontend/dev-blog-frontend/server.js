// Servidor local del frontend (solo archivos estáticos, sin dependencias).
// Uso: npm run dev  ->  http://localhost:5500
// Los datos vienen de la API (proyecto dev-blog-api-cms), configurada en public/js/config.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const PUBLIC = path.join(__dirname, 'public');
const PORT = process.env.PORT || 5500;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

http
  .createServer((req, res) => {
    let rel;
    try {
      rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.statusCode = 400;
      return res.end('URL inválida');
    }
    if (rel === '/') rel = '/index.html';
    else if (rel.startsWith('/post/')) rel = '/post.html'; // /post/<slug> lo resuelve post.js
    else if (!path.extname(rel) && fs.existsSync(path.join(PUBLIC, rel + '.html'))) rel += '.html'; // /notas -> notas.html

    const file = path.normalize(path.join(PUBLIC, rel));
    if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.end('No encontrado');
    }
    res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-cache');
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => {
    console.log(`\n  Blog público listo: http://localhost:${PORT}`);
    console.log('  Recuerda tener corriendo la API (dev-blog-api-cms) en http://localhost:3000\n');
  });
