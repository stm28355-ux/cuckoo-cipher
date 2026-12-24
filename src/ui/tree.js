// 木の全景。風景は画像で置き、その上に鳥・つぼみ・霧・ふくろうを重ねる。
import * as G from '../core/game.js';
import { FAM, FAMILIES } from '../core/birds.js';
import { FOGS, HEIGHTS } from '../core/layout.js';
import { app, treeCount } from './app.js';
import { W, SEC, TOP, ROOT, TOTAL, OVER, secTop, SPOTS, FOG_AT, ECHO_AT, OWL_AT, titleSvg } from './scenery.js';
import { birdSvg, owlSvg, budSvg, flowerSvg, fogSvg, sunSvg, wrenSvg, berrySvg, cut, cloud, poly } from './art.js';
import { icon } from './compose.js';
import { OWL_NAMES } from './listen.js';
import { nextPerch } from '../core/echo.js';
import { tasteOf } from '../core/owls.js';

const $tree = document.getElementById('tree'); const $hud = document.getElementById('hud');
let art = null; let k = 1; let kx = 1;
export function setArt(a) { art = a; }
function measure() { const w = innerWidth; kx = w < 760 ? 0.59 : 1; k = w < 760 ? Math.max(0.52, w / 680) : Math.max(w / 1120 < 1 ? w / 1120 : 1, w / W); }
const X = (x) => `calc(50% + ${(x * k * kx).toFixed(1)}px)`; const Y = (y) => `${(y * k).toFixed(1)}px`;

export function buildTree() {
  measure();
  const img = (u, y, h) => `<img src="${u}" alt="" draggable="false" style="top:${Y(y)};width:${(W * k * kx).toFixed(1)}px;height:${(h * k + 1).toFixed(1)}px">`;
  $tree.innerHTML = `<div class="world" style="height:${Y(TOTAL)};--u:${k.toFixed(3)}"><div class="arts">${[5, 4, 3, 2, 1].map((h) => img(art.sections[h], secTop(h) - OVER, SEC + OVER * 2)).join('')}${img(art.root, TOP + SEC * 5, ROOT)}${img(art.top, 0, TOP)}</div><div class="night" style="opacity:.3"></div><div class="items"></div></div>`;
  drawTree();
}
export const spotOf = (id) => { const h = FAM[id].h; const t = G.treeOf(app.s); const list = [...t.free[h], ...t.buds.filter((b) => b.h === h).map((b) => b.opens)]; const [x, y] = SPOTS[list.indexOf(id)]; return [x, secTop(h) + y]; };
export function posOf(kind, id) { if (kind === 'bird') return spotOf(id); if (kind === 'bud') return spotOf(G.treeOf(app.s).buds[id].opens); if (kind === 'owl') return [OWL_AT[0], secTop(id + 1) + OWL_AT[1]]; if (kind === 'fog') return [FOG_AT[0], secTop(FOGS[id].h) + FOG_AT[1]]; if (kind === 'echo') return [ECHO_AT[0], secTop(2) + ECHO_AT[1]]; return [0, 260]; }

export function drawTree() {
  const s = app.s; const t = G.treeOf(s); const h = G.height(s); const task = G.nextTask(s); const out = [];
  const at = (cls, x, y, act, inner, extra = '') => `<button class="it ${cls}" style="left:${X(x)};top:${Y(y)}" data-act="${act}" ${extra}>${inner}</button>`;
  const here = (kind, id) => (task.kind === kind && task.id === id ? ' here' : '');
  for (const f of FAMILIES) {
    const [x, y] = spotOf(f.id); const reach = f.h <= h; const bi = G.budOf(s, f.id); const p = s.birds[f.id]; const flip = x > 0 ? ' flip' : '';
    if (!reach) { out.push(`<div class="it far${flip}" style="left:${X(x)};top:${Y(y)}">${bi < 0 ? birdSvg(f.id) : budSvg(bi)}</div>`); continue; }
    if (bi >= 0 && !s.buds[bi].open) { const ready = G.budReady(s, bi); out.push(at(`bud${ready ? ' ready' : ''}${here('bud', bi)}`, x, y, `bud:${bi}`, `${budSvg(bi)}<span class="lbl">${'<i class="pd"></i>'.repeat(t.buds[bi].k)}</span>`, `aria-label="つぼみ ${t.buds[bi].k}羽"`)); continue; }
    const memo = p?.known && G.memoOf(s, 'bird', f.id);
    out.push(at(`brd${flip}${p?.known ? ' friend' : p?.log.length ? ' part' : ' new'}${here('bird', f.id)}`, x, y, `bird:${f.id}`, `${bi >= 0 ? `<span class="fl">${flowerSvg(bi)}</span>` : ''}${birdSvg(f.id)}${p?.known ? '' : '<span class="q">?</span>'}<span class="lbl">${f.name}${p?.known ? `<i class="tag">${G.varOf(s, f.id).tag}</i>` : ''}${memo ? icon('sun') : ''}</span>`));
  }
  s.owls.forEach((p, i) => { const [x, y] = posOf('owl', i); if (i + 1 > h) return; out.push(at(`owlit${p.known ? ' friend' : ''}${here('owl', i)}`, x, y + 62, `owl:${i}`, `${owlSvg(i)}${p.known ? '' : '<span class="q">?</span>'}<span class="lbl">${OWL_NAMES[i]}${p.known ? `<i class="tag">${tasteOf(t.owls[i]).tag}</i>${G.memoOf(s, 'owl', i) ? icon('sun') : ''}` : ''}</span>`)); });
  FOGS.forEach((f, i) => { if (f.h > h) return; const [x, y] = posOf('fog', i); const p = s.fogs[i]; out.push(at(`fogit${p.known ? ' friend' : ''}${here('fog', i)}`, x, y, `fog:${i}`, p.known ? `<span class="trio">${t.fogs[i].chain.map((b) => birdSvg(b)).join('')}</span><span class="lbl">霧の群れ${G.memoOf(s, 'fog', i) ? icon('sun') : ''}</span>` : `${fogSvg({ birds: t.fogs[i].chain.length })}<span class="lbl">霧の群れ</span>`)); });
  if (G.echoOpen(s)) { const [x, y] = posOf('echo'); out.push(at(`echoit${here('echo', 0)}`, x, y, 'echo', `${valley()}<span class="lbl">こだま谷${s.echo.best ? `<b>${s.echo.best.toLocaleString('en-US')}</b>` : ''}</span>`)); }
  out.push(at(`sunit${s.dawn ? ' up' : ''}${here('first', 0)}`, 0, 330, 'first', `${sunSvg()}<span class="lbl">はじまりの歌</span>`));
  const root = TOP + SEC * 5; const mob = innerWidth < 760;
  out.push(`<div class="titlebox" style="left:${mob ? '50%' : `max(14px, ${X(-610)})`};top:${Y(mob ? root - 270 : root - 360)}">${titleSvg()}<p>鳥の伝言帖</p></div>`);
  if (treeCount > 1) out.push(at('sign', mob ? 330 : 430, root + (mob ? 120 : 214), 'trees', `<svg viewBox="0 0 150 120" aria-hidden="true">${cut(poly([[66, 40], [84, 40], [82, 120], [68, 120]]), '#8a5f43')}${cut(poly([[8, 14], [120, 10], [144, 34], [122, 58], [6, 56]]), '#dab884')}</svg><b>木 ${s.tree}</b>`));
  if (h < 5) { const y = secTop(h); out.push(`<div class="mist" style="top:${Y(TOP - 30)};height:${Y(y - TOP + 30)}"><svg viewBox="0 0 1600 150" preserveAspectRatio="none">${Array.from({ length: 9 }, (_, i) => cut(cloud(i * 200, 60 + (i % 2) * 26, 170, 300 + i), i % 2 ? '#f3f8fb' : '#fdfefe', { sh: 1 })).join('')}</svg></div>`); }
  $tree.querySelector('.items').innerHTML = out.join('');
  const known = G.friends(s).length + s.owls.filter((o) => o.known).length + s.fogs.filter((f) => f.known).length;
  $tree.querySelector('.world').classList.toggle('dawn', s.dawn); $tree.querySelector('.night').style.opacity = s.dawn ? 0 : (0.3 * (1 - known / 33)).toFixed(3);
  $hud.innerHTML = `<button class="wrenbox" data-act="goto">${wrenSvg()}<span class="leafsay">${task.text}</span></button><div class="count" aria-label="木の実">${berrySvg(true)}<b>${G.berries(s)}</b>${G.echoOpen(s) && nextPerch(G.berries(s)) ? `<small>あと ${nextPerch(G.berries(s)) - G.berries(s)} で <i>こだま谷の </i><span>止まり木 ＋1</span></small>` : ''}</div><nav class="rope"><button data-act="first" aria-label="はじまりの歌">${icon('sun')}</button>${[5, 4, 3, 2, 1].map((n) => `<button data-act="climb:${n}" class="${n > h ? 'off' : ''}" ${n > h ? 'disabled' : ''}>${HEIGHTS[n]}</button>`).join('')}<button data-act="book" class="bk" aria-label="鳥の帖">${icon('book')}<span>帖</span></button></nav>`;
  mark();
}
const valley = () => `<svg class="valley" viewBox="0 0 240 150" aria-hidden="true">${cut(poly([[0, 140], [46, 52], [92, 140]]), '#7fa8c8')}${cut(poly([[60, 140], [128, 26], [196, 140]]), '#5f8cb4')}${cut(poly([[148, 140], [200, 62], [240, 140]]), '#8fb8d4')}${cut(poly([[112, 54], [128, 26], [145, 54], [134, 50], [126, 58]]), '#fff', { sh: 0 })}${cut(cloud(120, 128, 110, 44), '#f4f9fb', { o: 0.92 })}</svg>`;

export function scrollToY(y, smooth = true) { $tree.scrollTo({ top: Math.max(0, y * k - $tree.clientHeight * 0.52), behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); }
export function goTask(smooth = true) { const t = G.nextTask(app.s); const [, y] = posOf(t.kind === 'dawn' ? 'first' : t.kind, t.id); scrollToY(y, smooth); }
export const climb = (n) => scrollToY(secTop(n) + SEC * 0.5);
// 今いる高さに印
export function mark() { const mid = ($tree.scrollTop + $tree.clientHeight * 0.5) / k; const n = mid < TOP ? 6 : Math.max(1, 5 - Math.floor((mid - TOP) / SEC)); $hud.querySelectorAll('.rope button').forEach((b) => b.classList.toggle('on', b.dataset.act === `climb:${n}` || (n === 6 && b.dataset.act === 'first'))); }
$tree.addEventListener('scroll', mark, { passive: true });
export const treeEl = $tree;
