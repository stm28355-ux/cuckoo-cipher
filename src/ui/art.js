// 貼り絵の部品。形はどれも「色紙を切って重ねる」：影 → 紙 → 紙の粒 → 明るいふち の4枚で1つの形を作る。
// 画像は使わず、その場で SVG を作る。顔は鳥だけに付ける（木や花には付けない）。
import { rngFrom, seedOf } from '../core/rng.js';

const f1 = (x) => Math.round(x * 10) / 10;
export const poly = (pts) => 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L') + 'Z';

// 紙1枚。d … 形、c … 色
export function cut(d, c, { sh = 1, cls = '', o = 1, tex = 1, extra = '' } = {}) {
  return `<g${cls ? ` class="${cls}"` : ''}${o < 1 ? ` opacity="${o}"` : ''} ${extra}>${sh ? `<path d="${d}" fill="#2a2030" opacity=".2" transform="translate(${1.3 * sh} ${2.4 * sh})"/>` : ''}<path d="${d}" fill="${c}"/>${tex ? `<path d="${d}" fill="url(#pp)"/>` : ''}<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".9"/></g>`;
}
// はさみで切った丸：細かい直線でできた、少しゆがんだ楕円
export function ell(cx, cy, rx, ry, rot = 0, n = 20, seed = 1, rough = 0.018) {
  const r = rngFrom(seedOf(cx, cy, rx, seed));
  const a = (rot * Math.PI) / 180;
  return poly(Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; const k = 1 + (r() - 0.5) * 2 * rough; const x = Math.cos(t) * rx * k; const y = Math.sin(t) * ry * k; return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; }));
}
// 葉・羽：2点を結ぶ、両はしのとがった形
export function leaf(x1, y1, x2, y2, w, bend = 0) {
  const dx = x2 - x1; const dy = y2 - y1; const L = Math.hypot(dx, dy) || 1; const nx = -dy / L; const ny = dx / L;
  const at = (t, k) => [x1 + dx * t + nx * (k * w + bend * Math.sin(Math.PI * t)), y1 + dy * t + ny * (k * w + bend * Math.sin(Math.PI * t))];
  const T = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1]; const K = [0, 0.3, 0.48, 0.5, 0.4, 0.2, 0];
  return poly([...T.map((t, i) => at(t, K[i])), ...T.slice(1, -1).map((t, i) => at(T[T.length - 2 - i], -K[T.length - 2 - i]))]);
}
export const band = (pts, w) => { // 太さが変わる帯（枝・尾）
  const L = []; const R = [];
  pts.forEach(([x, y, k = 1], i) => { const [px, py] = pts[Math.max(0, i - 1)]; const [qx, qy] = pts[Math.min(pts.length - 1, i + 1)]; const d = Math.hypot(qx - px, qy - py) || 1; const nx = (-(qy - py) / d) * w * k * 0.5; const ny = ((qx - px) / d) * w * k * 0.5; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); });
  return poly([...L, ...R]);
};

// ── 音の札：高さごとに 色・形・数字 が違う
export const NOTE_COLOR = [null, '#3d6fc4', '#2f9a72', '#e0a11b', '#e8743b', '#d8436a'];
const star = (cx, cy, r, n, k, rot = -90) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = ((rot + (i * 180) / n) * Math.PI) / 180; const q = i % 2 ? r * k : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }));
export const NOTE_SHAPE = [null,
  (x, y, r) => ell(x, y, r * 0.98, r * 0.98, 0, 14, 3, 0.01),                     // 1 丸い実
  (x, y, r) => poly([[x - r * 0.9, y - r * 0.8], [x + r * 0.95, y - r * 0.86], [x + r * 0.88, y + r * 0.86], [x - r * 0.94, y + r * 0.8]]), // 2 四角
  (x, y, r) => poly([[x, y - r * 1.16], [x + r * 1.1, y], [x, y + r * 1.16], [x - r * 1.1, y]]), // 3 ひし形
  (x, y, r) => poly([[x, y - r * 1.2], [x + r * 1.16, y + r * 0.86], [x - r * 1.16, y + r * 0.9]]), // 4 三角
  (x, y, r) => star(x, y, r * 1.28, 5, 0.6),                                         // 5 星
];
export function noteG(p, x, y, r, { num = true, cls = '' } = {}) {
  const ty = p === 4 ? y + r * 0.62 : y + r * 0.42;
  return `<g class="nt ${cls}" data-p="${p}" style="transform-origin:${f1(x)}px ${f1(y)}px">${cut(NOTE_SHAPE[p](x, y, r), NOTE_COLOR[p], { sh: r / 16, tex: r > 10 })}${num ? `<text x="${f1(x)}" y="${f1(ty)}" text-anchor="middle" font-size="${f1(r * 1.12)}" class="nn">${p}</text>` : ''}</g>`;
}
// 歌の線：横にならべ、高い音ほど上に置く。cell … 1音の幅、step … 高さ1つ分
export function staff(song, { cell = 22, step = 8, r = 9, cols = song.length, num = true, cls = '', ghost = false, pad = 4, lines = true } = {}) {
  const w = Math.max(cols, 1) * cell + pad * 2; const h = step * 4 + r * 2.7 + 4;
  const Y = (p) => r * 1.35 + 1 + (5 - p) * step;
  return `<svg class="staff ${cls}" width="${w}" height="${f1(h)}" viewBox="0 0 ${w} ${f1(h)}" aria-label="${song.join(' ')}">${lines ? [1, 2, 3, 4, 5].map((p) => `<line x1="2" x2="${w - 2}" y1="${f1(Y(p))}" y2="${f1(Y(p))}" class="ln"/>`).join('') : ''}${song.map((p, i) => noteG(p, pad + (i + 0.5) * cell, Y(p), r, { num, cls: ghost ? 'gh' : '' })).join('')}</svg>`;
}
// とても長い歌（こだま谷）：細い色の棒で全部見せる
export function ribbon(song, w = 520, h = 60) {
  const n = song.length || 1; const max = Math.min(n, 900); const cw = w / max;
  return `<svg class="ribbon" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${song.slice(0, max).map((p, i) => `<rect x="${f1(i * cw)}" y="${f1(h - (h * p) / 5)}" width="${Math.max(0.6, cw * 0.86).toFixed(2)}" height="${f1((h * p) / 5)}" fill="${NOTE_COLOR[p]}"/>`).join('')}</svg>`;
}

// ── 鳥。右を向いた 200×200 の絵。体の形・尾・くちばし・頭の飾り・模様を1羽ずつ変える
const eye = (x, y, r = 5, ring = '') => `${ring ? cut(ell(x, y, r * 1.7, r * 1.7, 0, 14), ring, { sh: 0.4, tex: 0 }) : ''}<g class="b-eye" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="${r}" fill="#241c22"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.36}" fill="#fff"/></g>`;
const beak = (x, y, len, w, c, c2 = c, down = 0) => `<g class="b-up" style="transform-origin:${x}px ${y}px">${cut(poly([[x - 3, y - w], [x + len, y + down], [x - 3, y + 1]]), c, { sh: 0.5 })}</g><g class="b-lo" style="transform-origin:${x}px ${y}px">${cut(poly([[x - 3, y], [x + len * 0.82, y + down + 1], [x - 3, y + w * 0.8]]), c2, { sh: 0.5 })}</g>`;
const legs = (x, y, c = '#8a5a34', h = 18) => [x, x + 14].map((q) => `<path d="M${q} ${y}l-2 ${h}m0 0l-7 3m7-3l8 3" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`).join('');
const cheek = (x, y, c = '#f08a86', r = 6) => cut(ell(x, y, r, r * 0.8, 0, 12), c, { sh: 0, o: 0.8 });
const feathers = (x, y, ang, n, len, w, cs, spread = 9) => Array.from({ length: n }, (_, i) => { const a = ((ang + (i - (n - 1) / 2) * spread) * Math.PI) / 180; return cut(leaf(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, w), cs[i % cs.length], { sh: 0.7 }); }).join('');
const wing = (cx, cy, c, tip, s = 1, rot = 0) => `<g class="b-wing" style="transform-origin:${cx + 14 * s}px ${cy - 8 * s}px">${cut(leaf(cx + 26 * s, cy - 14 * s, cx - 46 * s, cy + 14 * s + rot, 40 * s, -4), c)}${[0, 1, 2].map((i) => cut(leaf(cx + (8 - i * 10) * s, cy + (0 + i * 3) * s, cx - (40 + i * 5) * s, cy + (8 + i * 6 + rot) * s, 11 * s), i % 2 ? c : tip, { sh: 0.5 })).join('')}</g>`;

function body(o) {
  const { b, belly, bx = 96, by = 116, rx = 45, ry = 38, rot = -18 } = o;
  return `<g class="b-body">${cut(ell(bx, by, rx, ry, rot, 24), b)}${cut(ell(bx + rx * 0.26, by + ry * 0.24, rx * 0.66, ry * 0.68, rot - 12, 20), belly, { sh: 0.5 })}`;
}
const head = (x, y, r, c, inner) => `<g class="b-head" style="transform-origin:${x - 10}px ${y + r}px">${cut(ell(x, y, r, r * 0.95, 0, 22), c)}${inner}</g>`;

export const BIRD_ART = {
  suzume: () => `${feathers(58, 128, 168, 3, 42, 13, ['#7a4a2c', '#99623a'])}${legs(98, 150)}${body({ b: '#b87a4a', belly: '#f6e7d0' })}${wing(88, 114, '#8f5a34', '#5e3a24')}</g>${head(128, 80, 29, '#f8ecd9', `${cut(poly([[98, 84], [101, 63], [118, 51], [142, 52], [156, 72], [140, 68], [118, 73]]), '#9c5a34', { sh: 0.5 })}${cut(ell(121, 88, 6.5, 6, 0, 12), '#3a2a28', { sh: 0 })}${cut(poly([[146, 88], [156, 84], [152, 98], [142, 100]]), '#3a2a28', { sh: 0 })}${eye(139, 76)}${beak(155, 80, 14, 6, '#4a3a38')}`)}`,
  shijukara: () => `${feathers(58, 128, 170, 3, 46, 11, ['#4a6480', '#38506c'])}${legs(98, 150, '#4a5a70')}${body({ b: '#8fae5a', belly: '#fbfaf2' })}${cut(band([[126, 100, 0.8], [122, 124, 1], [108, 148, 0.7]], 13), '#262a3a', { sh: 0 })}${wing(86, 114, '#7d95b4', '#3f5876')}</g>${head(128, 79, 29, '#262a3a', `${cut(ell(126, 88, 15, 11, -8, 16), '#fff', { sh: 0.3 })}${eye(139, 73, 4.6, '#4a5068')}${beak(155, 80, 12, 5, '#1c1c26')}`)}`,
  hibari: () => `${feathers(58, 128, 166, 3, 44, 11, ['#a5814e', '#8c6a3c'])}${legs(98, 150)}${body({ b: '#cda766', belly: '#fdf3da' })}${[[118, 112], [126, 122], [112, 126], [122, 136], [108, 138]].map(([x, y]) => cut(leaf(x, y, x - 4, y + 10, 5), '#8c6a3c', { sh: 0 })).join('')}${wing(86, 114, '#b88f50', '#7e5c34')}</g>${head(128, 80, 28, '#d8b273', `${cut(poly([[106, 60], [96, 34], [114, 48], [116, 28], [128, 48], [138, 34], [142, 56], [126, 62]]), '#a5814e', { sh: 0.6 })}${cut(leaf(116, 74, 152, 68, 7), '#fdf3da', { sh: 0 })}${eye(139, 78)}${cheek(128, 92)}${beak(154, 82, 14, 5, '#7a5a3a')}`)}`,
  kijibato: () => `${feathers(52, 126, 170, 4, 50, 14, ['#6d7a92', '#8b96aa'])}${legs(98, 152, '#c0504c')}${body({ b: '#b79a92', belly: '#e8cfc4', rx: 50, ry: 40 })}${wing(84, 114, '#a8765a', '#e0a878', 1.08)}</g>${head(134, 76, 24, '#bda4a4', `${[0, 1, 2].map((i) => cut(leaf(112 + i * 3, 92 + i * 5, 128 + i * 2, 94 + i * 5, 5), i % 2 ? '#fff' : '#4a6a98', { sh: 0 })).join('')}${eye(142, 73, 4.6, '#e88a4a')}${beak(155, 78, 13, 4.5, '#5a5a6a')}`)}`,
  mejiro: () => `${feathers(62, 128, 168, 3, 36, 10, ['#6f8f34', '#8aa944'])}${legs(98, 148, '#5a6a80')}${body({ b: '#a9c94e', belly: '#fbf6dc', rx: 43, ry: 38 })}${wing(88, 114, '#8fb13e', '#5f7f2c', 0.94)}</g>${head(127, 82, 30, '#b5d456', `${cut(ell(132, 101, 16, 9, -10, 14), '#fbe88a', { sh: 0 })}${eye(139, 79, 5, '#fff')}${beak(155, 84, 13, 4.5, '#3c3c44')}`)}`,
  kawasemi: () => `${feathers(64, 130, 164, 2, 26, 13, ['#1f7fb8', '#2f9fd0'])}${legs(98, 148, '#e05a3a', 14)}${body({ b: '#1f8fc8', belly: '#f29a3e', rx: 42, ry: 37 })}${wing(86, 114, '#1a7ab4', '#5fd0e4')}${[[70, 108], [80, 102], [90, 98]].map(([x, y]) => cut(ell(x, y, 2.6, 2.6, 0, 8), '#c4f4fa', { sh: 0 })).join('')}</g>${head(126, 78, 31, '#1f8fc8', `${cut(leaf(118, 88, 152, 82, 13), '#f29a3e', { sh: 0 })}${cut(ell(114, 94, 9, 7, 20, 12), '#fff', { sh: 0 })}${[[112, 60], [122, 54], [133, 54]].map(([x, y]) => cut(ell(x, y, 2.6, 2.6, 0, 8), '#8fe4f0', { sh: 0 })).join('')}${eye(139, 74)}${beak(154, 80, 38, 7, '#2c3040', '#d8583a')}`)}`,
  mozu: () => `${feathers(56, 126, 172, 3, 60, 10, ['#4a4048', '#6a5a5a'])}${legs(98, 150, '#4a4048')}${body({ b: '#a8a0a0', belly: '#f8d9b8' })}${wing(86, 114, '#4a4048', '#f4f0ea')}</g>${head(128, 80, 30, '#c47a46', `${cut(leaf(112, 78, 158, 76, 13), '#2a2228', { sh: 0 })}${eye(139, 77, 4.6, '#6a4a3a')}${beak(154, 82, 16, 7, '#3a3238', '#3a3238', 5)}`)}`,
  tsubame: () => `${cut(leaf(66, 124, 4, 104, 9, 5), '#1f3060')}${cut(leaf(66, 130, 0, 142, 9, -5), '#2a4080')}${legs(100, 146, '#4a3a3a', 14)}${body({ b: '#25407e', belly: '#fffaf0', rx: 44, ry: 32, rot: -22 })}${wing(84, 112, '#1f3468', '#4a68b0', 1.25)}</g>${head(130, 80, 27, '#25407e', `${cut(poly([[130, 104], [156, 92], [158, 78], [146, 84], [130, 90]]), '#c8443a', { sh: 0 })}${cut(ell(148, 70, 7, 5, 0, 10), '#c8443a', { sh: 0 })}${eye(139, 76)}${beak(155, 80, 12, 5, '#1c1c26')}`)}`,
  sekirei: () => `${cut(leaf(66, 124, -4, 96, 12), '#2c2c34')}${cut(leaf(66, 128, 0, 108, 8), '#fff')}${legs(100, 144, '#2c2c34', 24)}${body({ b: '#8a94a4', belly: '#fff', rx: 42, ry: 30, rot: -14 })}${wing(86, 112, '#5a6474', '#fff', 0.96)}</g>${head(130, 82, 26, '#fff', `${cut(poly([[106, 82], [108, 62], [126, 55], [146, 60], [140, 70], [118, 74]]), '#2c2c34', { sh: 0 })}${cut(poly([[122, 106], [128, 96], [146, 98], [142, 112]]), '#2c2c34', { sh: 0 })}${cut(leaf(118, 80, 157, 79, 4), '#2c2c34', { sh: 0 })}${eye(139, 78, 4.4)}${beak(153, 82, 14, 4.5, '#2c2c34')}`)}`,
  kitsutsuki: () => `${feathers(64, 138, 150, 3, 44, 11, ['#26262e', '#46464e'])}${legs(100, 148, '#5a5a68', 16)}${body({ b: '#2c2c36', belly: '#f7efe0', rot: -40, rx: 46, ry: 34 })}${wing(86, 118, '#2c2c36', '#fff')}</g>${head(130, 72, 27, '#f7efe0', `${cut(poly([[102, 74], [97, 52], [114, 43], [140, 45], [155, 64], [130, 62]]), '#d8362c', { sh: 0.6 })}${cut(leaf(116, 88, 150, 82, 8), '#2c2c36', { sh: 0 })}${eye(141, 70, 4.8)}${beak(154, 74, 32, 5.5, '#5a5a68')}`)}`,
  onaga: () => `${cut(leaf(64, 122, -22, 150, 15, 4), '#5f8fd0')}${cut(leaf(64, 126, -8, 164, 11, 4), '#8fb8e8')}${legs(98, 148, '#2c2c36')}${body({ b: '#c0b8b4', belly: '#f4efe8', rx: 42, ry: 33 })}${wing(86, 113, '#5f8fd0', '#a8ccf2', 1.08)}</g>${head(129, 79, 28, '#f4efe8', `${cut(poly([[102, 80], [104, 58], [122, 48], [146, 52], [158, 72], [140, 78], [120, 82]]), '#23232e', { sh: 0.4 })}${eye(141, 75, 4.6, '#4a4a5a')}${beak(155, 80, 17, 6, '#23232e')}`)}`,
  hiyodori: () => `${feathers(56, 126, 172, 3, 54, 12, ['#6a6470', '#847c88'])}${legs(98, 150, '#5a4a50')}${body({ b: '#8a8490', belly: '#cfc6cc' })}${wing(86, 114, '#746c7a', '#a49caa')}</g>${head(128, 80, 28, '#a49eac', `${feathers(112, 62, -128, 4, 30, 8, ['#8a8490', '#b8b2c0'], 16)}${cut(ell(126, 91, 10, 8, 0, 14), '#a85a3a', { sh: 0 })}${eye(139, 76)}${beak(154, 81, 17, 5, '#4a4450')}`)}`,
  yamasemi: () => `${feathers(62, 130, 164, 3, 38, 12, ['#3a3a44', '#fff'])}${legs(98, 150, '#5a5a68', 14)}${body({ b: '#4a4a56', belly: '#fff', rx: 46, ry: 39 })}${wing(86, 114, '#3a3a44', '#fff')}${[[66, 104], [78, 100], [74, 112], [90, 104]].map(([x, y]) => cut(ell(x, y, 3.4, 3.4, 0, 8), '#fff', { sh: 0 })).join('')}</g>${head(126, 80, 29, '#fff', `${feathers(112, 58, -108, 6, 40, 10, ['#3a3a44', '#fff'], 17)}${cut(leaf(108, 92, 150, 90, 8), '#3a3a44', { sh: 0 })}${eye(139, 76)}${beak(153, 82, 36, 7.5, '#2c2c36')}`)}`,
  hojiro: () => `${feathers(58, 128, 170, 3, 46, 11, ['#8a4e2a', '#fff'])}${legs(98, 150, '#c08a70')}${body({ b: '#c4743c', belly: '#f0b880' })}${wing(88, 114, '#a4582c', '#5e3420')}</g>${head(128, 80, 28, '#fff', `${cut(poly([[100, 78], [104, 58], [122, 49], [146, 52], [152, 62], [126, 64]]), '#5e3420', { sh: 0 })}${cut(leaf(106, 84, 157, 78, 12), '#2c2226', { sh: 0 })}${eye(139, 77, 4.6, '#5a4a4a')}${beak(154, 83, 12, 6, '#5a5a68')}`)}`,
  hototogisu: () => `${feathers(54, 126, 174, 4, 58, 13, ['#4a5468', '#6a7488'])}${legs(98, 148, '#e0a83a', 14)}${body({ b: '#7a86a0', belly: '#fff', rx: 48, ry: 33, rot: -14 })}${[0, 1, 2, 3].map((i) => cut(band([[96 + i * 9, 116 + i * -3, 1], [90 + i * 8, 142 - i * 2, 0.6]], 4), '#4a5468', { sh: 0 })).join('')}${wing(82, 110, '#5a667e', '#8a96b0', 1.16)}</g>${head(130, 80, 26, '#8a96b0', `${eye(140, 76, 4.8, '#f4cc3a')}${beak(153, 81, 15, 5, '#3a3a44', '#e86a4a')}`)}`,
  kasasagi: () => `${cut(leaf(64, 122, -18, 142, 16, 3), '#1f5a6a')}${cut(leaf(64, 126, -6, 154, 11, 3), '#2f8a8a')}${legs(98, 150, '#22222c')}${body({ b: '#22222e', belly: '#fff', rx: 46, ry: 36 })}${wing(86, 113, '#22222e', '#3f78c8', 1.1)}${cut(leaf(104, 98, 72, 108, 14), '#fff', { sh: 0.4 })}</g>${head(130, 79, 27, '#22222e', `${eye(140, 75, 4.8, '#4a4a68')}${beak(154, 81, 22, 6.5, '#101018')}`)}`,
  karasu: () => `${feathers(52, 126, 170, 4, 48, 15, ['#1e1e2c', '#34344a'])}${legs(98, 152, '#1e1e2c')}${body({ b: '#2a2a3e', belly: '#3c3c58', rx: 51, ry: 41 })}${wing(84, 114, '#1e1e2c', '#4a4a72', 1.18)}</g>${head(132, 76, 31, '#2a2a3e', `${eye(143, 71, 5, '#6a6a94')}${beak(158, 78, 30, 11, '#14141e', '#14141e', 4)}`)}`,
  hayabusa: () => `${feathers(56, 130, 158, 4, 46, 14, ['#46566e', '#5f7088'])}${legs(98, 152, '#f0b83a', 16)}${body({ b: '#56687f', belly: '#fbeed6', rot: -34, rx: 49, ry: 38 })}${[[112, 112], [122, 122], [110, 128], [120, 138], [104, 142]].map(([x, y]) => cut(leaf(x - 6, y, x + 6, y, 4), '#56687f', { sh: 0 })).join('')}${wing(82, 114, '#46566e', '#7d90aa', 1.2)}</g>${head(130, 74, 28, '#56687f', `${cut(poly([[126, 98], [140, 80], [157, 78], [156, 92], [142, 102]]), '#fbeed6', { sh: 0 })}${cut(leaf(140, 74, 136, 102, 9), '#36465c', { sh: 0 })}${eye(141, 71, 5, '#f4cc3a')}${beak(154, 76, 15, 7, '#3a4250', '#3a4250', 7)}`)}`,
  yotaka: () => `${feathers(48, 126, 172, 4, 54, 14, ['#6a5244', '#8a6e58'])}${legs(98, 146, '#8a6e58', 10)}${body({ b: '#8f745c', belly: '#c4a888', rx: 54, ry: 31, rot: -8 })}${[[66, 108], [80, 118], [96, 106], [108, 120], [118, 108], [90, 130]].map(([x, y]) => cut(leaf(x - 7, y, x + 7, y + 2, 5), '#4e3a30', { sh: 0 })).join('')}${wing(80, 112, '#75593f', '#e8d4b4', 1.16)}</g>${head(134, 90, 27, '#8f745c', `${cut(leaf(126, 108, 158, 98, 7), '#fff', { sh: 0 })}${cut(leaf(108, 76, 146, 72, 6), '#4e3a30', { sh: 0 })}${eye(143, 85, 7, '#f0dcb8')}${beak(158, 94, 8, 5, '#4e3a30')}`)}`,
  uzura: () => `${feathers(54, 134, 168, 3, 22, 12, ['#7e5c3a', '#a58152'])}${legs(94, 156, '#d8a05a', 14)}${body({ b: '#a58152', belly: '#eed6a6', rx: 53, ry: 45, rot: -10, by: 118 })}${[[66, 104], [78, 118], [92, 102], [70, 126], [104, 116]].map(([x, y]) => cut(leaf(x, y - 7, x, y + 8, 6), '#fdf0cc', { sh: 0 })).join('')}${wing(84, 118, '#8f6a40', '#5e4228', 0.9)}</g>${head(132, 82, 23, '#c49c66', `${cut(leaf(112, 72, 152, 70, 6), '#fdf0cc', { sh: 0 })}${cut(poly([[114, 68], [122, 58], [144, 60], [150, 68]]), '#5e4228', { sh: 0 })}${eye(141, 80, 4.6)}${cheek(132, 92, '#d8764a', 5)}${beak(152, 84, 9, 4.5, '#5a4a3a')}`)}`,
  kakko: () => `${feathers(50, 124, 172, 4, 62, 13, ['#5c6a86', '#7c8aa6'])}${legs(98, 150, '#f0b83a', 14)}${body({ b: '#93a2bf', belly: '#fff', rx: 50, ry: 36, rot: -16 })}${[0, 1, 2, 3, 4].map((i) => cut(band([[90 + i * 9, 120 - i * 4, 1], [86 + i * 8, 146 - i * 3, 0.6]], 3.4), '#5c6a86', { sh: 0 })).join('')}${wing(80, 110, '#7484a2', '#b4c2da', 1.14)}</g>${head(132, 78, 28, '#a9b7d1', `${cut(poly([[110, 58], [118, 44], [128, 54], [136, 42], [142, 56]]), '#e8b83a', { sh: 0.6 })}${eye(142, 75, 5, '#f4cc3a')}${cheek(130, 90)}${beak(157, 80, 16, 5.5, '#4a4a58', '#f08a3a')}`)}`,
  tsuru: () => `${feathers(48, 116, 160, 5, 38, 14, ['#22222e', '#3a3a48'], 13)}${legs(92, 146, '#3a3a48', 34)}<g transform="translate(0 -6)">${body({ b: '#fff', belly: '#f2f0ea', rx: 47, ry: 33, bx: 86, by: 122, rot: -8 })}${wing(78, 118, '#fff', '#e4e2dc', 1.08)}</g></g><g class="b-head" style="transform-origin:112px 110px">${cut(band([[108, 112, 1.2], [128, 94, 1], [130, 70, 0.9], [134, 46, 1]], 15), '#22222e')}${cut(ell(137, 40, 15, 13, 0, 16), '#fff')}${cut(ell(136, 30, 9, 5, 0, 12), '#d8362c', { sh: 0 })}${eye(141, 39, 3.8)}${beak(150, 42, 34, 5, '#8a8a72')}</g>`,
  hachidori: () => `${feathers(66, 140, 128, 3, 40, 10, ['#1f7f6a', '#7a4aa8'])}${body({ b: '#2fae7c', belly: '#f4fbe8', rx: 36, ry: 26, rot: -48, bx: 98, by: 112 })}<g class="b-wing fast" style="transform-origin:92px 104px">${cut(leaf(96, 106, 40, 40, 24, 6), '#8fe0c4', { o: 0.92 })}${cut(leaf(94, 108, 26, 66, 20, 5), '#c4f0e0', { o: 0.92 })}</g></g>${head(124, 80, 22, '#2fae7c', `${cut(poly([[112, 100], [122, 88], [146, 88], [142, 102], [126, 110]]), '#d8436a', { sh: 0.4 })}${eye(133, 76, 4.6)}${beak(144, 80, 44, 3.6, '#3a3a44', '#3a3a44', -3)}`)}`,
  kujaku: () => `<g class="b-tail">${Array.from({ length: 9 }, (_, i) => { const a = ((-168 + i * 17) * Math.PI) / 180; const x = 84 + Math.cos(a) * 88; const y = 118 + Math.sin(a) * 92; return cut(leaf(86, 122, x, y, 21), i % 2 ? '#2f9a6a' : '#1f7f5a', { sh: 0.8 }) + cut(ell(84 + Math.cos(a) * 72, 118 + Math.sin(a) * 75, 8.5, 9.5, 0, 12), '#e8b83a', { sh: 0.3 }) + cut(ell(84 + Math.cos(a) * 72, 118 + Math.sin(a) * 75, 4.6, 5.4, 0, 10), '#2a3fa0', { sh: 0 }); }).join('')}</g>${legs(98, 152, '#7a6a5a')}${body({ b: '#2350b8', belly: '#3f7fe0', rx: 41, ry: 36 })}${wing(86, 116, '#c49a5a', '#8a6a3c', 0.9)}</g>${head(128, 76, 22, '#2350b8', `${[-112, -92, -72].map((d) => { const a = (d * Math.PI) / 180; const x = 126 + Math.cos(a) * 42; const y = 62 + Math.sin(a) * 30; return `<path d="M126 60L${f1(x)} ${f1(y)}" stroke="#2350b8" stroke-width="2.4"/>${cut(ell(x, y, 5, 5, 0, 10), '#3fc4c4', { sh: 0.3 })}`; }).join('')}${cut(leaf(122, 70, 148, 70, 7), '#fff', { sh: 0 })}${eye(136, 75, 4.4)}${beak(147, 79, 13, 5, '#8a8a92')}`)}`,
  kotodori: () => `<g class="b-tail">${cut(band([[72, 124, 0.6], [30, 96, 0.8], [22, 50, 1], [44, 22, 1], [58, 34, 0.7]], 13), '#a8683a')}${cut(band([[74, 126, 0.6], [20, 118, 0.8], [-6, 80, 1], [2, 42, 1], [20, 44, 0.7]], 13), '#c4844a')}${Array.from({ length: 6 }, (_, i) => { const a = ((-172 + i * 14) * Math.PI) / 180; return cut(leaf(74, 122, 74 + Math.cos(a) * 80, 122 + Math.sin(a) * 78, 6), '#eadcc4', { sh: 0.4 }); }).join('')}</g>${legs(98, 152, '#4a4048', 20)}${body({ b: '#8a6a58', belly: '#b89a84', rx: 44, ry: 36 })}${wing(86, 115, '#6e4e3e', '#a8683a')}</g>${head(129, 80, 25, '#8a6a58', `${cut(leaf(112, 60, 96, 46, 9), '#6e4e3e', { sh: 0.4 })}${eye(139, 77, 5.2, '#6a8ab0')}${beak(152, 82, 17, 5, '#3a3238')}`)}`,
};
export function birdSvg(id, { cls = '', asleep = false } = {}) {
  return `<svg class="bird ${cls}" viewBox="-26 0 230 196" data-bird="${id}" aria-hidden="true">${BIRD_ART[id]()}${asleep ? '' : ''}</svg>`;
}
// 案内の小鳥（みそさざい）
export const wrenSvg = () => `<svg class="bird wren" viewBox="20 30 160 150" aria-hidden="true">${feathers(64, 116, -118, 3, 40, 11, ['#7e5034', '#a06a44'])}${legs(98, 146, '#c08a5a', 16)}${body({ b: '#a06a44', belly: '#ecd2ac', rx: 41, ry: 37 })}${wing(88, 116, '#7e5034', '#5a3824', 0.84)}</g>${head(124, 84, 28, '#b27a50', `${cut(leaf(110, 74, 150, 72, 6), '#f4e2c4', { sh: 0 })}${eye(136, 82, 5)}${cheek(126, 95)}${beak(150, 86, 13, 4.5, '#5a4030')}`)}</svg>`;

// ── ふくろう（門番）：正面向き。種類ごとに 色・耳・小物 を変える
const OWLS = [
  { b: '#a87848', f: '#f4dfb8', w: '#7e5630', eye: '#f4b83a', ears: 0, item: (c) => cut(poly([[70, 150], [100, 142], [130, 150], [124, 166], [100, 160], [76, 166]]), '#d8436a') },
  { b: '#8a8c98', f: '#eceae4', w: '#62646f', eye: '#f4cc3a', ears: 1, item: () => `<g fill="none" stroke="#3a3238" stroke-width="3.4"><circle cx="80" cy="76" r="19"/><circle cx="120" cy="76" r="19"/><path d="M99 76h2"/></g>` },
  { b: '#c4683c', f: '#fbe4c0', w: '#8f4526', eye: '#e8743b', ears: 2, item: () => cut(poly([[56, 44], [100, 6], [144, 44], [100, 38]]), '#2f9a72') },
  { b: '#fdfbf6', f: '#ffffff', w: '#cfd6de', eye: '#f4cc3a', ears: 0, item: () => [[62, 118], [84, 132], [104, 124], [126, 134], [140, 116], [94, 148], [116, 150]].map(([x, y]) => cut(leaf(x - 6, y, x + 6, y, 5), '#8a94a4', { sh: 0 })).join('') },
  { b: '#4e4a72', f: '#c4bfe4', w: '#34305a', eye: '#ffe07a', ears: 2, item: () => cut(poly([[68, 30], [74, 6], [88, 22], [100, 0], [112, 22], [126, 6], [132, 30], [100, 36]]), '#e8b83a') },
];
export function owlSvg(i, { cls = '' } = {}) {
  const o = OWLS[i];
  return `<svg class="owl ${cls}" viewBox="0 -4 200 194" aria-hidden="true"><g class="b-body">${cut(ell(100, 122, 62, 60, 0, 28), o.b)}${cut(ell(100, 134, 40, 42, 0, 22), o.f, { sh: 0.5 })}${[0, 1, 2, 3, 4].map((k) => cut(leaf(78 + (k % 3) * 22 - (k > 2 ? -11 : 0), 122 + (k > 2 ? 18 : 0), 78 + (k % 3) * 22 - (k > 2 ? -11 : 0), 136 + (k > 2 ? 18 : 0), 9), o.w, { sh: 0, o: 0.7 })).join('')}${cut(leaf(48, 92, 44, 166, 30, 6), o.w)}${cut(leaf(152, 92, 156, 166, 30, -6), o.w)}</g><g class="b-head" style="transform-origin:100px 110px">${o.ears ? cut(poly([[58, 56], [48, o.ears === 2 ? 14 : 28], [82, 40]]), o.b) + cut(poly([[142, 56], [152, o.ears === 2 ? 14 : 28], [118, 40]]), o.b) : ''}${cut(ell(100, 76, 54, 46, 0, 26), o.b)}${cut(ell(80, 78, 26, 28, 8, 18), o.f, { sh: 0.4 })}${cut(ell(120, 78, 26, 28, -8, 18), o.f, { sh: 0.4 })}<g class="o-eyes">${[80, 120].map((x) => `<g class="b-eye" style="transform-origin:${x}px 76px">${cut(ell(x, 76, 14, 14, 0, 16), o.eye, { sh: 0.3 })}<circle cx="${x}" cy="76" r="8" fill="#241c22"/><circle cx="${x + 3}" cy="72" r="2.8" fill="#fff"/></g>`).join('')}</g>${cut(poly([[93, 84], [107, 84], [100, 100]]), '#d8903a', { sh: 0.5 })}${o.item()}</g></svg>`;
}

// ── 花・つぼみ・霧・葉
export const FLOWER = ['#f28aa8', '#f7b84a', '#8fb8f4', '#f07a5a', '#c49af0', '#fff3f7', '#f6d84a', '#6fd0c0'];
export function flowerSvg(k, { cls = '' } = {}) {
  const c = FLOWER[k % FLOWER.length]; const n = [5, 6, 8, 5, 6, 7][k % 6];
  return `<svg class="flower ${cls}" viewBox="0 0 120 120" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - 1.57; return cut(leaf(60 + Math.cos(a) * 6, 60 + Math.sin(a) * 6, 60 + Math.cos(a) * 54, 60 + Math.sin(a) * 54, k % 6 === 2 ? 22 : 34), c, { sh: 0.8 }); }).join('')}${cut(ell(60, 60, 13, 13, 0, 14), k % FLOWER.length === 6 ? '#c4703a' : '#ffe9a0')}${cut(ell(60, 60, 6, 6, 0, 10), '#e8a03a', { sh: 0 })}</svg>`;
}
export function budSvg(k, { cls = '' } = {}) {
  const c = FLOWER[k % FLOWER.length];
  return `<svg class="budart ${cls}" viewBox="0 0 120 150" aria-hidden="true">${cut(band([[60, 0, 0.6], [62, 22, 1], [60, 40, 1.4]], 8), '#5a8a4a')}${cut(leaf(60, 24, 60, 138, 62), c)}${cut(leaf(58, 26, 34, 128, 40, -5), c, { o: 1 })}${cut(leaf(62, 26, 86, 128, 40, 5), c)}${cut(leaf(60, 32, 60, 140, 30), c)}${cut(leaf(56, 22, 28, 84, 24, -4), '#6fa85a')}${cut(leaf(64, 22, 92, 84, 24, 4), '#5f984c')}${cut(leaf(60, 20, 60, 78, 20), '#7dba66')}</svg>`;
}
export function fogSvg({ cls = '', birds = 2 } = {}) {
  return `<svg class="fogart ${cls}" viewBox="0 0 260 170" aria-hidden="true">${Array.from({ length: birds }, (_, i) => { const x = 130 + (i - (birds - 1) / 2) * 62; return `<g opacity=".55">${cut(ell(x, 104, 25, 23, 0, 18), '#6a7a94', { sh: 0 })}${cut(ell(x + 13, 80, 16, 15, 0, 16), '#6a7a94', { sh: 0 })}${cut(poly([[x + 27, 76], [x + 40, 81], [x + 27, 85]]), '#6a7a94', { sh: 0 })}${cut(leaf(x - 16, 108, x - 46, 122, 12), '#6a7a94', { sh: 0 })}</g>`; }).join('')}<g class="drift">${cut(cloud(66, 122, 58, 5), '#f4f7fb', { o: 0.9 })}${cut(cloud(182, 128, 66, 8), '#e6edf6', { o: 0.92 })}${cut(cloud(128, 60, 54, 11), '#fbfcfe', { o: 0.72 })}</g></svg>`;
}
export function cloud(cx, cy, w, seed = 1) {
  const r = rngFrom(seedOf('cloud', seed)); const pts = []; const n = 26;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const k = 1 + 0.16 * Math.sin(a * 5 + r() * 0.8); pts.push([cx + Math.cos(a) * w * k, cy + Math.sin(a) * w * 0.42 * k * (Math.sin(a) > 0 ? 0.62 : 1)]); }
  return poly(pts);
}
export const leafBtnShape = (w = 200, h = 60, c = '#6fae4e') => `<svg class="leafshape" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${cut(poly([[4, h * 0.56], [w * 0.1, h * 0.2], [w * 0.32, 4], [w * 0.62, 5], [w * 0.86, h * 0.24], [w - 3, h * 0.5], [w * 0.88, h * 0.8], [w * 0.62, h - 6], [w * 0.3, h - 5], [w * 0.1, h * 0.84]]), c)}</svg>`;
// 木の実（かご）
export const berrySvg = (on = true) => `<svg class="berry ${on ? '' : 'eaten'}" viewBox="0 0 30 34" aria-hidden="true">${cut(leaf(15, 10, 27, 2, 9), '#6fae4e', { sh: 0.4 })}${cut(ell(15, 21, 10.5, 10.5, 0, 14), on ? '#d8364a' : '#cbb9a4', { sh: 0.6 })}${on ? '<circle cx="11.5" cy="17" r="2.6" fill="#fff" opacity=".7"/>' : ''}</svg>`;
export const sunSvg = (cls = '') => `<svg class="sun ${cls}" viewBox="0 0 240 240" aria-hidden="true"><g class="rays" style="transform-origin:120px 120px">${Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return cut(leaf(120 + Math.cos(a) * 60, 120 + Math.sin(a) * 60, 120 + Math.cos(a) * (i % 2 ? 108 : 118), 120 + Math.sin(a) * (i % 2 ? 108 : 118), 20), i % 2 ? '#ffb84a' : '#ff8f5a', { sh: 0.8 }); }).join('')}</g>${cut(ell(120, 120, 62, 62, 0, 30), '#ffd75a')}${cut(ell(120, 120, 46, 46, 0, 26), '#ffe68a', { sh: 0.4 })}</svg>`;

// 紙の粒の模様（全部の絵で共有）。1度だけ作って、body の始めに置く
export function paperDefs() {
  const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); const r = rngFrom(77);
  for (let i = 0; i < 2600; i++) { const d = r() < 0.5; g.fillStyle = d ? `rgba(40,20,30,${0.03 + r() * 0.07})` : `rgba(255,255,255,${0.04 + r() * 0.12})`; g.fillRect(r() * 160, r() * 160, 1 + r() * 1.6, 1 + r() * 1.2); }
  for (let i = 0; i < 90; i++) { g.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.1 + r() * 0.12})` : `rgba(50,30,40,${0.05 + r() * 0.07})`; g.lineWidth = 0.7; g.beginPath(); const x = r() * 160; const y = r() * 160; const a = r() * 6.28; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6 + 2, x + Math.cos(a) * 13, y + Math.sin(a) * 13); g.stroke(); }
  const url = c.toDataURL('image/png');
  return { url, defs: `<pattern id="pp" width="80" height="80" patternUnits="userSpaceOnUse"><image href="${url}" width="80" height="80"/></pattern>` };
}
