// Geometria: każdy obiekt ma ramkę x,y,w,h + rot (radiany, wokół środka).
// Punkty (pts) są znormalizowane do ramki: [u, v, nacisk?].
export const TAU = Math.PI * 2;
export const rotP = (p, c, a) => {
  if (!a) return [p[0], p[1], p[2]];
  const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * k - y * s, c[1] + x * s + y * k, p[2]];
};
export const center = o => [o.x + o.w / 2, o.y + o.h / 2];
export const toLocal = (o, p) => rotP(p, center(o), -(o.rot || 0));
export const toWorld = (o, p) => rotP(p, center(o), o.rot || 0);
export const localPts = o => o.pts.map(([u, v, p]) => [o.x + u * o.w, o.y + v * o.h, p]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const bounds = pts => {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const p of pts) { if (p[0] < a) a = p[0]; if (p[1] < b) b = p[1]; if (p[0] > c) c = p[0]; if (p[1] > d) d = p[1]; }
  return { x: a, y: b, w: c - a, h: d - b };
};
export const union = bs => bounds(bs.flatMap(b => [[b.x, b.y], [b.x + b.w, b.y + b.h]]));
export const overlap = (a, b) => a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;

// Nowa ramka po zmianie punktów (podanych w nieobróconym układzie obiektu)
export function fitPts(o, local, extent = local) {
  const b = bounds(extent), c = o.w === undefined ? null : center(o);
  let nc = [b.x + b.w / 2, b.y + b.h / 2];
  if (c && o.rot) nc = rotP(nc, c, o.rot);
  return {
    ...o, x: nc[0] - b.w / 2, y: nc[1] - b.h / 2, w: b.w, h: b.h,
    pts: local.map(p => {
      // zaokrąglenie skraca dane wysyłane drugiej osobie, a błąd jest daleko poniżej piksela
      const q = [b.w ? Math.round((p[0] - b.x) / b.w * 1e6) / 1e6 : 0, b.h ? Math.round((p[1] - b.y) / b.h * 1e6) / 1e6 : 0];
      if (p[2] !== undefined) q.push(Math.round(p[2] * 1e3) / 1e3);
      return q;
    }),
  };
}

const arcPts = (cx, cy, rx, ry, a0, a1, n = 80) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });

export function catmull(p, closed) {
  if (p.length < 3) return p.map(q => [...q]);
  const out = [], n = p.length, at = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    // centripetal: bez pętli przy nierównych odstępach
    const k = (u, v) => Math.max(1e-4, Math.sqrt(dist(u, v)));
    const t1 = k(a, b), t2 = k(b, c), t3 = k(c, d), same1 = dist(a, b) < 1e-6, same2 = dist(c, d) < 1e-6;
    const m1 = [0, 1].map(j => same1 ? (c[j] - b[j]) : t2 * ((b[j] - a[j]) / t1 - (c[j] - a[j]) / (t1 + t2) + (c[j] - b[j]) / t2));
    const m2 = [0, 1].map(j => same2 ? (c[j] - b[j]) : t2 * ((c[j] - b[j]) / t2 - (d[j] - b[j]) / (t2 + t3) + (d[j] - c[j]) / t3));
    for (let s = 0; s < 24; s++) {
      const t = s / 24, t_2 = t * t, t_3 = t_2 * t;
      out.push([0, 1].map(j => (2 * t_3 - 3 * t_2 + 1) * b[j] + (t_3 - 2 * t_2 + t) * m1[j] + (-2 * t_3 + 3 * t_2) * c[j] + (t_3 - t_2) * m2[j]));
    }
  }
  out.push([...(closed ? p[0] : p[n - 1])]);
  return out;
}

// ---------- katalog kształtów ----------
const reg = (n, off = -Math.PI / 2) => {
  const p = Array.from({ length: n }, (_, i) => [Math.cos(off + TAU * i / n), Math.sin(off + TAU * i / n)]);
  const b = bounds(p); return p.map(q => [(q[0] - b.x) / b.w, (q[1] - b.y) / b.h]);
};
const star = () => {
  const p = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? .4 : 1, a = -Math.PI / 2 + TAU * i / 10; return [r * Math.cos(a), r * Math.sin(a)]; });
  const b = bounds(p); return p.map(q => [(q[0] - b.x) / b.w, (q[1] - b.y) / b.h]);
};
const box8 = [[0, .25], [.75, .25], [.75, 1], [0, 1], [.25, 0], [1, 0], [1, .75], [.25, .75]];
const boxLines = [[0, 1, 2, 3, 0], [0, 4, 5, 1], [5, 6, 2]], boxHid = [[4, 7, 6], [7, 3]];
const ellBand = (x, y, w, h, topRx, botRx, ry) => {
  const cx = x + w / 2, ty = y + (topRx ? ry * topRx / (w / 2) : 0), by = y + h - ry, try_ = topRx ? ry * topRx / (w / 2) : 0;
  const bottom = arcPts(cx, by, botRx, ry, 0, Math.PI), back = arcPts(cx, by, botRx, ry, Math.PI, TAU);
  const body = topRx ? [...arcPts(cx, ty, topRx, try_, Math.PI, TAU), ...bottom] : [[cx, y], ...bottom];
  const r = [{ p: body, close: true, fill: true }, { p: back, hidden: true }];
  if (topRx) r.push({ p: arcPts(cx, ty, topRx, try_, 0, Math.PI) });
  return r;
};
const curve = pts => ({ cat: 4, pts, smooth: true });
export const CATS = ['Podstawowe wielokąty', 'Regularne wielokąty', 'Zaokrąglone kształty', 'Bryły 3D', 'Krzywe'];
export const SHAPES = {
  rect: { cat: 0, name: 'Prostokąt', pts: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  triangle: { cat: 0, name: 'Trójkąt', pts: [[.5, 0], [1, 1], [0, 1]] },
  rtriangle: { cat: 0, name: 'Trójkąt prostokątny', pts: [[0, 0], [1, 1], [0, 1]] },
  rtrapezoid: { cat: 0, name: 'Trapez prostokątny', pts: [[0, 0], [.8, 0], [1, 1], [0, 1]] },
  trapezoid: { cat: 0, name: 'Trapez', pts: [[.22, 0], [.78, 0], [1, 1], [0, 1]] },
  parallelogram: { cat: 0, name: 'Równoległobok', pts: [[.28, 0], [1, 0], [.72, 1], [0, 1]] },
  rhombus: { cat: 0, name: 'Romb', pts: [[.5, 0], [1, .5], [.5, 1], [0, .5]] },
  pentagon: { cat: 1, name: 'Pięciokąt', pts: reg(5) },
  hexagon: { cat: 1, name: 'Sześciokąt', pts: reg(6, 0) },
  octagon: { cat: 1, name: 'Ośmiokąt', pts: reg(8, Math.PI / 8) },
  star: { cat: 1, name: 'Gwiazda', pts: star() },
  ellipse: { cat: 2, name: 'Okrąg / elipsa', fn: (x, y, w, h) => [{ p: arcPts(x + w / 2, y + h / 2, w / 2, h / 2, 0, TAU, 160), close: true, fill: true }] },
  rrect: {
    cat: 2, name: 'Zaokrąglony prostokąt', fn: (x, y, w, h) => {
      const r = Math.min(w, h) * .16, q = Math.PI / 2, a = (cx, cy, s) => arcPts(cx, cy, r, r, s, s + q, 14);
      return [{ p: [...a(x + w - r, y + r, -q), ...a(x + w - r, y + h - r, 0), ...a(x + r, y + h - r, q), ...a(x + r, y + r, 2 * q)], close: true, fill: true }];
    }
  },
  semicircle: { cat: 2, name: 'Półkole', fn: (x, y, w, h) => [{ p: arcPts(x + w / 2, y + h, w / 2, h, Math.PI, TAU), close: true, fill: true }] },
  quarter: { cat: 2, name: 'Ćwiartka koła', fn: (x, y, w, h) => [{ p: [[x, y + h], ...arcPts(x, y + h, w, h, -Math.PI / 2, 0)], close: true, fill: true }] },
  cuboid: { cat: 3, name: 'Prostopadłościan', pts: box8.slice(0, 7), lines: boxLines },
  cuboid2: { cat: 3, name: 'Prostopadłościan z krawędziami', pts: box8, lines: boxLines, hid: boxHid },
  cylinder: { cat: 3, name: 'Walec', fn: (x, y, w, h) => ellBand(x, y, w, h, w / 2, w / 2, Math.min(w * .16, h / 4)) },
  oblique: { cat: 3, name: 'Równoległościan', pts: [[.18, .22], [.78, .22], [.6, 1], [0, 1], [.4, 0], [1, 0], [.82, .78], [.22, .78]], lines: boxLines, hid: boxHid },
  pyramid: { cat: 3, name: 'Ostrosłup czworokątny', pts: [[.5, 0], [0, 1], [.7, 1], [1, .72], [.3, .72]], lines: [[0, 1, 2, 3, 0], [0, 2]], hid: [[1, 4, 3], [4, 0]] },
  cone: { cat: 3, name: 'Stożek', fn: (x, y, w, h) => ellBand(x, y, w, h, 0, w / 2, Math.min(w * .14, h / 4)) },
  sphere: {
    cat: 3, name: 'Kula', fn: (x, y, w, h) => { const c = [x + w / 2, y + h / 2]; return [{ p: arcPts(...c, w / 2, h / 2, 0, TAU, 160), close: true, fill: true }, { p: arcPts(...c, w / 2, h * .14, 0, Math.PI) }, { p: arcPts(...c, w / 2, h * .14, Math.PI, TAU), hidden: true }]; }
  },
  tetra: { cat: 3, name: 'Czworościan', pts: [[.45, 0], [0, .75], [.62, 1], [1, .62]], lines: [[0, 1, 2, 3, 0], [0, 2]], hid: [[1, 3]] },
  tprism: { cat: 3, name: 'Graniastosłup trójkątny', pts: [[0, .25], [.3, 1], [0, .9], [.7, 0], [1, .75], [.7, .65]], lines: [[0, 3, 4, 1, 0], [0, 2, 1]], hid: [[3, 5, 4], [5, 2]] },
  hpyramid: { cat: 3, name: 'Ostrosłup sześciokątny', pts: [[.5, 0], [0, .84], [.25, 1], [.75, 1], [1, .84], [.75, .68], [.25, .68]], lines: [[0, 1, 2, 3, 4, 0], [0, 2], [0, 3]], hid: [[1, 6, 5, 4], [6, 0], [5, 0]] },
  hprism: { cat: 3, name: 'Graniastosłup sześciokątny', pts: [[0, .13], [.25, .26], [.75, .26], [1, .13], [.75, 0], [.25, 0], [0, .87], [.25, 1], [.75, 1], [1, .87], [.75, .74], [.25, .74]], lines: [[0, 1, 2, 3, 4, 5, 0], [0, 6, 7, 8, 9, 3], [1, 7], [2, 8]], hid: [[6, 11, 10, 9], [5, 11], [4, 10]] },
  octa: { cat: 3, name: 'Ośmiościan', pts: [[.5, 0], [0, .5], [.38, .62], [1, .5], [.62, .38], [.5, 1]], lines: [[0, 1, 5, 3, 0], [0, 2, 5], [1, 2, 3]], hid: [[1, 4, 3], [0, 4, 5]] },
  frustum: { cat: 3, name: 'Ostrosłup ścięty', pts: [[.22, .1], [.6, .1], [.8, 0], [.42, 0], [0, 1], [.75, 1], [1, .78], [.25, .78]], lines: [[0, 1, 2, 3, 0], [0, 4, 5, 6, 2], [1, 5]], hid: [[4, 7, 6], [7, 3]] },
  tcone: { cat: 3, name: 'Stożek ścięty', fn: (x, y, w, h) => ellBand(x, y, w, h, w * .28, w / 2, Math.min(w * .14, h / 4)) },
  wave: { ...curve([[0, 1], [.28, 0], [.62, .75], [1, .1]]), name: 'Fala' },
  bell: { ...curve([[0, 1], [.28, .62], [.5, 0], [.72, .62], [1, 1]]), name: 'Dzwon' },
  cubic: { ...curve([[0, 1], [.2, .62], [.5, .5], [.8, .38], [1, 0]]), name: 'Krzywa sześcienna' },
  parabola: { ...curve([[0, 0], [.25, .75], [.5, 1], [.75, .75], [1, 0]]), name: 'Parabola' },
};

function hull(p) {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = a => { const r = []; for (const q of a) { while (r.length > 1 && cr(r[r.length - 2], r[r.length - 1], q) <= 0) r.pop(); r.push(q); } r.pop(); return r; };
  return [...half(s), ...half(s.reverse())];
}

// Wszystkie linie obiektu w jego nieobróconym układzie: {p, close, hidden, fill, nostroke}
const cache = new WeakMap();
export function polys(o) {
  let r = cache.get(o); if (!r) cache.set(o, r = build(o)); return r;
}
function build(o) {
  const rect = () => [{ p: [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]], close: true, fill: true }];
  if (o.type === 'pen') {
    const p = localPts(o); if (p.length < 3) return [{ p, fill: true }];
    const out = [p[0]];
    for (let i = 1; i < p.length - 1; i++) {
      const a = i === 1 ? p[0] : [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2, (p[i - 1][2] + p[i][2]) / 2];
      const c = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2, (p[i][2] + p[i + 1][2]) / 2];
      for (let s = 1; s <= 5; s++) { const t = s / 5, u = 1 - t; out.push([0, 1, 2].map(j => u * u * a[j] + 2 * u * t * p[i][j] + t * t * c[j])); }
    }
    return [{ p: out, fill: true }];
  }
  if (o.type === 'line' || o.type === 'polyline') return [{ p: localPts(o), fill: o.type === 'polyline' }];
  if (o.type === 'curve' || o.type === 'connector') return [{ p: catmull(localPts(o)), fill: o.type === 'curve' }];
  if (o.type === 'arc') {
    const [c, s] = localPts(o), r = dist(c, s), a = Math.atan2(s[1] - c[1], s[0] - c[0]);
    const p = arcPts(c[0], c[1], r, r, a, a + o.sweep, 120);
    return o.radii ? [{ p: [c, ...p], close: true, fill: true }] : [{ p, fill: true }];
  }
  if (o.type === 'shape') {
    const d = SHAPES[o.kind] || SHAPES.rect;
    if (d.fn) return d.fn(o.x, o.y, o.w, o.h);
    const p = localPts(o);
    if (d.smooth) return [{ p: catmull(p), fill: true }];
    if (!d.lines) return [{ p, close: true, fill: true }];
    return [{ p: hull(p), close: true, fill: true, nostroke: true }, ...d.lines.map(l => ({ p: l.map(i => p[i]) })), ...(d.hid || []).map(l => ({ p: l.map(i => p[i]), hidden: true }))];
  }
  return rect();
}

export function arcFit(o, c, s, sweep) {
  const r = dist(c, s), a = Math.atan2(s[1] - c[1], s[0] - c[0]);
  const ext = [...arcPts(c[0], c[1], r, r, a, a + sweep, 120), ...(o.radii ? [c] : [])];
  return { ...fitPts(o, [c, s], ext), sweep };
}

const boxCache = new WeakMap();
export function aabb(o) {
  let b = boxCache.get(o);
  if (!b) {
    const isBox = !o.pts && !(o.type === 'shape');
    const pts = isBox || !o.rot ? [[o.x, o.y], [o.x + o.w, o.y], [o.x + o.w, o.y + o.h], [o.x, o.y + o.h]] : polys(o).flatMap(l => l.p);
    boxCache.set(o, b = bounds(pts.map(p => toWorld(o, p))));
  }
  return b;
}
export const segDist = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
export const inside = (p, poly) => {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
};
export const isBoxType = o => ['text', 'sticky', 'image', 'video'].includes(o.type);
export function hit(o, world, tol) {
  const b = aabb(o), m = tol + (o.width || 0) / 2;
  if (world[0] < b.x - m || world[0] > b.x + b.w + m || world[1] < b.y - m || world[1] > b.y + b.h + m) return false;
  const p = toLocal(o, world);
  if (isBoxType(o)) return p[0] >= o.x - tol && p[0] <= o.x + o.w + tol && p[1] >= o.y - tol && p[1] <= o.y + o.h + tol;
  for (const l of polys(o)) {
    if (l.fill && (o.fill || (o.type === 'shape' && o.text)) && inside(p, l.p)) return true;
    if (l.nostroke) continue;
    if (l.p.length === 1 && dist(p, l.p[0]) <= m) return true;
    for (let i = 1; i < l.p.length; i++) if (segDist(p, l.p[i - 1], l.p[i]) <= m) return true;
    if (l.close && segDist(p, l.p[l.p.length - 1], l.p[0]) <= m) return true;
  }
  return false;
}
// Punkty przyłączenia łącznika, znormalizowane do ramki
export function anchors(o) {
  const d = o.type === 'shape' && SHAPES[o.kind];
  if (o.kind === 'ellipse' || o.kind === 'sphere') return Array.from({ length: 8 }, (_, i) => [.5 + .5 * Math.cos(TAU * i / 8), .5 + .5 * Math.sin(TAU * i / 8)]);
  if (d && d.pts && !d.smooth && !d.lines) { const p = o.pts; return p.flatMap((q, i) => { const n = p[(i + 1) % p.length]; return [[q[0], q[1]], [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]]; }); }
  return [[0, 0], [.5, 0], [1, 0], [1, .5], [1, 1], [.5, 1], [0, 1], [0, .5]];
}
export const anchorPos = (o, a) => toWorld(o, [o.x + a[0] * o.w, o.y + a[1] * o.h]);

// ---------- pisak: wygładzanie jak w iDroo ----------
// Punkty z myszy zbieramy według tych samych reguł co iDroo, dopasowujemy do nich krzywe Béziera (metoda Schneidera)
// z tymi samymi tolerancjami, a gotowe krzywe zamrażamy jedna po drugiej, więc narysowana część nie przeskakuje.
// ps = ile jednostek tablicy przypada na jeden piksel ekranu urządzenia.
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1]], vadd = (a, b) => [a[0] + b[0], a[1] + b[1]], vmul = (a, s) => [a[0] * s, a[1] * s], vdot = (a, b) => a[0] * b[0] + a[1] * b[1];
const vnorm = v => { const l = Math.hypot(v[0], v[1]); return l > 0 ? [v[0] / l, v[1] / l] : [0, 0]; }, clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const bez = (c, t) => { const s = 1 - t; return [0, 1].map(j => s * s * s * c[0][j] + 3 * s * s * t * c[1][j] + 3 * s * t * t * c[2][j] + t * t * t * c[3][j]); };
const W_MIN = .35, W_MAX = 1.35, toWeight = p => W_MIN + clampN(p, 0, 1) * (W_MAX - W_MIN);
function fitCubic(P, a, b, tl, tr, ps, out) {
  const n = b - a + 1;
  if (n === 2) { const d = dist(P[a], P[b]) / 3; out.push({ c: [P[a], vadd(P[a], vmul(tl, d)), vadd(P[b], vmul(tr, d)), P[b]], a, b }); return; }
  let len = 0; for (let i = a; i < b; i++) len += dist(P[i], P[i + 1]);
  // dopuszczalny błąd (kwadrat odległości): rośnie z odstępem między punktami, czyli z szybkością ręki
  const avg = n > 4 ? len / n : len / 2, tol = Math.max(ps * 2, avg ** 1.4), loose = tol ** 1.3;
  const param = () => { const u = [0]; for (let i = a + 1; i <= b; i++) u.push(u[u.length - 1] + dist(P[i], P[i - 1])); return u.map(x => x / (u[u.length - 1] || 1)); };
  const gen = u => {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
    for (let i = 0; i < n; i++) {
      const t = u[i], s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t, A1 = vmul(tl, b1), A2 = vmul(tr, b2);
      const r = vsub(P[a + i], vadd(vmul(P[a], b0 + b1), vmul(P[b], b2 + b3)));
      c00 += vdot(A1, A1); c01 += vdot(A1, A2); c11 += vdot(A2, A2); x0 += vdot(A1, r); x1 += vdot(A2, r);
    }
    const det = c00 * c11 - c01 * c01 || c00 * c11 * 1e-11; let al = (x0 * c11 - c01 * x1) / det, ar = (c00 * x1 - x0 * c01) / det;
    if (!(al >= 0) || !(ar >= 0)) al = ar = dist(P[a], P[b]) / 3;
    return [P[a], vadd(P[a], vmul(tl, al)), vadd(P[b], vmul(tr, ar)), P[b]];
  };
  const err = (c, u) => { let m = 0, at = Math.floor((a + b + 1) / 2); for (let i = a + 1; i < b; i++) { const d = vsub(bez(c, u[i - a]), P[i]), e = vdot(d, d); if (e >= m) { m = e; at = i; } } return [m, at]; };
  const ok = c => { const g = dist(c[0], c[3]) * .65; return dist(c[0], c[1]) < g && dist(c[3], c[2]) < g; };
  let u = param(), c = gen(u), [m, at] = err(c, u);
  if (m < tol && ok(c)) { out.push({ c, a, b }); return; }
  if (m < loose) {
    let best = null, bm = tol;
    for (let k = 0; k < 8; k++) {
      u = u.map((t, i) => { // jeden krok Newtona: lepsze dopasowanie parametru do punktu
        const q = bez(c, t), d1 = [0, 1].map(j => 3 * ((1 - t) ** 2 * (c[1][j] - c[0][j]) + 2 * (1 - t) * t * (c[2][j] - c[1][j]) + t * t * (c[3][j] - c[2][j]))), d2 = [0, 1].map(j => 6 * ((1 - t) * (c[2][j] - 2 * c[1][j] + c[0][j]) + t * (c[3][j] - 2 * c[2][j] + c[1][j])));
        const r = vsub(q, P[a + i]), den = vdot(d1, d1) + vdot(r, d2); return den ? t - vdot(r, d1) / den : t;
      });
      c = gen(u); [m, at] = err(c, u); if (m < bm && ok(c)) { best = c; bm = m; }
    }
    if (best) { out.push({ c: best, a, b }); return; }
  }
  const e1 = at > 0 ? vsub(P[at - 1], P[at]) : [.01, 0], e2 = at < P.length - 1 ? vsub(P[at], P[at + 1]) : [.01, 0], tc = vnorm(vadd(e1, e2));
  if (at > a) fitCubic(P, a, at, tl, tc, ps, out); if (at < b) fitCubic(P, at, b, vmul(tc, -1), tr, ps, out);
}
// kolejne krzywe dla odcinka surowych próbek; hat = kierunek końca zamrożonej części (ciągłość)
function fitRun(S, hat, ps) {
  const P = S.map(x => x.p); if (P.length === 1) return { pts: [[...P[0], S[0].w], [...P[0], S[0].w], [...P[0], S[0].w], [...P[0], S[0].w]], last: [0] };
  const tl = hat ? vmul(hat, -1) : vnorm(vsub(P[1], P[0])), e = P.length - 1, q1 = P[e - 1], q2 = e > 1 ? P[e - 2] : q1, q3 = e > 2 ? P[e - 3] : q2;
  const tr = vnorm(vsub([q1[0] / 2 + q2[0] / 3 + q3[0] / 6, q1[1] / 2 + q2[1] / 3 + q3[1] / 6], P[e])), cs = []; fitCubic(P, 0, e, tl, tr, ps, cs);
  const wAt = i => S[clampN(i, 0, S.length - 1)].w, frac = (a, b, f) => wAt(Math.round(a + (b - a) * f)), pts = [];
  for (const [k, { c, a, b }] of cs.entries()) { const w = [wAt(a), b > a ? frac(a, b, 1 / 3) : wAt(a), b > a ? frac(a, b, 2 / 3) : wAt(b), wAt(b)]; if (!k) pts.push([...c[0], w[0]]); pts.push([...c[1], w[1]], [...c[2], w[2]], [...c[3], w[3]]); }
  return { pts, last: cs.map(x => x.b) };
}
// Pisak: add() przy każdym ruchu, curves() to punkty kontrolne kolejnych krzywych [x, y, grubość] (co trzy punkty nowa krzywa)
export function ink(p, time, pressure) {
  const hasP = v => typeof v === 'number' && Number.isFinite(v) && v > 1e-3;
  let lastW = hasP(pressure) ? toWeight(pressure) : toWeight(.5), started = hasP(pressure), pendingFirst = !started, hat = null, fixed = [], ps = 1;
  let raw = [{ p: [p[0], p[1]], t: time, w: lastW }], cur = fitRun(raw, null, 1).pts; const fixedS = { pts: [], n: 0 };
  const weight = (q, prev, t, pr) => {
    let a = lastW;
    if (hasP(pr)) a = toWeight(pr);
    else if (prev) { const v = dist(q, prev.p) / Math.max(ps, 1e-3) / Math.max(t - prev.t, 1), g = clampN(v / 1.1, 0, 1), k = g ? g ** .55 : 0; a = toWeight(clampN(.5 + (1 - k) * .15 - k * .15, 0, 1)); } // szybka kreska chudnie najwyżej do ok. 70% grubości
    const w = clampN(started ? lastW + (a - lastW) * .25 : a, W_MIN, W_MAX); if (!started && (hasP(pr) || prev)) started = true; return lastW = w;
  };
  const refit = () => {
    // dwa takie same punkty z rzędu oznaczają ostry zakręt: wszystko przed nim zamrażamy
    for (let i = 1; i < raw.length; i++) if (raw[i].p[0] === raw[i - 1].p[0] && raw[i].p[1] === raw[i - 1].p[1]) { const r = fitRun(raw.splice(0, i), hat, ps); fixed = fixed.length ? fixed.concat(r.pts.slice(1)) : r.pts; hat = null; break; }
    const r = fitRun(raw, hat, ps);
    if (r.last.length > 1 && raw.length > 3) { const c = r.pts.slice(0, 4); fixed = fixed.length ? fixed.concat(c.slice(1)) : c; raw.splice(0, r.last[0]); hat = vnorm(vsub(r.pts[3], r.pts[4])); cur = r.pts.slice(3); }
    else cur = r.pts;
  };
  return {
    add(q, t, pr, scale) {
      ps = scale; q = [q[0], q[1]]; const o = raw.length, last = raw[o - 1];
      if (Math.abs(q[0] - raw[0].p[0]) < 1e-8 && Math.abs(q[1] - raw[0].p[1]) < 1e-8) return false;
      const w = weight(q, last, t, pr); if (o === 1 && pendingFirst) { raw[0].w = w; pendingFirst = false; }
      const s = { p: q, t, w };
      if (o > 1) {
        const f = last.p, d = raw[o - 2].p, u = vsub(f, d), v = vsub(q, f), x = Math.hypot(...u), y = Math.hypot(...v);
        if (x > 0 && y > 0) {
          const b = Math.acos(clampN(vdot(u, v) / (x * y), -1, 1)), pause = b > Math.PI * .1 && t - last.t > 50, sharp = b > Math.PI * .35 && y > 3 * ps && x > 3 * ps;
          if (pause || sharp) raw.push({ ...last, p: [...last.p] }, { ...s, p: [...q] }); // zakręt albo przerwa: tu zaczyna się nowa krzywa
          if (x > ps * 1.5) raw.push(s); else raw[raw.length - 1] = s; // drobny ruch poprawia ostatni punkt
        } else raw[o - 1] = s;
      } else raw.push(s);
      refit(); return true;
    },
    curves: () => fixed.length ? fixed.concat(cur.slice(1)) : cur,
    // gęste punkty całej kreski; zamrożone krzywe próbkujemy tylko raz, więc długa kreska nie zwalnia
    points(width) {
      if (fixedS.n > fixed.length) { fixedS.pts = []; fixedS.n = 0; } if (fixed.length >= 4 && fixed.length > fixedS.n + 1) { sample(fixed, Math.max(0, fixedS.n - 1), fixedS.pts); fixedS.n = fixed.length; }
      const tail = sample(cur, 0, []); return finish(fixedS.pts.length ? fixedS.pts.concat(tail.slice(1)) : tail, width);
    },
  };
}
// Gęste punkty do narysowania: krzywe dzielone, aż będą płaskie (co najwyżej 8 podziałów)
function sample(C, from, out) {
  for (let r = from + 1; r + 2 < C.length; r += 3) {
    const st = [[C[r - 1], C[r], C[r + 1], C[r + 2], 0]];
    if (!out.length) out.push([...C[r - 1]]);
    while (st.length) {
      const [a, b, c, d, k] = st.pop(), flat = Math.max((3 * b[0] - 2 * a[0] - d[0]) ** 2 + (3 * b[1] - 2 * a[1] - d[1]) ** 2, (3 * c[0] - 2 * d[0] - a[0]) ** 2 + (3 * c[1] - 2 * d[1] - a[1]) ** 2) <= .04;
      if (k >= 8 || flat) { out.push([d[0], d[1], d[2]]); continue; }
      const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], ab = m(a, b), bc = m(b, c), cd = m(c, d), abc = m(ab, bc), bcd = m(bc, cd), mid = m(abc, bcd);
      st.push([mid, bcd, cd, d, k + 1], [a, ab, abc, mid, k + 1]);
    }
  }
  return out;
}
// zwężone końce jak w iDroo: na długości 3 grubości linii krzywa łagodnie wygasa do 0,2; zmienia tylko kopie punktów przy końcach
function finish(out, width) {
  if (out.length <= 3 && width > 0) { let L = 0; for (let i = 1; i < out.length; i++) L += dist(out[i], out[i - 1]); if (L <= width * .5) return out.map(p => [p[0], p[1], .8]); } // kropka
  if (width > 5 || out.length < 2) return out;
  const T = width * 3, ease = x => 1 - (1 - clampN(x, 0, 1)) ** 3, thin = (w, f) => w > .2 ? .2 + (w - .2) * f : w;
  // przy końcach dokładamy punkty co 1/5 długości zwężenia: inaczej prosta kreska (dwa punkty) chudłaby na całej długości
  const res = [out[0]], step = T / 5; let L = 0; for (let i = 1; i < out.length; i++) L += dist(out[i], out[i - 1]);
  for (let i = 1, s = 0; i < out.length; i++) {
    const a = out[i - 1], b = out[i], d = dist(a, b), nearEnd = s < T || s + d > L - T, k = nearEnd ? Math.min(40, Math.floor(d / step)) : 0;
    for (let j = 1; j <= k; j++) { const f = j / (k + 1); res.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); }
    res.push(b); s += d;
  }
  out = res.slice();
  const end = (i0, step) => {
    let l = 0; for (let i = i0 + step; i >= 0 && i < res.length && l < T; i += step) l += dist(res[i], res[i - step]); const e = Math.min(l, T); if (e <= 0) return;
    const r0 = T - e; res[i0] = [res[i0][0], res[i0][1], thin(res[i0][2], r0 / T)]; let s = 0;
    for (let i = i0 + step; i >= 0 && i < res.length && s < e; i += step) { s += dist(out[i], out[i - step]); res[i] = [res[i][0], res[i][1], thin(res[i][2], ease((s + r0) / T))]; }
  };
  end(0, 1); end(res.length - 1, -1); return res;
}
export const inkPoints = (C, width) => C.length < 4 ? C.map(p => [...p]) : finish(sample(C, 0, []), width);
