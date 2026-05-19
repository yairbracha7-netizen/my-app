// Minimal zero-dependency static file server
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = path.resolve(process.cwd());

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8'
};

function send(res, status, body, headers) {
  res.writeHead(status, Object.assign({
    'Cache-Control': 'no-cache, no-store, must-revalidate'
  }, headers || {}));
  res.end(body);
}

function serveFile(res, filePath) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) return send(res, 404, 'Not Found');
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function listDir(res, dirPath, urlPath) {
  fs.readdir(dirPath, { withFileTypes: true }, (err, entries) => {
    if (err) return send(res, 500, 'Error reading directory');
    const items = entries
      .filter(e => !e.name.startsWith('.'))
      .sort((a, b) => {
        if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map(e => {
        const name = e.name + (e.isDirectory() ? '/' : '');
        const href = encodeURIComponent(e.name) + (e.isDirectory() ? '/' : '');
        return `<li><a href="${href}">${name}</a></li>`;
      })
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${urlPath}</title>
<style>body{font-family:system-ui;padding:24px;max-width:800px;margin:auto}h1{font-size:18px}ul{list-style:none;padding:0}li{padding:6px 0;border-bottom:1px solid #eee}a{text-decoration:none;color:#1e4d8b}a:hover{text-decoration:underline}</style>
</head><body><h1>📁 ${urlPath}</h1><ul>${urlPath !== '/' ? '<li><a href="../">..</a></li>' : ''}${items}</ul></body></html>`;
    send(res, 200, html, { 'Content-Type': 'text/html; charset=utf-8' });
  });
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url);
  let pathname = decodeURIComponent(parsed.pathname || '/');

  // Prevent path traversal
  const safePath = path.normalize(path.join(ROOT, pathname));
  if (!safePath.startsWith(ROOT)) return send(res, 403, 'Forbidden');

  fs.stat(safePath, (err, stat) => {
    if (err) return send(res, 404, 'Not Found: ' + pathname);
    if (stat.isDirectory()) {
      // Prefer hvac-manager.html (the project we built), then index.html
      const candidates = ['hvac-manager.html', 'index.html'];
      const tryNext = (i) => {
        if (i >= candidates.length) return listDir(res, safePath, pathname);
        const f = path.join(safePath, candidates[i]);
        fs.stat(f, (e2, s2) => {
          if (!e2 && s2.isFile()) return serveFile(res, f);
          tryNext(i + 1);
        });
      };
      tryNext(0);
    } else {
      serveFile(res, safePath);
    }
  });
});

server.listen(PORT, () => {
  console.log(`Static server running at http://localhost:${PORT}`);
  console.log(`Serving from: ${ROOT}`);
});
