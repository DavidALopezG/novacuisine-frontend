// server.js — Servidor ligero de producción para Angular en Railway
// Sirve el build estático (dist/novacuisine-frontend/browser), soporta rutas SPA (index.html)
// e inyecta variables de entorno de Railway (BACKEND_URL, APP_MODE) en tiempo de ejecución.

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = parseInt(process.env.PORT || '4200', 10);
const BACKEND_URL = (process.env.BACKEND_URL || process.env.API_URL || 'https://novacuisine-production.up.railway.app').trim().replace(/\/+$/, '').replace(/\/api$/, '');
const APP_MODE = (process.env.APP_MODE || 'auto').trim();

const distBrowser = path.join(__dirname, 'dist', 'novacuisine-frontend', 'browser');
const distRoot = fs.existsSync(distBrowser)
  ? distBrowser
  : path.join(__dirname, 'dist', 'novacuisine-frontend');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function serveIndexHtml(res) {
  const indexPath = path.join(distRoot, 'index.html');
  if (!fs.existsSync(indexPath)) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Build no encontrado. Ejecuta "npm run build" antes de iniciar server.js.');
    return;
  }

  let html = fs.readFileSync(indexPath, 'utf8');
  const envPayload = JSON.stringify({
    APP_MODE,
    ...(BACKEND_URL ? { BACKEND_URL } : {})
  });
  const envScript = `<script>window.__NOVA_ENV__ = ${envPayload};</script>`;
  html = html.replace('</head>', `  ${envScript}\n</head>`);

  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(html);
}

function proxyToBackend(req, res) {
  if (!BACKEND_URL) {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'BACKEND_URL no configurada en el servicio frontend de Railway.' }));
    return;
  }

  const target = new URL(req.url, BACKEND_URL);
  const client = target.protocol === 'https:' ? https : http;

  const proxyReq = client.request(
    target,
    {
      method: req.method,
      headers: {
        ...req.headers,
        host: target.host
      }
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on('error', (err) => {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: `Error conectando con backend (${BACKEND_URL}): ${err.message}` }));
  });

  req.pipe(proxyReq, { end: true });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Si llega una petición relativa a /api o /uploads y BACKEND_URL está definida, hacer proxy
  if ((urlPath.startsWith('/api/') || urlPath.startsWith('/uploads/')) && BACKEND_URL) {
    return proxyToBackend(req, res);
  }

  const safePath = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(distRoot, safePath);

  if (urlPath !== '/' && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  // Fallback SPA para rutas de Angular (/login, /dashboard, /cobros, etc.)
  serveIndexHtml(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Frontend] Servidor Angular escuchando en puerto ${PORT} | APP_MODE=${APP_MODE} | BACKEND_URL=${BACKEND_URL || '(definida en app.config.env.ts)'}`);
});

