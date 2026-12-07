// Serwer bez zależności: strony i dane
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle, db } from './app.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(ROOT, 'public'), PORT = process.env.PORT || 4173, HOST = process.env.HOST || '127.0.0.1';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
// skrypty tylko z plików serwera: treść tablicy od ucznia nie uruchomi kodu u korepetytora
const HEAD = {"X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' data: blob:; frame-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'"};
const PAGES = { '/': 'index.html', '/logowanie': 'logowanie.html', '/panel': 'panel.html' };
const server = http.createServer(async (req, res) => {
  if (await handle(req, res)) return;
  let f = ''; try { const p = new URL(req.url, 'http://x').pathname; f = path.join(PUB, PAGES[p] || decodeURIComponent(p)); } catch {}
  const ok = !f.includes('\0') && f.startsWith(PUB + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile(); if (!ok) f = path.join(PUB, '404.html');
  res.writeHead(ok ? 200 : 404, { ...HEAD, 'Cache-Control': 'no-cache', 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { db.flush(); process.exit(0); });
const up = () => console.log(`Tablica działa: ${HOST}:${PORT}`);
/^\d+$/.test(PORT) ? server.listen(+PORT, HOST, up) : server.listen(PORT, up); // część hostingów podaje gniazdo zamiast numeru
