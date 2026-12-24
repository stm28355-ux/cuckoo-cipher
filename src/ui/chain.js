// 鳥を並べる枝：つぼみ・こだま谷・霧の群れの答えで、同じ物を使う。
import * as G from '../core/game.js';
import { FAM, CATS } from '../core/birds.js';
import { BUDS } from '../core/layout.js';
import { PERCH_AT, nextPerch, echoScore } from '../core/echo.js';
import { app, set } from './app.js';
import { birdSvg, budSvg, flowerSvg, ribbon, berrySvg } from './art.js';
import { icon } from './compose.js';
import { timeline, busy } from './anim.js';
import { noteSound, play } from './audio.js';
import { strip } from './listen.js';
import { say as petals } from './fx.js';

const num = (n) => Math.round(n).toLocaleString('en-US');
// 止まり木の列。cols … 鳥ごとの下に出す物（途中の歌）
export function chainHtml({ k, ids, fixed = {}, head = '', tail = '', cols = [], small = false, sel = null, ghost = [] }) {
  return `<div class="chain${small ? ' small' : ''}" style="--k:${k}">${head ? `<div class="ccol end">${head}</div>` : ''}${Array.from({ length: k }, (_, i) => { const id = ids[i]; const fx = fixed[i] !== undefined; return `<div class="ccol"><button class="perch${id ? ' has' : ''}${fx ? ' fixed' : ''}${sel === i ? ' sel' : ''}" data-act="perch:${i}" data-perch="${i}" aria-label="${i + 1}羽目${id ? ' ' + FAM[id].name : ''}">${id ? `${birdSvg(id)}<i class="tag">${G.varOf(app.s, id).tag}</i>${ghost[i] && ghost[i] !== id ? `<span class="ghb">${birdSvg(ghost[i])}</span>` : ''}` : ghost[i] ? `<span class="gh">${birdSvg(ghost[i])}</span>` : `<span class="no">${i + 1}</span>`}</button>${cols[i] ? `<div class="mids">${cols[i]}</div>` : ''}</div>`; }).join('')}${tail ? `<div class="ccol end goal">${tail}</div>` : ''}</div>`;
}
// 友だちの一覧。癖の種類（ならび・かず・たかさ…）で分け、短い印をいつも見せる
export function paletteHtml(used = [], { fixed = {} } = {}) {
  const list = G.chainers(app.s); const held = new Set(Object.values(fixed));
  if (!list.length) return '<p class="blank">まだ 友だちの鳥がいない</p>';
  const groups = Object.keys(CATS).map((c) => [c, list.filter((id) => G.catOfBird(app.s, id) === c)]).filter(([, l]) => l.length);
  return `<div class="palette">${groups.map(([c, l]) => `<div class="pg c-${c}"><h4>${CATS[c].name}</h4><div>${l.map((id) => `<button class="pal${used.includes(id) ? ' used' : ''}" data-act="pal:${id}" data-pal="${id}" ${held.has(id) ? 'disabled' : ''} title="${G.varOf(app.s, id).text}">${birdSvg(id)}<i class="tag">${G.varOf(app.s, id).tag}</i></button>`).join('')}</div></div>`).join('')}</div>`;
}

export const cv = { mode: null, i: 0, ids: [], sel: null, ghost: [], msg: '', done: false, score: null, st: null };
let $ = null;
const bud = () => G.treeOf(app.s).buds[cv.i];
const K = () => (cv.mode === 'bud' ? bud().k : G.echoPerches(app.s));
const fixedOf = () => (cv.mode === 'bud' ? bud().fixed : {});

export function openChain(mode, i, el) {
  $ = el; Object.assign(cv, { mode, i, sel: null, ghost: [], msg: '', score: null, st: null, done: mode === 'bud' && app.s.buds[i].open });
  cv.ids = mode === 'bud' ? (app.s.buds[i].ids ? [...app.s.buds[i].ids] : Array.from({ length: bud().k }, (_, j) => bud().fixed[j] ?? null)) : Array.from({ length: K() }, (_, j) => app.s.echo.ids[j] ?? null);
  if (mode === 'bud' && !cv.done && app.s.buds[i].hints) cv.ghost = G.hintBud(app.s, i, undefined, 0).show;
  render();
}
const live = () => cv.ids.filter(Boolean);
// 途中の歌。空いた所は飛ばして、並んでいる鳥だけで計算する
function flow() { const src = cv.mode === 'bud' ? bud().src : [G.treeOf(app.s).drip]; const t = G.treeOf(app.s); return src.map((x) => { const st = G.stepsOf(x, live(), t.vars); let n = 0; return { src: x, at: cv.ids.map((id) => (id ? st[++n] : null)), end: st.at(-1) }; }); }
const songView = (a) => (a.length > 16 ? `${ribbon(a, 150, 34)}<small>${num(a.length)}音</small>` : strip(a));

export function render() {
  const s = app.s; const f = flow(); const isBud = cv.mode === 'bud';
  const cols = cv.ids.map((_, i) => f.map((r) => (r.at[i] ? `<div class="mid">${songView(r.at[i])}</div>` : '<div class="mid none"></div>')).join(''));
  let head; let tail; let body; let title = words();
  if (isBud) {
    const b = bud(); const ok = b.goal.map((g, j) => g.join() === f[j].end.join());
    head = `<div class="srcart">${dropSvg()}</div>${b.src.map((x) => `<div class="mid">${strip(x)}</div>`).join('')}`;
    tail = `<div class="goalart">${cv.done ? flowerSvg(cv.i) + `<span class="woke">${birdSvg(b.opens)}</span>` : budSvg(cv.i)}</div>${b.goal.map((x, j) => `<div class="mid goal ${ok[j] ? 'hit' : ''}">${strip(x)}</div>`).join('')}`;
    const all = ok.every(Boolean) && live().length === b.k;
    body = `${chainHtml({ k: b.k, ids: cv.ids, fixed: b.fixed, head, tail, cols, sel: cv.sel, ghost: cv.ghost })}${cv.done ? `<div class="btns"><button class="lf main" data-act="visit:${b.opens}"><span>${FAM[b.opens].name}に 会う</span></button><button class="lf sub" data-act="back"><span>木へもどる</span></button></div>` : `<div class="btns"><button class="lf main${all ? ' ready' : ''}" data-act="flow" ${live().length ? '' : 'disabled'}><span>歌わせる</span></button><button class="lf sub" data-act="unperch"><span>みんな降ろす</span></button><button class="lf sub" data-act="budhint"><span>${icon('hint')}ヒント${s.buds[cv.i].hints ? '' : `<i class="cost">${berrySvg(true)}−2</i>`}</span></button></div>${paletteHtml(cv.ids, { fixed: b.fixed })}`}`;
  } else {
    const t = G.treeOf(s); const e = cv.score ?? echoScore(f[0].end); const nx = nextPerch(G.berries(s)); const goals = t.echo.goals; const next = goals.find((g) => s.echo.best < g);
    head = `<div class="srcart">${dropSvg()}</div><div class="mid">${strip(t.drip)}</div>`;
    body = `<div class="echo-top"><div class="score"><b data-score>${num(e.sum)}</b><span>ひびき</span></div><div class="score best"><b>${num(s.echo.best)}</b><span>一番のひびき</span></div><ol class="goals">${goals.map((g, i) => `<li class="${s.echo.best >= g ? 'got' : ''}">${icon('sun')}<b>${num(g)}</b></li>`).join('')}</ol><div class="howto">${stairSvg()}<p>低くならずに 続くほど 1音の重みが 上がる</p></div></div>${chainHtml({ k: K(), ids: cv.ids, head, cols, sel: cv.sel })}<div class="ending">${ribbon(f[0].end, 900, 70)}</div><div class="btns"><button class="lf main" data-act="flow" ${live().length ? '' : 'disabled'}><span>こだまを鳴らす</span></button><b class="echonow" data-score>${num(e.sum)}</b><button class="lf sub" data-act="unperch"><span>みんな降ろす</span></button>${nx ? `<span class="nx">${berrySvg(true)}${G.berries(s)} / ${nx} で 止まり木が ふえる</span>` : ''}</div>${paletteHtml(cv.ids)}`;
    title = cv.msg || (next ? `${num(next)} に とどくと はじまりの歌の かけらが 返ってくる` : 'かけらは 全部 返ってきた。どこまで 響く？');
  }
  const h = isBud ? BUDS[cv.i].h : 2; const keep = $.querySelector('.palette')?.scrollTop ?? 0; const top = $.scrollTop;
  $.innerHTML = `<section class="chainv k-${cv.mode}" style="background-image:url(${app.close[h]})"><button class="lf back" data-act="back"><span>${icon('tree')}木へ</span></button><h2 class="cap">${title ? `<span class="say">${title}</span>` : isBud ? (cv.done ? `${FAM[bud().opens].name}が 目を覚ました` : bud().src.length > 1 ? '同じ並びで 2つの歌を 変えよう' : Object.keys(bud().fixed).length ? '先にとまっている鳥と 一緒に 変えよう' : '左の歌を 右の歌に 変えよう') : 'こだま谷'}</h2>${body}</section>`;
  const p = $.querySelector('.palette'); if (p) p.scrollTop = keep; $.scrollTop = top;
}
function words() { if (cv.msg) return cv.msg; if (cv.done) return ''; if (!G.budReady(app.s, cv.i)) return 'この鳥だけでは むずかしいみたい。ほかの枝も 見てこよう'; return live().length ? '' : '鳥を押すと 枝にとまる。歌は 左から右へ 伝わる'; }

// 止まり木がいっぱい：枝をゆらして知らせる
export function full(root) { const el = root?.querySelector('.chain'); if (!el) return; el.classList.remove('full'); void el.getBoundingClientRect(); el.classList.add('full'); }
export function place(id, at = null) {
  if (busy() || cv.done) return; const fx = fixedOf(); const from = cv.ids.indexOf(id);
  let to = at ?? cv.sel ?? cv.ids.indexOf(null);
  if (from >= 0 && at === null) { cv.ids[from] = null; cv.sel = null; play('press'); cv.score = null; return render(); } // もう一度押すと降りる
  if (to < 0 || fx[to] !== undefined) { play('shake'); full($); return; }
  if (from >= 0) { cv.ids[from] = cv.ids[to]; }
  cv.ids[to] = id; cv.sel = null; cv.msg = ''; cv.score = null; play('perch'); noteSound(3, id, 0.14, 0.05); render();
}
export function perch(i) { if (busy() || cv.done || fixedOf()[i] !== undefined) return; if (cv.ids[i]) { cv.ids[i] = null; cv.sel = null; play('press'); } else cv.sel = cv.sel === i ? null : i; cv.score = null; render(); }
export function unperch() { if (busy()) return; const fx = fixedOf(); cv.ids = cv.ids.map((_, i) => fx[i] ?? null); cv.sel = null; cv.score = null; cv.msg = ''; play('page'); render(); }
export function budHint() { const r = G.hintBud(app.s, cv.i); set(r.s); cv.ghost = r.show; cv.msg = `ヒント：後ろの ${r.n}羽が 見えた`; play('page'); render(); }

export async function doFlow() {
  if (busy() || !live().length) return; const ids = live(); const f = flow(); const b = app.settings.fast ? 70 : 120; const items = []; let t = 0;
  const hop = (n) => { const el = $.querySelectorAll('.perch.has svg.bird')[n]; if (el) { el.classList.remove('hop'); void el.getBoundingClientRect(); el.classList.add('hop'); } };
  const sing = (song, voice, max) => { const list = song.slice(0, max); const st = list.length > 10 ? b * 0.6 : b; list.forEach((p, i) => items.push({ at: t + i * st, fn: (fast) => { if (!fast) noteSound(p, voice, st / 1000 + 0.04); } })); t += list.length * st + 90; };
  sing(f[0].src, 'flute', 8);
  let n = 0; cv.ids.forEach((id, i) => { if (!id) return; const at = n++; items.push({ at: t, fn: (fast) => { if (!fast) hop(at); } }); sing(f[0].at[i], id, cv.mode === 'bud' ? 12 : 14); });
  if (cv.mode === 'bud') {
    const full = ids.length === cv.ids.length; const r = full ? G.tryBud(app.s, cv.i, ids) : { ok: false }; if (r.ok) set(r.s); items.push({ at: t + 60, fn: () => {} }); await timeline(items); if (!$.querySelector('.chainv')) return; // 途中で木へもどっても、花は咲いている
    if (r.ok) { cv.done = true; cv.ghost = []; cv.msg = ''; render(); play('bloom'); petals($.querySelector('.goalart'), 'party'); $.querySelector('.goalart').classList.add('open'); } else { play('wrong'); $.querySelector('.goalart')?.classList.add('no'); setTimeout(() => $.querySelector('.goalart')?.classList.remove('no'), 600); }
    return;
  }
  const r = G.tryEcho(app.s, ids); set(r.s); const N = 26;
  for (let i = 1; i <= N; i++) items.push({ at: t + i * 36, fn: (fast) => { $.querySelectorAll('[data-score]').forEach((e) => { e.textContent = num(r.score.sum * (i / N) ** 3); }); if (!fast) play('tick', i); } });
  items.push({ at: t + N * 36 + 120, fn: () => {} }); await timeline(items); if (!$.querySelector('.chainv')) return; cv.score = r.score;
  cv.msg = r.fresh > 0 ? `こだまが 返ってきた。はじまりの歌の ${G.shards(app.s).at(-1).at + 1}番目の 音だ！` : r.record ? '一番の ひびき！' : ''; render(); if (r.fresh > 0 || r.record) { play(r.fresh > 0 ? 'bloom' : 'right'); petals($.querySelector('.score'), 'party'); }
}
const dropSvg = () => '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 6C42 26 52 36 52 48a22 20 0 0 1-44 0C8 36 18 26 30 6z" fill="#5fb8e0"/><path d="M30 6C42 26 52 36 52 48a22 20 0 0 1-44 0C8 36 18 26 30 6z" fill="url(#pp)"/><path d="M18 46a12 11 0 0 0 9 12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/></svg>';
const stairSvg = () => `<svg viewBox="0 -15 150 59" aria-hidden="true">${[1, 2, 3, 4, 1, 2].map((m, i) => `<rect x="${i * 25 + 2}" y="${40 - m * 8}" width="20" height="${m * 8}" fill="${m === 1 ? '#c9b79a' : ['#e0a11b', '#e8743b', '#d8436a'][m - 2]}"/><text x="${i * 25 + 12}" y="${36 - m * 8}" text-anchor="middle" font-size="16">×${m}</text>`).join('')}</svg>`;
export { num, PERCH_AT };
