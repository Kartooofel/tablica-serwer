import * as G from './geo.js';
import * as R from './render.js';
import { h, svg, colorPicker, penIcon, dashSvg, capSvg, makePdf, kvGet, kvSet, parse } from './ui.js';

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clone = o => JSON.parse(JSON.stringify(o)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAC = /Mac|iP/.test(navigator.platform), MOD = MAC ? '⌘' : 'Ctrl', mod = e => e.metaKey || e.ctrlKey;
const ls = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, lset = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const NOTES = ['#faf3b0', '#d3f3a0', '#a9efb2', '#a6e9ea', '#aac6ef', '#d3bdf3', '#f0a9cf', '#f3ab94', '#f0d27c'], COLORS = ['#3f66e3', '#d23c25', '#4d7d28', '#9a3bc8', '#ea9138', '#317585', '#d8439f'];
const WIDTHS = [1, 2, 3, 4, 5, 7, 10, 15, 20, 30, 50], SIZES = [8, 10, 12, 14, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128], DASHES = ['solid', 'hand', 'dot', 'dash', 'dashdot', 'dashdotdot'], CAPS = ['none', 'arrow', 'tail', 'dot', 'ring', 'square'];
const FONTS = {
  'Wszystko': 'Open Sans,Alatsi,Amaranth,Andika,Geologica,Salsa,Acme,Fjalla One,Yanone Kaffeesatz,League Gothic,Kite One,Neucha,Pompiere,Orelega One,Quando,Alice,Philosopher,Vollkorn,Simonetta,Gabriela,Alegreya,Itim,Delius,Merienda,Alkatra,Sansita Swashed,Courgette,Kalam,Handlee,Farsan,Tillana,Julee,Rochester,Satisfy,Seaweed Script,Marck Script,Niconne,Montez,Indie Flower,Reenie Beanie,Shantell Sans,Caveat,Dancing Script,Calligraffitti,Parisienne,Sacramento,Square Peg,Great Vibes,Rouge Script,Clicker Script,Ma Shan Zheng,Long Cang,ZCOOL KuaiLe,ZCOOL XiaoWei,Noto Serif SC,Liu Jian Mao Cao,Shippori Mincho,Hachi Maru Pop,Kaisei Decol,Noto Sans JP,Yuji Syuku,Lemon,Carter One,Germania One,Permanent Marker,Ribeye Marrow,Fredericka the Great,Cabin Sketch,Akronim,Finger Paint,Walter Turncoat,Alegreya SC,Inconsolata,Syne Mono'.split(','),
  'Cyrylica': 'Open Sans,Andika,Geologica,Neucha,Alice,Philosopher,Vollkorn,Gabriela,Alegreya,Marck Script,Shantell Sans,Caveat,Alegreya SC'.split(','),
  'Chińskie': 'Ma Shan Zheng,Long Cang,ZCOOL KuaiLe,ZCOOL XiaoWei,Noto Serif SC,Liu Jian Mao Cao'.split(','), 'Japońskie': 'Shippori Mincho,Hachi Maru Pop,Kaisei Decol,Noto Sans JP,Yuji Syuku'.split(','),
};
const TOOLS = [['pointer', 'Wskaźnik', 'Q'], ['hand', 'Przesuwanie', 'W'], ['eraser', 'Gumka', 'E'], null, ['pen', 'Długopis', 'F'], ['line', 'Linia', 'L'], ['arc', 'Cyrkiel', 'A'], ['polyline', 'Polilinia', 'K'], ['curve', 'Krzywa', 'B'], ['connector', 'Łącznik', 'J'], ['shape', 'Kształt', 'O'], ['sticky', 'Notatka samoprzylepna', 'N'], ['text', 'Tekst', 'T'], ['image', 'Dokumenty i obrazy', 'I'], ['video', 'Wideo', '']];
const PROPS = { pen: 'stroke width dash fill', line: 'stroke width dash c0 c1', connector: 'stroke width dash c0 c1', arc: 'stroke width dash radii fill', polyline: 'stroke width dash fill', curve: 'stroke width dash fill', shape: 'stroke width dash fill kind', sticky: 'fill color align font', text: 'stroke fill color align size font', image: '', video: '' };
const ink = { stroke: '#000000', width: 3, dash: 'solid', fill: null };
const DEFS = { pen: { ...ink, dash: 'hand' }, line: { ...ink, c0: 'none', c1: 'none' }, arc: { ...ink, radii: false }, polyline: ink, curve: { ...ink, dash: 'hand' }, connector: { ...ink, c0: 'none', c1: 'arrow' }, shape: { ...ink, kind: 'rect', color: '#000000', align: 'center', size: 20, font: 'Open Sans' }, sticky: { fill: NOTES[0], color: '#000000', align: 'center', size: 28, font: 'Shantell Sans' }, text: { stroke: null, width: 1, fill: null, color: '#000000', align: 'left', size: 16, font: 'Open Sans' } };
const PENS = [{ stroke: '#3f66e3', width: 3, dash: 'hand' }, { stroke: '#3f66e3', width: 3, dash: 'solid' }, { stroke: 'rgba(249,213,72,0.45)', width: 20, dash: 'solid' }];
const STYLES = [{ stroke: '#3f66e3', width: 2, dash: 'solid', fill: '#dfe9fb' }, { stroke: '#000000', width: 2, dash: 'solid', fill: '#ffffff' }, { stroke: '#5c5c5c', width: 2, dash: 'solid', fill: '#e6e1d8' }];
const KEYS = { Narzędzia: [['1–9, 0', 'Wybierz wstępnie ustawiony styl'], ['Q / P', 'Wskaźnik'], ['D', 'Przełącz wskaźnik laserowy'], ['E', 'Gumka'], ['W / M', 'Przesuwanie'], ['F', 'Rysowanie odręczne'], ['L', 'Linia'], ['A', 'Cyrkiel'], ['K', 'Polilinia'], ['B', 'Krzywa'], ['J', 'Łącznik'], ['R', 'Prostokąt'], ['C', 'Okrąg / elipsa'], ['N', 'Notatka samoprzylepna'], ['T', 'Tekst'], ['O', 'Kształt / obiekt'], ['S', 'Wybór stylu']],
  Edycja: [[MOD + ' A', 'Zaznacz wszystko'], ['Strzałki', 'Przesuń o 1 px (Shift: 10, ' + MOD + ' Shift: 100)'], ['Escape', 'Odznacz / anuluj akcję'], [MOD + ' Z', 'Cofnij'], [MOD + ' Y / ' + MOD + ' Shift Z', 'Ponów'], [MOD + ' G', 'Grupuj'], [MOD + ' U', 'Rozgrupuj'], ['Delete', 'Usuń'], [MOD + ' D', 'Duplikuj'], [MOD + ' X / C / V', 'Wytnij / kopiuj / wklej']],
  'Widok i nawigacja': [[MOD + ' +', 'Przybliż'], [MOD + ' −', 'Oddal'], [MOD + ' 0', 'Resetuj powiększenie'], ['PageUp / PageDown', 'Poprzednia / następna strona'], ['Alt S', 'Przełącz przyciąganie'], ['F1', 'Ta lista skrótów'], ['I', 'Panel dokumentów i obrazów']] };

export async function createBoard(root, opt = {}) {
  const boardId = opt.boardId || 'demo', cid = uid(), url = opt.server === null ? null : `${opt.server || '/api'}/${encodeURIComponent(boardId)}?c=${cid}`;
  const me = { name: opt.userName || ls('tablica.name', 'Gość'), color: ls('tablica.color', COLORS[Math.random() * COLORS.length | 0]) }; lset('tablica.color', me.color);
  const D = Object.fromEntries(Object.entries(DEFS).map(([k, v]) => [k, { ...v, ...ls('tablica.defs', {})[k] }]));
  const pref = { snap: false, float: true, wheel: 'zoom', ...ls('tablica.pref2', {}) }, savePref = () => lset('tablica.pref2', pref);
  let pens = ls('tablica.pens', PENS), styles = ls('tablica.styles', STYLES);
  const META = { id: '@meta', title: '', bg: { grid: 'adaptive', mode: 'light' }, pages: 0 };
  // ver rośnie przy każdej zmianie treści tablicy: dopóki stoi, gotowy obraz tablicy można tylko przesuwać
  // Świeże kreski (własne i cudze) przez chwilę rysujemy osobno na wierzchu, więc pisanie też nie przerysowuje całej tablicy.
  let ver = 0; const live = new Map();
  class Objs extends Map {
    set(k, v) { if (v?.type === 'pen' && (!super.has(k) || live.has(k))) live.set(k, performance.now()); else { ver++; live.delete(k); } return super.set(k, v); }
    delete(k) { ver++; live.delete(k); return super.delete(k); } clear() { ver++; live.clear(); super.clear(); }
  }
  const objs = new Objs([['@meta', META]]), meta = () => objs.get('@meta') || META;
  let sel = new Set(), tool = 'pointer', view = { x: -200, y: -150, z: 1 }, hist = [], hpos = 0, g = null, gid = 0, editor = null, hover = null, guides = [], chain = null, preview = null, laser = false, cropId = null, clip = null, lasers = [], peers = new Map(), chatLog = [], follow = null, unread = 0, pages = false, space = false, customArea = null, activeVideo = null, hoverAnchor = null;

  // ---------- DOM ----------
  root.classList.add('bd');
  const cv = h('canvas', { class: 'bd-cv' }), vids = h('div', { class: 'bd-vids' }), over = h('div', { class: 'bd-over' }), top = h('div', { class: 'bd-top' }), fl = h('div', { class: 'bd-float' }), nav = h('div', { class: 'bd-nav' }), side = h('div', { class: 'bd-side' }), files = h('div', { class: 'bd-files', hidden: true }), tip = h('div', { class: 'bd-tip', hidden: true }), pop = h('div', { class: 'bd-pop', hidden: true }), modals = h('div', { class: 'bd-modals' }), toastEl = h('div', { class: 'bd-toast', role: 'status' });
  root.replaceChildren(cv, vids, over, top, nav, side, files, fl, pop, modals, tip, toastEl);
  const ctx = cv.getContext('2d'); let W = 0, H = 0, raf = 0, toastT = 0;
  const toast = t => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); };
  const draw = () => { raf ||= requestAnimationFrame(paint); };
  const toW = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / view.z + view.x, (e.clientY - r.top) / view.z + view.y]; }, toS = p => [(p[0] - view.x) * view.z, (p[1] - view.y) * view.z];
  const visible = () => ({ x: view.x, y: view.y, w: W / view.z, h: H / view.z }), barH = () => top.offsetHeight;
  const font = f => R.loadFont(f, draw);

  // ---------- dane, historia, synchronizacja ----------
  let sorted = null; const dirty = new Set(); let sendT = 0, online = false, sendQ = Promise.resolve();
  const isObj = o => o && o.type && !o.id.startsWith('@');
  const list = () => sorted ||= [...objs.values()].filter(isObj).sort((a, b) => (b.locked ? 1 : 0) - (a.locked ? 1 : 0) || a.z - b.z || (a.id < b.id ? -1 : 1));
  const selObjs = () => [...sel].map(i => objs.get(i)).filter(Boolean), one = () => sel.size === 1 ? objs.get([...sel][0]) : null, topZ = () => Math.max(0, ...list().map(o => o.z)) + 1;
  function syncConn(c) {
    const p = G.localPts(c).map(q => G.toWorld(c, q)); let ch = false;
    for (const [k, i] of [['from', 0], ['to', p.length - 1]]) { const t = c[k] && objs.get(c[k].id); if (!t) continue; const q = G.anchorPos(t, c[k].a); if (G.dist(q, p[i]) > .01) { p[i] = q; ch = true; } }
    return ch ? G.fitPts({ ...c, rot: 0 }, p) : null;
  }
  const write = (id, o) => { o ? objs.set(id, o) : objs.delete(id); dirty.add(id); sorted = null; };
  function apply(ch, tag) {
    const ent = new Map(), w = (id, o) => { ent.set(id, [ent.has(id) ? ent.get(id)[0] : objs.get(id) || null, o]); write(id, o); };
    for (const id in ch) w(id, ch[id]);
    for (const c of list()) if (c.type === 'connector' && (ch[c.id] || (c.from && ch[c.from.id]) || (c.to && ch[c.to.id]))) { const n = syncConn(c); if (n) w(c.id, n); }
    const last = hist[hpos - 1];
    if (last && tag && last.tag === tag && hpos === hist.length && (tag[0] === '!' || Date.now() - last.at < 900)) { for (const [id, [a, b]] of ent) last.ent.set(id, [last.ent.has(id) ? last.ent.get(id)[0] : a, b]); last.at = Date.now(); }
    else { hist.length = hpos; hist.push({ ent, tag, at: Date.now() }); if (hist.length > 400) hist.shift(); hpos = hist.length; }
    flushSoon(); draw();
  }
  const edit = (os, fn, tag) => { const ch = {}; for (const o of os) ch[o.id] = fn(o); if (os.length) apply(ch, tag); };
  function step(back) {
    if (back ? !hpos : hpos >= hist.length) return; if (editor) endEdit(); cropId = null;
    const e = hist[back ? --hpos : hpos++]; if (!e) return; for (const [id, v] of e.ent) write(id, v[back ? 0 : 1]);
    for (const i of [...sel]) if (!objs.has(i)) sel.delete(i); if (chain && !objs.has(chain)) chain = null; flushSoon(); bars(); draw();
  }
  const revert = tag => { const e = hist[hpos - 1]; if (e && e.tag === tag) { step(true); hist.length = hpos; } };
  let rate = 25, busy = 0; const sent = new Map(); // sent: świeżo wysłane zmiany, których odczyt z serwera może jeszcze nie mieć
  function flushSoon() { sendT ||= setTimeout(flush, rate); }
  const post = m => { busy++; if (m.t === 'ops') for (const k in m.ops) sent.set(k, Infinity); sendQ = sendQ.then(() => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m) }).then(r => { if (!r.ok) throw r.status; })).catch(() => { if (m.t === 'ops') { for (const k in m.ops) dirty.add(k); if (online) { toast('Brak połączenia – ponawiam zapis…'); } setTimeout(flushSoon, 2000); } }).then(() => { busy--; if (m.t === 'ops') for (const k in m.ops) sent.set(k, Date.now()); }); };
  function flush() {
    sendT = 0; if (!dirty.size) return;
    if (url && mode === 'server') { if (!online) return; if (busy) return flushSoon(); let n = 0, part = {}; const all = [...dirty]; dirty.clear(); for (const id of all) { const o = objs.get(id) || null, l = JSON.stringify(o).length; if (n && n + l > 2e6) { post({ t: 'ops', ops: part }); part = {}; n = 0; } part[id] = o; n += l; } post({ t: 'ops', ops: part }); }
    else { dirty.clear(); clearTimeout(flush.t); flush.t = setTimeout(() => kvSet('board:' + boardId, { objs: Object.fromEntries(objs), chat: chatLog }).catch(() => toast('Nie udało się zapisać tablicy w przeglądarce')), 300); }
  }
  let mode = 'local', presT = 0;
  // bez ruchu myszą znacznik stoi na środku widoku, żeby nowa osoba od razu go widziała
  const curAt = () => { const v = visible(); return pres.cur || [v.x + v.w / 2, v.y + v.h / 2]; };
  const pres = extra => { if (!online) return; if (extra) return post({ t: 'pres', ...me, view: visible(), cur: curAt(), tool, ...extra }); if (!peers.size) return; presT ||= setTimeout(() => { presT = 0; if (busy) return pres(); post({ t: 'pres', ...me, view: visible(), cur: curAt(), tool }); }, rate); };
  function load(all, assets = []) { const now = Date.now(), as = new Set(assets), mine = k => dirty.has(k) || sent.get(k) > now - 5000; for (const k of [...objs.keys()]) if (!mine(k) && !as.has(k)) objs.delete(k); for (const [k, o] of Object.entries(all || {})) if (!mine(k)) objs.set(k, o); for (const [k, t] of sent) if (t <= now - 5000) sent.delete(k); if (!objs.has('@meta')) objs.set('@meta', META); sorted = null; for (const o of list()) { font(o.font); (o.runs || []).forEach(r => font(r.f)); } for (const i of [...sel]) if (!objs.has(i)) sel.delete(i); bars(); draw(); }
  // obrazy przychodzą osobno i tylko raz, także po odnowieniu połączenia
  const getting = new Set(), getAssets = ids => (ids || []).forEach(async k => { if (objs.has(k) || getting.has(k)) return; getting.add(k); for (let i = 0; i < 4; i++) { try { const r = await fetch(url.replace(/\?.*/, '') + '/obraz/' + k); if (r.status === 404) break; if (!r.ok) throw r.status; const a = await r.json(); if (!objs.has(k)) objs.set(k, a); draw(); if (!files.hidden) filesPanel(); break; } catch { await new Promise(ok => setTimeout(ok, 1500)); } } getting.delete(k); });
  const gone = id => { peers.delete(id); if (follow === id) follow = null; bars(); draw(); refreshSide(); };
  function connect() {
    return new Promise(done => {
      // tablica z linku nigdy nie przechodzi w tryb lokalny: czeka na serwer, zmiany zostają w kolejce
      const must = !!opt.shareUrl; let es, first = true, again = 0, dead = false; if (must) mode = 'server';
      const giveUp = () => { if (!first) return; first = false; if (must) toast('Łączę z tablicą…'); else { dead = true; es.close(); } done(must); }, t = setTimeout(giveUp, must ? 8000 : 4000);
      const beat = setInterval(() => { if (peers.size) pres({}); for (const [id, p] of peers) if (Date.now() - p.seen > 130e3) gone(id); }, 30e3), bye = () => { if (online) fetch(url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: '{"t":"leave"}' }).catch(() => {}); };
      addEventListener('pagehide', bye);
      const open = () => { if (dead) return; es = new EventSource(url.replace(/\/api\//, '/zywo/')); es.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.t === 'init') { mode = 'server'; online = true; rate = m.rate || 25; clearTimeout(t); chatLog = m.chat; load(m.objs, m.assets); getAssets(m.assets); if (dirty.size) flushSoon(); pres({}); if (first) { first = false; done(true); } }
        else if (m.t === 'ops') { for (const id in m.ops) { if (dirty.has(id)) continue; m.ops[id] ? objs.set(id, m.ops[id]) : objs.delete(id); font(m.ops[id]?.font); sorted = null; if (!m.ops[id]) { sel.delete(id); if (editor?.id === id) { editor.el.remove(); editor = null; } } } bars(); draw(); if (!files.hidden) filesPanel(); getAssets(m.assets); }
        else if (m.t === 'join') pres({});
        else if (m.t === 'leave') gone(m.from);
        else if (m.t === 'chat') { chatLog.push({ name: m.name, text: m.text, at: Date.now() }); if (sideKind !== 'chat') { unread++; bars(); } refreshSide(); }
        else if (m.t === 'pres') { const n = !peers.has(m.from); const p = { ...peers.get(m.from), ...m, seen: Date.now() }; peers.set(m.from, p); if (m.ls) addLaser(m.ls, m.color, m.from); if (follow === m.from && p.view) fit(p.view, 0); if (n) { bars(); refreshSide(); } draw(); }
      };
      es.onerror = () => { online = false; if (es.readyState !== 2) return; if (first && !must) { clearTimeout(t); giveUp(); } else if (!dead) { clearTimeout(again); again = setTimeout(open, 5000); } }; };
      open(); api.close = () => { dead = true; clearInterval(beat); clearTimeout(again); removeEventListener('pagehide', bye); bye(); es.close(); };
    });
  }
  // obrazy
  const imgs = new Map(); const image = id => { let i = imgs.get(id); const a = objs.get(id); if (!i && a) { i = new Image(); i.onload = () => { ver++; draw(); }; i.src = a.src; imgs.set(id, i); } return i?.complete && i.naturalWidth ? i : null; };

  // ---------- rysowanie ----------
  const env = () => ({ bg: meta().bg, pages: meta().pages, image, editing: editor?.id, uiDark: root.dataset.theme === 'dark' });
  const selBox = () => { const o = one(); return o ? o : G.union(selObjs().map(G.aabb)); };
  const lineLike = o => ['line', 'connector'].includes(o.type);
  function handles() {
    const r = [], os = selObjs(); if (!os.length || editor && editor.kind !== 'text') return r;
    const o = one(), b = o || { ...selBox(), rot: 0 }, w2s = p => toS(G.toWorld(b, p)), pad = 10 / view.z;
    if (cropId) { for (const [x, y] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) r.push({ k: 'crop', hx: x, hy: y, s: w2s([o.x + o.w * (x + 1) / 2, o.y + o.h * (y + 1) / 2]) }); return r; }
    if (!(o && lineLike(o))) {
      for (const [x, y] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) { if (o?.type === 'arc' && !(x && y) || o?.type === 'text' && !x) continue; r.push({ k: 'size', hx: x, hy: y, s: w2s([b.x + b.w * (x + 1) / 2 + x * pad, b.y + b.h * (y + 1) / 2 + y * pad]) }); }
      r.push({ k: 'rot', s: w2s([b.x + b.w / 2, b.y - 26 / view.z]) });
    }
    if (o?.pts && o.type !== 'pen') {
      const p = G.localPts(o);
      if (o.type === 'arc') { const e = G.rotP(p[1], p[0], o.sweep); r.push({ k: 'arc', i: 0, s: w2s(p[0]) }, { k: 'arc', i: 1, s: w2s(p[1]) }, { k: 'arc', i: 2, s: w2s(e) }); }
      else {
        if (o.type !== 'shape' && o.type !== 'line') { const q = G.polys(o)[0].p, n = o.type === 'polyline' || p.length < 3 ? 0 : 24; p.slice(1).forEach((b2, i) => r.push({ k: 'mid', i, s: w2s(n ? q[i * n + 12] : [(p[i][0] + b2[0]) / 2, (p[i][1] + b2[1]) / 2]) })); }
        p.forEach((q, i) => r.push({ k: 'pt', i, end: lineLike(o) && (i === 0 || i === p.length - 1), s: w2s(q) }));
      }
    }
    return r;
  }
  const outline = (o, col, w) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; for (const l of G.polys(o)) { if (l.nostroke) continue; ctx.beginPath(); l.p.forEach((p, i) => { const s = toS(G.toWorld(o, p)); i ? ctx.lineTo(...s) : ctx.moveTo(...s); }); if (l.close) ctx.closePath(); ctx.stroke(); } ctx.restore(); };
  // Tło i obiekty rysujemy do zapasowego obrazu większego od ekranu. Przy przesuwaniu tylko go kopiujemy,
  // zamiast co klatkę od nowa rysować każdą kreskę (na części komputerów z Windows to było kilka klatek na sekundę).
  const sc = { c: document.createElement('canvas'), key: '', r: null }, last = { ver: -1, z: 0 };
  function scene(k, dpr) {
    const now = performance.now(); for (const [id, t] of live) if (now - t > 1500) { live.delete(id); ver++; } if (live.size) { clearTimeout(scene.t); scene.t = setTimeout(draw, 1600); }
    const all = list(), base = live.size ? all.filter(o => !live.has(o.id)) : all, top = live.size ? all.filter(o => live.has(o.id)) : [];
    const v = visible(), key = [ver, view.z, dpr, R.fontGen, editor?.id, root.dataset.theme].join(), steady = last.ver === ver && last.z === view.z; last.ver = ver; last.z = view.z;
    const inside = sc.key === key && sc.r.x <= v.x && sc.r.y <= v.y && sc.r.x + sc.r.w >= v.x + v.w && sc.r.y + sc.r.h >= v.y + v.h;
    if (!inside && steady) {
      // zapas na boki: przy przesuwaniu obraz przerysowuje się dopiero, gdy zapas się skończy
      const m = (v.w * k) * (v.h * k) * 1.69 <= 2 ** 24 ? .3 : .1, r = { x: v.x - v.w * m, y: v.y - v.h * m, w: v.w * (1 + 2 * m), h: v.h * (1 + 2 * m) }, c = sc.c, cw = Math.ceil(r.w * k), ch = Math.ceil(r.h * k);
      if (cw * ch <= 4096 * 4096) { if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, -r.x * k, -r.y * k); x.clearRect(r.x, r.y, r.w, r.h); R.drawScene(x, r, view.z, base, env()); sc.key = key; sc.r = r; }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (sc.key === key && sc.r.x <= v.x && sc.r.y <= v.y && sc.r.x + sc.r.w >= v.x + v.w && sc.r.y + sc.r.h >= v.y + v.h) { ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(sc.c, Math.round((sc.r.x - view.x) * k), Math.round((sc.r.y - view.y) * k)); if (top.length) { ctx.setTransform(k, 0, 0, k, -view.x * k, -view.y * k); R.drawScene(ctx, v, view.z, top, { ...env(), transparent: true, dark: R.isDark(meta().bg) }); } return; }
    ctx.setTransform(k, 0, 0, k, -view.x * k, -view.y * k); R.drawScene(ctx, v, view.z, all, env());
  }
  function paint() {
    raf = 0; const dpr = devicePixelRatio || 1, w = root.clientWidth, hh = root.clientHeight; if (!w || !hh) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(hh * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); } W = w; H = hh;
    const k = dpr * view.z; scene(k, dpr); ctx.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
    const co = cropId && objs.get(cropId), im = co && image(co.asset);
    if (im) { const c = co.crop || [0, 0, 1, 1], fw = co.w / c[2], fh = co.h / c[3], m = G.center(co); ctx.save(); ctx.globalAlpha = .35; ctx.translate(...m); ctx.rotate(co.rot || 0); ctx.translate(-m[0], -m[1]); ctx.drawImage(im, co.x - c[0] * fw, co.y - c[1] * fh, fw, fh); ctx.restore(); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (hover && objs.has(hover) && !sel.has(hover)) outline(objs.get(hover), tool === 'eraser' ? 'rgba(220,60,40,.6)' : 'rgba(28,138,102,.6)', 3);
    for (const o of selObjs()) if (!g?.creating) outline(o, 'rgba(28,138,102,.5)', 2);
    if (sel.size && !g?.creating) {
      const o = one(), b = o || { ...selBox(), rot: 0 }, pd = 7 / view.z; ctx.strokeStyle = '#1c8a66'; ctx.lineWidth = 1.5; ctx.beginPath();
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y], i) => { const s = toS(G.toWorld(b, [b.x + x * b.w + (x * 2 - 1) * pd, b.y + y * b.h + (y * 2 - 1) * pd])); i ? ctx.lineTo(...s) : ctx.moveTo(...s); }); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      if (!g || g.handles) for (const q of handles()) {
        ctx.beginPath(); ctx.lineWidth = 2; ctx.strokeStyle = '#1c8a66'; ctx.fillStyle = '#fff'; const [x, y] = q.s;
        if (q.k === 'crop') { ctx.strokeStyle = '#d9304a'; ctx.rect(x - 5, y - 5, 10, 10); } else if (q.k === 'size') ctx.arc(x, y, 5, 0, G.TAU);
        else if (q.k === 'rot') { ctx.fillStyle = '#1c8a66'; ctx.arc(x, y, 5, 0, G.TAU); } else if (q.k === 'mid') { ctx.strokeStyle = '#2747a8'; ctx.arc(x, y, 3.2, 0, G.TAU); } else { ctx.strokeStyle = '#fff'; ctx.fillStyle = q.end ? '#d9304a' : '#2747a8'; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.rect(-4.8, -4.8, 9.6, 9.6); ctx.restore(); }
        ctx.fill(); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#d9304a'; ctx.lineWidth = 1; for (const q of guides) { ctx.beginPath(); q.x !== undefined ? (ctx.moveTo((q.x - view.x) * view.z, 0), ctx.lineTo((q.x - view.x) * view.z, H)) : (ctx.moveTo(0, (q.y - view.y) * view.z), ctx.lineTo(W, (q.y - view.y) * view.z)); ctx.stroke(); }
    if (hoverAnchor && objs.has(hoverAnchor.id)) { const o = objs.get(hoverAnchor.id); for (const a of G.anchors(o)) { ctx.beginPath(); ctx.arc(...toS(G.anchorPos(o, a)), 5, 0, G.TAU); ctx.fillStyle = a[0] === hoverAnchor.a?.[0] && a[1] === hoverAnchor.a?.[1] ? '#d9304a' : '#fff'; ctx.strokeStyle = '#4d9fb3'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke(); } }
    if (preview) { ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(60,120,200,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...toS(preview[0])); ctx.lineTo(...toS(preview[1])); ctx.stroke(); ctx.setLineDash([]); }
    if (g?.box || customArea) { const b = g?.box || customArea, s = toS([b.x, b.y]); ctx.fillStyle = 'rgba(28,138,102,.1)'; ctx.strokeStyle = '#1c8a66'; ctx.lineWidth = 1; ctx.fillRect(...s, b.w * view.z, b.h * view.z); ctx.strokeRect(...s, b.w * view.z, b.h * view.z); }
    if (g?.label) { const [t, x, y] = g.label; ctx.font = '600 13px Lexend, sans-serif'; const tw = ctx.measureText(t).width; ctx.fillStyle = 'rgba(20,21,26,.9)'; ctx.beginPath(); ctx.roundRect(x + 14, y + 10, tw + 14, 24, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, x + 21, y + 26.5); }
    const now = performance.now(); lasers = lasers.filter(l => (l.pts = l.pts.filter(p => now - p[2] < 1300)).length); ctx.lineCap = 'round';
    for (const l of lasers) for (let i = 1; i < l.pts.length; i++) { const a = 1 - (now - l.pts[i][2]) / 1300; ctx.globalAlpha = a; ctx.strokeStyle = l.color; ctx.lineWidth = 2 + 4 * a; ctx.shadowColor = l.color; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(...toS(l.pts[i - 1])); ctx.lineTo(...toS(l.pts[i])); ctx.stroke(); } ctx.globalAlpha = 1; ctx.shadowBlur = 0; if (lasers.length) draw();
    for (const p of peers.values()) if (p.cur) { const d = p.at ? [p.cur[0] - p.at[0], p.cur[1] - p.at[1]] : [0, 0]; if (Math.hypot(...d) * view.z > 1) { p.at = [p.at[0] + d[0] * .5, p.at[1] + d[1] * .5]; draw(); } else p.at = p.cur; const [x, y] = toS(p.at); ctx.fillStyle = p.color || '#888'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 5, y + 16); ctx.lineTo(x + 9, y + 10); ctx.lineTo(x + 16, y + 9); ctx.fill(); ctx.font = '12px "Open Sans", sans-serif'; const tw = ctx.measureText(p.name).width; ctx.fillRect(x + 12, y + 16, tw + 10, 18); ctx.fillStyle = '#fff'; ctx.fillText(p.name, x + 17, y + 29); }
    placeEditor(); placeVideos(); placeFloat(); navUpdate();
  }
  function placeVideos() {
    const keep = new Set();
    for (const o of list()) if (o.type === 'video') {
      keep.add(o.id); let f = vids.querySelector(`[data-id="${CSS.escape(o.id)}"]`);
      if (!f || f.dataset.src !== o.src) { f?.remove(); f = h('iframe', { 'data-id': o.id, 'data-src': o.src, src: embed(o.src)?.src, title: 'Wideo', allow: 'fullscreen; picture-in-picture; encrypted-media', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' }); vids.append(f); }
      const [x, y] = toS(G.center(o)); f.style.cssText = `width:${o.w}px;height:${o.h}px;transform:translate(${x}px,${y}px) rotate(${o.rot || 0}rad) scale(${view.z}) translate(-50%,-50%);pointer-events:${activeVideo === o.id && !g ? 'auto' : 'none'}`;
    }
    for (const f of [...vids.children]) if (!keep.has(f.dataset.id)) f.remove();
  }
  function embed(u) {
    let m; if ((m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u))) return { src: 'https://www.youtube-nocookie.com/embed/' + m[1], name: 'YouTube' };
    if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u))) return { src: 'https://player.vimeo.com/video/' + m[1], name: 'Vimeo' };
    if ((m = /loom\.com\/(?:share|embed)\/([\da-f]{32})/.exec(u))) return { src: 'https://www.loom.com/embed/' + m[1], name: 'Loom' }; return null;
  }

  // ---------- widok ----------
  function zoomAt(z, x = W / 2, y = H / 2) { follow = null; z = clamp(z, .01, 40); view = { x: view.x + x / view.z - x / z, y: view.y + y / view.z - y / z, z }; draw(); pres(); }
  function fit(b, pad = 40) { const t = pad ? barH() : 0, z = clamp(Math.min((W - 2 * pad) / b.w, (H - t - 2 * pad) / b.h), .01, 40); view = { z, x: b.x + b.w / 2 - W / 2 / z, y: b.y + b.h / 2 - (H + t) / 2 / z }; draw(); }
  const pan = (dx, dy) => { follow = null; view = { ...view, x: view.x + dx / view.z, y: view.y + dy / view.z }; draw(); pres(); };
  const curPage = () => clamp(Math.round((view.y + H / 2 / view.z - R.PAGE.h / 2) / (R.PAGE.h + R.PAGE.gap)), 0, Math.max(0, meta().pages - 1));
  function goPage(i) { i = clamp(i, 0, meta().pages - 1); const p = R.pageRect(i); view = { ...view, x: p.x + p.w / 2 - W / 2 / view.z, y: Math.min(p.y - (barH() + 16) / view.z, p.y + p.h / 2 - H / 2 / view.z) }; if (p.h * view.z > H - barH()) view.y = p.y - (barH() + 16) / view.z; draw(); pres(); }
  const onPage = (o, i) => { const c = G.center(o), s = R.PAGE.h + R.PAGE.gap; return Math.floor((c[1] + R.PAGE.gap / 2) / s) === i; };
  function pageEdit(i, del) {
    const s = R.PAGE.h + R.PAGE.gap, ch = { '@meta': { ...meta(), pages: meta().pages + (del ? -1 : 1) } };
    for (const o of list()) { if (del && onPage(o, i)) ch[o.id] = null; else if (G.center(o)[1] + R.PAGE.gap / 2 >= (i + 1) * s) ch[o.id] = { ...o, y: o.y + (del ? -s : s) }; }
    apply(ch); sel = new Set([...sel].filter(k => objs.has(k))); bars(); goPage(del ? Math.min(i, meta().pages - 1) : i + 1);
  }

  // ---------- trafienia i przyciąganie ----------
  const pickAt = (p, locked) => { const l = list(); for (let i = l.length - 1; i >= 0; i--) if ((locked || !l[i].locked) && G.hit(l[i], p, 5 / view.z)) return l[i]; return null; };
  const groupOf = o => { const k = o.g?.[o.g.length - 1]; return k ? list().filter(q => q.g?.[q.g.length - 1] === k).map(q => q.id) : [o.id]; };
  function anchorAt(p, skip) { // najbliższy punkt przyłączenia pod kursorem
    let best = null; const l = list();
    for (let i = l.length - 1; i >= 0; i--) { const o = l[i]; if (skip?.has(o.id) || ['pen', 'line', 'connector', 'polyline', 'curve', 'arc'].includes(o.type)) continue; const b = G.aabb(o), m = 14 / view.z; if (p[0] < b.x - m || p[0] > b.x + b.w + m || p[1] < b.y - m || p[1] > b.y + b.h + m) continue; let d = Infinity; for (const a of G.anchors(o)) { const q = G.dist(p, G.anchorPos(o, a)); if (q < d) { d = q; best = { id: o.id, a }; } } return best; }
    return null;
  }
  function snapBox(b, skip) {
    guides = []; if (!pref.snap) return [0, 0]; const t = 7 / view.z; let bx = null, by = null; const v = visible();
    for (const o of list()) { if (skip.has(o.id)) continue; const q = G.aabb(o); if (!G.overlap(q, v)) continue; for (const a of b.w ? [0, .5, 1] : [0]) for (const c of [0, .5, 1]) { const dx = q.x + q.w * c - b.x - b.w * a, dy = q.y + q.h * c - b.y - b.h * a; if (Math.abs(dx) < t && (!bx || Math.abs(dx) < Math.abs(bx[0]))) bx = [dx, q.x + q.w * c]; if (Math.abs(dy) < t && (!by || Math.abs(dy) < Math.abs(by[0]))) by = [dy, q.y + q.h * c]; } }
    if (bx) guides.push({ x: bx[1] }); if (by) guides.push({ y: by[1] }); return [bx?.[0] || 0, by?.[0] || 0];
  }
  const snapPt = (p, skip = new Set()) => {
    if (!pref.snap) return p; const t = 10 / view.z; let best = null, d = t;
    for (const o of list()) { if (skip.has(o.id)) continue; const b = G.aabb(o); if (p[0] < b.x - t || p[0] > b.x + b.w + t || p[1] < b.y - t || p[1] > b.y + b.h + t) continue; const c = o.pts && o.type !== 'pen' ? G.localPts(o).map(q => G.toWorld(o, q)) : o.type === 'pen' ? [] : G.anchors(o).map(a => G.anchorPos(o, a)); for (const q of c) { const e = G.dist(p, q); if (e < d) { d = e; best = q; } } }
    if (best) { guides = []; return [best[0], best[1]]; } const [dx, dy] = snapBox({ x: p[0], y: p[1], w: 0, h: 0 }, skip); return [p[0] + dx, p[1] + dy];
  };
  const ortho = (a, p, stepDeg) => { const s = stepDeg * Math.PI / 180, an = Math.round(Math.atan2(p[1] - a[1], p[0] - a[0]) / s) * s, d = G.dist(a, p); return [a[0] + d * Math.cos(an), a[1] + d * Math.sin(an)]; };
  const reBox = (o, b) => { const n = G.rotP([b.x + b.w / 2, b.y + b.h / 2], G.center(o), o.rot || 0); return { ...o, x: n[0] - b.w / 2, y: n[1] - b.h / 2, w: b.w, h: b.h }; };
  const style = t => Object.fromEntries(Object.entries(D[t]).filter(([k]) => k !== 'kind')), make = (t, x) => ({ id: uid(), type: t, z: topZ(), rot: 0, by: me.name, ...style(t), ...x });

  // ---------- gesty ----------
  const select = ids => { sel = new Set(ids); cropId = null; bars(); draw(); };
  function setTool(t) { if (editor) endEdit(); finishChain(); if (g?.cancel && g.stage) cancel(); tool = t; laser = false; cropId = null; hover = hoverAnchor = preview = null; guides = []; if (t !== 'pointer') sel.clear(); closePop(); cursor(); bars(); draw(); pres(); }
  const cursor = () => { cv.style.cursor = g?.pan ? 'grabbing' : laser ? 'crosshair' : customArea === 0 ? 'crosshair' : space || tool === 'hand' ? 'grab' : tool === 'pointer' ? 'default' : tool === 'text' ? 'text' : tool === 'eraser' ? 'cell' : 'crosshair'; };
  function finishChain() { const o = chain && objs.get(chain); chain = preview = null; if (o && o.pts.length < 2) { sel.delete(o.id); apply({ [o.id]: null }); } }
  function cancel() { const c = g; g = null; guides = []; hoverAnchor = preview = null; if (c?.tag) revert(c.tag); c?.cancel?.(); cursor(); bars(); draw(); }
  function addLaser(pts, color, who) { const now = performance.now(); let l = lasers.find(q => q.who === who && q.open); if (!l) lasers.push(l = { who, color, pts: [], open: true }); for (const p of pts) p ? l.pts.push([p[0], p[1], now]) : (l.open = false); draw(); }

  function startMove(e, p0, dupd) {
    const tag = '!m' + ++gid, orig = selObjs(), b0 = G.union(orig.map(G.aabb)); let moved = false;
    return { tag, move(ev, p) { if (!moved && G.dist(p, p0) * view.z < 3) return; moved = true; let d = [p[0] - p0[0], p[1] - p0[1]]; if (ev.shiftKey) Math.abs(d[0]) > Math.abs(d[1]) ? d[1] = 0 : d[0] = 0; const s = snapBox({ ...b0, x: b0.x + d[0], y: b0.y + d[1] }, sel); apply(Object.fromEntries(orig.map(o => [o.id, { ...objs.get(o.id), ...o, x: o.x + d[0] + s[0], y: o.y + d[1] + s[1] }])), tag); }, up() { guides = []; return moved; } };
  }
  function startHandle(q, p0) {
    const tag = '!h' + ++gid, o = one(), os = selObjs(), b0 = { ...(o || selBox()) }, rot = o?.rot || 0, skip = sel, base = { tag, handles: true, up() { guides = []; hoverAnchor = null; } };
    if (q.k === 'rot') {
      const c = G.center(b0), a0 = Math.atan2(p0[1] - c[1], p0[0] - c[0]);
      return { ...base, move(e, p) { let a = Math.atan2(p[1] - c[1], p[0] - c[0]) - a0; const s5 = Math.PI / 36; if (e.shiftKey) a = Math.round((rot + a) / s5) * s5 - rot; apply(Object.fromEntries(os.map(x => { const n = G.rotP(G.center(x), c, a); return [x.id, { ...x, x: n[0] - x.w / 2, y: n[1] - x.h / 2, rot: ((x.rot || 0) + a) % G.TAU }]; })), tag); g.label = [`${Math.round((((rot + a) * 180 / Math.PI) % 360 + 360) % 360)}°`, ...toS(p)]; } };
    }
    if (q.k === 'crop') {
      const c = o.crop || [0, 0, 1, 1], F = { w: o.w / c[2], h: o.h / c[3] }; F.x = o.x - c[0] * F.w; F.y = o.y - c[1] * F.h;
      return { ...base, move(e, p) { const l = G.toLocal(o, p); let x0 = o.x, x1 = o.x + o.w, y0 = o.y, y1 = o.y + o.h; if (q.hx < 0) x0 = clamp(l[0], F.x, x1 - 8); if (q.hx > 0) x1 = clamp(l[0], x0 + 8, F.x + F.w); if (q.hy < 0) y0 = clamp(l[1], F.y, y1 - 8); if (q.hy > 0) y1 = clamp(l[1], y0 + 8, F.y + F.h); apply({ [o.id]: { ...reBox(o, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }), crop: [(x0 - F.x) / F.w, (y0 - F.y) / F.h, (x1 - x0) / F.w, (y1 - y0) / F.h] } }, tag); } };
    }
    if (q.k === 'size') {
      const l0 = G.toLocal(b0, p0), cx = b0.x + b0.w * (q.hx + 1) / 2, cy = b0.y + b0.h * (q.hy + 1) / 2, ax = q.hx > 0 ? b0.x : b0.x + b0.w, ay = q.hy > 0 ? b0.y : b0.y + b0.h;
      return { ...base, move(e, p) {
        const corner = q.hx && q.hy; let l = G.rotP(p, G.center(b0), -rot), x = l[0] - l0[0] + cx, y = l[1] - l0[1] + cy; if (!rot && pref.snap) { const s = snapPt([x, y], skip); x = s[0]; y = s[1]; }
        let w = q.hx ? Math.max(4, (x - ax) * q.hx) : b0.w, hh = q.hy ? Math.max(4, (y - ay) * q.hy) : b0.h; const prop = !o || ['image', 'shape', 'video', 'text', 'arc'].includes(o.type), force = !o ? os.some(v => v.rot) : ['text', 'arc'].includes(o.type);
        if (corner && b0.w && b0.h && (force || prop !== e.shiftKey)) { const k = Math.max(w / b0.w, hh / b0.h); w = b0.w * k; hh = b0.h * k; }
        const nb = { x: q.hx ? (q.hx > 0 ? ax : ax - w) : b0.x, y: q.hy ? (q.hy > 0 ? ay : ay - hh) : b0.y, w, h: hh }, sx = b0.w ? w / b0.w : 1, sy = b0.h ? hh / b0.h : 1;
        if (o?.type === 'text') { if (corner) { const k = sx; apply({ [o.id]: { ...reBox(o, nb), size: o.size * k, runs: o.runs.map(r => r.s ? { ...r, s: r.s * k } : r) } }, tag); } else { const n = { ...o, fixW: true, w: Math.max(w, 24) }; apply({ [o.id]: { ...reBox(o, { x: q.hx > 0 ? ax : ax - n.w, y: o.y, w: n.w, h: R.measureText(n).h }), fixW: true } }, tag); } return; }
        if (o) apply({ [o.id]: reBox(o, nb) }, tag);
        else { const rotd = os.some(v => v.rot), k = rotd ? Math.min(sx, sy) : 0, kx = k || sx, ky = k || sy; apply(Object.fromEntries(os.map(v => { const t = v.type === 'text' ? Math.min(kx, ky) : 0, n = { ...v, x: nb.x + (v.x - b0.x) * kx, y: nb.y + (v.y - b0.y) * ky, w: v.w * (t || kx), h: v.h * (t || ky) }; if (t) { n.size = v.size * t; n.runs = v.runs.map(r => r.s ? { ...r, s: r.s * t } : r); } return [v.id, n]; })), tag); }
      } };
    }
    if (q.k === 'arc') {
      const [c, s] = G.localPts(o);
      return { ...base, move(e, p) {
        const l = G.toLocal(o, p); if (q.i === 0) return apply({ [o.id]: { ...o, x: o.x + p[0] - p0[0], y: o.y + p[1] - p0[1] } }, tag);
        if (q.i === 1) { const a = Math.atan2(s[1] - c[1], s[0] - c[0]), end = a + o.sweep; let n = e.shiftKey ? ortho(c, l, 15) : l; let sw = end - Math.atan2(n[1] - c[1], n[0] - c[0]); while (sw - o.sweep > Math.PI) sw -= G.TAU; while (sw - o.sweep < -Math.PI) sw += G.TAU; apply({ [o.id]: G.arcFit(o, c, n, sw || .01) }, tag); }
        else { const a = Math.atan2(s[1] - c[1], s[0] - c[0]), cur = objs.get(o.id).sweep; let sw = Math.atan2(l[1] - c[1], l[0] - c[0]) - a; while (sw - cur > Math.PI) sw -= G.TAU; while (sw - cur < -Math.PI) sw += G.TAU; sw = clamp(sw, -G.TAU, G.TAU); if (e.shiftKey) sw = Math.round(sw / (Math.PI / 12)) * Math.PI / 12; apply({ [o.id]: G.arcFit(o, c, s, sw || .01) }, tag); g.label = [`${Math.round(Math.abs(sw) * 180 / Math.PI)}°`, ...toS(p)]; }
      } };
    }
    let i = q.i, src = o; const ins = q.k === 'mid'; let did = !ins;
    return { ...base, move(e, p) {
      if (!did) { if (G.dist(p, p0) * view.z < 3) return; did = true; const l = G.localPts(o); l.splice(q.i + 1, 0, G.toLocal(o, p)); i = q.i + 1; src = G.fitPts(o, l); if (o.type === 'connector') src.mids = true; }
      let w = p; const l = G.localPts(src), nb = l[i - 1] || l[i + 1]; if (e.shiftKey && nb) w = ortho(G.toWorld(src, nb), p, 15); else w = snapPt(p, skip);
      const n = { ...src };
      if (o.type === 'connector' && (i === 0 || i === l.length - 1)) { const a = anchorAt(p, new Set([o.id])); hoverAnchor = a; n[i ? 'to' : 'from'] = a; if (a) w = G.anchorPos(objs.get(a.id), a.a); }
      l[i] = G.toLocal(src, w); apply({ [o.id]: G.fitPts(n, l) }, tag);
    } };
  }

  function down(e) {
    if (e.target !== cv) return; e.preventDefault(); root.focus({ preventScroll: true }); closePop(); tip.hidden = true; activeVideo = null; const p = toW(e), s0 = [e.clientX, e.clientY];
    if (editor) { const was = editor.id; endEdit(); if (tool === 'pointer' && e.button === 0 && pickAt(p)?.id !== was && !handles().length) { /* klik poza polem kończy edycję */ } }
    if (g?.stage) return g.down(e, p);
    cv.setPointerCapture(e.pointerId);
    if (e.button === 2 || e.button === 1 || space || tool === 'hand' && e.button === 0) {
      let moved = false, last = s0; g = { pan: true, move(ev) { if (!moved && Math.hypot(ev.clientX - s0[0], ev.clientY - s0[1]) < 4) return; moved = true; pan(last[0] - ev.clientX, last[1] - ev.clientY); last = [ev.clientX, ev.clientY]; }, up(ev) { if (!moved && e.button === 2) contextMenu(ev, p); } }; cursor(); return;
    }
    if (e.button) return;
    if (customArea !== null) { g = { move(ev, q) { customArea = G.bounds([p, q]); draw(); }, up() { if (customArea?.w > 2) areaBar(); } }; return; }
    if (laser) { addLaser([p], me.color, cid); let buf = [p], t = 0; const out = end => { t = 0; if (end) buf.push(0); if (buf.length) pres({ ls: buf }); buf = []; }; g = { move(ev, q) { addLaser([q], me.color, cid); buf.push(q); t ||= setTimeout(out, rate); }, up() { addLaser([0], me.color, cid); clearTimeout(t); out(true); } }; return; }
    const s = toS(p), hs = handles().filter(q => Math.hypot(q.s[0] - s[0], q.s[1] - s[1]) < (e.pointerType === 'touch' ? 18 : 9)).sort((a, b) => (b.k === 'pt') - (a.k === 'pt'));
    if (hs.length && (tool === 'pointer' || chain)) { g = startHandle(hs[0], p); return; }
    if (cropId) { const o = objs.get(cropId); if (o && G.hit(o, p, 0)) return; cropId = null; bars(); draw(); return; }
    START[tool]?.(e, p);
  }
  const START = {
    pointer(e, p) {
      const add = e.shiftKey, o = pickAt(p, mod(e)), was = o && sel.has(o.id);
      if (o && e.altKey) { groupOf(o).forEach(i => sel.delete(i)); bars(); return draw(); }
      if (o) {
        if (!was) { const ids = groupOf(o); sel = new Set(add ? [...sel, ...ids] : ids); } bars();
        const m = startMove(e, p); g = { ...m, up(ev) { if (m.up()) return; const u = R.linkAt(o, G.toLocal(o, p)); if (u && !add) linkPop(ev, u); } }; return draw();
      }
      const base = add || e.altKey ? new Set(sel) : new Set(); sel = new Set(base); bars();
      g = { move(ev, q) { g.box = G.bounds([p, q]); const inb = list().filter(x => (!x.locked || mod(ev)) && within(g.box, x)).flatMap(groupOf); sel = new Set(base); inb.forEach(i => ev.altKey ? sel.delete(i) : sel.add(i)); draw(); }, up() { bars(); } }; draw();
    },
    eraser(e, p) { const tag = '!e' + ++gid; let last = p; const rub = q => { const n = Math.max(1, Math.ceil(G.dist(last, q) * view.z / 5)); for (let i = 1; i <= n; i++) { const o = pickAt([last[0] + (q[0] - last[0]) * i / n, last[1] + (q[1] - last[1]) * i / n]); if (o) apply(Object.fromEntries(groupOf(o).map(k => [k, null])), tag); } last = q; }; rub(p); g = { tag, move: (ev, q) => rub(q), up() { bars(); } }; },
    pen(e, p) {
      // pts to surowe punkty z myszy lub rysika; na tablicę idzie ich wygładzona wersja
      const tag = '!d' + ++gid, stylus = e.pointerType === 'pen'; let w = .4, lt = e.timeStamp, pts = [[...p, stylus ? .3 + e.pressure * 1.2 : .4]], o = make('pen'), straight = false, fitAt = 0; o = G.fitPts(o, pts); apply({ [o.id]: o }, tag);
      const put = () => { fitAt = performance.now(); apply({ [o.id]: G.fitPts(o, straight ? pts : G.smoothStroke(pts, view.z)) }, tag); };
      g = { tag, creating: true, move(ev) {
        for (const c of ev.getCoalescedEvents?.().length ? ev.getCoalescedEvents() : [ev]) {
          const q = toW(c), l = pts[pts.length - 1], d = G.dist(l, q), v = d * view.z / Math.max(1, c.timeStamp - lt); lt = c.timeStamp; w += ((stylus ? .25 + c.pressure * 1.4 : clamp(1.15 - v * .14, .55, 1.1)) - w) * .22;
          if (d * view.z < 1.5) { if (pts.length > 1) pts[pts.length - 1] = [...q, l[2]]; continue; } pts.push([...q, +w.toFixed(3)]); // drobne drgnięcia poprawiają ostatni punkt zamiast dokładać nowy
        }
        straight = ev.shiftKey && pts.length > 1; if (straight) pts = [pts[0], [...ortho(pts[0], toW(ev), 15), 1]];
        if (pts.length < 600 || performance.now() - fitAt > 60) put(); // długie kreski przeliczamy rzadziej
      }, up() { const n = Math.min(6, pts.length >> 1); if (!stylus && !straight) for (let i = 0; i < n; i++) pts[pts.length - 1 - i][2] *= .35 + .65 * i / n; put(); } };
    },
    line(e, p) { const tag = '!d' + ++gid, a = snapPt(p), o = make('line'); let ok = 0; g = { tag, creating: true, move(ev, q) { ok = 1; const b = ev.shiftKey ? ortho(a, q, 45) : snapPt(q, new Set([o.id])); apply({ [o.id]: G.fitPts(o, [a, b]) }, tag); g.label = null; }, up() { guides = []; const n = objs.get(o.id); if (ok && n && Math.hypot(n.w, n.h) * view.z < 3) revert(tag); } }; },
    connector(e, p) {
      const tag = '!d' + ++gid, from = anchorAt(p), a = from ? G.anchorPos(objs.get(from.id), from.a) : p, o = make('connector', { from });
      g = { tag, creating: true, move(ev, q) { const to = anchorAt(q, new Set([o.id])); const same = to && from && to.id === from.id && to.a[0] === from.a[0] && to.a[1] === from.a[1]; hoverAnchor = to; const b = to && !same ? G.anchorPos(objs.get(to.id), to.a) : ev.shiftKey ? ortho(a, q, 15) : q; apply({ [o.id]: G.fitPts({ ...o, to: same ? null : to }, [a, b]) }, tag); }, up() { hoverAnchor = null; const n = objs.get(o.id); if (n && Math.hypot(n.w, n.h) * view.z < 4) revert(tag); } };
    },
    shape(e, p) {
      const tag = '!d' + ++gid, k = D.shape.kind, d = G.SHAPES[k], a = snapPt(p), o = make('shape', { kind: k, ...(d.pts ? { pts: clone(d.pts) } : {}) });
      g = { tag, creating: true, move(ev, q) { q = snapPt(q, new Set([o.id])); let w = q[0] - a[0], hh = q[1] - a[1]; if (ev.shiftKey) { const m = Math.max(Math.abs(w), Math.abs(hh)); w = m * (Math.sign(w) || 1); hh = m * (Math.sign(hh) || 1); } const b = mod(ev) ? { x: a[0] - Math.abs(w), y: a[1] - Math.abs(hh), w: 2 * Math.abs(w), h: 2 * Math.abs(hh) } : G.bounds([a, [a[0] + w, a[1] + hh]]); apply({ [o.id]: { ...o, ...b } }, tag); }, up() { guides = []; const n = objs.get(o.id); if (n && Math.max(n.w, n.h) * view.z < 4) revert(tag); } };
    },
    arc(e, p) {
      const tag = '!d' + ++gid, c = snapPt(p), o = make('arc'); let st = null, sw = 0;
      const radius = (ev, q) => { st = ev.shiftKey ? ortho(c, q, 15) : snapPt(q, new Set([o.id])); preview = [c, st]; g.label = [`r = ${Math.round(G.dist(c, st))}`, ...toS(q)]; draw(); };
      const sweep = (ev, q) => { const a = Math.atan2(st[1] - c[1], st[0] - c[0]); let n = Math.atan2(q[1] - c[1], q[0] - c[0]) - a; while (n - sw > Math.PI) n -= G.TAU; while (n - sw < -Math.PI) n += G.TAU; sw = clamp(n, -G.TAU, G.TAU); const v = ev.shiftKey ? Math.round(sw / (Math.PI / 12)) * Math.PI / 12 : sw; preview = [c, q]; apply({ [o.id]: G.arcFit(o, c, st, v || .01) }, tag); g.label = [`${Math.round(Math.abs(v) * 180 / Math.PI)}°`, ...toS(q)]; };
      const done = () => { g = null; preview = null; guides = []; const n = objs.get(o.id); if (n && Math.abs(n.sweep) < .02) revert(tag); bars(); draw(); };
      const toSweep = () => { g.stage = 2; g.move = sweep; g.down = (ev, q) => { sweep(ev, q); done(); }; };
      g = { tag, creating: true, move: radius, cancel() { preview = null; }, up(ev, q) { if (g.stage) return true; if (st && G.dist(c, st) * view.z > 5) toSweep(); else { g.stage = 1; g.down = (e2, q2) => { radius(e2, q2); if (G.dist(c, st) * view.z > 3) toSweep(); }; } return true; } };
    },
    polyline: (e, p) => chainAdd('polyline', e, p), curve: (e, p) => chainAdd('curve', e, p),
    text(e, p) { const o = pickAt(p); if (o && ['text', 'shape', 'sticky'].includes(o.type)) { g = { up() { startEdit(o, e); } }; return; } const s = D.text.size, n = make('text', { runs: [], x: p[0] - R.TEXT_PAD, y: p[1] - R.TEXT_PAD - s * .67, size: s }); Object.assign(n, R.measureText(n)); g = { up() { startEdit(n, null, true); } }; },
    sticky(e, p) { const o = pickAt(p); if (o?.type === 'sticky') { g = { up() { startEdit(o, e); } }; return; } let n = make('sticky', { text: '', x: p[0] - 100, y: p[1] - 75, w: 200, h: 150 }), drag = false; const tag = '!d' + ++gid; g = { tag, creating: true, move(ev, q) { if (!drag && G.dist(p, q) * view.z < 8) return; drag = true; let b = G.bounds([p, q]); if (ev.shiftKey) b.w = b.h = Math.max(b.w, b.h); n = { ...n, ...b, w: Math.max(b.w, 20), h: Math.max(b.h, 20) }; apply({ [n.id]: n }, tag); }, up() { apply({ [n.id]: n }, tag); setTimeout(() => startEdit(n), 0); } }; },
    pick(e, p) { const o = pickAt(p, mod(e)); if (!o) return; const src = Object.fromEntries((PROPS[o.type] || '').split(' ').filter(k => k && k !== 'kind').map(k => [k, o[k]])), back = pickBack; if (back.sel.size) { sel = new Set(back.sel); tool = 'pointer'; edit(selObjs(), q => { const n = { ...q }; for (const k of PROPS[q.type].split(' ')) if (k in src) n[k] = src[k]; return n.type === 'text' ? { ...n, ...R.measureText(n) } : n; }); } else { tool = back.tool in D ? back.tool : o.type in D ? o.type : 'pointer'; if (D[tool]) for (const k of PROPS[tool].split(' ')) if (k in src) D[tool][k] = src[k]; if (tool === 'shape' && o.kind) D.shape.kind = o.kind; saveDefs(); } cursor(); bars(); draw(); },
  };
  let pickBack = { tool: 'pointer', sel: new Set() };
  const within = (b, o) => { const a = G.aabb(o); return a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h; };
  function chainAdd(t, e, p) {
    const o = chain && objs.get(chain), tag = '!d' + ++gid; let n, i;
    const pos = (ev, q) => { const l = G.localPts(objs.get(n.id)), pr = l[i - 1]; return ev.shiftKey && pr ? ortho(G.toWorld(n, pr), q, 15) : snapPt(q, new Set([n.id])); };
    if (o) { const l = G.localPts(o); i = l.length; n = o; const q = e.shiftKey ? ortho(G.toWorld(o, l[i - 1]), p, 15) : snapPt(p, new Set([o.id])); n = G.fitPts(o, [...l, G.toLocal(o, q)]); } else { i = 0; n = G.fitPts(make(t), [snapPt(p)]); chain = n.id; sel = new Set([n.id]); }
    apply({ [n.id]: n }, tag); preview = null; bars();
    g = { tag, handles: true, move(ev, q) { const l = G.localPts(n); l[i] = G.toLocal(n, pos(ev, q)); apply({ [n.id]: G.fitPts(n, l) }, tag); }, up() { guides = []; } };
  }
  function move(e) {
    const p = toW(e); pres.cur = p; pres(); if (touches.size > 1) return;
    if (g?.move) { if (e.buttons || g.stage) g.move(e, p); return; } if (g || e.target !== cv) return;
    if (chain && objs.get(chain)) { const o = objs.get(chain), l = G.localPts(o), a = G.toWorld(o, l[l.length - 1]); guides = []; preview = [a, e.shiftKey ? ortho(a, p, 15) : snapPt(p, new Set([chain]))]; draw(); return; }
    if (tool === 'connector') { hoverAnchor = anchorAt(p); draw(); return; }
    const n = ['pointer', 'eraser', 'pick'].includes(tool) && !laser ? pickAt(p, mod(e))?.id || null : null; if (n !== hover) { hover = n; draw(); }
    if (tool === 'pointer' && !laser && customArea === null) { const s = toS(p), q = handles().find(q => Math.hypot(q.s[0] - s[0], q.s[1] - s[1]) < 9); cv.style.cursor = q ? q.k === 'size' || q.k === 'crop' ? (q.hx && q.hy ? (q.hx * q.hy > 0 ? 'nwse-resize' : 'nesw-resize') : q.hx ? 'ew-resize' : 'ns-resize') : q.k === 'rot' ? 'grab' : 'crosshair' : n ? R.linkAt(objs.get(n), G.toLocal(objs.get(n), p)) ? 'pointer' : 'move' : space ? 'grab' : 'default'; }
  }
  function up(e) { if (!g) return; const keep = g.up?.(e, toW(e)); if (g?.stage || keep === true && g?.stage !== undefined) return; if (g) g = null; cursor(); bars(); draw(); }
  // dwa palce: przesuwanie i powiększanie; przytrzymanie: menu
  const touches = new Map(); let pinch = null, hold = 0;
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') { touches.set(e.pointerId, [e.clientX, e.clientY]); clearTimeout(hold); if (touches.size === 2) { if (g) cancel(); const [a, b] = [...touches.values()]; pinch = { d: G.dist(a, b), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; } if (touches.size === 1) hold = setTimeout(() => { if (g && !g.stage) { cancel(); contextMenu(e, toW(e)); } }, 900); }
    down(e);
  });
  cv.addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) { const o = touches.get(e.pointerId); if (Math.hypot(e.clientX - o[0], e.clientY - o[1]) > 6) clearTimeout(hold); if (pinch && touches.size === 2) { touches.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...touches.values()], d = G.dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = cv.getBoundingClientRect(); pan(pinch.m[0] - m[0], pinch.m[1] - m[1]); zoomAt(view.z * d / pinch.d, m[0] - r.left, m[1] - r.top); pinch = { d, m }; return; } }
    move(e);
  });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { clearTimeout(hold); if (touches.delete(e.pointerId) && pinch) { if (!touches.size) pinch = null; return; } t === 'pointerup' ? up(e) : cancel(); });
  cv.addEventListener('pointerleave', () => { if (hover || hoverAnchor) { hover = hoverAnchor = null; draw(); } });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('dblclick', e => {
    const p = toW(e), o1 = one(), s = toS(p);
    if (o1?.pts && ['polyline', 'curve', 'connector'].includes(o1.type)) { const q = handles().find(q => q.k === 'pt' && Math.hypot(q.s[0] - s[0], q.s[1] - s[1]) < 9); if (q && o1.pts.length > 2 && !q.end) { const l = G.localPts(o1); if (chain === o1.id && l.length > 3 && G.dist(l[l.length - 1], l[l.length - 2]) * view.z < 4) l.pop(); l.splice(Math.min(q.i, l.length - 1), 1); if (l.length > 1) apply({ [o1.id]: G.fitPts(o1, l) }); return; } }
    if (tool !== 'pointer') return; const o = pickAt(p) || [...list()].reverse().find(x => { if (x.type !== 'shape' || x.locked) return false; const q = G.toLocal(x, p); return q[0] >= x.x && q[1] >= x.y && q[0] <= x.x + x.w && q[1] <= x.y + x.h; }); if (!o) return; if (['text', 'sticky', 'shape'].includes(o.type)) startEdit(o, e); if (o.type === 'image') { select([o.id]); cropId = o.id; bars(); draw(); } if (o.type === 'video') { activeVideo = o.id; draw(); }
  });
  root.addEventListener('wheel', e => {
    if (e.target.closest?.('.bd-pop,.bd-modals,.bd-side,.bd-files,.bd-top,.bd-mini')) return; e.preventDefault(); const k = e.deltaMode ? 18 : 1, r = cv.getBoundingClientRect(), dy = e.deltaY || e.deltaX;
    const z = () => zoomAt(view.z * Math.exp(-clamp(dy * k, -120, 120) * (e.ctrlKey && Math.abs(dy) < 40 ? .01 : .0022)), e.clientX - r.left, e.clientY - r.top);
    if (mod(e)) return z(); if (pref.wheel === 'scroll' || meta().pages) return e.shiftKey ? pan(dy * k, 0) : pan(e.deltaX * k, e.deltaY * k); if (e.shiftKey) return pan(0, dy * k); if (e.altKey) return pan(dy * k, 0); z();
  }, { passive: false });

  // ---------- edycja tekstu ----------
  const norm = rs => { const o = []; for (const r of rs) { if (!r.t) continue; const l = o[o.length - 1]; if (l && ['c', 'bg', 's', 'f'].every(k => l[k] === r[k])) l.t += r.t; else o.push({ ...r }); } return o; };
  const slice = (rs, a, b) => { let p = 0; const o = []; for (const r of rs) { const s = Math.max(a, p), e = Math.min(b, p + r.t.length); if (s < e) o.push({ ...r, t: r.t.slice(s - p, e - p) }); p += r.t.length; } return o; };
  function readEl(el) { const out = [], walk = n => { for (const c of n.childNodes) { if (c.nodeType === 3) out.push({ t: c.data.replace(/ /g, ' ').replace(/​/g, ''), ...JSON.parse(c.parentNode.dataset?.st || '{}') }); else if (c.nodeName === 'BR') out.push({ t: '\n', ...JSON.parse(c.parentNode.dataset?.st || '{}') }); else { if (/^(DIV|P)$/.test(c.nodeName) && out.length && !out[out.length - 1].t.endsWith('\n')) out.push({ t: '\n' }); walk(c); } } }; walk(el); let l = el.lastChild; while (l && l.nodeName !== 'BR' && l.lastChild) l = l.lastChild; if (l?.nodeName === 'BR' && out.length) out.pop(); return norm(out); }
  function fillEl(el, rs) { el.replaceChildren(...rs.map(({ t, ...st }) => { const s = h('span', { 'data-st': JSON.stringify(st), style: `${st.c ? `color:${st.c};` : ''}${st.bg ? `background:${st.bg};` : ''}${st.s ? `font-size:${st.s}px;` : ''}${st.f ? `font-family:"${st.f}";` : ''}` }); t.split('\n').forEach((x, i) => { if (i) s.append(h('br')); if (x) s.append(x); }); return s; })); if (R.runsText(rs).endsWith('\n')) el.append(h('br')); }
  function caret(el) { const s = getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return null; const r = s.getRangeAt(0), len = (n, o) => { const q = document.createRange(); q.selectNodeContents(el); q.setEnd(n, o); const d = q.cloneContents(); let c = 0; const w = x => { for (const y of x.childNodes) y.nodeType === 3 ? c += y.data.length : y.nodeName === 'BR' ? c++ : w(y); }; w(d); return c; }; return [len(r.startContainer, r.startOffset), len(r.endContainer, r.endOffset)]; }
  function setCaret(el, a, b = a) { const r = document.createRange(), find = n => { let c = 0, res = null; const w = x => { for (const y of x.childNodes) { if (res) return; if (y.nodeType === 3) { if (c + y.data.length >= n) { res = [y, n - c]; return; } c += y.data.length; } else if (y.nodeName === 'BR') { if (c === n) { res = [x, [...x.childNodes].indexOf(y)]; return; } c++; } else w(y); } }; w(el); return res || [el, el.childNodes.length]; }; r.setStart(...find(a)); r.setEnd(...find(b)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function startEdit(o, e, fresh) {
    if (editor) endEdit(); const tag = '!t' + ++gid; if (fresh) apply({ [o.id]: o }, tag); o = objs.get(o.id); if (!o) return; sel = new Set([o.id]); font(o.font);
    const el = h('div', { class: 'bd-edit', contenteditable: 'true', spellcheck: 'false', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Treść' }); editor = { id: o.id, el, tag, kind: o.type, fresh, pend: null }; fillEl(el, o.type === 'text' ? o.runs : norm([{ t: o.text || '' }])); over.append(el);
    const upd = () => { const c = objs.get(o.id); if (!c) return; const rs = readEl(el); let n; if (o.type === 'text') { n = { ...c, runs: rs }; const m = R.measureText(n), dx = c.fixW ? 0 : c.align === 'center' ? (c.w - m.w) / 2 : c.align === 'right' ? c.w - m.w : 0; n = { ...n, ...reBox(c, { x: c.x + dx, y: c.y, ...m }), runs: rs }; } else n = { ...c, text: R.runsText(rs) }; apply({ [o.id]: n }, tag); };
    el.addEventListener('input', upd);
    el.addEventListener('beforeinput', ev => { const c = editor?.pend && caret(el); if (c && ev.inputType === 'insertText' && ev.data) { ev.preventDefault(); const rs = readEl(el), base = slice(rs, Math.max(0, c[0] - 1), c[0])[0] || {}; fillEl(el, norm([...slice(rs, 0, c[0]), { ...base, ...editor.pend, t: ev.data }, ...slice(rs, c[1], 1e9)])); editor.pend = null; setCaret(el, c[0] + ev.data.length); upd(); } });
    el.addEventListener('paste', ev => { ev.preventDefault(); ev.stopPropagation(); let rs = null; try { if (editor.kind === 'text') rs = JSON.parse(ev.clipboardData.getData('application/x-tablica-runs')); } catch { /* zwykły tekst */ } rs ||= [{ t: ev.clipboardData.getData('text/plain').replace(/\r/g, '') }]; const c = caret(el) || [0, 0], old = readEl(el); fillEl(el, norm([...slice(old, 0, c[0]), ...rs, ...slice(old, c[1], 1e9)])); setCaret(el, c[0] + R.runsText(rs).length); upd(); });
    for (const t of ['copy', 'cut']) el.addEventListener(t, ev => { const c = caret(el); ev.stopPropagation(); if (!c || c[0] === c[1]) return; ev.preventDefault(); const old = readEl(el), rs = slice(old, ...c); ev.clipboardData.setData('text/plain', R.runsText(rs)); ev.clipboardData.setData('application/x-tablica-runs', JSON.stringify(rs)); if (t === 'cut') { fillEl(el, norm([...slice(old, 0, c[0]), ...slice(old, c[1], 1e9)])); setCaret(el, c[0]); upd(); } });
    editor.upd = upd; placeEditor(); el.focus();
    const at = e && (document.caretPositionFromPoint?.(e.clientX, e.clientY) || document.caretRangeFromPoint?.(e.clientX, e.clientY)), n = at && (at.offsetNode || at.startContainer); if (n && el.contains(n)) getSelection().collapse(n, at.offset ?? at.startOffset); else setCaret(el, 1e9); bars(); draw();
  }
  function placeEditor() {
    if (!editor) return; const o = objs.get(editor.id); if (!o) return; const L = R.objLayout(o), c = G.center(o), [x, y] = toS(c), b = L.box, s = editor.el.style;
    s.transform = `translate(${x}px,${y}px) rotate(${o.rot || 0}rad) scale(${view.z}) translate(${b.x - c[0]}px,${b.y + L.oy - c[1]}px)`; s.width = (o.type === 'text' && !o.fixW ? Math.max(b.w + 2, 4) : b.w) + 'px'; s.whiteSpace = o.type === 'text' && !o.fixW ? 'pre' : 'pre-wrap'; s.font = R.fontCss(L.size, o.font); s.lineHeight = '1.35'; s.textAlign = o.align; s.color = R.isDark(meta().bg) && !o.fill && o.type !== 'sticky' && /^#0{6}$/.test(o.color) ? '#f2f2f2' : o.color; s.caretColor = '#2f80d0';
  }
  function endEdit() { const d = editor; if (!d) return; editor = null; d.el.remove(); const o = objs.get(d.id); if (o?.type === 'text' && !R.runsText(o.runs).trim()) { sel.delete(o.id); d.fresh ? revert(d.tag) : apply({ [o.id]: null }, d.tag); } if (tool !== 'pointer') sel.clear(); bars(); draw(); }
  // styl zaznaczonego fragmentu
  function rangeStyle(k, v) {
    if (!editor || editor.kind !== 'text') return false; const c = caret(editor.el), q = { color: 'c', size: 's', font: 'f', tbg: 'bg' }[k]; if (!c || !q && k !== 'reset') return false; const rs = readEl(editor.el), len = R.runsText(rs).length; if (!len) return false;
    if (c[0] === c[1]) { if (k === 'reset') return false; editor.pend = { ...editor.pend, [q]: v }; return true; }
    fillEl(editor.el, norm([...slice(rs, 0, c[0]), ...slice(rs, ...c).map(r => k === 'reset' ? { t: r.t } : { ...r, [q]: v ?? undefined }), ...slice(rs, c[1], 1e9)])); setCaret(editor.el, ...c); editor.upd(); return true;
  }

  // ---------- akcje ----------
  const del = () => { if (!sel.size) return; const ch = {}; sel.forEach(i => { ch[i] = null; }); sel.clear(); chain = preview = null; apply(ch); bars(); };
  function insert(os, dx, dy) { const map = {}, gm = {}; os.forEach(o => { map[o.id] = uid(); }); let z = topZ(); const ch = {}; for (const o of [...os].sort((a, b) => a.z - b.z)) { const n = { ...clone(o), id: map[o.id], x: o.x + dx, y: o.y + dy, z: z++ }; if (n.g) n.g = n.g.map(k => gm[k] ||= uid()); for (const k of ['from', 'to']) if (n[k]) n[k] = map[n[k].id] ? { ...n[k], id: map[n[k].id] } : null; ch[n.id] = n; } apply(ch); tool = 'pointer'; select(Object.keys(ch)); cursor(); }
  const dup = () => sel.size && insert(selObjs(), 20, 20);
  const group = () => { if (sel.size < 2) return; const k = uid(); edit(selObjs(), o => ({ ...o, g: [...(o.g || []), k] })); bars(); }, ungroup = () => { edit(selObjs().filter(o => o.g?.length), o => ({ ...o, g: o.g.slice(0, -1) })); bars(); };
  const order = front => { const os = selObjs().sort((a, b) => a.z - b.z), z = front ? topZ() : Math.min(0, ...list().map(o => o.z)) - os.length; apply(Object.fromEntries(os.map((o, i) => [o.id, { ...o, z: z + i }]))); };
  function align(k) {
    const units = [], seen = new Set(); for (const o of selObjs()) { if (seen.has(o.id)) continue; const m = groupOf(o).map(i => objs.get(i)); m.forEach(x => seen.add(x.id)); units.push({ m, b: G.union(m.map(G.aabb)) }); } const B = G.union(units.map(u => u.b)), ch = {}, put = (u, dx, dy) => u.m.forEach(o => { ch[o.id] = { ...o, x: o.x + dx, y: o.y + dy }; });
    if (k === 'disH' || k === 'disV') { const [a, w] = k === 'disH' ? ['x', 'w'] : ['y', 'h']; units.sort((p, q) => p.b[a] + p.b[w] / 2 - q.b[a] - q.b[w] / 2); const gap = (B[w] - units.reduce((s, u) => s + u.b[w], 0)) / (units.length - 1); let c = B[a]; for (const u of units) { const d = c - u.b[a]; put(u, a === 'x' ? d : 0, a === 'y' ? d : 0); c += u.b[w] + gap; } }
    else for (const u of units) { const b = u.b; put(u, { alL: B.x - b.x, alC: B.x + B.w / 2 - b.x - b.w / 2, alR: B.x + B.w - b.x - b.w }[k] || 0, { alT: B.y - b.y, alM: B.y + B.h / 2 - b.y - b.h / 2, alB: B.y + B.h - b.y - b.h }[k] || 0); } apply(ch);
  }
  const pack = () => { const os = selObjs().map(clone), as = {}; for (const o of os) if (o.asset) as[o.asset] = objs.get(o.asset); return { os, as }; };
  function unpack(c, at) { for (const k in c.as) if (!objs.has(k) && c.as[k]) write(k, c.as[k]); const b = G.union(c.os.map(G.aabb)); insert(c.os, at ? at[0] - b.x - b.w / 2 : 20, at ? at[1] - b.y - b.h / 2 : 20); }
  const onKeys = e => root.contains(document.activeElement) || document.activeElement === document.body;
  const on = (t, ev, f, o) => { t.addEventListener(ev, f, o); offs.push(() => t.removeEventListener(ev, f, o)); }, offs = [];
  for (const t of ['copy', 'cut']) on(document, t, e => { if (editor || !sel.size || !onKeys() || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; e.preventDefault(); clip = pack(); clip.n = 0; e.clipboardData.setData('application/x-tablica', JSON.stringify(clip)); e.clipboardData.setData('text/plain', selObjs().map(o => o.text || R.runsText(o.runs)).filter(Boolean).join('\n')); if (t === 'cut') del(); });
  function pasteData(dt, at) {
    const f = [...(dt.files || [])].filter(x => x.type.startsWith('image/')); if (f.length) return addFiles(f, at, true); let c = null; try { c = JSON.parse(dt.getData('application/x-tablica')); } catch { /* inna zawartość */ }
    if (c?.os?.length) { const b = G.union(c.os.map(G.aabb)); return unpack(c, at || (G.overlap(b, visible()) ? [b.x + b.w / 2 + 20, b.y + b.h / 2 + 20] : mid())); } const t = dt.getData('text/plain'); if (t) pasteText(t, at);
  }
  const mid = () => [view.x + W / 2 / view.z, view.y + (H + barH()) / 2 / view.z];
  function pasteText(t, at = mid()) { if (embed(t) && /^https?:\S+$/.test(t.trim())) return addVideo(t.trim(), at); const n = make('text', { runs: [{ t: t.replace(/\r/g, '') }] }); Object.assign(n, R.measureText(n)); if (n.w > 600) { n.fixW = true; n.w = 600; Object.assign(n, R.measureText(n)); } apply({ [n.id]: { ...n, x: at[0] - n.w / 2, y: at[1] - n.h / 2 } }); tool = 'pointer'; select([n.id]); }
  on(document, 'paste', e => { if (editor || !onKeys() || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; e.preventDefault(); pasteData(e.clipboardData); });
  async function menuPaste(at) { if (clip) return unpack(clone(clip), at); try { const t = await navigator.clipboard.readText(); if (t) pasteText(t, at); } catch { toast(`Przeglądarka blokuje schowek – użyj ${MOD}+V`); } }
  async function addFiles(fs, at = mid(), place) {
    for (const f of fs) {
      if (!f.type.startsWith('image/')) { toast(`Nieobsługiwany typ pliku: ${f.name}`); continue; }
      try {
        const src0 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }), im = new Image(); im.src = src0; await im.decode(); let src = src0; const w = im.naturalWidth || 300, hh = im.naturalHeight || 300, k = Math.min(1, 2400 / Math.max(w, hh));
        if (k < 1 || /svg/.test(f.type)) { const c = h('canvas', { width: Math.round(w * k), height: Math.round(hh * k) }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); src = c.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .9); }
        for (let q = 1; src.length > 25e6 && q > .1; q *= .8) { const c = h('canvas', { width: Math.round(w * k * q), height: Math.round(hh * k * q) }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); src = c.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp', .88); } // serwer przyjmuje do 40 MB
        const a = { id: '@a' + uid(), type: 'asset', name: f.name, src, w: w * k, h: hh * k }; write(a.id, a); flushSoon(); if (place) { placeImage(a, at); at = [at[0] + 30, at[1] + 30]; }
      } catch { toast(`Nie udało się wczytać: ${f.name}`); }
    }
    if (!files.hidden) filesPanel();
  }
  function placeImage(a, at = mid()) { const k = Math.min(1, W * .5 / view.z / a.w, H * .6 / view.z / a.h), o = { id: uid(), type: 'image', asset: a.id, z: topZ(), rot: 0, by: me.name, w: a.w * k, h: a.h * k }; o.x = at[0] - o.w / 2; o.y = at[1] - o.h / 2; apply({ [o.id]: o }); tool = 'pointer'; cursor(); select([o.id]); }
  function addVideo(u, at = mid()) { const o = { id: uid(), type: 'video', src: u, z: topZ(), rot: 0, by: me.name, x: at[0] - 240, y: at[1] - 135, w: 480, h: 270 }; apply({ [o.id]: o }); tool = 'pointer'; cursor(); select([o.id]); }
  on(root, 'dragover', e => e.preventDefault()); on(root, 'drop', e => { e.preventDefault(); const at = toW(e), a = e.dataTransfer.getData('x-asset'), s = e.dataTransfer.getData('x-snip'); if (a && objs.has(a)) placeImage(objs.get(a), at); else if (s) snips().then(l => { const q = l.find(x => x.id === s); if (q) unpack(clone(q), at); }); else if (e.dataTransfer.files.length) addFiles([...e.dataTransfer.files], at, true); });

  // ---------- klawiatura ----------
  on(window, 'keydown', e => {
    if (!onKeys()) return; const a = document.activeElement, k = e.key.toLowerCase(), code = e.code;
    if (e.key === 'F1') { e.preventDefault(); return modals.querySelector('.keys') ? closeModal() : keysDlg(); }
    if (modals.children.length) { if (e.key === 'Escape') closeModal(); return; }
    if (editor) { if (e.key === 'Escape') { e.preventDefault(); if (!pop.hidden) closePop(); else { const i = editor.id; endEdit(); if (tool === 'pointer' && objs.has(i)) select([i]); } } return; }
    if (/INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'range') return;
    if (e.altKey && code === 'KeyS') { e.preventDefault(); pref.snap = !pref.snap; savePref(); bars(); return toast(pref.snap ? 'Przyciąganie włączone' : 'Przyciąganie wyłączone'); }
    if (mod(e)) {
      const f = { z: () => step(!e.shiftKey), y: () => step(false), a: () => { if (tool !== 'pointer') setTool('pointer'); select(list().filter(o => !o.locked).map(o => o.id)); }, g: group, u: ungroup, d: dup, '+': () => zoomAt(view.z * 1.2), '=': () => zoomAt(view.z * 1.2), '-': () => zoomAt(view.z / 1.2), 0: () => zoomAt(1) }[k]; if (f) { e.preventDefault(); return f(); } if (!k.startsWith('arrow')) return;
    }
    if (e.key === 'Escape') { if (!pop.hidden) return closePop(); if (g) return cancel(); if (customArea !== null) return endArea(); if (cropId) { cropId = null; bars(); return draw(); } if (laser) { laser = false; cursor(); return bars(); } if (chain) { finishChain(); sel.clear(); bars(); return draw(); } return select([]); }
    if (k === 'enter' && cropId) { cropId = null; bars(); return draw(); } if (k === 'delete' || k === 'backspace') { e.preventDefault(); return del(); }
    if (k.startsWith('arrow') && sel.size) { e.preventDefault(); const n = e.shiftKey ? mod(e) ? 100 : 10 : 1, d = { arrowup: [0, -n], arrowdown: [0, n], arrowleft: [-n, 0], arrowright: [n, 0] }[k]; return edit(selObjs(), o => ({ ...o, x: o.x + d[0], y: o.y + d[1] }), 'nudge'); }
    if (k === 'pageup' || k === 'pagedown') { e.preventDefault(); const d = k === 'pageup' ? -1 : 1; return meta().pages ? goPage(curPage() + d) : pan(0, d * H * .8); }
    if (k === ' ' && a.tagName !== 'BUTTON') { e.preventDefault(); space = true; return cursor(); } if (e.altKey || e.repeat || mod(e)) return;
    if (/^[0-9]$/.test(k)) { const i = +k ? k - 1 : 9, ls2 = presetList(); return ls2[i] && usePreset(ls2[i]); }
    if (k === 'd') { laser = !laser; cursor(); bars(); return toast(laser ? 'Wskaźnik laserowy włączony' : 'Wskaźnik laserowy wyłączony'); } if (k === 's') return pickTool(); if (k === 'i') return toggleFiles(); if (k === 'r' || k === 'c') { D.shape.kind = k === 'r' ? 'rect' : 'ellipse'; return setTool('shape'); }
    const t = { q: 'pointer', p: 'pointer', w: 'hand', m: 'hand', e: 'eraser', f: 'pen', l: 'line', a: 'arc', k: 'polyline', b: 'curve', j: 'connector', n: 'sticky', t: 'text', o: 'shape' }[k]; if (t) { e.preventDefault(); setTool(t); }
  });
  on(window, 'keyup', e => { if (e.key === ' ') { space = false; cursor(); } }); on(window, 'resize', () => { closePop(); draw(); }); const ro = new ResizeObserver(draw); ro.observe(root); offs.push(() => ro.disconnect()); const rt = new ResizeObserver(() => root.style.setProperty('--top', top.offsetHeight + 'px')); rt.observe(top); offs.push(() => rt.disconnect());
  const pickTool = () => { pickBack = { tool, sel: new Set(sel) }; const s = sel; tool = 'pick'; sel = s; cursor(); bars(); };

  // ---------- elementy interfejsu ----------
  const btn = (icon, t, key, act, fn, x = {}) => h('button', { class: 'b' + (act ? ' on' : '') + (x.class ? ' ' + x.class : ''), 'aria-label': t, 'aria-pressed': act ? 'true' : undefined, 'data-tip': t, 'data-key': key, disabled: x.disabled, svg: x.html || svg(icon), onclick: e => fn(e.currentTarget), ...(x.p || {}) });
  const grp = (label, ...k) => h('div', { class: 'g' }, !!label && h('span', { class: 'gl' }, label), h('div', { class: 'gb' }, k));
  root.addEventListener('pointerdown', e => { if (e.target.closest('.bd-top,.bd-float,.bd-pop,.bd-nav') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { if (editor) e.preventDefault(); } if (!pop.hidden && !e.target.closest('.bd-pop') && !e.target.closest('[data-pop]')) closePop(); });
  root.addEventListener('pointerover', e => { const b = e.target.closest?.('[data-tip]'); if (!b || e.pointerType === 'touch') { tip.hidden = true; return; } tip.replaceChildren(b.dataset.tip, ...(b.dataset.key ? [h('kbd', {}, b.dataset.key)] : [])); tip.hidden = false; const r = b.getBoundingClientRect(), q = root.getBoundingClientRect(); const y = r.bottom - q.top + 6; tip.style.left = clamp(r.left - q.left + r.width / 2 - tip.offsetWidth / 2, 4, q.width - tip.offsetWidth - 4) + 'px'; tip.style.top = (y + 34 > q.height ? r.top - q.top - 36 : y) + 'px'; });
  let popKey = null;
  function closePop() { if (pop.hidden) return; pop.hidden = true; popKey = null; pop.replaceChildren(); root.querySelectorAll('[data-pop]').forEach(b => b.removeAttribute('data-pop')); }
  function openPop(a, key, content, cls = '') {
    if (popKey === key) return closePop(); closePop(); tip.hidden = true; popKey = key; pop.className = 'bd-pop ' + cls; pop.replaceChildren(content); pop.hidden = false; const q = root.getBoundingClientRect(), r = a.getBoundingClientRect ? a.getBoundingClientRect() : a; a.setAttribute?.('data-pop', '');
    const y = r.bottom - q.top + 5, up = y + pop.offsetHeight > q.height - 6; pop.style.left = clamp(r.left - q.left, 4, Math.max(4, q.width - pop.offsetWidth - 4)) + 'px'; pop.style.top = Math.max(4, up ? (r.top - q.top - pop.offsetHeight - 5 > 4 ? r.top - q.top - pop.offsetHeight - 5 : q.height - pop.offsetHeight - 6) : y) + 'px';
  }
  const menu = items => h('div', { class: 'menu', role: 'menu' }, items.map(i => i ? h('button', { role: 'menuitem', disabled: i.off, class: i.on ? 'on' : '', onclick: () => { closePop(); i.fn(); } }, h('i', { svg: svg(i.icon, 19) }), i.t) : h('hr')));
  function closeModal() { modals.replaceChildren(); root.focus({ preventScroll: true }); }
  function modal(title, body, cls = '') { closePop(); modals.replaceChildren(h('div', { class: 'shade', onpointerdown: e => { if (e.target === e.currentTarget) closeModal(); } }, h('div', { class: 'dlg ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('button', { class: 'dx', 'aria-label': 'Zamknij', svg: svg('x', 20), onclick: closeModal }), h('h2', {}, title), body))); modals.querySelector('input:not([type=range]),.dlg .pri')?.focus(); }
  const ask = (t, msg, yes, fn) => modal(t, h('div', {}, h('p', {}, msg), h('div', { class: 'acts' }, h('button', { class: 'pri', onclick: () => { closeModal(); fn(); } }, yes), h('button', { onclick: closeModal }, 'Anuluj'))), 'sm');
  const linkPop = (e, u) => openPop({ getBoundingClientRect: () => ({ left: e.clientX, top: e.clientY, bottom: e.clientY + 8, width: 0 }) }, 'link', h('div', { class: 'lk' }, h('span', {}, u), h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', onclick: () => setTimeout(closePop) }, 'Otwórz link w nowej karcie')));

  // ---------- styl ----------
  const saveDefs = () => lset('tablica.defs', D), targets = () => selObjs().filter(o => PROPS[o.type] !== undefined);
  const hasProp = (o, k) => (PROPS[o.type] + (o.type === 'shape' && (o.text || editor?.id === o.id) ? ' color align size font' : '') + (o.type === 'text' ? ' tbg' : '')).split(' ').includes(k);
  const val = k => { const t = targets(); if (editor?.kind === 'text' && ['color', 'size', 'font', 'tbg'].includes(k)) { const c = caret(editor.el), r = c && slice(readEl(editor.el), Math.max(0, c[0] === c[1] ? c[0] - 1 : c[0]), Math.max(1, c[1]))[0], q = { color: 'c', size: 's', font: 'f', tbg: 'bg' }[k]; if (editor.pend && q in editor.pend) return editor.pend[q]; if (r && r[q] !== undefined) return r[q]; } if (t.length) return t.find(o => hasProp(o, k))?.[k]; return D[tool]?.[k]; };
  function setP(k, v) {
    if (k === 'font') font(v); if (rangeStyle(k, v)) { bars(); return; } const t = targets().filter(o => hasProp(o, k));
    if (t.length) edit(t, o => { let n = { ...o, [k]: v }; if (k === 'radii') { const [c, s] = G.localPts(o); n = G.arcFit(n, c, s, o.sweep); } if (k === 'stroke' && v && !o.width) n.width = 1; if (k === 'kind') { const d = G.SHAPES[v]; delete n.pts; if (d.pts) n.pts = clone(d.pts); } if (o.type === 'text' && ['size', 'font'].includes(k)) { n = { ...n, runs: o.runs.map(r => { const q = { ...r }; delete q[k === 'size' ? 's' : 'f']; return q; }) }; n = { ...reBox(n, { x: n.x, y: n.y, ...R.measureText(n) }) }; } return n; }, 'st-' + k);
    const ty = t[0]?.type || tool; if (D[ty] && k in D[ty] && !(t.length > 1)) { D[ty][k] = v; saveDefs(); } bars();
  }
  const presetKind = () => { const t = targets(), ty = t[0]?.type || tool; return ['shape', 'text'].includes(ty) ? 'style' : ['pen', 'line', 'arc', 'polyline', 'curve', 'connector'].includes(ty) ? 'pen' : ty === 'sticky' ? 'note' : null; };
  const presetList = () => { const k = presetKind(); return k === 'style' ? styles : k === 'note' ? NOTES.map(fill => ({ fill })) : pens; };
  function usePreset(s) { if (!presetKind()) setTool('pen'); const t = targets(); if (t.length) edit(t, o => { const n = { ...o }; for (const k in s) if (hasProp(o, k) || k === 'width' && o.type === 'text') n[k] = s[k]; return n; }); else for (const ty of presetKind() === 'pen' ? ['pen', 'line', 'arc', 'polyline', 'curve', 'connector'] : [tool]) for (const k in s) if (k in D[ty]) D[ty][k] = s[k]; saveDefs(); bars(); }
  const swatch = c => `<span class="chk cs"><i style="background:${c || 'transparent'}">${c ? '' : svg('none', 18)}</i></span>`;
  const colorBtn = (k, icon, t) => btn(null, t, '', 0, a => openPop(a, 'c-' + k, colorPicker(val(k), c => setP(k, c), closePop), 'pad0'), {
    class: 'col', html: (icon ? svg(icon, 20) : '') + (k === 'stroke' && !icon ? `<span class="chk cs big">${penIcon({ stroke: val('stroke'), width: val('width') || 1 })}</span>` : swatch(val(k))),
    p: { onpointerdown: e => { const b = e.currentTarget, id = 'c-' + k; if (popKey === id) return; b.releasePointerCapture?.(e.pointerId); const mv = ev => { if (ev.buttons && !b.contains(document.elementFromPoint(ev.clientX, ev.clientY)) && popKey !== id) openPop(b, id, colorPicker(val(k), c => setP(k, c), closePop), 'pad0'); }, fin = ev => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', fin); const s = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.sw[data-color]'); if (s && popKey === id) { setP(k, s.dataset.color === 'none' ? null : s.dataset.color); closePop(); } }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', fin); } },
  });
  const opts = (k, arr, html, cls) => h('div', { class: 'opts ' + (cls || '') }, arr.map(v => h('button', { class: v === val(k) ? 'on' : '', 'aria-label': String(v), svg: html(v), onclick: () => { setP(k, v); closePop(); } })));
  const widthPop = () => { const r = h('input', { type: 'range', min: '0', max: '100', class: 'vert', 'aria-label': 'Grubość', value: String(Math.log((val('width') || 1)) / Math.log(50) * 100) }); r.oninput = () => setP('width', Math.max(1, Math.round(50 ** (r.value / 100)))); return h('div', { class: 'wp' }, opts('width', WIDTHS, w => `<b>${w}</b><i style="height:${Math.min(32, w)}px;border-radius:${w / 2}px"></i>`, 'w'), r); };
  const sizePop = () => { const r = h('input', { type: 'number', min: '4', max: '400', value: String(Math.round(val('size'))), 'aria-label': 'Rozmiar' }); r.onchange = () => setP('size', clamp(+r.value || 16, 4, 400)); return h('div', {}, r, opts('size', SIZES, s => `<b>${s} px</b>`, 's')); };
  function fontPop() { let cat = 'Wszystko', fav = ls('tablica.ffav', []); const l = h('div', { class: 'fl' }), tabs = h('div', { class: 'tabs' }), render = () => { tabs.replaceChildren(...[...Object.keys(FONTS), 'Ulubione'].map(c => h('button', { class: c === cat ? 'on' : '', onclick: () => { cat = c; render(); } }, c))); l.replaceChildren(...(FONTS[cat] || fav).map(f => h('div', { class: 'fr' + (f === val('font') ? ' on' : '') }, h('button', { style: `font-family:"${f}"`, onclick: () => { setP('font', f); closePop(); } }, f), h('button', { class: 'fv' + (fav.includes(f) ? ' on' : ''), 'aria-label': 'Ulubiona', svg: svg('star', 16), onclick: () => { fav = fav.includes(f) ? fav.filter(x => x !== f) : [...fav, f]; lset('tablica.ffav', fav); render(); } })))); const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { font(x.target.textContent); io.unobserve(x.target); } }), { root: l }); l.querySelectorAll('.fr button:first-child').forEach(b => io.observe(b)); }; render(); return h('div', {}, tabs, l); }
  const shapePop = fn => h('div', { class: 'shp' }, G.CATS.map((c, i) => h('section', {}, h('h4', {}, c), h('div', {}, Object.entries(G.SHAPES).filter(([, d]) => d.cat === i).map(([k, d]) => h('button', { class: (val('kind') || D.shape.kind) === k ? 'on' : '', 'aria-label': d.name, title: d.name, svg: shapeSvg(k, 34), onclick: () => { closePop(); fn(k); } }))))));
  const shapeSvg = (k, s = 22) => { const d = G.SHAPES[k], sq = ['semicircle'].includes(k) ? .5 : 1, w = 30, hh = 30 * sq, L = G.polys({ type: 'shape', kind: k, x: 1, y: 1 + (30 - hh) / 2, w, h: hh, pts: d.pts }); return `<svg width="${s}" height="${s}" viewBox="0 0 32 32">${L.filter(l => !l.nostroke).map(l => `<path d="M${l.p.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}${l.close ? 'Z' : ''}" fill="none" stroke="currentColor" stroke-width="${l.hidden ? 1 : 1.7}" ${l.hidden ? 'stroke-dasharray="1.500 2"' : ''} stroke-linejoin="round"/>`).join('')}</svg>`; };
  function styleGroups() {
    const t = targets(), ty = t.length ? [...new Set(t.map(o => o.type))] : D[tool] ? [tool] : [], has = k => t.length ? t.some(o => hasProp(o, k)) : ty.length && PROPS[ty[0]].split(' ').includes(k), out = [], o = one(), bare = !t.length && presetKind() === 'pen';
    if (has('stroke')) out.push(grp('Linia', colorBtn('stroke', bare ? null : 'stroke', 'Kolor obrysu'), (has('width') || val('stroke') && has('stroke')) && (has('width') || val('stroke')) && btn(0, 'Grubość linii', '', 0, a => openPop(a, 'w', widthStroke()), { class: 'tx', html: `${+val('width') || 1} px` }),
      has('c0') && btn(0, 'Początek linii', '', 0, a => openPop(a, 'c0', opts('c0', CAPS, c => capSvg(c, 1), 'v')), { class: 'cap', html: capSvg(val('c0'), 1) }), has('dash') && btn(0, 'Styl linii', '', 0, a => openPop(a, 'd', opts('dash', DASHES, d => dashSvg(d), 'v')), { class: 'tx', html: dashSvg(val('dash')) }), has('c1') && btn(0, 'Koniec linii', '', 0, a => openPop(a, 'c1', opts('c1', CAPS, c => capSvg(c), 'v')), { class: 'cap', html: capSvg(val('c1')) }), has('radii') && btn('radii', 'Linie promieni', '', val('radii'), () => setP('radii', !val('radii')))));
    if (has('fill')) out.push(grp('Wypełnienie', colorBtn('fill', 'bucket', 'Kolor wypełnienia')));
    if (t.length && has('kind')) out.push(grp('Kształt', btn(0, 'Zmień kształt', '', 0, a => openPop(a, 'k', shapePop(k => setP('kind', k))), { html: shapeSvg(val('kind')) + svg('down', 14), class: 'col' })));
    const tg = []; if (has('color')) tg.push(colorBtn('color', 'tcolor', 'Kolor tekstu')); if (editor?.kind === 'text') tg.push(colorBtn('tbg', 'edit', 'Tło tekstu')); if (has('align')) tg.push(btn(val('align') || 'left', 'Wyrównanie', '', 0, a => openPop(a, 'al', opts('align', ['left', 'center', 'right'], v => svg(v) + { left: 'Lewo', center: 'Środek', right: 'Prawo' }[v], 'v t')))); if (has('size')) tg.push(btn(0, 'Rozmiar tekstu', '', 0, a => openPop(a, 'sz', sizePop()), { class: 'tx', html: `${Math.round(val('size'))} px` })); if (has('font')) tg.push(btn(0, 'Czcionka', '', 0, a => openPop(a, 'f', fontPop()), { class: 'tx fo', html: `<span></span>`, p: {} }));
    if (has('font')) { const s = tg[tg.length - 1].firstChild; s.textContent = val('font'); s.style.fontFamily = `"${val('font')}"`; } if (o?.type === 'text' && o.runs.some(r => r.c || r.bg || r.s || r.f)) tg.push(btn('reset', 'Resetuj styl tekstu', '', 0, () => { if (!rangeStyle('reset')) { const n = { ...o, runs: norm(o.runs.map(r => ({ t: r.t }))) }; apply({ [o.id]: { ...n, ...R.measureText(n) } }); if (editor) fillEl(editor.el, n.runs); } bars(); }));
    if (o && ['shape', 'sticky', 'text'].includes(o.type) && !editor) tg.push(btn(0, 'Edytuj tekst', '', 0, () => startEdit(o), { class: 'tx', html: svg('write', 20) + ' Napisz' })); if (tg.length) out.push(grp('Tekst', tg));
    if (o?.type === 'image') out.push(grp('Obraz', btn(0, 'Przytnij obraz', '', cropId, () => { cropId = cropId ? null : o.id; bars(); draw(); }, { class: 'tx', html: svg('crop', 20) + ' Przytnij obraz' }))); if (o?.type === 'video') out.push(grp('Wideo', btn(0, 'Edytuj link', '', 0, () => videoDlg(o), { class: 'tx', html: svg('edit', 20) + ' Edytuj link' }), btn(0, 'Otwórz w nowej karcie', '', 0, () => { if (/^https?:/.test(o.src)) window.open(o.src, '_blank', 'noopener'); }, { class: 'tx', html: svg('open', 20) + ' Otwórz w ' + (embed(o.src)?.name || '') })));
    return out;
  }
  const widthStroke = widthPop;
  let barSig = '';
  function bars() {
    const m = meta(), t = targets(), fly = pref.float && t.length && !chain, pk = tool === 'pick' ? null : presetKind();
    const presets = pk === 'note' ? grp('Kolor karteczki', NOTES.map(c => h('button', { class: 'nt' + (val('fill') === c ? ' on' : ''), style: `background:${c}`, 'aria-label': 'Kolor notatki', onclick: () => usePreset({ fill: c }) }))) : pk ? grp(pk === 'pen' ? 'Moje pisaki' : 'Moje style', (pk === 'pen' ? pens : styles).map((s, i) => h('button', { class: 'ps chk', 'aria-label': `Styl ${i + 1}`, 'data-tip': `Styl ${i + 1}`, 'data-key': String((i + 1) % 10), svg: pk === 'pen' ? penIcon(s) : `<i style="background:${s.fill || 'transparent'};border:2px solid ${s.stroke || 'transparent'}"></i>`, onclick: () => usePreset(s) })), btn('dots', 'Konfiguruj ustawienia wstępne', '', 0, () => presetDlg(pk), { class: 'nar' })) : null;
    const tb = TOOLS.map(x => { if (!x) return h('span', { class: 'sep' }); const [k, n, key] = x, fn = k === 'image' ? toggleFiles : k === 'video' ? () => videoDlg() : () => setTool(k), b = btn(k, n, key, k === 'image' ? !files.hidden : tool === k && !laser, fn, k === 'shape' ? { html: shapeSvg(D.shape.kind, 23) } : {}); return k === 'shape' ? [b, btn('down', 'Wybierz kształt', '', 0, a => openPop(a, 'shape', shapePop(q => { D.shape.kind = q; saveDefs(); setTool('shape'); })), { class: 'nar' })] : b; }).flat();
    const title = h('input', { class: 'ti', value: m.title, placeholder: 'Nazwij tablicę', 'aria-label': 'Nazwa tablicy', maxlength: '120', onchange: e => apply({ '@meta': { ...meta(), title: e.target.value.trim() } }), onkeydown: e => { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); } });
    const focusTitle = document.activeElement?.classList.contains('ti') && top.contains(document.activeElement); if (focusTitle) return;
    const r1 = h('div', { class: 'r' }, opt.home ? h('a', { class: 'logo', href: opt.home, 'data-tip': 'Wróć do listy tablic' }, opt.brand || 'Moje tablice') : h('span', { class: 'logo' }, opt.brand || 'Tablica'), grp(0, btn('undo', 'Cofnij', MOD + ' Z', 0, () => step(true), { disabled: !hpos }), btn('redo', 'Ponów', MOD + ' Y', 0, () => step(false), { disabled: hpos >= hist.length }), btn('snap', pref.snap ? 'Wyłącz przyciąganie' : 'Włącz przyciąganie', MAC ? '⌥ S' : 'Alt S', pref.snap, () => { pref.snap = !pref.snap; savePref(); bars(); }), btn('float', pref.float ? 'Wyłącz pływający pasek narzędzi' : 'Włącz pływający pasek narzędzi', '', pref.float, () => { pref.float = !pref.float; savePref(); bars(); draw(); }), btn('laser', 'Wskaźnik laserowy', 'D', laser, () => { laser = !laser; cursor(); bars(); })),
      h('div', { class: 'g grow' }, h('div', { class: 'gb' }, btn('menu', 'Menu tablicy', '', 0, a => openPop(a, 'menu', menu([{ icon: 'pdf', t: 'Pobierz PDF', fn: () => exportAll('pdf') }, { icon: 'image', t: 'Pobierz obraz', fn: () => exportAll('png') }, { icon: 'crop', t: 'Eksportuj zaznaczenie', fn: () => exportDlg() }, null, { icon: 'clear', t: 'Wyczyść tablicę', fn: () => ask('Wyczyść tablicę', 'Usunąć wszystkie obiekty z tablicy? Możesz to potem cofnąć.', 'Wyczyść', () => { const ch = Object.fromEntries(list().map(o => [o.id, null])); sel.clear(); if (Object.keys(ch).length) apply(ch); bars(); }) }]))), title)),
      grp(0, btn(0, 'Uczestnicy', '', sideKind === 'people', () => toggleSide('people'), { class: 'tx', html: svg('people') + (peers.size + 1) }), btn(0, 'Czat', '', sideKind === 'chat', () => toggleSide('chat'), { html: svg('chat') + (unread ? '<em></em>' : '') }), btn('share', 'Udostępnij', '', 0, shareDlg), btn('gear', 'Ustawienia tablicy', '', 0, bgDlg)),
      grp(0, btn('keys', 'Skróty klawiszowe', 'F1', 0, keysDlg), btn(0, 'Twoja nazwa', '', 0, nameDlg, { class: 'av', html: '<b></b>' })));
    const av = r1.querySelector('.av b'); av.textContent = me.name.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase(); av.style.background = me.color;
    const r2 = h('div', { class: 'r r2' }, grp(0, tb), (D[tool] || t.length || tool === 'pick') && grp(0, btn('pick', 'Wybór stylu', 'S', tool === 'pick', pickTool)), presets, ...(fly || tool === 'pick' ? [] : styleGroups()));
    top.replaceChildren(r1, r2);
    if (fly && tool !== 'pick') fl.replaceChildren(...styleGroups(), grp(0, btn('dots', 'Więcej', '', 0, a => { const r = a.getBoundingClientRect(); contextMenu({ clientX: r.left, clientY: r.bottom }, null); }, { class: 'nar' })), h('button', { class: 'fx', 'aria-label': 'Zamknij pływający pasek', svg: svg('x', 12), onclick: () => { pref.float = false; savePref(); bars(); } })); else fl.replaceChildren();
    if (!pop.hidden && popKey && popKey !== 'ctx') { /* okno zostaje otwarte przy zmianie wartości */ } barSig = ''; placeFloat();
  }
  function placeFloat() {
    const showIt = fl.children.length && sel.size && !g && !chain && selObjs().length; fl.style.visibility = showIt ? 'visible' : 'hidden'; if (!showIt) return; const b = G.union(selObjs().map(G.aabb)), [x, y] = toS([b.x + b.w / 2, b.y]), yb = toS([0, b.y + b.h])[1], w = fl.offsetWidth, hh = fl.offsetHeight, t = barH() + 6; let ty = y - hh - 44; if (ty < t) ty = yb + 24; if (ty + hh > H - 8) ty = Math.max(t, Math.min(H - hh - 60, y + 10)); fl.style.transform = `translate(${Math.round(clamp(x - w / 2, 6, Math.max(6, W - w - 6)))}px,${Math.round(ty)}px)`;
  }
  function contextMenu(e, p) {
    if (p) { const o = pickAt(p, true); if (o && !sel.has(o.id)) { if (tool !== 'pointer') setTool('pointer'); select(groupOf(o)); } else if (!o) select([]); } const os = selObjs(), n = os.length, off = !n, units = new Set(os.map(o => o.g?.[o.g.length - 1] || o.id)).size, lk = n && os.every(o => o.locked);
    openPop({ getBoundingClientRect: () => ({ left: e.clientX, top: e.clientY, bottom: e.clientY, width: 0 }) }, 'ctx', menu([{ icon: 'dup', t: 'Duplikuj', off, fn: dup }, { icon: 'lock', t: lk ? 'Odblokuj' : 'Zablokuj do tła', off, fn: () => { edit(selObjs(), o => ({ ...o, locked: !lk })); if (!lk) select([]); } }, null, { icon: 'cut', t: 'Wytnij', off, fn: () => { document.execCommand('cut') || (clip = pack(), del()); } }, { icon: 'dup', t: 'Kopiuj', off, fn: () => { document.execCommand('copy') || (clip = pack()); } }, { icon: 'paste', t: 'Wklej', fn: () => menuPaste(p || undefined) }, null, { icon: 'group', t: 'Grupuj', off: units < 2, fn: group }, { icon: 'ungroup', t: 'Rozgrupuj', off: !os.some(o => o.g?.length), fn: ungroup }, null, { icon: 'front', t: 'Przenieś na wierzch', off, fn: () => order(true) }, { icon: 'back', t: 'Przenieś na spód', off, fn: () => order(false) }, null,
      ...(units > 1 ? [['disH', 'Rozłóż poziomo'], ['alL', 'Wyrównaj do lewej'], ['alC', 'Wyrównaj do środka'], ['alR', 'Wyrównaj do prawej'], ['disV', 'Rozłóż pionowo'], ['alT', 'Wyrównaj do góry'], ['alM', 'Środek poziomy'], ['alB', 'Wyrównaj do dołu']].map(([k, t]) => ({ icon: k, t, fn: () => align(k) })).concat(null) : []), { icon: 'snip', t: 'Zapisz jako fragment', off, fn: snipDlg }, { icon: 'crop', t: 'Eksportuj zaznaczenie', off, fn: () => exportDlg() }, { icon: 'x', t: 'Usuń', off, fn: del }]), 'ctx');
  }

  // ---------- okna ----------
  const keysDlg = () => modal('Skróty klawiszowe', h('div', { class: 'kl' }, Object.entries(KEYS).map(([t, l]) => h('section', {}, h('h3', {}, t), h('dl', {}, l.map(([k, d]) => h('div', {}, h('dt', {}, h('kbd', {}, k)), h('dd', {}, d))))))), 'keys');
  const nameDlg = () => { const i = h('input', { value: me.name, maxlength: '40', 'aria-label': 'Nazwa' }), err = h('p', { role: 'alert', style: 'color:#b01d36;margin:8px 0 0' }), ok = async () => { const v = i.value.trim(); if (opt.saveName) { try { me.name = await opt.saveName(v); } catch (e) { err.textContent = e.message; return; } } else { me.name = v || 'Gość'; lset('tablica.name', me.name); } closeModal(); pres({}); bars(); refreshSide(); }; i.onkeydown = e => e.key === 'Enter' && ok(); modal('Twoja nazwa', h('div', {}, i, err, h('div', { class: 'acts' }, h('button', { class: 'pri', onclick: ok }, 'Zapisz'))), 'sm'); };
  const shareDlg = () => { const u = opt.shareUrl || location.href, i = h('input', { value: u, readOnly: true, 'aria-label': 'Link' }); modal('Udostępnij tablicę', h('div', {}, i, h('p', {}, mode === 'server' ? 'Wyślij ten link uczniowi. Każda osoba z linkiem może oglądać i edytować tablicę na żywo.' : 'Tablica działa lokalnie w tej przeglądarce. Uruchom serwer, aby pracować wspólnie.'), h('div', { class: 'acts' }, h('button', { class: 'pri', onclick: async () => { try { await navigator.clipboard.writeText(u); toast('Skopiowano link'); } catch { i.select(); toast(`Naciśnij ${MOD}+C, aby skopiować`); } } }, 'Kopiuj link'))), 'sm'); };
  function videoDlg(o) { const i = h('input', { value: o?.src || '', placeholder: 'https://www.youtube.com/watch?v=...', 'aria-label': 'Link do wideo' }), er = h('p', { class: 'er' }), ok = () => { const u = i.value.trim(); if (!/^https:\/\//.test(u) || !embed(u)) { er.textContent = 'To nie wygląda na link https:// do YouTube, Vimeo ani Loom.'; return; } closeModal(); o ? apply({ [o.id]: { ...objs.get(o.id), src: u } }) : addVideo(u); bars(); }; i.onkeydown = e => e.key === 'Enter' && ok(); modal(o ? 'Edytuj link' : 'Wstaw wideo', h('div', {}, h('label', {}, 'Link do wideo'), i, h('p', {}, 'Wklej link z YouTube, Vimeo lub Loom. Dwuklik na wideo włącza jego sterowanie.'), er, h('div', { class: 'acts' }, h('button', { class: 'pri', onclick: ok }, o ? 'Zapisz' : 'Wstaw wideo'), h('button', { onclick: closeModal }, 'Anuluj'))), 'sm'); }
  function presetDlg(kind) {
    let i = 0; const key = kind === 'pen' ? 'tablica.pens' : 'tablica.styles', L = () => kind === 'pen' ? pens : styles, set = l => { kind === 'pen' ? pens = l : styles = l; lset(key, l); render(); bars(); }, box = h('div', { class: 'pd' }), ic = s => kind === 'pen' ? penIcon(s) : `<i style="background:${s.fill || 'transparent'};border:2px solid ${s.stroke || 'transparent'}"></i>`;
    const C = ['#000000', '#d23c25', '#ea9138', '#f9d548', '#79bd4a', '#55abc4', '#3f66e3', '#9a3bc8', '#d8439f', '#808080'], rgba = (c, a) => `rgba(${parse(c).slice(0, 3)},${a})`, lib = kind === 'pen' ? [c => ({ stroke: c, width: 2, dash: 'solid' }), c => ({ stroke: c, width: 3, dash: 'hand' }), c => ({ stroke: c, width: 7, dash: 'solid' }), c => ({ stroke: rgba(c, .4), width: 20, dash: 'solid' })].flatMap(f => C.map(f)) : [c => ({ stroke: c, width: 3, dash: 'solid', fill: null }), c => ({ stroke: c, width: 2, dash: 'solid', fill: rgba(c, .18) }), c => ({ stroke: null, width: 2, dash: 'solid', fill: c }), c => ({ stroke: c, width: 3, dash: 'hand', fill: null })].flatMap(f => C.map(f)), ch = p => { const l = [...L()]; l[i] = { ...(l[i] || lib[0]), ...p }; l[i] === undefined || set(l.filter(Boolean)); };
    const render = () => { const l = L(), s = l[i], mv = d => { const n = [...l], j = i + d; if (!n[j] || !n[i]) return; [n[i], n[j]] = [n[j], n[i]]; i = j; set(n); }, color = k => { const b = h('button', { class: 'b col', 'aria-label': k === 'fill' ? 'Wypełnienie' : 'Kolor', svg: svg(k === 'fill' ? 'bucket' : 'stroke', 20) + swatch(s[k]) }); b.onclick = () => { const w = box.querySelector('.in'); w.replaceChildren(colorPicker(L()[i][k], c => { const n = [...L()]; n[i] = { ...n[i], [k]: c }; kind === 'pen' ? pens = n : styles = n; lset(key, n); bars(); box.querySelectorAll('.sl .ps')[i].innerHTML = ic(n[i]); }, render)); }; return b; };
      box.replaceChildren(h('div', { class: 'sl' }, Array.from({ length: 10 }, (_, j) => h('div', { class: j === i ? 'on' : '' }, h('button', { class: 'ps chk', 'aria-label': `Miejsce ${j + 1}`, svg: l[j] ? ic(l[j]) : '', disabled: j > l.length, onclick: () => { i = j; render(); } }), h('small', {}, String(j + 1))))), ...(s ? [h('h5', {}, kind === 'pen' ? 'Dostosuj styl pióra' : 'Dostosuj styl'), h('div', { class: 'pr' }, color('stroke'), kind !== 'pen' && color('fill'), h('select', { 'aria-label': 'Grubość', onchange: e => ch({ width: +e.target.value }) }, WIDTHS.map(w => h('option', { value: String(w), selected: w === s.width }, w + ' px'))), h('div', { class: 'ds' }, DASHES.map(d => h('button', { class: 'b' + (s.dash === d ? ' on' : ''), 'aria-label': d, svg: dashSvg(d, 30), onclick: () => ch({ dash: d }) }))), h('span', { class: 'grow' }), h('button', { class: 'b', 'aria-label': 'W lewo', svg: svg('prev', 18), onclick: () => mv(-1) }), h('button', { class: 'b', 'aria-label': 'W prawo', svg: svg('next', 18), onclick: () => mv(1) }), h('button', { class: 'b', 'aria-label': 'Usuń', svg: svg('clear', 18), onclick: () => { const n = l.filter((_, j) => j !== i); i = Math.max(0, i - 1); set(n); } })), h('div', { class: 'in' })] : []), h('h5', {}, s ? 'Lub wybierz jeden poniżej' : 'Wybierz styl do tego miejsca'), h('div', { class: 'lib' }, lib.map(x => h('button', { class: 'ps chk', 'aria-label': 'Gotowy styl', svg: ic(x), onclick: () => { const n = [...l]; n[i] = x; set(n); } })))); };
    render(); modal('Konfiguruj ustawienia wstępne', box, 'md');
  }
  function bgDlg() {
    const box = h('div', { class: 'bg' }), setBg = p => { apply({ '@meta': { ...meta(), bg: { ...meta().bg, ...p } } }, 'bg'); render(); }, seg = (o, v, f) => h('div', { class: 'seg' }, o.map(([k, t]) => h('button', { class: k === v ? 'on' : '', onclick: () => f(k) }, t)));
    const thumb = bg => { const c = h('canvas', { width: 220, height: 90 }), x = c.getContext('2d'); x.scale(1.1, 1.1); R.drawBg(x, { x: 0, y: 0, w: 200, h: 82 }, 1.5, bg); return c; };
    const layoutSet = k => { if (!!meta().pages === (k === 'pages')) return; const go = () => { const b = list().length ? G.union(list().map(G.aabb)) : null, n = k === 'pages' ? Math.max(1, b ? Math.ceil(Math.min(b.h, 50 * R.PAGE.h) / (R.PAGE.h + R.PAGE.gap)) : 1) : 0, ch = { '@meta': { ...meta(), pages: n } }; if (n && b) { const dx = b.w <= R.PAGE.w ? (R.PAGE.w - b.w) / 2 - b.x : -b.x, dy = b.h <= R.PAGE.h - 80 ? 40 - b.y : -b.y; for (const o of list()) ch[o.id] = { ...o, x: o.x + dx, y: o.y + dy }; } apply(ch); if (n) { view.z = Math.min(1.4, (W - 60) / R.PAGE.w); goPage(0); } bars(); bgDlg(); }; const b = list().length ? G.union(list().map(G.aabb)) : { w: 0, h: 0 }; k === 'pages' && (b.w > R.PAGE.w * 1.3 || b.h > R.PAGE.h * 1.3) ? ask('Strony dokumentu', 'Zawartość tablicy jest większa niż jedna strona i może wyjść poza jej krawędzie. Przełączyć układ?', 'Przełącz', go) : go(); };
    const render = () => { const b = meta().bg, m = b.mode; box.replaceChildren(h('div', { class: 'ln' }, h('h3', {}, 'Układ'), seg([['inf', 'Nieskończone płótno'], ['pages', 'Strony dokumentu']], meta().pages ? 'pages' : 'inf', layoutSet)), h('h3', {}, 'Styl tła'), h('div', { class: 'ln' }, h('small', {}, 'Tła z siatką'), h('div', { class: 'ln' }, seg([[false, 'Adaptacyjne'], [true, 'Stałe']], !!b.fixed, v => setBg({ fixed: v })), seg([['light', 'Tryb jasny'], ['dark', 'Tryb ciemny'], ['bg', 'Tło']], m, v => setBg(v === 'bg' ? { mode: v, tex: b.tex || 'oldpaper', grid: b.grid || 'adaptive' } : { mode: v, tex: null, color: null, grid: b.grid || 'adaptive' })))),
      h('div', { class: 'th' }, Object.entries(R.GRIDS).map(([k, n]) => h('button', { class: b.grid === k && (!b.tex || m === 'bg') ? 'on' : '', onclick: () => setBg(m === 'bg' ? { grid: k } : { grid: k, tex: null, color: null }) }, thumb({ ...b, grid: k, tex: m === 'bg' ? b.tex : null }), h('span', { class: R.isDark({ ...b, tex: m === 'bg' ? b.tex : null }) ? 'lt' : '' }, n)))), h('small', {}, 'Kolory i tekstury'),
      h('div', { class: 'th' }, Object.entries(R.TEX).map(([k, T]) => h('div', { class: 'tw' + (b.tex === k ? ' on' : '') }, h('button', { onclick: () => setBg({ tex: k, color: T.colors?.[0] || null, mode: m === 'bg' ? m : 'light' }) }, thumb({ tex: k, color: b.tex === k ? b.color : null }), h('span', { class: T.dark ? 'lt' : '' }, T.name)), T.colors && h('div', { class: 'cc' }, T.colors.map(c => h('button', { style: `background:${c}`, class: b.tex === k && b.color === c ? 'on' : '', 'aria-label': 'Kolor ' + c, onclick: () => setBg({ tex: k, color: c, mode: m === 'bg' ? m : 'light' }) }))))))); };
    render(); modal('Ustawienia tablicy', box, 'lg');
  }

  // ---------- panele boczne ----------
  let sideKind = null; const toggleSide = k => { sideKind = sideKind === k ? null : k; if (k === 'chat') unread = 0; refreshSide(); bars(); }; function refreshSide() {
    side.hidden = !sideKind; if (!sideKind) return; const draft = side.querySelector('textarea')?.value || '', foc = side.contains(document.activeElement), head = t => h('header', {}, t, h('button', { 'aria-label': 'Zamknij', svg: svg('x', 14), onclick: () => toggleSide(sideKind) }));
    if (sideKind === 'people') return side.replaceChildren(head('Uczestnicy'), h('ul', {}, h('li', {}, h('i', { style: `background:${me.color}` }), me.name + ' (Ty)'), [...peers].map(([id, p]) => h('li', {}, h('i', { style: `background:${/^#[\da-f]{6}$/i.test(p.color) ? p.color : '#888'}` }), h('span', {}, String(p.name)), h('button', { onclick: () => { follow = follow === id ? null : id; if (follow && p.view) fit(p.view, 0); refreshSide(); } }, follow === id ? 'Przestań śledzić' : 'Śledź')))));
    const t = h('textarea', { placeholder: 'Napisz wiadomość…', rows: '2', 'aria-label': 'Wiadomość' }); t.value = draft; t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const x = t.value.trim(); if (!x) return; t.value = ''; chatLog.push({ name: me.name, text: x, at: Date.now() }); if (mode === 'server') post({ t: 'chat', name: me.name, text: x }); else { dirty.add('@meta'); flushSoon(); } refreshSide(); side.querySelector('textarea').focus(); } };
    const l = h('div', { class: 'ch' }, chatLog.length ? chatLog.map(m => h('p', {}, h('b', {}, m.name), h('time', {}, new Date(m.at).toLocaleTimeString('pl', { hour: '2-digit', minute: '2-digit' })), h('span', {}, m.text))) : h('em', {}, 'Bądź pierwszy, aby coś powiedzieć')); side.replaceChildren(head('Czat'), l, t); l.scrollTop = 1e9; if (foc) t.focus();
  }
  const snips = async () => (await kvGet('snips').catch(() => null)) || []; let ftab = 'img', fq = '';
  function toggleFiles() { files.hidden = !files.hidden; if (!files.hidden) filesPanel(); bars(); draw(); }
  async function filesPanel() {
    const up = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => addFiles([...up.files]) }), q = h('input', { placeholder: 'Szukaj', value: fq, 'aria-label': 'Szukaj' }), l = h('div', { class: 'fi' }), all = ftab === 'img' ? [...objs.values()].filter(o => o.type === 'asset') : await snips();
    const fillL = () => { const r = all.filter(a => a.name.toLowerCase().includes(fq.toLowerCase())); l.replaceChildren(...(r.length ? r.map(a => h('figure', {}, h('button', { draggable: true, 'aria-label': 'Wstaw ' + a.name, ondragstart: e => e.dataTransfer.setData(ftab === 'img' ? 'x-asset' : 'x-snip', a.id), onclick: () => ftab === 'img' ? placeImage(a) : unpack(clone(a), mid()) }, h('img', { src: ftab === 'img' ? a.src : a.thumb, alt: '' })), h('figcaption', {}, a.name), h('button', { class: 'rm', 'aria-label': 'Usuń ' + a.name, svg: svg('x', 12), onclick: async () => { if (ftab === 'img') { if (list().some(o => o.asset === a.id)) return toast('Ten obraz jest używany na tablicy'); write(a.id, null); flushSoon(); } else await kvSet('snips', (await snips()).filter(s => s.id !== a.id)); filesPanel(); } }))) : [h('p', {}, ftab === 'img' ? 'Przeciągnij tu obrazy albo kliknij „Prześlij”.' : 'Zaznacz obiekty i wybierz „Zapisz jako fragment” z menu pod prawym przyciskiem.')])); }; q.oninput = () => { fq = q.value; fillL(); }; fillL();
    files.replaceChildren(h('header', {}, h('div', { class: 'tabs' }, [['img', 'Obrazy'], ['snip', 'Fragmenty']].map(([k, t]) => h('button', { class: ftab === k ? 'on' : '', onclick: () => { ftab = k; filesPanel(); } }, t))), h('button', { class: 'tb', onclick: () => up.click() }, h('i', { svg: svg('upload', 16) }), 'Prześlij'), up, q, h('button', { 'aria-label': 'Zamknij', svg: svg('x', 16), onclick: toggleFiles })), l);
  }
  function snipDlg() { const i = h('input', { value: meta().title || 'Fragment', 'aria-label': 'Nazwa fragmentu' }), ok = async () => { const p = pack(), b = expand(G.union(selObjs().map(G.aabb)), 10), c = raster(b, Math.min(1, 240 / Math.max(b.w, b.h)), selObjs(), true); try { await kvSet('snips', [...await snips(), { id: uid(), name: i.value.trim() || 'Fragment', ...p, thumb: c.toDataURL() }]); toast('Zapisano fragment'); } catch { toast('Nie udało się zapisać fragmentu'); } closeModal(); if (!files.hidden) filesPanel(); }; i.onkeydown = e => e.key === 'Enter' && ok(); modal('Zapisz jako fragment', h('div', {}, i, h('div', { class: 'acts' }, h('button', { class: 'pri', onclick: ok }, 'Zapisz'), h('button', { onclick: closeModal }, 'Anuluj'))), 'sm'); }

  // ---------- eksport ----------
  const expand = (b, m) => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });
  function raster(b, k, os, transparent) { k = Math.min(k, 8000 / Math.max(b.w, b.h), Math.sqrt(4e7 / (b.w * b.h))); const c = h('canvas', { width: Math.max(1, Math.round(b.w * k)), height: Math.max(1, Math.round(b.h * k)) }), x = c.getContext('2d'); x.setTransform(k, 0, 0, k, -b.x * k, -b.y * k); R.drawScene(x, b, 1.5, os, { ...env(), editing: null, pages: 0, transparent }); return c; }
  const save = (bl, ext) => { const u = URL.createObjectURL(bl), a = h('a', { href: u, download: (meta().title || 'tablica').replace(/[\\/:*?"<>|]/g, '_') + '.' + ext }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }, blob = (c, t, q) => new Promise(r => c.toBlob(r, t, q));
  async function pdf(areas, k, tr) { const ps = []; for (const b of areas) { const src = raster(b, k, list2(b), tr), c = h('canvas', { width: src.width, height: src.height }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0); ps.push({ jpeg: new Uint8Array(await (await blob(c, 'image/jpeg', .93)).arrayBuffer()), pw: c.width, ph: c.height, w: b.w * .75, h: b.h * .75 }); } return makePdf(ps); }
  const list2 = () => exportOnly || list(); let exportOnly = null;
  async function exportAll(t) { if (!list().length && !meta().pages) return toast('Tablica jest pusta'); const b = list().length ? expand(G.union(list().map(G.aabb)), 30) : R.pageRect(0); t === 'pdf' ? save(await pdf(meta().pages ? Array.from({ length: meta().pages }, (_, i) => R.pageRect(i)) : [b], 2), 'pdf') : save(await blob(raster(b, 2, list())), 'png'); }
  function endArea() { customArea = null; over.querySelector('.ab')?.remove(); cursor(); draw(); }
  function areaBar() { over.querySelector('.ab')?.remove(); over.append(h('div', { class: 'ab' }, 'Niestandardowy obszar eksportu', !!customArea && h('button', { onclick: () => { const a = customArea; endArea(); exportDlg(a); } }, 'Potwierdź'), h('button', { onclick: endArea }, 'Anuluj'))); }
  function exportDlg(area) {
    const s = { a: area ? 'area' : sel.size ? 'sel' : 'view', m: 20, bg: 'board', k: 2, f: 'png', pg: new Set(Array.from({ length: meta().pages }, (_, i) => i)) }, box = h('div', { class: 'ex' }), keep = selObjs();
    const region = () => expand(s.a === 'area' ? area : s.a === 'sel' ? G.union(keep.map(G.aabb)) : { x: view.x, y: view.y + barH() / view.z, w: W / view.z, h: (H - barH()) / view.z }, +s.m), seg = (k, o) => h('div', { class: 'seg' }, o.filter(Boolean).map(([v, t]) => h('button', { class: s[k] === v ? 'on' : '', onclick: () => { if (v === 'draw') { closeModal(); customArea = 0; cursor(); return areaBar(); } s[k] = v; if (s.a === 'pages') s.f = 'pdf'; render(); } }, t)));
    const os = () => s.a === 'sel' ? keep.slice().sort((a, b) => a.z - b.z) : list(), go = async print => { const tr = s.bg === 'none'; if (s.a === 'pages') { if (!s.pg.size) return toast('Wybierz co najmniej jedną stronę'); } const areas = s.a === 'pages' ? [...s.pg].sort((a, b) => a - b).map(R.pageRect) : [region()]; if (print) return printIt(areas.map(b => raster(b, s.k, os(), tr))); exportOnly = os(); try { s.f === 'pdf' ? save(await pdf(areas, s.k, tr), 'pdf') : save(await blob(raster(areas[0], s.k, os(), tr)), 'png'); } finally { exportOnly = null; } closeModal(); };
    const render = () => { const r = s.a === 'pages' ? R.pageRect(0) : region(), pv = raster(r, Math.min(400 / r.w, 190 / r.h), os(), s.bg === 'none'); box.replaceChildren(h('div', { class: 'pv chk' }, pv), h('label', {}, 'Obszar'), seg('a', [keep.length && ['sel', 'Zaznaczenie'], ['view', 'Widoczny obszar'], area ? ['area', 'Obszar niestandardowy'] : ['draw', 'Obszar niestandardowy'], meta().pages && ['pages', 'Strony']]), s.a === 'pages' ? h('div', { class: 'pgs' }, Array.from({ length: meta().pages }, (_, i) => h('button', { class: s.pg.has(i) ? 'on' : '', onclick: () => { s.pg.has(i) ? s.pg.delete(i) : s.pg.add(i); render(); } }, String(i + 1)))) : h('div', { class: 'ex' }, h('label', {}, 'Margines'), seg('m', [[0, '0'], [20, '20'], [50, '50'], [100, '100']])), h('label', {}, 'Tło'), seg('bg', [['board', 'Kolor tablicy'], ['none', 'Przezroczyste']]), h('label', {}, 'Skala'), seg('k', [[1, '1×'], [2, '2×'], [3, '3×'], [4, '4×']]), h('label', {}, 'Format'), seg('f', [s.a !== 'pages' && ['png', 'Obraz (PNG)'], ['pdf', 'PDF']]), h('div', { class: 'acts' }, h('button', { class: 'pri', onclick: () => go() }, 'Pobierz'), h('button', { onclick: () => go(true) }, 'Drukuj'))); }; render(); modal('Eksportuj zaznaczenie', box, 'md');
  }
  function printIt(cs) { const f = h('iframe', { style: 'position:fixed;width:0;height:0;border:0' }); document.body.append(f); const d = f.contentDocument, st = d.createElement('style'); st.textContent = '@page{margin:8mm}body{margin:0}img{max-width:100%;max-height:96vh;display:block;page-break-after:always}img:last-child{page-break-after:auto}'; d.head.append(st); Promise.all(cs.map(c => { const i = d.createElement('img'); i.src = c.toDataURL(); d.body.append(i); return i.decode(); })).then(() => { f.contentWindow.onafterprint = () => f.remove(); f.contentWindow.print(); }); }

  // ---------- nawigacja ----------
  let mini = false, mz = 1; const pct = h('button', { class: 'b tx', 'data-tip': 'Zresetuj powiększenie', 'data-key': MOD + ' 0', onclick: () => zoomAt(1) }), mc = h('canvas', { class: 'bd-mini', width: 600, height: 340, hidden: true }), mapWrap = h('span', { class: 'pg' });
  nav.append(mc, h('div', { class: 'gb' }, btn('full', 'Pełny ekran', '', 0, () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()), btn('minus', 'Oddal', MOD + ' −', 0, () => zoomAt(view.z / 1.2)), pct, btn('plus', 'Przybliż', MOD + ' +', 0, () => zoomAt(view.z * 1.2)), btn('mouse', 'Kółko myszy', '', 0, a => openPop(a, 'wheel', h('div', { class: 'wh' }, h('b', {}, 'Kółko myszy'), [['zoom', 'Powiększanie kółkiem', 'Przytrzymaj Shift, aby przewijać w pionie, lub Alt, aby przewijać w poziomie.'], ['scroll', 'Przewijanie kółkiem', `Przytrzymaj Shift, aby przewijać w poziomie, lub ${MOD}, aby powiększać.`]].map(([v, t, d]) => h('label', {}, h('input', { type: 'radio', name: 'wheel', checked: pref.wheel === v, onchange: () => { pref.wheel = v; savePref(); closePop(); } }), h('span', {}, t, h('small', {}, d))))))), mapWrap));
  let mapR = null; function navUpdate() {
    pct.textContent = Math.round(view.z * 100) + '%'; const n = meta().pages, sig = n ? `${n}/${curPage()}` : 'm' + mini;
    if (sig !== barSig || !mapWrap.children.length) { barSig = sig; const i = curPage(); mapWrap.replaceChildren(...(n ? [btn('prev', 'Poprzednia strona', 'PageUp', 0, () => goPage(curPage() - 1), { disabled: !i }), btn(0, 'Lista stron', '', 0, a => openPop(a, 'pgs', menu(Array.from({ length: meta().pages }, (_, j) => ({ icon: 'pdf', t: `Strona ${j + 1}`, on: j === curPage(), fn: () => goPage(j) })))), { class: 'tx', html: `${i + 1} / ${n}` }), btn('next', 'Następna strona', 'PageDown', 0, () => goPage(curPage() + 1), { disabled: i >= n - 1 }), btn('plus', 'Dodaj stronę', '', 0, () => pageEdit(curPage())), btn('clear', 'Usuń stronę', '', 0, () => ask('Usuń stronę', `Usunąć stronę ${curPage() + 1} razem z jej zawartością?`, 'Usuń', () => pageEdit(curPage(), true)), { disabled: n < 2 })] : [btn('map', 'Minimapa', '', mini, () => { mini = !mini; draw(); })])); }
    mc.hidden = !mini || !!n; if (mc.hidden) return; const v = visible(), all = list().length ? G.union([...list().map(G.aabb), v]) : v, c = G.center(mz > 1 ? v : all), k = Math.min(600 / all.w, 340 / all.h) * .9 * mz, x = mc.getContext('2d'); mapR = { k, x: c[0] - 300 / k, y: c[1] - 170 / k }; if (mc.drag) mapR = mc.drag; const K = mapR.k; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#c9ccd1'; x.fillRect(0, 0, 600, 340); x.setTransform(K, 0, 0, K, -mapR.x * K, -mapR.y * K); x.fillStyle = '#fff'; x.fillRect(v.x, v.y, v.w, v.h); x.strokeStyle = '#333'; x.lineWidth = 2 / K; x.strokeRect(v.x, v.y, v.w, v.h); x.fillStyle = 'rgba(90,120,160,.28)'; for (const o of list()) { const b = G.aabb(o); x.fillRect(b.x, b.y, Math.max(b.w, 3 / K), Math.max(b.h, 3 / K)); }
  }
  const mgo = e => { const r = mc.getBoundingClientRect(), m = mapR; view = { ...view, x: m.x + (e.clientX - r.left) / r.width * 600 / m.k - W / 2 / view.z, y: m.y + (e.clientY - r.top) / r.height * 340 / m.k - H / 2 / view.z }; follow = null; draw(); pres(); }; mc.onpointerdown = e => { mc.setPointerCapture(e.pointerId); mc.drag = mapR; mgo(e); mc.onpointermove = mgo; }; mc.onpointerup = () => { mc.onpointermove = mc.drag = null; draw(); }; mc.onwheel = e => { e.preventDefault(); mz = clamp(mz * Math.exp(-e.deltaY * .003), 1, 12); draw(); };

  // ---------- start ----------
  const api = { get objects() { return list(); }, get view() { return view; }, get selection() { return [...sel]; }, get online() { return online; }, setTool, undo: () => step(true), redo: () => step(false), close() {}, destroy() { flush(); api.close(); offs.forEach(f => f()); cancelAnimationFrame(raf); root.replaceChildren(); } };
  root.tabIndex = -1; side.hidden = true; W = root.clientWidth; H = root.clientHeight; font('Open Sans'); font('Shantell Sans'); bars(); cursor();
  if (!url || !await connect()) { mode = 'local'; const s = await kvGet('board:' + boardId).catch(() => null); chatLog = s?.chat || []; load(s?.objs); }
  if (meta().pages) goPage(0); else if (list().length) { const b = G.union(list().map(G.aabb)); if (!G.overlap(b, visible())) { fit(b); view.z > 1 && zoomAt(1); } } draw(); return api;
}
