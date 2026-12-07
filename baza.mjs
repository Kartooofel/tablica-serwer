// Zapis w plikach: DATA/<KOD>.json to tablica, DATA/obrazy/<KOD>/ jej obrazy, DATA/konto konto, DATA/kosz usunięte tablice
import fs from 'node:fs';
import path from 'node:path';

const META = title => ({ id: '@meta', title, bg: { grid: 'adaptive', mode: 'light', tex: null, color: null }, pages: 0 });
const isAsset = k => k.startsWith('@a'); // obrazy są niezmienne i duże, więc przeglądarka pobiera je osobno
const okAsset = k => /^@a[\w-]{1,40}$/.test(k); // klucz staje się nazwą pliku

export function fileStore(DATA) {
  fs.mkdirSync(DATA, { recursive: true }); const put = (f, v, mode) => { fs.writeFileSync(f + '.tmp', JSON.stringify(v), { mode }); fs.renameSync(f + '.tmp', f); };
  const kdir = path.join(DATA, 'konto'), kf = path.join(kdir, 'konto.json'), kv = new Map(fs.existsSync(kf) ? Object.entries(JSON.parse(fs.readFileSync(kf, 'utf8'))) : []);
  const live = k => { const x = kv.get(k); if (x?.exp && x.exp < Date.now()) { kv.delete(k); return; } return x; }, keep = () => { for (const k of kv.keys()) live(k); fs.mkdirSync(kdir, { recursive: true, mode: 0o700 }); put(kf, Object.fromEntries(kv), 0o600); };
  const boards = new Map(), file = id => path.join(DATA, id + '.json'), pics = id => path.join(DATA, 'obrazy', id), pic = (id, k) => path.join(pics(id), k + '.json');
  const board = id => { let b = boards.get(id); if (!b && fs.existsSync(file(id))) { const s = JSON.parse(fs.readFileSync(file(id), 'utf8')); boards.set(id, b = { objs: new Map(Object.entries(s.objs || {})), assets: new Set(fs.existsSync(pics(id)) ? fs.readdirSync(pics(id)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)) : []), chat: s.chat || [], edited: s.edited || fs.statSync(file(id)).mtimeMs, clients: new Map(), timer: null }); } return b; };
  const write = (id, b) => { clearTimeout(b.timer); b.timer = null; put(file(id), { edited: b.edited, objs: Object.fromEntries(b.objs), chat: b.chat }); };
  const save = (id, b) => { b.edited = Date.now(); b.timer ??= setTimeout(() => write(id, b), 800); }, publish = (id, msg) => { for (const c of board(id)?.clients.values() || []) c.on(msg); };
  return {
    get: k => live(k)?.v ?? null,
    set(k, v, { ex, nx } = {}) { if (nx && live(k)) return false; kv.set(k, { v, exp: ex && Date.now() + ex * 1000 }); keep(); return true; },
    del(k) { kv.delete(k); keep(); },
    ttl: k => { const x = live(k); return x?.exp ? Math.ceil((x.exp - Date.now()) / 1000) : 0; },
    incr(k, ex) { const v = (live(k)?.v || 0) + 1; kv.set(k, { v, exp: Date.now() + ex * 1000 }); return v; },
    exists: id => !!board(id),
    list: () => fs.readdirSync(DATA).map(f => /^([\w-]{1,64})\.json$/.exec(f)?.[1]).filter(Boolean).map(id => { const b = board(id); return { id, title: String(b.objs.get('@meta')?.title || ''), edited: b.edited, online: b.clients.size }; }).sort((a, b) => b.edited - a.edited),
    create(id, title) { if (board(id) || fs.existsSync(path.join(DATA, 'kosz', id + '.json'))) return false; const b = { objs: new Map([['@meta', META(title)]]), assets: new Set(), chat: [], edited: Date.now(), clients: new Map(), timer: null }; boards.set(id, b); write(id, b); return true; },
    remove(id) { const b = board(id); write(id, b); fs.mkdirSync(path.join(DATA, 'kosz'), { recursive: true }); fs.renameSync(file(id), path.join(DATA, 'kosz', id + '.json')); if (fs.existsSync(pics(id))) fs.renameSync(pics(id), path.join(DATA, 'kosz', id)); publish(id, { t: 'koniec' }); boards.delete(id); },
    snapshot(id) { const b = board(id); return { objs: Object.fromEntries(b.objs), assets: [...b.assets], chat: b.chat }; },
    asset: async (id, k) => board(id).assets.has(k) ? JSON.parse(await fs.promises.readFile(pic(id, k), 'utf8')) : null,
    async ops(id, ops, msg) {
      const b = board(id);
      for (const [k, o] of Object.entries(ops)) if (!isAsset(k)) o ? b.objs.set(k, o) : b.objs.delete(k);
        else if (!okAsset(k)) continue;
        else if (o) { await fs.promises.mkdir(pics(id), { recursive: true }); const t = `${pic(id, k)}.${Math.random()}.tmp`; await fs.promises.writeFile(t, JSON.stringify(o)); await fs.promises.rename(t, pic(id, k)); b.assets.add(k); }
        else if (b.assets.delete(k)) await fs.promises.rm(pic(id, k), { force: true });
      if (boards.get(id) !== b) return; // tablicę usunięto w trakcie
      save(id, b); publish(id, msg); },
    chat(id, x, msg) { const b = board(id); b.chat = [...b.chat, x].slice(-500); save(id, b); publish(id, msg); },
    publish,
    subscribe(id, cid, on) { const b = board(id), c = { on }; b.clients.set(cid, c); return () => { if (b.clients.get(cid) === c) { b.clients.delete(cid); publish(id, { t: 'leave', from: cid }); } }; },
    flush() { for (const [id, b] of boards) if (b.timer) write(id, b); },
  };
}
export { isAsset };
