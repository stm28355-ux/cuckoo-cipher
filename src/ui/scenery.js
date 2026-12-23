// 木の風景。高さごとに1枚の絵（SVG）を作り、画像にして置く（動く物は上に別に重ねる）。
import { rngFrom, seedOf } from '../core/rng.js';
import { cut, ell, leaf, band, poly, cloud, flowerSvg } from './art.js';

export const W = 1600; export const SEC = 680; export const TOP = 560; export const ROOT = 360;
export const OVER = 110;
export const TOTAL = TOP + SEC * 5 + ROOT;
export const secTop = (h) => TOP + (5 - h) * SEC; // 高さ h の絵の上の端
// 鳥のとまる所（中心からの x と、絵の上からの y＝足もと）
export const SPOTS = [[-262, 236], [262, 322], [-452, 214], [452, 300], [-262, 512], [-452, 490]];
export const FOG_AT = [345, 566]; export const ECHO_AT = [345, 566]; export const OWL_AT = [0, 96];

const GREENS = [null, ['#2f7a5a', '#3f8f62', '#57a566', '#78b85a'], ['#3b8a5c', '#56a55c', '#74b85c', '#93c860'], ['#4f9a58', '#70b45a', '#92c65e', '#b4d76a'], ['#6aae62', '#8cc468', '#accf6c', '#d0e07c'], ['#93c078', '#b6cf7a', '#e0d27c', '#f4c47c']];
const FAR = [null, '#3f8f86', '#5fae98', '#8cc8b2', '#b4dccf', '#f4d2b8'];
// over … 上と下にはみ出して描く分（段の継ぎ目で葉が切れないように、絵どうしを重ねる）
const svg = (w, h, inner, paper, over = 0, par = 'none') => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h + over * 2}" viewBox="0 ${-over} ${w} ${h + over * 2}" preserveAspectRatio="${par}"><defs><pattern id="pp" width="80" height="80" patternUnits="userSpaceOnUse"><image href="${paper}" width="80" height="80"/></pattern></defs>${inner}</svg>`;
const toUrl = (text) => URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));

const trunkW = (y) => 150 + 210 * (y / TOTAL) ** 1.5; // 上ほど細い
function bush(cx, cy, w, h, cols, r, n = 26) { // 葉のかたまり
  let o = cut(cloud(cx, cy, w, Math.floor(r() * 999)), cols[0], { sh: 1.4 });
  for (let i = 0; i < n; i++) { const a = r() * 6.28; const d = 0.35 + r() * 0.68; const x = cx + Math.cos(a) * w * d; const y = cy + Math.sin(a) * h * d; const b = a + (r() - 0.5) * 1.4; const L = 26 + r() * 26; o += cut(leaf(x, y, x + Math.cos(b) * L, y + Math.sin(b) * L * 0.9, 13 + r() * 7), cols[Math.floor(r() * cols.length)], { sh: 0.7 }); }
  return o;
}
const wob = (n, side) => (rngFrom(seedOf('trunk', n, side))() - 0.5) * 13;
function bark(y0, H, r, from = -OVER - 40) { // 幹：3色の帯と、木肌のすじ。ふちの形は木ぜんぶで1つ（段の継ぎ目がずれない）
  const L = []; const R = [];
  for (let n = Math.ceil((y0 + from) / 34); n * 34 <= y0 + H + OVER + 40; n++) { const y = n * 34 - y0; const w = trunkW(n * 34) / 2; L.push([W / 2 - w + wob(n, 0), y]); R.unshift([W / 2 + w + wob(n, 1), y]); }
  let o = cut(poly([...L, ...R]), '#8a5f43', { sh: 3 });
  for (let i = 0; i < 26; i++) { const y = Math.max(0, from) + r() * (H - Math.max(0, from)); const w = trunkW(y0 + y); const x = W / 2 + (r() - 0.5) * w * 0.86; const len = 40 + r() * 90; o += cut(leaf(x, y, x + (r() - 0.5) * 12, y + len, 8 + r() * 12), ['#7a5038', '#a07450', '#b4875e', '#6e4732'][Math.floor(r() * 4)], { sh: 0.4 }); }
  return o;
}
function branch(side, y0, y1, len, cols, r, trunk) {
  const X = (x) => W / 2 + side * x; const s = trunk / 2 - 26;
  let o = cut(band([[X(s), y0 + 14, 1.5], [X(s + 70), y0 + 2, 1.05], [X(len * 0.55), (y0 + y1) / 2 + 4, 0.75], [X(len * 0.85), y1 + 4, 0.5], [X(len), y1 - 6, 0.2]], 34), '#7e5539', { sh: 1.6 });
  o += cut(band([[X(s + 40), y0 - 4, 0.8], [X(len * 0.5), (y0 + y1) / 2 - 3, 0.6], [X(len * 0.8), y1 - 1, 0.3]], 11), '#a87c56', { sh: 0 });
  for (let i = 0; i < 17; i++) { const t = 0.2 + (i / 17) * 0.82; const x = s + (len - s) * t; const y = y0 + (y1 - y0) * t; const up = i % 2 ? -1 : 1; const L = 28 + r() * 20; if (up < 0 && t < 0.94) continue; o += cut(leaf(X(x), y + up * 6, X(x + 16 + r() * 16), y + up * L, 15 + r() * 6), cols[1 + Math.floor(r() * 3)], { sh: 0.8 }); }
  for (let i = 0; i < 7; i++) { const a = -0.9 + (i / 6) * 1.8; o += cut(leaf(X(len - 8), y1 - 4, X(len - 8 + Math.cos(a) * 58), y1 - 4 + Math.sin(a) * 50, 19), cols[1 + (i % 3)], { sh: 0.8 }); }
  return o;
}
function hollow(cx, cy) { return cut(ell(cx, cy, 82, 88, 0, 26, 4, 0.04), '#a87c56', { sh: 1.4 }) + cut(ell(cx, cy + 3, 69, 75, 0, 24, 5, 0.03), '#4a3040', { sh: 0 }) + cut(ell(cx, cy + 10, 60, 62, 0, 24, 6, 0.03), '#38243a', { sh: 0, tex: 0 }); }

function section(h, seed, paper) {
  const r = rngFrom(seedOf('sec', h, seed)); const y0 = secTop(h); const cols = GREENS[h];
  let o = '';
  // 遠く：うすい葉のかたまりと雲
  for (let i = 0; i < 4; i++) o += cut(cloud(120 + r() * 1360, 60 + r() * 560, 130 + r() * 130, i + h * 9), FAR[h], { sh: 0, o: 0.55 });
  if (h >= 3) for (let i = 0; i < 3; i++) o += cut(cloud(r() < 0.5 ? 140 + r() * 380 : 1080 + r() * 380, 80 + r() * 520, 80 + r() * 70, i + h * 31), h === 5 ? '#fff1e2' : '#f4fbfa', { sh: 0.8, o: 0.85 });
  // はしの葉
  for (const [x, y, w] of [[-10, 90, 190], [30, 420, 170], [-20, 640, 180], [1610, 150, 190], [1580, 440, 160], [1620, 660, 190]]) o += bush(x, y, w, w * 0.6, cols, r, 22);
  const tw = trunkW(y0 + 300);
  o += branch(-1, 262, 214, 610, cols, r, tw) + branch(1, 348, 300, 610, cols, r, tw);
  if (h > 1) o += branch(-1, 538, 490, 590, cols, r, tw) + branch(1, 592, 562, 520, cols, r, tw); // ねもとの下の枝の所には、題名が入る
  o += bark(y0, SEC, r);
  // 幹のまわりの葉・きのこ・小花
  for (let i = 0; i < 8; i++) { const s = r() < 0.5 ? -1 : 1; const y = 150 + r() * 500; const x = W / 2 + s * (tw / 2 - 6); const a = s > 0 ? -0.5 + r() : Math.PI - 0.5 + r(); for (let k = 0; k < 3; k++) o += cut(leaf(x, y, x + Math.cos(a + (k - 1) * 0.5) * 38, y + Math.sin(a + (k - 1) * 0.5) * 38, 16), cols[1 + (k % 3)], { sh: 0.8 }); }
  if (h <= 2) for (let i = 0; i < 3; i++) { const s = i % 2 ? 1 : -1; const x = W / 2 + s * (tw / 2 - 8); const y = 420 + i * 74; o += cut(poly([[x - 26, y], [x - 16, y - 15], [x + 4, y - 20], [x + 22, y - 12], [x + 28, y]]), ['#e8743b', '#f2b34a', '#d8436a'][i]) + cut(leaf(x - 12, y - 8, x + 10, y - 9, 6), '#fff3dc', { sh: 0 }); }
  o += hollow(W / 2 + OWL_AT[0], OWL_AT[1]);
  return toUrl(svg(W, SEC, o, paper, OVER));
}

function rootArt(paper) {
  const r = rngFrom(5); const y0 = TOP + SEC * 5; const cols = GREENS[1]; let o = '';
  for (let i = 0; i < 5; i++) o += cut(cloud(100 + i * 350, 90, 190, 70 + i), '#2f7a72', { sh: 0, o: 0.7 });
  o += cut(poly([[0, 170], [200, 150], [420, 176], [640, 158], [900, 172], [1180, 150], [1400, 174], [1600, 156], [1600, 360], [0, 360]]), '#3f8f5a', { sh: 0 });
  o += bark(y0, 150, r);
  for (const [a, b, w] of [[-1, 330, 56], [-1, 200, 44], [1, 340, 58], [1, 190, 40], [-1, 60, 40], [1, 70, 44]]) o += cut(band([[W / 2 + a * 40, 90, 1.6], [W / 2 + a * (60 + b * 0.4), 170, 1], [W / 2 + a * (70 + b * 0.8), 216, 0.7], [W / 2 + a * (80 + b), 244, 0.2]], w), '#8a5f43', { sh: 2 });
  o += cut(poly([[0, 230], [180, 214], [380, 236], [620, 222], [820, 240], [1060, 220], [1300, 238], [1600, 216], [1600, 360], [0, 360]]), '#57a566', { sh: 1.5 });
  for (let i = 0; i < 90; i++) { const x = r() * W; const y = 236 + r() * 110; const a = -1.57 + (r() - 0.5) * 0.9; const L = 24 + r() * 34; o += cut(leaf(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 9 + r() * 5), cols[Math.floor(r() * 4)], { sh: 0.5 }); }
  for (let i = 0; i < 9; i++) { const x = 70 + i * 180 + r() * 70; if (Math.abs(x - 800) < 330) continue; const y = 262 + r() * 50; const c = ['#e8743b', '#d8436a', '#f2b34a'][i % 3]; o += cut(band([[x, y, 1], [x, y + 34, 1.3]], 13), '#fff3dc') + cut(poly([[x - 30, y + 4], [x - 20, y - 18], [x, y - 27], [x + 20, y - 18], [x + 30, y + 4]]), c) + cut(ell(x - 9, y - 9, 4.4, 4, 0, 9), '#fff', { sh: 0 }) + cut(ell(x + 9, y - 6, 3.4, 3, 0, 9), '#fff', { sh: 0 }); }
  o += cut(poly([[0, 330], [400, 316], [900, 334], [1300, 318], [1600, 332], [1600, 360], [0, 360]]), '#2f7a5a', { sh: 1 });
  return toUrl(svg(W, ROOT, o, paper));
}
function topArt(paper) {
  const r = rngFrom(9); let o = '';
  for (let i = 0; i < 9; i++) o += cut(cloud(60 + i * 190, 120 + (i % 3) * 120, 100 + r() * 70, 200 + i), i % 2 ? '#fff3e4' : '#ffe0cc', { sh: 0.8, o: 0.9 });
  const cols = GREENS[5];
  o += branch(-1, 470, 400, 520, cols, r, 160) + branch(1, 470, 400, 520, cols, r, 160) + bark(0, TOP, r, 400);
  for (const [x, y, w] of [[620, 420, 130], [980, 420, 130], [800, 460, 160]]) o += bush(x, y, w, w * 0.55, cols, r, 26);
  // 巣
  for (let i = 0; i < 42; i++) { const a = r() * 3.14; const x = 800 + Math.cos(a) * (150 + r() * 26); const y = 352 + Math.sin(a) * (52 + r() * 22); const b = (r() - 0.5) * 0.9; o += cut(band([[x - Math.cos(b) * 62, y - Math.sin(b) * 30, 0.6], [x, y, 1], [x + Math.cos(b) * 62, y + Math.sin(b) * 30, 0.5]], 9), ['#a07450', '#c49a6a', '#8a5f43', '#dab884'][i % 4], { sh: 0.7 }); }
  return toUrl(svg(W, TOP, o, paper));
}
// 近づいた時の後ろ：大きな葉と、ぼけた明かり
export function closeArt(h, paper, seed = 1) {
  const r = rngFrom(seedOf('close', h, seed)); const cols = GREENS[h]; let o = `<rect width="1600" height="900" fill="${['', '#8fd0b4', '#a8dcb0', '#c4e8c0', '#d4eee4', '#ffe6d0'][h]}"/>`;
  for (let i = 0; i < 6; i++) o += cut(cloud(r() * 1600, r() * 800, 160 + r() * 160, i + h * 13), ['', '#a8dcc0', '#c0e8bc', '#daf0cc', '#e8f7f2', '#fff3e4'][h], { sh: 0, o: 0.7 });
  for (const [x, y, w] of [[0, 20, 240], [330, -62, 180], [-20, 880, 240], [1590, 900, 260], [1240, -62, 190], [1610, 20, 190]]) o += bush(x, y, w, w * 0.5, cols, r, 26);
  return toUrl(svg(1600, 900, o, paper, 0, 'xMidYMid slice'));
}
// 近づいた時の右がわ：返事の紙を貼る木肌（すじ・ふし・きのこ・葉）
export function barkArt(paper) {
  const r = rngFrom(41); let o = '<rect width="900" height="1100" fill="#8a5f43"/><rect width="900" height="1100" fill="url(#pp)"/>';
  for (let i = 0; i < 46; i++) { const x = r() * 900; const y = -60 + r() * 1100; const L = 90 + r() * 210; o += cut(leaf(x, y, x + (r() - 0.5) * 26, y + L, 9 + r() * 15), ['#7f563c', '#966a4a', '#7a5038', '#9d7150'][Math.floor(r() * 4)], { sh: 0.4, tex: 0 }); }
  for (const [x, y, s] of [[700, 300, 1], [610, 830, 0.8]]) o += cut(ell(x, y, 62 * s, 84 * s, 6, 20, 3, 0.05), '#7a5038', { sh: 0 }) + cut(ell(x + 3, y + 4, 42 * s, 60 * s, 6, 18, 4, 0.05), '#69422f', { sh: 0 }) + cut(ell(x + 5, y + 6, 20 * s, 32 * s, 6, 14, 5, 0.05), '#573426', { sh: 0 });
  for (const [x, y, c] of [[884, 520, '#e8743b'], [868, 586, '#f2b34a'], [888, 646, '#d8436a']]) o += cut(poly([[x - 62, y], [x - 50, y - 24], [x - 16, y - 36], [x + 30, y - 30], [x + 40, y]]), c) + cut(leaf(x - 44, y - 13, x - 4, y - 15, 9), '#fff3dc', { sh: 0 });
  for (let i = 0; i < 34; i++) { const top = i < 17; const x = 900 - r() * 210; const y = top ? r() * 150 : 1100 - r() * 190; const a = r() * 6.28; const L = 40 + r() * 34; o += cut(leaf(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 20 + r() * 9), GREENS[1 + (i % 3)][1 + Math.floor(r() * 3)]); }
  return toUrl(svg(900, 1100, o, paper, 0, 'xMidYMid slice'));
}
export function buildScenery(paper) {
  return { sections: [null, 1, 2, 3, 4, 5].map((h) => (h ? section(h, 1, paper) : null)), root: rootArt(paper), top: topArt(paper) };
}
// 題名の切り文字（色紙を角ばって切った形。字ごとに色と傾きを変える）
const GLYPH = { C: [[[86, 14], [52, 0], [18, 12], [2, 46], [12, 86], [48, 102], [86, 88], [78, 66], [50, 76], [32, 62], [28, 42], [44, 26], [74, 36]]], U: [[[4, 2], [30, 0], [32, 60], [46, 76], [60, 60], [60, 2], [86, 0], [86, 64], [66, 96], [42, 102], [14, 90], [2, 62]]], K: [[[4, 0], [30, 2], [30, 38], [58, 0], [88, 4], [56, 46], [92, 98], [58, 102], [32, 62], [30, 100], [4, 100]]], O: [[[46, 0], [80, 14], [92, 50], [80, 88], [46, 102], [12, 88], [0, 50], [12, 14]], [[46, 28], [30, 36], [27, 52], [32, 68], [46, 75], [60, 68], [65, 52], [62, 36]]], I: [[[4, 0], [32, 2], [30, 100], [2, 98]]], P: [[[4, 0], [56, 0], [84, 16], [84, 46], [62, 66], [32, 66], [32, 102], [4, 100]], [[31, 24], [31, 44], [50, 43], [57, 33], [50, 24]]], H: [[[4, 0], [30, 2], [30, 38], [58, 38], [58, 0], [86, 2], [84, 100], [58, 102], [58, 62], [30, 62], [30, 100], [2, 102]]], E: [[[4, 0], [76, 2], [74, 26], [32, 26], [32, 38], [66, 38], [64, 60], [32, 60], [32, 76], [78, 76], [78, 100], [4, 102]]], R: [[[4, 0], [56, 0], [84, 16], [82, 44], [64, 58], [90, 100], [58, 102], [38, 64], [32, 64], [32, 100], [4, 102]], [[31, 24], [31, 42], [50, 41], [57, 32], [50, 24]]] };
export function titleSvg() {
  const cs = ['#d8436a', '#e8743b', '#e0a11b', '#2f9a72', '#3d6fc4', '#8a5ac4']; let o = ''; let k = 0; const r = rngFrom(12);
  const word = (w, x0, y0, s) => { let x = x0; for (const ch of w) { const g = GLYPH[ch]; const rot = (r() - 0.5) * 12; const d = g.map((p) => poly(p)).join(''); o += `<g transform="translate(${x.toFixed(0)} ${(y0 + (r() - 0.5) * 9).toFixed(0)}) scale(${s}) rotate(${rot.toFixed(1)} 45 50)"><path d="${d}" fill="#1a2430" opacity=".32" fill-rule="evenodd" transform="translate(4 6)"/><path d="${d}" fill="#fffaf0" stroke="#fffaf0" stroke-width="13" stroke-linejoin="round" fill-rule="evenodd"/><path d="${d}" fill="${cs[k++ % 6]}" fill-rule="evenodd"/><path d="${d}" fill="url(#pp)" fill-rule="evenodd"/></g>`; x += (ch === 'I' ? 46 : 104) * s; } };
  word('CUCKOO', 10, 14, 0.8); word('CIPHER', 66, 114, 0.8);
  return `<svg class="title" viewBox="0 0 520 214" role="img" aria-label="Cuckoo Cipher 鳥の伝言帖">${o}</svg>`;
}
export { flowerSvg };
