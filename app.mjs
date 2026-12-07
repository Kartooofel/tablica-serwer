// Obsługa żądań: konto, lista tablic, współpraca na żywo
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createAuth, Err } from './auth.mjs';
import { fileStore, isAsset } from './baza.mjs';

const MAX = 40 * 1024 * 1024, CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez mylących się 0/O i 1/I
export const db = fileStore(path.resolve(process.env.DATA || path.join(path.dirname(fileURLToPath(import.meta.url)), 'data')));
const auth = createAuth(db), RATE = 25; // co ile ms przeglądarka wysyła zmiany i kursor

async function newBoard(title) { for (;;) { const id = Array.from({ length: 6 }, () => CODE[crypto.randomInt(32)]).join(''); if (await db.create(id, String(title ?? '').trim().slice(0, 120))) return { id }; } }
// krótki kod dałoby się zgadywać hurtem, więc po 30 nietrafionych w minutę adres IP czeka
async function find(id, ip) {
  if ((await db.get('pudla:' + ip) || 0) >= 30) throw new Err(429, 'Za dużo nietrafionych kodów. Odczekaj minutę.');
  if (!await db.exists(id)) { await db.incr('pudla:' + ip, 60); throw new Err(404, 'Nie ma takiej tablicy.'); }
}
const cookie = req => /(?:^|;\s*)sesja=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
const json = (res, code, body, h = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...h }); res.end(JSON.stringify(body)); return true; };
const body = (req, max) => new Promise((ok, no) => {
  // tylko JSON z tej samej strony: obca witryna nie wyśle nic w imieniu zalogowanego
  let o = req.headers.origin; if (o) try { o = new URL(o).host; } catch { o = '-'; }
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return no(new Err(415, 'Oczekiwano JSON.')); if (o && o !== req.headers.host) return no(new Err(403, 'Niedozwolone źródło.'));
  const parts = []; let size = 0; req.on('data', d => { size += d.length; if (size > max) { no(new Err(413, 'Za dużo danych.')); req.removeAllListeners('data'); req.resume(); } else parts.push(d); });
  req.on('end', () => { try { const v = JSON.parse(Buffer.concat(parts)); v && typeof v === 'object' ? ok(v) : no(new Err(400, 'Błędne dane.')); } catch { no(new Err(400, 'Błędne dane.')); } }); req.on('error', no);
});

async function live(req, res, id, cid) {
  let closed = false, stop, q = [], ping; const send = m => { if (!closed) res.write(`data: ${JSON.stringify(m)}\n\n`); };
  const end = () => { if (closed) return; closed = true; clearInterval(ping); stop?.(); res.end(); };
  res.on('close', end);
  // najpierw nasłuch, potem odczyt: żadna zmiana nie wpadnie w przerwę
  stop = await db.subscribe(id, cid, m => { if (m.from === cid) return; if (m.t === 'koniec') return end(); q ? q.push(m) : send(m); }, end); if (closed) return stop();
  try {
    const s = await db.snapshot(id); if (closed) return;
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 500\n\n'); send({ t: 'init', rate: RATE, ...s }); q.forEach(send); q = null; ping = setInterval(() => res.write(':\n\n'), 20000);
    await db.publish(id, { t: 'join', from: cid });
  } catch (e) { stop(); throw e; }
  if (!closed) await new Promise(ok => res.on('close', ok));
}

async function route(req, res) {
  const url = new URL(req.url, 'http://x'), p = url.pathname, post = req.method === 'POST'; let m;
  if (!/^\/(konto|tablice|kod|api|zywo)(\/|$)/.test(p)) return false;
  const from = req.socket.remoteAddress || '', local = !from || /^(::1|(::ffff:)?127\.)/.test(from); // za proxy prawdziwy adres jest w nagłówku
  const ip = (local || process.env.PROXY) && req.headers['x-forwarded-for']?.split(',').pop().trim() || from, token = cookie(req);
  const setCookie = (v, age) => ({ 'Set-Cookie': `sesja=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` });
  const needPost = () => { if (!post) throw new Err(405, 'Niedozwolona metoda.'); };
  if (p === '/konto/stan') return json(res, 200, { exists: await auth.exists(), logged: await auth.logged(token) });
  if (p === '/konto/nazwa') { needPost(); const b = await body(req, 1e4); if (!await auth.logged(token)) throw new Err(401, 'Sesja wygasła. Zaloguj się ponownie.'); return json(res, 200, { name: await auth.rename(b.name) }); }
  if (m = /^\/konto\/(setup|login|recover|logout)$/.exec(p)) {
    needPost(); const b = await body(req, 1e4); if (m[1] === 'logout') { await auth.logout(token); return json(res, 200, {}, setCookie('', 0)); }
    const r = await auth[m[1]](b, ip); return json(res, 200, { code: r.code }, setCookie(r.token, 30 * 86400));
  }
  if (p === '/tablice' || p === '/tablice/usun') {
    const b = post && await body(req, 1e4); if (!await auth.logged(token)) throw new Err(401, 'Zaloguj się ponownie.');
    if (!post) return json(res, 200, await db.list()); if (p === '/tablice') return json(res, 200, await newBoard(b.title));
    const id = String(b.id); if (!/^[\w-]{1,64}$/.test(id) || !await db.exists(id)) throw new Err(404, 'Nie ma takiej tablicy.'); await db.remove(id); return json(res, 200, {});
  }
  if (m = /^\/kod\/([\w-]{1,64})$/.exec(p)) { await find(m[1], ip); const logged = await auth.logged(token); return json(res, 200, { logged, name: logged ? await auth.name() : undefined }); }
  if (m = /^\/api\/([\w-]{1,64})\/obraz\/(@a[\w-]{1,40})$/.exec(p)) { await find(m[1], ip); const a = await db.asset(m[1], m[2]); if (!a) throw new Err(404, 'Nie ma takiego obrazu.'); return json(res, 200, a, { 'Cache-Control': 'private, max-age=2592000, immutable' }); }
  const cid = (url.searchParams.get('c') || '').slice(0, 40);
  if (m = /^\/zywo\/([\w-]{1,64})$/.exec(p)) { if (!cid) throw new Err(400, 'Brak identyfikatora.'); await find(m[1], ip); await live(req, res, m[1], cid); return true; }
  if (m = /^\/api\/([\w-]{1,64})$/.exec(p)) {
    needPost(); if (!cid) throw new Err(400, 'Brak identyfikatora.'); const id = m[1], msg = await body(req, MAX); await find(id, ip); msg.from = cid;
    if (msg.t === 'ops') { const ops = msg.ops && typeof msg.ops === 'object' ? msg.ops : {}, e = Object.entries(ops); await db.ops(id, ops, { t: 'ops', from: cid, ops: Object.fromEntries(e.filter(x => !isAsset(x[0]) || !x[1])), assets: e.filter(x => isAsset(x[0]) && x[1]).map(x => x[0]) }); }
    else if (msg.t === 'chat') { const x = { name: String(msg.name).slice(0, 60), text: String(msg.text).slice(0, 4000), at: Date.now() }; await db.chat(id, x, { t: 'chat', from: cid, ...x }); }
    else if (msg.t === 'pres' || msg.t === 'leave') await db.publish(id, msg); else throw new Err(400, 'Błędne dane.');
    res.writeHead(204).end(); return true;
  }
  throw new Err(404, 'Nie ma takiego adresu.');
}
// zwraca false, gdy adres nie należy do aplikacji (wtedy serwer lokalny szuka pliku)
export const handle = (req, res) => route(req, res).catch(e => { if (!e.status) console.error(e); if (res.headersSent) res.destroy(); else json(res, e.status || 500, { error: e.status ? e.message : 'Błąd serwera. Spróbuj ponownie.' }); return true; });
