// Jedno konto korepetytora. Login, hasło i kod odzyskiwania są trzymane wyłącznie jako scrypt z osobną solą.
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt), OPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, MONTH = 30 * 86400;
const normLogin = s => String(s ?? '').normalize('NFKC').trim().toLowerCase(), normPass = s => String(s ?? '').normalize('NFC'), normCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const hash = async v => { const salt = crypto.randomBytes(16); return { salt: salt.toString('hex'), hash: (await scrypt(v, salt, 32, OPT)).toString('hex') }; };
const same = async (v, h) => crypto.timingSafeEqual(await scrypt(v, Buffer.from(h.salt, 'hex'), 32, OPT), Buffer.from(h.hash, 'hex'));
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(crypto.randomBytes(25), b => A[b & 31]).join('').replace(/.{5}(?=.)/g, '$&-'); };
const normName = s => String(s ?? '').normalize('NFC').trim().slice(0, 40);
export class Err extends Error { constructor(status, msg) { super(msg); this.status = status; } }

// klucze w bazie: konto (hashe), nazwa, sesja:<sha256 tokenu>, proby:<ip>, blok:<ip>
export function createAuth(db) {
  const checkLogin = l => { if (l.length < 3 || l.length > 64) throw new Err(400, 'Login musi mieć od 3 do 64 znaków.'); };
  const checkPass = (p, r) => { if (p.length < 8 || p.length > 200) throw new Err(400, 'Hasło musi mieć co najmniej 8 znaków.'); if (p !== normPass(r)) throw new Err(400, 'Hasła nie są takie same.'); };
  // po 5 próbach z jednego adresu: przerwa rosnąca od 30 s do 15 min; równoległe próby też muszą zdobyć blokadę
  const wait = async ip => { throw new Err(429, `Za dużo prób. Spróbuj ponownie za ${await db.ttl('blok:' + ip) || 1} s.`); };
  const attempt = async ip => { if (await db.ttl('blok:' + ip)) await wait(ip); const n = await db.incr('proby:' + ip, 3600); if (n >= 5 && !await db.set('blok:' + ip, 1, { nx: true, ex: Math.min(900, 30 * 2 ** (n - 5)) })) await wait(ip); };
  const passed = async ip => { await db.del('proby:' + ip); await db.del('blok:' + ip); };
  const session = async ver => { const token = crypto.randomBytes(32).toString('base64url'); await db.set('sesja:' + sha(token), ver, { ex: MONTH }); return token; };
  const account = async () => { const a = await db.get('konto'); if (!a) throw new Err(409, 'Najpierw utwórz konto.'); return a; };
  return {
    exists: async () => !!await db.get('konto'),
    // sesja jest ważna tylko dla bieżącej wersji konta, więc odzyskanie dostępu unieważnia stare
    async logged(token) { if (!token) return false; const v = await db.get('sesja:' + sha(token)); return !!v && v === (await db.get('konto'))?.ver; },
    name: async () => await db.get('nazwa') || 'Korepetytor', // jawna, bo i tak widzą ją uczniowie
    async rename(v) { const name = normName(v); if (!name) throw new Err(400, 'Wpisz nazwę.'); await db.set('nazwa', name); return name; },
    async setup(b) {
      const taken = () => new Err(409, 'Konto korepetytora już istnieje. Zaloguj się.'); if (await db.get('konto')) throw taken();
      const l = normLogin(b.login), p = normPass(b.password), name = normName(b.name); if (!name) throw new Err(400, 'Wpisz wyświetlaną nazwę.'); checkLogin(l); checkPass(p, b.repeat);
      const code = newCode(), a = { ver: crypto.randomUUID(), login: await hash(l), password: await hash(p), code: await hash(normCode(code)) };
      if (!await db.set('konto', a, { nx: true })) throw taken(); await db.set('nazwa', name); return { token: await session(a.ver), code };
    },
    async login(b, ip) {
      const a = await account(); await attempt(ip);
      const [l, p] = await Promise.all([same(normLogin(b.login), a.login), same(normPass(b.password), a.password)]); if (!l || !p) throw new Err(401, 'Nieprawidłowy login lub hasło.');
      await passed(ip); return { token: await session(a.ver) };
    },
    async recover(b, ip) {
      const a = await account(), l = normLogin(b.login), p = normPass(b.password);
      if (!l && !p) throw new Err(400, 'Wpisz nowy login, nowe hasło albo jedno i drugie.'); if (l) checkLogin(l); if (p || b.repeat) checkPass(p, b.repeat);
      await attempt(ip); if (!await same(normCode(b.code), a.code)) throw new Err(401, 'Nieprawidłowy kod odzyskiwania.'); await passed(ip);
      const code = newCode(), n = { ver: crypto.randomUUID(), login: l ? await hash(l) : a.login, password: p ? await hash(p) : a.password, code: await hash(normCode(code)) }; await db.set('konto', n); return { token: await session(n.ver), code };
    },
    async logout(token) { if (token) await db.del('sesja:' + sha(token)); },
  };
}
