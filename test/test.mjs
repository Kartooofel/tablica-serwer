import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process';
const wait = ms => new Promise(r => setTimeout(r, ms));
async function run(name, port, env) {
  const p = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: port, ...env }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(r => p.stdout.once('data', r));
  const B = 'http://127.0.0.1:' + port; let ck = '';
  const P = async (u, b, h = { cookie: ck }) => { const r = await fetch(B + u, { method: b ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...h }, body: b && JSON.stringify(b) }), c = r.headers.get('set-cookie'); if (c) ck = c.split(';')[0]; return { s: r.status, j: r.status === 204 ? null : await r.json() }; };
  const join = async (id, c) => { const ac = new AbortController(), r = await fetch(`${B}/zywo/${id}?c=${c}`, { signal: ac.signal }), got = []; (async () => { let t = ''; const d = new TextDecoder(); for await (const x of r.body) { t += d.decode(x, { stream: true }); const l = t.split('\n'); t = l.pop(); for (const y of l) if (y.startsWith('data: ')) got.push(JSON.parse(y.slice(6))); } got.push({ t: 'zamkniete' }); })().catch(() => {}); await wait(250); return { got, off: () => ac.abort() }; };
  try {
    const a = { name: 'Ola', login: 'tester', password: 'probne-haslo-1', repeat: 'probne-haslo-1' };
    assert.equal((await P('/konto/stan')).j.exists, false); assert.equal((await P('/tablice')).s, 401);
    const two = await Promise.all([P('/konto/setup', a), P('/konto/setup', { ...a, login: 'drugi' })]); assert.deepEqual(two.map(x => x.s).sort(), [200, 409]); const win = two.findIndex(x => x.s === 200), login = ['tester', 'drugi'][win], code = two[win].j.code;
    const { id } = (await P('/tablice', { title: 'Ania' })).j; assert.match(id, /^[A-Z2-9]{6}$/); assert.deepEqual((await P('/kod/' + id)).j, { logged: true, name: 'Ola' }); assert.deepEqual((await P('/kod/' + id, null, {})).j, { logged: false });
    const x = await join(id, 'x'), y = await join(id, 'y'); assert.equal(x.got[0].t, 'init'); assert.ok(x.got.some(m => m.t === 'join' && m.from === 'y'));
    assert.equal((await P(`/api/${id}?c=x`, { t: 'ops', ops: { o1: { id: 'o1', type: 'pen', t: 'zażółć, "x"\n' }, '@a/../../zle': { id: 'zle' }, '@aq1': { id: '@aq1', type: 'asset', src: 'data:' + 'ż'.repeat(1e6) } } })).s, 204); await P(`/api/${id}?c=x`, { t: 'chat', name: 'X', text: 'hej' }); await wait(200);
    const o = y.got.find(m => m.t === 'ops'); assert.equal(o.ops.o1.t, 'zażółć, "x"\n'); assert.ok(o.assets.includes('@aq1')); assert.equal(o.ops['@aq1'], undefined); assert.ok(!x.got.some(m => m.t === 'ops')); assert.equal(y.got.find(m => m.t === 'chat').text, 'hej');
    assert.equal((await P(`/api/${id}/obraz/@aq1`)).j.src.length, 1e6 + 5); const z = await join(id, 'z'); assert.ok(z.got[0].objs.o1); assert.deepEqual(z.got[0].assets, ['@aq1']); assert.equal(z.got[0].chat.length, 1);
    const l = (await P('/tablice')).j; assert.equal(l[0].title, 'Ania'); assert.equal(l[0].online, 3);
    const old = ck, rec = await P('/konto/recover', { code, password: 'nowe-haslo-22', repeat: 'nowe-haslo-22' }); assert.equal(rec.s, 200); assert.equal((await P('/tablice', null, { cookie: old })).s, 401); assert.equal((await P('/tablice')).s, 200); assert.equal((await P('/konto/recover', { code, login: 'abc' })).s, 401);
    assert.equal((await P('/konto/login', { login, password: 'nowe-haslo-22' })).s, 200); assert.equal((await P('/konto/nazwa', { name: 'Jan' })).j.name, 'Jan');
    await P('/tablice/usun', { id }); await wait(200); assert.equal(x.got.at(-1).t, 'zamkniete'); assert.equal((await P('/kod/' + id)).s, 404); assert.deepEqual((await P('/tablice')).j, []);
    const bad = await Promise.all(Array.from({ length: 12 }, () => P('/konto/login', { login, password: 'zle-haslo-000' }))); assert.equal(bad.filter(r => r.s === 401).length, 5); assert.equal(bad.filter(r => r.s === 429).length, 7);
    let n = 0; for (let i = 0; i < 40; i++) n += (await P('/kod/ZZZZ' + i)).s === 429; assert.ok(n >= 10); z.off(); console.log('OK', name);
  } finally { p.kill(); await wait(200); }
}
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'tablica-'));
try { await run('serwer', 4191, { DATA }); assert.ok(!/tester|drugi|haslo/.test(fs.readFileSync(path.join(DATA, 'konto/konto.json'), 'utf8'))); assert.equal(fs.readdirSync(path.join(DATA, 'kosz')).length, 2); } finally { fs.rmSync(DATA, { recursive: true }); }
process.exit(0);
