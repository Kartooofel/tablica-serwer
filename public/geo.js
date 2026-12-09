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
      const q = [b.w ? (p[0] - b.x) / b.w : 0, b.h ? (p[1] - b.y) / b.h : 0];
      if (p[2] !== undefined) q.push(p[2]);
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

// ---------- wygładzanie pisma ----------
// Do surowych punktów z myszy dopasowujemy krzywe Béziera (metoda Schneidera), tolerując drgania ręki,
// a potem próbkujemy je gęsto. Liczymy w pikselach ekranu, więc pismo wygładza się tak samo przy każdym powiększeniu.
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1]], vadd = (a, b) => [a[0] + b[0], a[1] + b[1]], vmul = (a, s) => [a[0] * s, a[1] * s], vdot = (a, b) => a[0] * b[0] + a[1] * b[1];
const vnorm = v => { const l = Math.hypot(v[0], v[1]); return l > 1e-9 ? [v[0] / l, v[1] / l] : [0, 0]; };
const bez = (c, t) => { const s = 1 - t; return [0, 1].map(j => s * s * s * c[0][j] + 3 * s * s * t * c[1][j] + 3 * s * t * t * c[2][j] + t * t * t * c[3][j]); };
const bezD = (c, t) => { const s = 1 - t; return [0, 1].map(j => 3 * s * s * (c[1][j] - c[0][j]) + 6 * s * t * (c[2][j] - c[1][j]) + 3 * t * t * (c[3][j] - c[2][j])); };
const bezDD = (c, t) => [0, 1].map(j => 6 * (1 - t) * (c[2][j] - 2 * c[1][j] + c[0][j]) + 6 * t * (c[3][j] - 2 * c[2][j] + c[1][j]));
// kierunek od punktu i w stronę dir, uśredniony na kilku pikselach, żeby jedno drgnięcie go nie przekręciło
function tangent(P, i, dir, a, b) {
  let v = [0, 0]; for (let j = i + dir, n = 0; j >= a && j <= b && n < 4; j += dir, n++) { v = vadd(v, vnorm(vsub(P[j], P[i]))); if (dist(P[j], P[i]) > 6) break; }
  return vnorm(v);
}
function fitCubic(P, a, b, tl, tr, tol, out, depth) {
  const n = b - a + 1, L = dist(P[a], P[b]);
  if (n === 2 || L < 1e-6 && n < 4) { const d = L / 3; out.push({ c: [P[a], vadd(P[a], vmul(tl, d)), vadd(P[b], vmul(tr, d)), P[b]], a, b }); return; }
  let len = 0; const u = [0]; for (let i = a + 1; i <= b; i++) u.push(len += dist(P[i], P[i - 1])); for (let i = 0; i < n; i++) u[i] /= len || 1;
  // przy szybkim ruchu (rzadkie punkty) tolerancja rośnie, przy powolnym pisaniu zostaje ok. 1,5 px
  const seg = len / (n - 1), err2 = Math.max(2, seg ** 1.4) * tol, gen = u => {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0;
    for (let i = 0; i < n; i++) {
      const t = u[i], s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t, A1 = vmul(tl, b1), A2 = vmul(tr, b2);
      const r = vsub(P[a + i], vadd(vmul(P[a], b0 + b1), vmul(P[b], b2 + b3)));
      c00 += vdot(A1, A1); c01 += vdot(A1, A2); c11 += vdot(A2, A2); x0 += vdot(A1, r); x1 += vdot(A2, r);
    }
    const det = c00 * c11 - c01 * c01; let al = det ? (x0 * c11 - c01 * x1) / det : 0, ar = det ? (c00 * x1 - x0 * c01) / det : 0;
    if (!(al > L * 1e-3) || !(ar > L * 1e-3)) al = ar = L / 3;
    return [P[a], vadd(P[a], vmul(tl, al)), vadd(P[b], vmul(tr, ar)), P[b]];
  };
  const check = (c, u) => { let m = 0, at = (a + b) >> 1; for (let i = 1; i < n - 1; i++) { const d = vsub(bez(c, u[i]), P[a + i]), e = vdot(d, d); if (e > m) { m = e; at = a + i; } } return [m, at, dist(c[0], c[1]) < L * .65 + 1 && dist(c[3], c[2]) < L * .65 + 1]; };
  let c = gen(u), [m, at, sane] = check(c, u);
  if (m > err2 || !sane) for (let k = 0; k < 6 && m < err2 * 16; k++) {
    const v = u.map((t, i) => { const q = vsub(bez(c, t), P[a + i]), d1 = bezD(c, t), d2 = bezDD(c, t), den = vdot(d1, d1) + vdot(q, d2); return Math.min(1, Math.max(0, den ? t - vdot(q, d1) / den : t)); });
    const c2 = gen(v), r = check(c2, v); if (r[0] < m || !sane && r[2]) { c = c2; [m, at, sane] = r; u.splice(0, n, ...v); } if (m <= err2 && sane) break;
  }
  if (m <= err2 && sane) { out.push({ c, a, b }); return; }
  // za mało punktów, żeby dzielić dalej: bezpieczny łuk zamiast krzywej z wystrzelonymi uchwytami
  if (n <= 3 || depth > 30) { const d = L / 3; out.push({ c: sane ? c : [P[a], vadd(P[a], vmul(tl, d)), vadd(P[b], vmul(tr, d)), P[b]], a, b }); return; }
  at = Math.min(b - 1, Math.max(a + 1, at)); const tc = vnorm(vsub(P[at - 1], P[at + 1]));
  fitCubic(P, a, at, tl, tc, tol, out, depth + 1); fitCubic(P, at, b, vmul(tc, -1), tr, tol, out, depth + 1);
}
// raw: [[x, y, grubość], ...] w świecie, z = powiększenie; zwraca wygładzone punkty w świecie
export function smoothStroke(raw, z) {
  const P = [], W = []; for (const p of raw) { const q = [p[0] * z, p[1] * z]; if (P.length && dist(q, P[P.length - 1]) < .5) { W[W.length - 1] = p[2]; continue; } P.push(q); W.push(p[2]); }
  if (P.length < 3) return raw.map(p => [...p]);
  // ostre zakręty (np. w literach „k”, „z”) zostają ostre: tam krzywa się zaczyna od nowa
  const cut = [0], ang = i => { let j = i, k = i; while (j > 0 && dist(P[j], P[i]) < 5) j--; while (k < P.length - 1 && dist(P[k], P[i]) < 5) k++; if (j === i || k === i) return 0; return Math.acos(Math.max(-1, Math.min(1, vdot(vnorm(vsub(P[i], P[j])), vnorm(vsub(P[k], P[i])))))); };
  for (let i = 2; i < P.length - 2; i++) { const t = ang(i); if (t > 1.9 && t >= ang(i - 1) && t >= ang(i + 1) && dist(P[i], P[cut[cut.length - 1]]) > 8) cut.push(i); }
  cut.push(P.length - 1);
  const curves = []; for (let s = 1; s < cut.length; s++) { const a = cut[s - 1], b = cut[s]; fitCubic(P, a, b, tangent(P, a, 1, a, b), tangent(P, b, -1, a, b), 1, curves, 0); }
  const out = [[P[0][0] / z, P[0][1] / z, W[0]]];
  for (const { c, a, b } of curves) {
    const l = dist(c[0], c[1]) + dist(c[1], c[2]) + dist(c[2], c[3]), k = Math.max(1, Math.ceil(l / 1.5));
    for (let i = 1; i <= k; i++) { const t = i / k, q = bez(c, t), f = a + (b - a) * t, j = Math.floor(f), w = W[j] + ((W[Math.min(b, j + 1)] ?? W[j]) - W[j]) * (f - j); out.push([q[0] / z, q[1] / z, +w.toFixed(3)]); }
  }
  return out;
}
