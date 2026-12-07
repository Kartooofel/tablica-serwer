export function h(tag, p = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k === 'svg') e.innerHTML = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false)); return e;
}
const S = (d, w = 2) => `<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`, P = d => `<path d="${d}" fill="currentColor"/>`;
const ICON = {
  undo: S('<path d="M8 4 4 8l4 4M4 8h10a5 5 0 0 1 0 10h-4"/>'), redo: S('<path d="m16 4 4 4-4 4M20 8H10a5 5 0 0 0 0 10h4"/>'),
  snap: S('<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'), float: S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.5h18"/>'),
  menu: S('<path d="M4 6h16M4 12h16M4 18h16"/>'), zoom: S('<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M10 7.5v5M7.5 10h5"/>'),
  people: P('M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9c0-4 4-6.500 8-6.500s8 2.500 8 6.500zM16 11a4 4 0 0 0 0-8c2 2 2 6 0 8Zm3 9h4c0-3-2-5-5-6 1 1.500 1 4 1 6z'),
  chat: P('M3 3h18v14H7l-4 4zM7 7v1.600h10V7zm0 4v1.600h7V11z').replace('/>', ' fill-rule="evenodd"/>'), share: S('<circle cx="18" cy="5" r="2"/><circle cx="6" cy="12" r="2"/><circle cx="18" cy="19" r="2"/><path d="m8 11 8-5M8 13l8 5"/>'),
  gear: S('<circle cx="12" cy="12" r="3.500"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/>', 2.6),
  keys: S('<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>'),
  auto: S('<circle cx="12" cy="12" r="8.500"/><path d="m8.800 16 3.200-8 3.200 8M10 13.500h4"/>', 1.7), sun: S('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'), moon: P('M14 3a9 9 0 1 0 7 12A8 8 0 0 1 14 3Z'),
  down: P('M6 9h12l-6 6z'), dots: P('M12 3.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm0 6.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm0 6.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'), x: S('<path d="m6 6 12 12M18 6 6 18"/>'),
  pointer: P('M5 2v18l4.600-4.500L12.500 22l2.800-1.200-2.900-6.300H19z'), hand: S('<path d="M7 13V6a1.500 1.500 0 0 1 3 0v5-7a1.500 1.500 0 0 1 3 0v7-6a1.500 1.500 0 0 1 3 0v7-4a1.500 1.500 0 0 1 3 0v7c0 4-2.500 6-6 6-3 0-4.500-1-6-3.500L4 14c-.8-1.500 1-2.600 2-1.500z"/>', 1.8),
  eraser: P('m14 4 6.500 6.500L12 19H7l-4-4zM13 20h8v1.800h-9.800z'), pen: S('<path d="M2 14c2-4 5-5 5-2s-3 4-1 5 3-1 4-2"/><path d="m11 15 8.500-8.500-2.500-2.500L8.500 12.500 8 16z" fill="currentColor"/>', 1.8), line: S('<path d="M5 19 19 5"/>', 2.8),
  arc: S('<circle cx="12" cy="5" r="2"/><path d="M11 7 6 21M13 7l5 14M8 15c2.500 1.500 5.500 1.500 8 0"/>', 1.9), polyline: S('<path d="M18 5 6 10l11 8"/><path d="M16.500 3.500h3v3h-3zM4.500 8.500h3v3h-3zM15.500 16.500h3v3h-3z" fill="currentColor"/>', 1.8),
  curve: S('<path d="M6 7v9a3 3 0 0 0 6 0V8a3 3 0 0 1 6 0v9"/><circle cx="6" cy="5" r="1.800"/><circle cx="18" cy="19" r="1.800"/>', 2.1), connector: S('<path d="m3 17 6-6 4 4 7-7M15 7.500h5.500V13"/>'),
  sticky: P('M3 4h18v11l-6 6H3zM8 8v2h3v7h2v-7h3V8z').replace('/>', ' fill-rule="evenodd"/>'), text: P('M2 4h13v3.200h-4.800V20H6.800V7.200H2zm11 5.500h9v3h-3V20h-3v-7.500h-3z'),
  image: P('M3 4h18v16H3zm3 13h12l-4-6-3 4-2-2.500zM8 7a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z').replace('/>', ' fill-rule="evenodd"/>'), video: P('M2 5h20v14H2zm8 3.500v7l6-3.500z').replace('/>', ' fill-rule="evenodd"/>'),
  pick: S('<path d="m13 7 4 4M15 9 6 18l-3 3 1-5 9-9"/><path d="m14 6 2.500-2.500a2.500 2.500 0 0 1 4 4L18 10z" fill="currentColor"/>', 1.8), bucket: S('<path d="m6 10 6-6 6.500 6.500L12 17a2 2 0 0 1-3 0l-3.500-3.500a2 2 0 0 1 .5-3.500zM6 10.500h12"/><path d="M20 13c1.500 2 1.500 3.500 0 3.500s-1.500-1.500 0-3.500z" fill="currentColor"/><path d="M4 21h16" stroke-width="3"/>', 1.8),
  stroke: S('<path d="m6 15 10-10 3 3L9 18H6z" fill="currentColor"/><path d="M4 21h16" stroke-width="3"/>', 1.5), tcolor: S('<path d="M7 16 12 3l5 13M9 12h6"/><path d="M4 21h16" stroke-width="3"/>'),
  left: S('<path d="M4 5h16M4 10h10M4 15h16M4 20h10"/>'), center: S('<path d="M4 5h16M7 10h10M4 15h16M7 20h10"/>'), right: S('<path d="M4 5h16M10 10h10M4 15h16M10 20h10"/>'), radii: S('<path d="M5 20V5a15 15 0 0 1 15 15z"/>'), write: S('<path d="M4 6h16M4 11h9M4 16h6"/><path d="m13 19 7-7 1.500 1.500-7 7H13z" fill="currentColor"/>', 1.8),
  full: S('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), minus: S('<path d="M5 12h14"/>'), plus: S('<path d="M5 12h14M12 5v14"/>'), mouse: S('<rect x="6" y="2.500" width="12" height="19" rx="6"/><path d="M6 10.500h12M12 3v7"/>'), map: P('m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6 0v12l6 2V7z').replace('/>', ' fill-rule="evenodd"/>'),
  pdf: S('<path d="M6 3h9l4 4v14H6zM9 12h7M9 16h5"/>'), crop: S('<path d="M7 2v15h15M2 7h15v15"/>'), clear: S('<path d="M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14"/>'), dup: S('<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M4 15V4h11"/>'), lock: S('<rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'), cut: S('<circle cx="6" cy="18" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="M7.500 16 17 3M16.500 16 7 3"/>'),
  paste: S('<path d="M8 5H5v16h14V5h-3"/><rect x="8" y="3" width="8" height="4"/>'), group: S('<path d="M10 8H7a4 4 0 0 0 0 8h3M14 8h3a4 4 0 0 1 0 8h-3M8 12h8"/>'), ungroup: S('<path d="M10 8H7a4 4 0 0 0 0 8h3M14 8h3a4 4 0 0 1 0 8h-3M5 3l14 18"/>'), front: S('<rect x="9" y="4" width="11" height="11" fill="currentColor"/><path d="M6 9H4v11h11v-2"/>'), back: S('<rect x="4" y="9" width="11" height="11" stroke-dasharray="2 3"/><path d="M9 6V4h11v11h-2"/>'), snip: S('<path d="M4 4h16v10M4 4v16h9M17 15v6M14 18h6"/>'),
  alL: S('<path d="M4 3v18M8 7h12M8 15h7"/>'), alC: S('<path d="M12 3v18M6 7h12M8 16h8"/>'), alR: S('<path d="M20 3v18M4 7h12M9 15h7"/>'), alT: S('<path d="M3 4h18M8 8v12M16 8v7"/>'), alM: S('<path d="M3 12h18M8 6v12M16 8v8"/>'), alB: S('<path d="M3 20h18M8 4v12M16 9v7"/>'), disH: S('<path d="M4 3v18M20 3v18M12 7v10"/>'), disV: S('<path d="M3 4h18M3 20h18M7 12h10"/>'),
  laser: S('<path d="m3 21 9-9"/><circle cx="15" cy="9" r="2" fill="currentColor"/><path d="M15 3v2M21 9h-2M19.500 4.500 18 6M19.500 13.500 18 12"/>'), open: S('<path d="M13 4h7v7M20 4l-9 9M18 14v6H4V6h6"/>'), edit: S('<path d="m4 20 1-5L16 4l4 4L9 19z"/>'), print: S('<path d="M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7z"/>'), star: S('<path d="m12 3 2.700 6 6.300.600-4.800 4.300 1.500 6.400L12 17l-5.700 3.300 1.500-6.400L3 9.600 9.300 9z"/>'), reset: S('<path d="M5 5h10M10 5v7M4 20l14-14M14 20h6"/>'),
  prev: S('<path d="m15 5-7 7 7 7"/>'), next: S('<path d="m9 5 7 7-7 7"/>'), upload: S('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'), none: S('<circle cx="12" cy="12" r="8.500"/><path d="m6 18 12-12"/>'), check: S('<path d="m4 12 5 5L20 6"/>', 3),
};
// ikony narzędzi: jedna rodzina, cienka kreska
Object.assign(ICON, Object.fromEntries(Object.entries({
  pointer: '<path d="m5 4 14 6.200-6 2.300L10.700 19z"/>', hand: '<path d="M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500"/>',
  eraser: '<path d="m8.500 19-4-4a1.800 1.800 0 0 1 0-2.500l8-8a1.800 1.800 0 0 1 2.500 0l4.500 4.500a1.800 1.800 0 0 1 0 2.500L12 19zM8.500 8.500l7 7M8 19h12"/>', pen: '<path d="m4 20 1.200-4.800L16 4.400a2 2 0 0 1 2.800 0l.8.8a2 2 0 0 1 0 2.800L8.800 18.800zM14 6.500l3.500 3.500"/>',
  line: '<path d="M5 19 19 5"/>', arc: '<path d="M4 18A14 14 0 0 1 18 4"/><circle cx="18" cy="18" r="1.600"/><path d="M16.500 16.500 9 9" stroke-dasharray="2 2.800"/>', polyline: '<path d="m3 17 5.500-10 6 10L21 7"/>',
  curve: '<path d="M3 15C6 3 10 3 12 12s6 9 9-3"/>', connector: '<rect x="3" y="3" width="6" height="6" rx="1.500"/><path d="M6 9v5a3 3 0 0 0 3 3h11M16.500 13.500 20 17l-3.500 3.500"/>',
  sticky: '<path d="M5 4h14a1 1 0 0 1 1 1v9l-6 6H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM20 14h-5a1 1 0 0 0-1 1v5"/>', text: '<path d="M5 7V4.500h14V7M12 4.500v15M9 19.500h6"/>',
  image: '<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><circle cx="8.500" cy="9.500" r="1.500"/><path d="m4 17 5-4 3 2.500 4-4.500 4.500 4.500"/>', video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  pick: '<path d="m13 6 5 5M11 8l5 5-7 7H4v-5zM14.500 7.500l2.300-2.800a1.800 1.800 0 0 1 2.600 2.600l-2.900 2.200"/>', people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.300.8 3.500 2.700 3.500 5.500"/>',
  chat: '<path d="M6 4h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-6l-5 4v-4H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/>', gear: '<rect x="3.500" y="3.500" width="17" height="17" rx="2.500"/><path d="M3.500 9.200h17M3.500 14.800h17M9.200 3.500v17M14.800 3.500v17"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>', map: '<path d="m3.500 6 5.500-2 6 2 5.500-2v14L15 20l-6-2-5.500 2zM9 4v14M15 6v14"/>', bucket: '<path d="m5 12 7-7 7 7-5.500 5.500a2 2 0 0 1-3 0zM5 12h14M9.500 2.500l2.500 2.500"/>', down: '<path d="m7 10 5 5 5-5"/>',
}).map(([k, d]) => [k, S(d, 1.8)])));
export const svg = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ''}</svg>`;

// ---------- kolory ----------
export const parse = c => { if (!c) return [0, 0, 0, 0]; const m = /rgba?\(([^)]+)\)/.exec(c); if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; } return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(1); };
export const fmt = ([r, g, b, a]) => a >= 1 ? '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('') : `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${+a.toFixed(2)})`;
const hsl = (H, s, l) => { const f = n => { const k = (n + H / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
const toHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; if (!d) return [0, 0, l]; return [(M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60, d / (1 - Math.abs(2 * l - 1)), l]; };
export const PALETTE = ['#000000', '#2e2e2e', '#5c5c5c', '#808080', '#adadad', '#d9d9d9', '#f3f1f7', '#ffffff', null,
  '#5f1414', '#7d2415', '#ab6a26', '#b3a52f', '#4d7d28', '#317585', '#17318f', '#5d1a84', '#941d6c', '#a82621', '#d23c25', '#ea9138', '#f9d548', '#79bd4a', '#55abc4', '#3f66e3', '#9a3bc8', '#d8439f',
  '#cb6f6b', '#e79d7e', '#efc37d', '#f8e79b', '#b3e391', '#b9e5ef', '#9aabe9', '#cb93e6', '#e7a2d3', '#f8d9dc', '#fbe1d5', '#fdf0df', '#fdf8df', '#eefbe6', '#e7f6fb', '#e7eafc', '#f3e5fb', '#fbe4f4'];
const FAV = 'tablica.fav'; const favs = () => JSON.parse(localStorage.getItem(FAV) || '[]');

export function colorPicker(value, onPick, close) {
  let cur = parse(value), [H, s, l] = toHsl(cur); if (!value) { s = .7; } let tab = 0;
  const root = h('div', { class: 'cp' }), cv = h('canvas', { width: 180, height: 90, class: 'cp-g' }), dot = h('i', { class: 'cp-dot' });
  const sat = h('input', { type: 'range', min: '0', max: '100', 'aria-label': 'Nasycenie' }), al = h('input', { type: 'range', min: '0', max: '100', class: 'cp-a', 'aria-label': 'Przezroczystość' }), prev = h('div', { class: 'cp-prev chk' }, h('i')), grid = h('div', { class: 'cp-grid' });
  const paint = () => {
    const g = cv.getContext('2d'), d = g.createImageData(180, 90);
    for (let y = 0; y < 90; y++) for (let x = 0; x < 180; x++) { const c = hsl(x * 2, s, 1 - y / 89), i = (y * 180 + x) * 4; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); dot.style.left = H / 3.6 + '%'; dot.style.top = (1 - l) * 100 + '%'; sat.value = s * 100; al.value = cur[3] * 100;
    prev.firstChild.style.background = fmt(cur); al.style.setProperty('--c', fmt([...cur.slice(0, 3), 1])); sat.style.setProperty('--c', fmt([...hsl(H, 1, .5), 1]));
  };
  const emit = () => { paint(); onPick(cur[3] ? fmt(cur) : null); };
  const swatches = () => {
    grid.replaceChildren(...(tab ? favs() : PALETTE).map(c => h('button', {
      class: 'sw chk' + ((c || null) === (value || null) ? ' on' : ''), 'data-color': c || 'none', 'aria-label': c || 'Przezroczysty',
      onclick: () => { value = c; cur = parse(c); if (c) [H, s, l] = toHsl(cur); swatches(); emit(); }, ondblclick: close,
      oncontextmenu: e => { e.preventDefault(); if (tab) { localStorage.setItem(FAV, JSON.stringify(favs().filter(f => f !== c))); swatches(); } },
    }, h('i', { style: `background:${c || 'transparent'}` }))),
      ...(tab ? [h('button', { class: 'sw add', 'aria-label': 'Dodaj bieżący kolor', onclick: () => { const c = cur[3] ? fmt(cur) : null; if (c) localStorage.setItem(FAV, JSON.stringify([...new Set([...favs(), c])].slice(-44))); swatches(); } }, '+')] : []));
  };
  const drag = e => { const r = cv.getBoundingClientRect(); H = Math.max(0, Math.min(359.9, (e.clientX - r.left) / r.width * 360)); l = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height)); cur = [...hsl(H, s, l), cur[3] || 1]; emit(); };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); drag(e); cv.onpointermove = drag; }; cv.onpointerup = () => { cv.onpointermove = null; };
  sat.oninput = () => { s = sat.value / 100; cur = [...hsl(H, s, l), cur[3] || 1]; emit(); }; al.oninput = () => { cur[3] = al.value / 100; emit(); };
  const tabs = ['Domyślne', 'Ulubione'].map((t, i) => h('button', { class: i ? '' : 'on', onclick: () => { tab = i; tabs.forEach((b, j) => b.classList.toggle('on', j === i)); swatches(); } }, t));
  root.append(h('div', { class: 'tabs' }, tabs), grid, h('div', { class: 'cp-wrap' }, cv, dot), h('div', { class: 'cp-b' }, prev, h('div', {}, sat, al))); swatches(); paint(); return root;
}
export function penIcon(s) { // próbka kreski w kolorze i grubości pisaka
  const w = Math.max(2, Math.min(11, (s.width || 3) * .8)), [r, g, b, a] = parse(s.stroke), da = { dot: '0.1 5', dash: '6 5', dashdot: '7 4 .1 4', dashdotdot: '7 4 .1 4 .1 4' }[s.dash];
  return `<svg width="30" height="24" viewBox="0 0 30 24" aria-hidden="true"><path d="M5 15c4-9 7-9 10-3s6 5 10-3" fill="none" stroke="rgb(${r},${g},${b})" stroke-opacity="${Math.max(.35, a)}" stroke-width="${w}" stroke-linecap="round"${da ? ` stroke-dasharray="${da}"` : ''}/></svg>`;
}
export const dashSvg = (d, w = 44) => {
  const a = { dot: '0 6', dash: '10 8', dashdot: '9 6 0 6', dashdotdot: '9 6 0 5 0 6' }[d] || '';
  return `<svg width="${w}" height="16" viewBox="0 0 44 16"><path d="${d === 'hand' ? 'M2 10C12 2 20 13 42 6' : 'M2 8h40'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="${a}"/></svg>`;
};
export const capSvg = (k, flip) => `<svg width="20" height="16" viewBox="0 0 20 16"${flip ? ' style="transform:scaleX(-1)"' : ''}><path d="M0 8h${k === 'ring' ? 8 : 12}" stroke="currentColor" stroke-width="2.500"/>${{ arrow: '<path d="M19 8 9 2l3 6-3 6z" fill="currentColor"/>', tail: '<path d="m7 8 11-6-3 6 3 6z" fill="currentColor"/>', dot: '<circle cx="13" cy="8" r="4.500" fill="currentColor"/>', ring: '<circle cx="13" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/>', square: '<path d="M9 4h8v8H9z" fill="currentColor"/>' }[k] || '<path d="M10 8h6" stroke="currentColor" stroke-width="2.500"/>'}</svg>`;

// ---------- PDF z obrazów JPEG ----------
export function makePdf(pages) { // [{jpeg:Uint8Array, pw, ph, w, h}] (w,h w punktach)
  const enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, f) => { off[n] = len; put(`${n} 0 obj\n`); f(); put('\nendobj\n'); };
  put('%PDF-1.4\n'); obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => put(`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  pages.forEach((p, i) => {
    const n = 3 + i * 3, c = `q ${p.w.toFixed(2)} 0 0 ${p.h.toFixed(2)} 0 0 cm /I Do Q`;
    obj(n, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${p.w.toFixed(2)} ${p.h.toFixed(2)}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`));
    obj(n + 1, () => put(`<</Length ${c.length}>>stream\n${c}\nendstream`));
    obj(n + 2, () => { put(`<</Type/XObject/Subtype/Image/Width ${p.pw}/Height ${p.ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpeg.length}>>stream\n`); put(p.jpeg); put('\nendstream'); });
  });
  const x = len, N = 3 + pages.length * 3; put(`xref\n0 ${N}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
// ---------- IndexedDB ----------
const db = () => new Promise((ok, no) => { const r = indexedDB.open('tablica', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export const kvGet = async k => { const d = await db(); return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const kvSet = async (k, v) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); };
