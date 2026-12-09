import { polys, aabb, center, overlap, dist, TAU } from './geo.js';

const mctx = document.createElement('canvas').getContext('2d');
export const fontCss = (s, f) => `${s}px "${f}", "Open Sans", system-ui, sans-serif`;
export let fontGen = 0;
const loaded = new Set();
export function loadFont(f, done) {
  if (!f || loaded.has(f)) return; loaded.add(f);
  const l = document.createElement('link'); l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, '+')}&display=swap`;
  l.onload = () => document.fonts.load(`20px "${f}"`, 'AZażółć漢あ').then(() => { fontGen++; done && done(); }, () => {});
  document.head.append(l);
}

// ---------- tekst ----------
const URL_RE = /https?:\/\/[^\s]+/g;
export const runsText = r => (r || []).map(x => x.t).join('');
// runs: [{t, c?, bg?, s?, f?}] -> wiersze z pozycjami
export function layout(runs, base, maxW) {
  const full = runsText(runs), links = [...full.matchAll(URL_RE)].map(m => [m.index, m.index + m[0].length, m[0]]);
  const lines = []; let line = { segs: [], w: 0, size: 0 }, pos = 0;
  const push = () => { if (!line.size) line.size = base.size; lines.push(line); line = { segs: [], w: 0, size: 0 }; };
  const add = (t, st, at) => {
    mctx.font = fontCss(st.s, st.f); const w = mctx.measureText(t).width, lk = links.find(l => at < l[1] && at + t.length > l[0]);
    line.segs.push({ t, x: line.w, w, st, link: lk && lk[2] }); line.w += w; line.size = Math.max(line.size, st.s);
  };
  for (const r of runs || []) {
    const st = { s: r.s || base.size, f: r.f || base.font, c: r.c, bg: r.bg };
    for (const tok of r.t.match(/\n|[^\S\n]+|[^\s]+/g) || []) {
      if (tok === '\n') { line.size = Math.max(line.size, st.s); push(); pos++; continue; }
      mctx.font = fontCss(st.s, st.f); const w = mctx.measureText(tok).width;
      if (line.w + w > maxW + .5 && line.w && tok.trim()) push();
      if (w > maxW && tok.trim()) { // za długie słowo: łam po znakach
        let part = '', start = pos;
        for (const ch of tok) {
          if (part && line.w + mctx.measureText(part + ch).width > maxW) { add(part, st, start); push(); start += part.length; part = ''; mctx.font = fontCss(st.s, st.f); }
          part += ch;
        }
        if (part) add(part, st, start);
      } else add(tok, st, pos);
      pos += tok.length;
    }
  }
  push();
  let y = 0; for (const l of lines) { l.h = l.size * 1.35; l.y = y; y += l.h; }
  return { lines, w: Math.max(0, ...lines.map(l => l.w)), h: y };
}
export const TEXT_PAD = 6;
// Obszar tekstu w obiekcie
export function textBox(o) {
  if (o.type === 'text') return { x: o.x + TEXT_PAD, y: o.y + TEXT_PAD, w: o.w - 2 * TEXT_PAD, h: o.h - 2 * TEXT_PAD };
  if (o.type === 'sticky') return { x: o.x + o.w * .07, y: o.y + o.h * .07, w: o.w * .86, h: o.h * .86 };
  const k = o.kind, f = { ellipse: [.15, .15, .7, .7], sphere: [.15, .15, .7, .7], rhombus: [.25, .25, .5, .5], triangle: [.25, .45, .5, .5], rtriangle: [.06, .45, .45, .5], semicircle: [.18, .3, .64, .62], quarter: [.06, .3, .6, .62], star: [.3, .35, .4, .35], cone: [.28, .45, .44, .4], pentagon: [.16, .25, .68, .65] }[k] || [.06, .06, .88, .88];
  return { x: o.x + o.w * f[0], y: o.y + o.h * f[1], w: o.w * f[2], h: o.h * f[3] };
}
const lcache = new WeakMap();
export function objLayout(o) {
  let c = lcache.get(o); if (c && c.gen === fontGen) return c;
  const b = textBox(o); let size = o.size || 16, L;
  if (o.type === 'text') L = layout(o.runs, { size, font: o.font }, o.fixW ? b.w : 1e9);
  else {
    const runs = [{ t: o.text || '' }], f = s => layout(runs, { size: s, font: o.font }, b.w);
    const ok = l => l.h <= b.h;
    L = f(size);
    if (!ok(L, size)) { let lo = 1, hi = size; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (ok(f(m), m)) lo = m; else hi = m; } size = lo; L = f(size); }
  }
  c = { ...L, gen: fontGen, box: b, size, oy: o.type === 'text' ? 0 : Math.max(0, (b.h - L.h) / 2) };
  for (const l of c.lines) l.ox = o.align === 'right' ? b.w - l.w : o.align === 'center' ? (b.w - l.w) / 2 : 0;
  lcache.set(o, c); return c;
}
export function measureText(o) {
  const L = layout(o.runs, { size: o.size, font: o.font }, o.fixW ? o.w - 2 * TEXT_PAD : 1e9);
  return { w: o.fixW ? o.w : Math.max(L.w, 4) + 2 * TEXT_PAD, h: L.h + 2 * TEXT_PAD };
}
function drawText(g, o, ink) {
  if (!(o.type === 'text' ? runsText(o.runs) : o.text)) return;
  const L = objLayout(o); g.textBaseline = 'alphabetic';
  for (const l of L.lines) for (const s of l.segs) {
    const x = L.box.x + l.ox + s.x, y = L.box.y + L.oy + l.y, by = y + l.h / 2 + l.size * .34, c = ink(s.st.c || o.color || '#000000');
    if (s.st.bg) { g.fillStyle = s.st.bg; g.fillRect(x, y, s.w + .5, l.h); }
    g.fillStyle = c; g.font = fontCss(s.st.s, s.st.f); g.fillText(s.t, x, by);
    if (s.link) g.fillRect(x, by + s.st.s * .1, s.w, Math.max(.7, s.st.s / 16));
  }
}
export function linkAt(o, p) {
  if (!['text', 'sticky', 'shape'].includes(o.type)) return null;
  const L = objLayout(o);
  for (const l of L.lines) for (const s of l.segs) {
    const x = L.box.x + l.ox + s.x, y = L.box.y + L.oy + l.y;
    if (s.link && p[0] >= x && p[0] <= x + s.w && p[1] >= y && p[1] <= y + l.h) return s.link;
  }
  return null;
}

// ---------- linie ----------
export const DASH = {
  solid: () => [], hand: () => [], dot: w => [0.01, w * 2.2], dash: w => [w * 3 + 4, w * 2 + 5],
  dashdot: w => [w * 3 + 4, w * 2 + 3, .01, w * 2 + 3], dashdotdot: w => [w * 3 + 4, w * 2 + 3, .01, w * 2 + 2, .01, w * 2 + 3],
};
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rnd = (seed, i) => { let t = Math.imul(seed ^ (i * 374761393), 668265263); t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296 * 2 - 1; };
function wobble(l, seed, w) { // odręczny wygląd kształtów
  const src = l.close ? [...l.p, l.p[0]] : l.p, out = [], amp = .7 + w * .18; let d = 0;
  const noise = (x, k) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return rnd(seed + k, i) * (1 - t) + rnd(seed + k, i + 1) * t; };
  for (let i = 1; i < src.length; i++) {
    const a = src[i - 1], b = src[i], L = dist(a, b), n = Math.max(1, Math.ceil(L / 8));
    for (let s = i === 1 ? 0 : 1; s <= n; s++) { const t = s / n, q = (d + L * t) / 26; out.push([a[0] + (b[0] - a[0]) * t + noise(q, 1) * amp, a[1] + (b[1] - a[1]) * t + noise(q, 2) * amp]); }
    d += L;
  }
  return out;
}
function brush(p, w) { // linia o zmiennej grubości; p[i][2] = mnożnik
  // koła tylko na końcach i ostrych zakrętach, na łagodnych wystarczy trójkąt: mniej pracy dla karty graficznej przy każdej klatce
  const P = new Path2D(), R = i => Math.max(.15, w / 2 * (p[i][2] ?? 1)), q = p.filter((x, i) => !i || dist(x, p[i - 1]) > 1e-6), n = q.length, dot = i => { const r = Math.max(.15, w / 2 * (q[i][2] ?? 1)); P.moveTo(q[i][0] + r, q[i][1]); P.arc(q[i][0], q[i][1], r, 0, TAU); };
  p = q; if (!n) return P; dot(0); if (n > 1) dot(n - 1); let pn = null;
  for (let i = 1; i < n; i++) {
    const a = p[i - 1], b = p[i], L = dist(a, b), nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L, ra = R(i - 1), rb = R(i);
    P.moveTo(a[0] + nx * ra, a[1] + ny * ra); P.lineTo(b[0] + nx * rb, b[1] + ny * rb); P.lineTo(b[0] - nx * rb, b[1] - ny * rb); P.lineTo(a[0] - nx * ra, a[1] - ny * ra); P.closePath();
    if (pn) { const c = pn[0] * nx + pn[1] * ny; if (ra * (1 - Math.sqrt(Math.max(0, (1 + c) / 2))) > .12) dot(i - 1); else { // klin na zewnętrznej stronie zakrętu; zawsze w tym samym kierunku obiegu co reszta, inaczej wycina dziury
        const s = pn[0] * ny - pn[1] * nx > 0 ? 1 : -1, u = [a[0] + pn[0] * ra * s, a[1] + pn[1] * ra * s], v = [a[0] + nx * ra * s, a[1] + ny * ra * s], cw = (u[0] - a[0]) * (v[1] - a[1]) - (u[1] - a[1]) * (v[0] - a[0]) > 0;
        P.moveTo(a[0], a[1]); P.lineTo(...(cw ? u : v)); P.lineTo(...(cw ? v : u)); P.closePath(); } }
    pn = [nx, ny];
  }
  return P;
}
export function taper(p, w, keep0, keep1) {
  let d = 0; const ds = p.map((q, i) => d += i ? dist(q, p[i - 1]) : 0), L = d || 1, t = Math.min(L * .3, 22 + w * 3);
  const dense = [];
  p.forEach((q, i) => { if (i) { const n = Math.ceil((ds[i] - ds[i - 1]) / 8); for (let k = 1; k < n; k++) { const f = k / n; dense.push([p[i - 1][0] + (q[0] - p[i - 1][0]) * f, p[i - 1][1] + (q[1] - p[i - 1][1]) * f, ds[i - 1] + (ds[i] - ds[i - 1]) * f]); } } dense.push([q[0], q[1], ds[i]]); });
  return dense.map(q => { const a = keep0 ? 1 : Math.min(1, q[2] / t), b = keep1 ? 1 : Math.min(1, (L - q[2]) / t); return [q[0], q[1], .35 + .65 * Math.sin(Math.min(a, b) * Math.PI / 2) + .08 * Math.sin(q[2] / 34)]; });
}
export const capSize = w => 7 + w * 2.6;
function cutEnd(p, d) { // skraca linię od końca o d; zwraca [linia, kierunek]
  const end = p[p.length - 1], q = p.slice(); let left = d;
  while (q.length > 1) {
    const a = q[q.length - 2], b = q[q.length - 1], L = dist(a, b);
    if (L > left) { const t = left / L; q[q.length - 1] = [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t]; break; }
    if (q.length === 2) break; left -= L; q.pop();
  }
  const c = q[q.length - 1], s = dist(c, end) > .01 ? c : q[0];
  return [q, Math.atan2(end[1] - s[1], end[0] - s[0])];
}
function cap(g, kind, pt, ang, w) {
  const s = capSize(w), r = s * .42; g.save(); g.translate(pt[0], pt[1]); g.rotate(ang); g.setLineDash([]); g.beginPath();
  if (kind === 'arrow') { g.moveTo(0, 0); g.lineTo(-s, -s * .52); g.lineTo(-s * .68, 0); g.lineTo(-s, s * .52); g.closePath(); g.fill(); }
  if (kind === 'tail') { g.moveTo(-s, 0); g.lineTo(0, -s * .5); g.lineTo(-s * .3, 0); g.lineTo(0, s * .5); g.closePath(); g.fill(); }
  if (kind === 'dot') { g.arc(-r, 0, r, 0, TAU); g.fill(); }
  if (kind === 'ring') { g.lineWidth = Math.max(1, w * .8); g.arc(-r, 0, r - g.lineWidth / 2, 0, TAU); g.stroke(); }
  if (kind === 'square') { g.rect(-2 * r, -r, 2 * r, 2 * r); g.fill(); }
  g.restore();
}
const CUT = { arrow: .6, tail: .7, dot: .5, ring: .84, square: .5 };
const path = (g, p, close) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (p.length === 1) g.lineTo(p[0][0] + .01, p[0][1]); if (close) g.closePath(); };
const bcache = new WeakMap();

const lum = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c); const v = m ? m.slice(1).map(Number) : /^#([0-9a-f]{6})/i.test(c) ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : [128, 128, 128]; return (v[0] * .3 + v[1] * .59 + v[2] * .11) / 255; };

function drawObj(g, o, env) {
  g.save();
  const c = center(o); if (o.rot) { g.translate(c[0], c[1]); g.rotate(o.rot); g.translate(-c[0], -c[1]); }
  // czarna kreska na ciemnym tle byłaby niewidoczna
  const ink = k => env.dark && !o.fill && o.type !== 'sticky' && lum(k) < .12 ? '#f2f2f2' : k;
  if (o.type === 'sticky') drawSticky(g, o);
  else if (o.type === 'image') {
    const im = env.image(o.asset), k = o.crop || [0, 0, 1, 1];
    if (im) g.drawImage(im, k[0] * im.naturalWidth, k[1] * im.naturalHeight, k[2] * im.naturalWidth, k[3] * im.naturalHeight, o.x, o.y, o.w, o.h);
    else { g.fillStyle = 'rgba(130,140,160,.25)'; g.fillRect(o.x, o.y, o.w, o.h); }
  } else if (o.type === 'video') {
    g.fillStyle = '#15161b'; g.fillRect(o.x, o.y, o.w, o.h); g.fillStyle = '#93a7c4'; const s = Math.min(o.w, o.h) * .14;
    g.beginPath(); g.moveTo(c[0] - s * .7, c[1] - s); g.lineTo(c[0] + s, c[1]); g.lineTo(c[0] - s * .7, c[1] + s); g.fill();
  } else {
    const L = polys(o), w = o.width || 1; g.lineJoin = 'round'; g.lineCap = 'round';
    if (o.fill) for (const l of L) if (l.fill) { path(g, l.p, true); g.fillStyle = o.fill; g.fill(); }
    if (o.stroke) {
      const col = ink(o.stroke); g.strokeStyle = g.fillStyle = col; g.lineWidth = w;
      const open = ['line', 'connector', 'pen', 'polyline', 'curve'].includes(o.type), hand = o.dash === 'hand';
      for (const [i, l] of L.entries()) {
        if (l.nostroke) continue; let p = l.p;
        if (open) {
          const c1 = o.c1 && o.c1 !== 'none' && p.length > 1, c0 = o.c0 && o.c0 !== 'none' && p.length > 1, e = p[p.length - 1], s = p[0]; let a1, a0;
          if (c1) [p, a1] = cutEnd(p, capSize(w) * CUT[o.c1]);
          if (c0) { [p, a0] = cutEnd([...p].reverse(), capSize(w) * CUT[o.c0]); p.reverse(); }
          if (hand) { let B = bcache.get(o); if (!B || B.w !== w) bcache.set(o, B = { w, P: brush(o.type === 'pen' ? p : taper(p, w, c0, c1), w) }); g.fill(B.P); }
          else { g.setLineDash((DASH[o.dash] || DASH.solid)(w)); path(g, p); g.stroke(); }
          if (c1) cap(g, o.c1, e, a1, w); if (c0) cap(g, o.c0, s, a0, w);
        } else {
          if (hand) p = wobble(l, hash(o.id) + i * 7, w);
          g.setLineDash(l.hidden ? [Math.max(2, w * 1.2), Math.max(3.5, w * 2)] : (DASH[o.dash] || DASH.solid)(w)); g.lineWidth = l.hidden ? Math.max(.6, w * .6) : w;
          path(g, p, l.close); g.stroke();
        }
      }
      g.setLineDash([]);
    }
  }
  if (env.editing !== o.id && ['text', 'sticky', 'shape'].includes(o.type)) drawText(g, o, ink);
  g.restore();
}
function drawSticky(g, o) {
  const s = hash(o.id), j = i => rnd(s, i) * .012, { x, y, w, h } = o;
  const P = [[x + w * (.005 + Math.abs(j(1))), y + h * Math.abs(j(2))], [x + w * (1 - Math.abs(j(3))), y + h * (.02 + j(4))], [x + w * (1 - Math.abs(j(5))), y + h * (1 - Math.abs(j(6)))], [x + w * Math.abs(j(7)), y + h * (.985 - Math.abs(j(8)))]];
  g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[1]);
  g.quadraticCurveTo(x + w * .985, y + h * .5, ...P[2]); g.lineTo(...P[3]); g.quadraticCurveTo(x - w * .008, y + h * .5, ...P[0]); g.closePath();
  g.save(); g.shadowColor = 'rgba(0,0,0,.32)'; const z = g.getTransform().a || 1; g.shadowBlur = 7 * Math.abs(z); g.shadowOffsetX = 3 * Math.abs(z); g.shadowOffsetY = 4 * Math.abs(z);
  g.fillStyle = o.fill || '#fbf3ad'; g.fill(); g.restore();
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(90,60,0,.08)');
  g.fillStyle = gr; g.fill();
}

// ---------- tło ----------
export const TEX = {
  plain: { name: 'Jednolity kolor', base: '#ffffff', colors: ['#ffffff', '#ededed', '#fbe9e9', '#fdf9dc', '#e9fbe6', '#e2f7fb', '#e9e9fb', '#fae9fb'] },
  oldpaper: { name: 'Stary papier', base: '#eee3cb', n: 14 },
  board: { name: 'Tablica', base: '#1b1b1c', n: 7, colors: ['#1b1b1c', '#303132', '#356140', '#33596a'], dark: 1 },
  cool: { name: 'Papier w chłodnym odcieniu', base: '#f0f2f5', n: 6 },
  warm: { name: 'Papier w ciepłym odcieniu', base: '#f6f1e3', n: 7 },
  canvas: { name: 'Płótno', base: '#e9e5dc', n: 8, weave: 1 },
  cork: { name: 'Stonowany korek', base: '#cfa678', n: 46, blob: 1 },
  stone: { name: 'Jasny kamień', base: '#c9cacb', n: 24, blob: 1 },
  slate: { name: 'Ciemny łupek', base: '#323a44', n: 14, dark: 1 },
};
export const GRIDS = { adaptive: 'Adaptacyjna siatka', graph: 'Siatka wykresu', dots: 'Siatka punktowa', squares: 'Kwadraty', lines: 'Linie', iso: 'Siatka izometryczna', hex: 'Siatka sześciokątna' };
export const isDark = bg => bg.mode === 'dark' && !bg.tex || !!(bg.tex && (TEX[bg.tex]?.dark || lum(bg.color || TEX[bg.tex]?.base || '#fff') < .35));
const tiles = {};
// duży kafel bez szwów: szum o kilku skalach zawija się na krawędziach, więc tło ciągnie się bez końca
export function tile(name, color) {
  const k = name + color; if (tiles[k]) return tiles[k];
  const T = TEX[name], c = document.createElement('canvas'), g = c.getContext('2d'), N = T.n ? 1024 : 8; c.width = c.height = N;
  g.fillStyle = color || T.base; g.fillRect(0, 0, N, N); if (!T.n) return tiles[k] = c;
  const wrap = f => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) { g.save(); g.translate(a, b); f(); g.restore(); } };
  if (T.blob) for (let i = 0; i < 14000; i++) { const x = (rnd(5, i) + 1) * N / 2, y = (rnd(6, i) + 1) * N / 2, r = 1 + Math.abs(rnd(7, i)) * 4, f = () => { g.beginPath(); g.ellipse(x, y, r, r * .7, i, 0, TAU); g.fill(); }; g.fillStyle = rnd(8, i) > 0 ? 'rgba(255,255,255,.1)' : 'rgba(60,35,10,.13)'; x > 6 && y > 6 && x < N - 6 && y < N - 6 ? f() : wrap(f); }
  if (name === 'board' || name === 'slate') { g.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = (rnd(21, i) + 1) * N / 2, y = (rnd(22, i) + 1) * N / 2, a = rnd(23, i >> 3) * 3, l = 60 + Math.abs(rnd(24, i)) * 160; g.strokeStyle = 'rgba(255,255,255,.007)'; g.lineWidth = 2 + Math.abs(rnd(25, i)) * 16; wrap(() => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + .3) * l / 2, y + Math.sin(a + .3) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }); } }
  const sum = new Float32Array(N * N);
  for (const [q, amp] of [[5, .5], [11, .45], [27, .35], [64, .22]]) { // q komórek na kafel
    const ax = new Float32Array(N), ix = new Int16Array(N); for (let i = 0; i < N; i++) { const f = i * q / N, t = f % 1; ix[i] = f | 0; ax[i] = t * t * (3 - 2 * t); }
    const L = Array.from({ length: q * q }, (_, i) => rnd(30 + q, i));
    for (let y = 0; y < N; y++) { const y0 = ix[y] * q, y1 = (ix[y] + 1) % q * q, b = ax[y]; for (let x = 0; x < N; x++) { const x0 = ix[x], x1 = (x0 + 1) % q, a = ax[x]; sum[y * N + x] += amp * ((L[y0 + x0] * (1 - a) + L[y0 + x1] * a) * (1 - b) + (L[y1 + x0] * (1 - a) + L[y1 + x1] * a) * b); } }
  }
  const d = g.getImageData(0, 0, N, N), m = T.n * (T.dark ? .75 : .45);
  for (let i = 0; i < N * N; i++) { let v = rnd(11, i) * T.n * .4 + sum[i] * m; if (T.weave) v += ((i % 4 < 2) ^ ((i / N | 0) % 4 < 2) ? 6 : -6); for (let q = 0; q < 3; q++) d.data[i * 4 + q] += v; }
  g.putImageData(d, 0, 0); return tiles[k] = c;
}
// g ma już przekształcenie świata; r = widoczny prostokąt świata, z = skala ekranu
export function drawBg(g, r, z, bg) {
  const dark = isDark(bg), T = bg.tex && TEX[bg.tex];
  if (T) { g.fillStyle = T.n ? g.createPattern(tile(bg.tex, bg.color), 'repeat') : bg.color || T.base; } else g.fillStyle = bg.mode === 'dark' ? '#1c1d20' : '#ffffff';
  g.fillRect(r.x, r.y, r.w, r.h);
  if (!bg.grid || (T && bg.mode !== 'bg')) return;
  const f = bg.fixed ? 1 : 2 ** -Math.round(Math.log2(z / 1.5)), rgb = dark ? '255,255,255' : '40,50,60', px = 1 / z;
  const lines = (step, a, v = true, h = true) => {
    if (step * z < 3) return; g.beginPath(); g.strokeStyle = `rgba(${rgb},${a})`; g.lineWidth = px;
    if (v) for (let x = Math.ceil(r.x / step) * step; x <= r.x + r.w; x += step) { g.moveTo(x, r.y); g.lineTo(x, r.y + r.h); }
    if (h) for (let y = Math.ceil(r.y / step) * step; y <= r.y + r.h; y += step) { g.moveTo(r.x, y); g.lineTo(r.x + r.w, y); }
    g.stroke();
  };
  g.save();
  if (bg.grid === 'adaptive') { lines(6.4 * f, .035); lines(32 * f, .08); lines(128 * f, .16); }
  if (bg.grid === 'graph') { lines(16 * f, .07); lines(80 * f, .2); }
  if (bg.grid === 'squares') lines(32 * f, .13);
  if (bg.grid === 'lines') lines(32 * f, .17, false);
  if (bg.grid === 'dots') { const s = 24 * f, d = 1.1 * px * Math.max(1, Math.min(2, z)); if (s * z > 4) { g.fillStyle = `rgba(${rgb},.35)`; for (let x = Math.floor(r.x / s) * s; x <= r.x + r.w; x += s) for (let y = Math.floor(r.y / s) * s; y <= r.y + r.h; y += s) g.fillRect(x - d, y - d, 2 * d, 2 * d); } }
  if (bg.grid === 'iso') {
    const s = 32 * f, k = Math.sqrt(3); if (s * z > 4) {
      g.beginPath(); g.strokeStyle = `rgba(${rgb},.13)`; g.lineWidth = px; const hx = s * k / 2;
      for (let x = Math.ceil(r.x / hx) * hx; x <= r.x + r.w; x += hx) { g.moveTo(x, r.y); g.lineTo(x, r.y + r.h); }
      for (const m of [1 / k, -1 / k]) { const a = Math.min(r.y - m * r.x, r.y - m * (r.x + r.w)), b = Math.max(r.y + r.h - m * r.x, r.y + r.h - m * (r.x + r.w)); for (let c = Math.ceil(a / s) * s; c <= b; c += s) { g.moveTo(r.x, m * r.x + c); g.lineTo(r.x + r.w, m * (r.x + r.w) + c); } }
      g.stroke();
    }
  }
  if (bg.grid === 'hex') {
    const s = 20 * f, hh = s * Math.sqrt(3); if (s * z > 4) {
      g.beginPath(); g.strokeStyle = `rgba(${rgb},.15)`; g.lineWidth = px;
      for (let i = Math.floor(r.x / (1.5 * s)) - 1; i * 1.5 * s <= r.x + r.w + s; i++) for (let j = Math.floor(r.y / hh) - 1; j * hh <= r.y + r.h + hh; j++) {
        const x = i * 1.5 * s, y = j * hh + (i & 1 ? hh / 2 : 0);
        g.moveTo(x - s / 2, y - hh / 2); g.lineTo(x + s / 2, y - hh / 2); g.lineTo(x + s, y); g.lineTo(x + s / 2, y + hh / 2);
      }
      g.stroke();
    }
  }
  g.restore();
}
export const PAGE = { w: 794, h: 1123, gap: 40 };
export const pageRect = i => ({ x: 0, y: i * (PAGE.h + PAGE.gap), w: PAGE.w, h: PAGE.h });

export function drawScene(g, r, z, objs, env) {
  const bg = env.bg;
  if (!env.transparent) {
    if (env.pages) {
      g.fillStyle = env.uiDark ? '#4a4b50' : '#d5d7db'; g.fillRect(r.x, r.y, r.w, r.h);
      for (let i = 0; i < env.pages; i++) { const p = pageRect(i); if (!overlap(p, r)) continue; g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 8; g.fillStyle = '#fff'; g.fillRect(p.x, p.y, p.w, p.h); g.shadowColor = 'transparent'; g.beginPath(); g.rect(p.x, p.y, p.w, p.h); g.clip(); drawBg(g, p, z, bg); g.restore(); }
    } else drawBg(g, r, z, bg);
  }
  const e = { ...env, dark: env.dark ?? (!env.transparent && isDark(bg)) };
  for (const o of objs) {
    const b = aabb(o), m = (o.width || 0) + 20 + capSize(o.width || 0);
    if (overlap({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m }, r)) drawObj(g, o, e);
  }
}
