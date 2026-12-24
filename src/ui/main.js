// 画面の入口。押した物を1か所で受け、木の全景（tree）と近づいた画面（scene）を行き来する。
import { earSongs } from '../core/ear.js';
import * as G from '../core/game.js';
import { solve } from '../core/chain.js';
import { FAM } from '../core/birds.js';
import { TEST, SCENE, SCENES, scene, loop } from './test.js';
import { app, set, persist, goTree, resetTree, treeOpen } from './app.js';
import { paperDefs, birdSvg } from './art.js';
import { buildScenery, closeArt, barkArt } from './scenery.js';
import * as T from './tree.js';
import * as L from './listen.js';
import * as C from './chain.js';
import * as F from './first.js';
import * as B from './book.js';
import { busy, skip } from './anim.js';
import { wake, play, setAudio, noteSound } from './audio.js';
import { saveSettings } from './store.js';
import { startPlaylog, exportPlaylog, note } from './playlog.js';
import { say as petals } from './fx.js';

const $scene = document.getElementById('scene'); const $tree = T.treeEl;
const { url, defs } = paperDefs(); app.paper = url;
document.querySelector('#defs defs').innerHTML = defs; document.documentElement.style.setProperty('--pp', `url(${url})`);
[1, 2, 3, 4, 5].forEach((h) => { app.close[h] = closeArt(h, url); });
document.documentElement.style.setProperty('--bark', `url(${barkArt(url)})`); T.setArt(buildScenery(url)); setAudio(app.settings);
let view = 'tree'; const armed = {};
// 大きな画面では、近づいた画面と案内を、画面に合わせて大きくする
const $hud = document.getElementById('hud');
function fit() { const low = innerWidth >= 760 && innerHeight < 560; const z = innerWidth < 760 ? 1 : Math.min(innerWidth / 1366, innerHeight / 657); $scene.style.zoom = (low ? Math.max(0.74, innerHeight / 560) : Math.min(1.8, Math.max(1, z))).toFixed(3); $hud.style.zoom = Math.min(1.35, Math.max(1, z)).toFixed(3); }
fit();
window.addEventListener('keydown', wake); window.addEventListener('pointerdown', wake);

// 画面を移る道は、この2つだけ
function enter(name, open) { skip(); document.activeElement?.blur?.(); view = name; $scene.hidden = false; $scene.className = `v-${name}`; $scene.scrollTop = 0; document.body.dataset.screen = name; open($scene); play('page'); }
function leave() { skip(); if (view === 'tree') return; const from = view; view = 'tree'; if (app.s.exam) set(G.leaveExam(app.s)); $scene.hidden = true; $scene.innerHTML = ''; document.body.dataset.screen = 'tree'; T.drawTree(); if (from !== 'book') T.goTask(); play('page'); }

const twice = (el, key, text, fn) => { const now = performance.now(); if (now - (armed[key] ?? -1e9) < 3500) { armed[key] = -1e9; fn(); } else { armed[key] = now; const sp = el.querySelector('span') ?? el; sp.textContent = text; play('press'); } };
const DO = {
  back: () => leave(), goto: () => { const t = G.nextTask(app.s); T.goTask(t.kind === 'dawn'); if (t.kind !== 'dawn') DO[t.kind](t.id); }, climb: (n) => T.climb(Number(n)), book: () => enter('book', (el) => B.openBook('birds', el)), trees: () => enter('book', (el) => B.openBook('trees', el)), tab: (k) => { play('page'); B.openBook(k, $scene); },
  bird: (id) => enter('listen', (el) => L.openListen('bird', id, el)), owl: (i) => enter('listen', (el) => L.openListen('owl', Number(i), el)), fog: (i) => enter('listen', (el) => L.openListen('fog', Number(i), el)),
  bud: (i) => enter('chain', (el) => C.openChain('bud', Number(i), el)), echo: () => enter('chain', (el) => C.openChain('echo', 0, el)), first: () => enter('first', (el) => F.openFirst(el)), visit: (id) => enter('listen', (el) => L.openListen('bird', id, el)),
  sing: () => { note('歌', `${L.view.kind}:${L.view.id}:${L.view.comp.notes.join('')}`); L.doSing(); }, exam: () => { note('見抜いた', `${L.view.kind}:${L.view.id}`); L.doExam(); }, answer: () => { note('答え', L.view.comp.notes.join('')); L.doAnswer(); }, quit: () => { set(G.leaveExam(app.s)); L.openListen(L.view.kind, L.view.id, $scene); play('page'); }, copyq: () => { const q = app.s.exam.qs[app.s.exam.i]; L.view.comp.set(q.by ? G.makeQ(app.s, 'bird', L.view.id, q.in, q.by).in : q.in); play('page'); },
  sort: (i, v) => L.sortSet(Number(i), v === '1'), sortdone: () => L.doSort(), hint: () => { note('ヒント', `${L.view.kind}:${L.view.id}`); L.doHint(); }, giveup: (_, __, el) => twice(el, 'giveup', 'もう一度押すと 見える', () => { note('答えを見る', `${L.view.id}`); L.giveUp(); }), reuse: (i) => L.reuse(Number(i)), again: () => L.again(), card: () => { L.view.again = false; L.view.card = true; L.render(); },
  by: () => { const l = G.chainers(app.s).filter((x) => x !== L.view.id); L.setBy(l[(l.indexOf(L.view.by) + 1) % l.length]); play('perch'); }, mode: (m) => { L.setMode(m); }, fogguess: () => { note('並び', L.view.ids.join('>')); L.guessFog(); },
  pal: (id) => (view === 'chain' ? C.place(id) : fogPlace(id)), perch: (i) => (view === 'chain' ? C.perch(Number(i)) : fogPerch(Number(i))), flow: () => { note('並び', `${C.cv.mode}${C.cv.i}:${C.cv.ids.join('>')}`); C.doFlow(); }, unperch: () => C.unperch(), budhint: () => { note('ヒント', `bud${C.cv.i}`); C.budHint(); },
  trysong: async () => { note('はじまりの歌', F.fv.comp.notes.join('')); if ((await F.trySong()) === 'dawn') dawn(); }, listenfirst: () => F.playFirst(), totree: (n) => { if (!treeOpen(Number(n))) return; goTree(Number(n)); T.buildTree(); leave(); T.goTask(false); },
  playlog: () => exportPlaylog(), reset: (_, __, el) => twice(el, 'reset', 'もう一度押すと 消える', () => { resetTree(); T.buildTree(); leave(); T.goTask(false); }),
};
function fogPlace(id, at = null) { const v = L.view; const ids = [...v.ids]; const from = ids.indexOf(id); if (from >= 0 && at === null) { ids[from] = null; L.setIds(ids); play('press'); return; } const to = at ?? ids.indexOf(null); if (to < 0) { play('shake'); C.full($scene); return; } if (from >= 0) ids[from] = ids[to]; ids[to] = id; play('perch'); noteSound(3, id, 0.14, 0.05); L.setIds(ids); }
function fogPerch(i) { const ids = [...L.view.ids]; ids[i] = null; L.setIds(ids); play('press'); }

document.addEventListener('click', (e) => {
  if (e.detail > 0) document.activeElement?.blur?.(); // マウスで押したボタンに印が残ると、次の Enter がそのボタンをもう一度押す
  if (drag.moved) return;
  // 歌っている間の押し：早送りして、押した物も効かせる（歌わせたボタンの続けた押しと、木の実がへる物だけは効かせない）
  if (busy() && !e.target.closest('[data-act=back]')) {
    const q = ['pipe', 'comp-act', 'slot', 'act'].map((k) => { const x = e.target.closest(`[data-${k}]`); return x && `[data-${k}="${x.getAttribute(`data-${k}`)}"]`; }).find(Boolean); skip();
    if (q && q !== started && !/act="(hint|giveup|budhint)/.test(q)) setTimeout(() => { if (!busy()) push($scene.querySelector(q)); }, 0); return;
  }
  push(e.target);
});
// 右クリック（指の長押し）：歌の音・枝の鳥を外す
document.addEventListener('contextmenu', (e) => {
  const comp = view === 'listen' ? L.view.comp : view === 'first' ? F.fv.comp : null; const p = e.target.closest('.perch.has:not(.fixed)'); if (!p && !e.target.closest('[data-slot]')) return;
  e.preventDefault(); if (busy()) skip(); if (p) DO.perch(p.dataset.perch); else comp?.menu(e.target);
});
let started = '';
function push(target) {
  if (!target) return; const comp = view === 'listen' ? L.view.comp : view === 'first' ? F.fv.comp : null;
  if (comp?.click(target)) return;
  const el = target.closest('[data-act]'); if (!el || el.disabled) return;
  started = `[data-act="${el.dataset.act}"]`; const [a, ...rest] = el.dataset.act.split(':'); DO[a]?.(rest[0], rest[1], el);
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { leave(); return; }
  if (e.target.matches?.('input, textarea')) return;
  if (busy()) { if (['Enter', ' '].includes(e.key)) { skip(); e.preventDefault(); } else if (/^[1-5]$/.test(e.key)) { const q = `[data-pipe="${e.key}"]`; skip(); setTimeout(() => { if (!busy()) push($scene.querySelector(q)); }, 0); } return; }
  const comp = view === 'listen' && !L.view.card && L.view.mode !== 'row' && !(L.view.mode === 'exam' && L.view.kind === 'owl') ? L.view.comp : view === 'first' ? F.fv.comp : null;
  if (comp?.root?.isConnected && comp.key(e)) return;
  if (e.key === 'Enter' && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { const b = $scene.querySelector('.lf.main:not([disabled])'); if (b && view !== 'tree') { e.preventDefault(); b.click(); } }
});
$scene.addEventListener('input', (e) => { const k = e.target.dataset.set; if (!k) return; app.settings[k] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value); setAudio(app.settings); saveSettings(app.settings); if (k === 'volume') noteSound(3); });

// ドラッグ：一覧や枝の鳥を、枝の好きな所へ
const drag = { id: null, el: null, x: 0, y: 0, moved: false, ghost: null };
function endDrag() { drag.ghost?.remove(); drag.ghost = null; drag.id = null; document.querySelectorAll('.perch.over').forEach((x) => x.classList.remove('over')); }
document.addEventListener('pointerdown', (e) => { drag.moved = false; const p = e.target.closest('.pal:not([disabled]), .perch.has:not(.fixed)'); if (!p || busy() || e.button) return; const id = p.dataset.pal ?? (view === 'chain' ? C.cv.ids : L.view.ids)[Number(p.dataset.perch)]; Object.assign(drag, { id, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch', fromPal: !!p.dataset.pal }); });
document.addEventListener('pointermove', (e) => {
  if (!drag.id) return; const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
  if (!drag.ghost) { if (Math.hypot(dx, dy) < 9) return; if (drag.touch && drag.fromPal && Math.abs(dy) < Math.abs(dx)) { drag.id = null; return; } drag.moved = true; drag.ghost = document.createElement('div'); drag.ghost.className = 'dragbird'; drag.ghost.innerHTML = birdSvg(drag.id); document.body.append(drag.ghost); }
  drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`; const o = document.elementFromPoint(e.clientX, e.clientY)?.closest('.perch:not(.fixed)'); document.querySelectorAll('.perch.over').forEach((x) => x !== o && x.classList.remove('over')); o?.classList.add('over');
});
document.addEventListener('pointerup', (e) => { if (!drag.id) return; const id = drag.id; const was = drag.ghost; endDrag(); if (!was) return; setTimeout(() => { drag.moved = false; }, 60); const o = document.elementFromPoint(e.clientX, e.clientY)?.closest('.perch:not(.fixed)'); if (o) (view === 'chain' ? C.place : fogPlace)(id, Number(o.dataset.perch)); else { const ids = view === 'chain' ? C.cv.ids : L.view.ids; const i = ids.indexOf(id); if (i >= 0) (view === 'chain' ? C.perch : fogPerch)(i); } });
document.addEventListener('pointercancel', endDrag); window.addEventListener('blur', endDrag);
document.addEventListener('dragstart', (e) => e.preventDefault());

// 朝：木へもどって、てっぺんから日がのぼる
function dawn() { leave(); T.scrollToY(260, false); document.body.classList.add('sunrise'); play('dawn'); setTimeout(() => petals(document.querySelector('.sunit'), 'party'), 700); setTimeout(() => { document.body.classList.remove('sunrise'); if (view === 'tree') enter('first', (el) => F.openFirst(el)); }, 3600); }

let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fit(); const y = $tree.scrollTop / $tree.scrollHeight; T.buildTree(); $tree.scrollTop = y * $tree.scrollHeight; if (view === 'listen') { L.view.last = null; L.render(); } else if (view === 'first') F.render(); else if (view === 'chain') C.render(); }, 160); });

// ── 確かめの場面（?test=名前）
const know = (s, ids) => { for (const id of ids) { const ear = G.earOf(s, 'bird', id); for (const x of ear ? earSongs(ear).filter((v) => v.length === 3).filter((_, i, a) => i % Math.ceil(a.length / 3) === 1) : [[1, 3, 2], [4, 2, 5, 1], [3, 3, 1]]) s = G.sing(s, 'bird', id, x).s; s = { ...s, birds: { ...s.birds, [id]: { ...s.birds[id], known: true, got: 4 } } }; } return s; };
function upTo(h, { all = false } = {}) { // 高さ h まで登った状態
  let s = G.newGame(1); const t = G.treeOf(s);
  for (let n = 1; n <= h; n++) { s = know(s, t.free[n].filter(() => n < h || all)); if (n < h || all) { t.buds.forEach((b, i) => { if (b.h === n) { const sol = solve({ src: b.src, goal: b.goal, k: b.k, birds: G.chainers(s), vars: t.vars, fixed: b.fixed, limit: 1 })[0] ?? b.sol; s = { ...s, buds: s.buds.map((x, j) => (j === i ? { ...x, open: true, ids: sol } : x)) }; } }); s = know(s, t.buds.filter((b) => b.h === n).map((b) => b.opens)); for (const x of [[1, 3, 5], [5, 1], [2, 2, 4], [4, 3, 1, 1]]) s = G.sing(s, 'owl', n - 1, x).s; s = { ...s, owls: s.owls.map((o, i) => (i === n - 1 ? { ...o, known: true, got: 6 } : o)) }; } }
  return s;
}
const go = (s, a) => { app.s = s; app.book.games[app.book.cur] = s; T.buildTree(); T.goTask(false); if (a) { const [x, ...r] = a.split(':'); DO[x](...r); } };
const heard = (s, id, list) => { const p = G.earOf(s, 'bird', id)?.pipes; return p ? list.map((x) => x.map((v) => p[(v - 1) % p.length])) : list; }; // その鳥が聞いてくれる歌に
const songs = (s, kind, id, list, by) => list.reduce((x, n) => G.sing(x, kind, id, n, by).s, s);
scene('start', '始まり', () => () => go(G.newGame(1)));
scene('play', '鳥に聞かせている所', () => () => go(songs(upTo(2), 'bird', G.treeOf(app.s).free[2][0], heard(app.s, G.treeOf(app.s).free[2][0], [[1, 2, 3], [3, 3, 2, 1], [2, 3, 3, 3], [5, 5, 3, 1, 1]])), `bird:${G.treeOf(app.s).free[2][0]}`));
const withEar = (key) => () => () => { let s = G.newGame(1); s = { ...s, owls: s.owls.map((o) => ({ ...o, known: true, got: 5 })), buds: s.buds.map((b) => ({ ...b, open: true })) }; const id = Object.keys(G.treeOf(s).ears).find((x) => G.treeOf(s).ears[x][key]); go(s, `bird:${id}`); const e = G.treeOf(s).ears[id]; L.view.comp.set(e.pipes ? [e.pipes[0], e.pipes[2]] : [2, 4]); };
scene('earpipes', '葉のつまった管', withEar('pipes')); scene('earlen', '3音まで', withEar('len')); scene('earonce', '同じ管は1回', withEar('once'));
scene('tree2', '2段目の木', () => () => go(upTo(2)));
scene('tree4', '4段目の木', () => () => go(upTo(4)));
scene('empty', '初めて聞く所', () => () => go(G.newGame(1), 'bird:suzume'));
scene('exam', '確かめ', () => () => { go(songs(upTo(2), 'bird', G.treeOf(app.s).free[2][0], heard(app.s, G.treeOf(app.s).free[2][0], [[1, 2, 3], [3, 3, 2, 1]])), `bird:${G.treeOf(app.s).free[2][0]}`); L.doExam(); });
scene('learned', '見抜いた後', () => () => go(upTo(3), 'bird:kawasemi'));
scene('owl', 'ふくろう', () => () => go(songs(upTo(2), 'owl', 1, [[1, 3, 5], [2, 2], [3, 1, 4, 4], [5, 4, 3], [1, 2, 1, 2], [3, 3, 3]]), 'owl:1'));
scene('owlexam', 'ふくろうの確かめ', () => () => { go(songs(upTo(2), 'owl', 1, [[1, 3, 5], [2, 2], [3, 1, 4, 4], [5, 4, 3]]), 'owl:1'); L.doExam(); });
scene('fog', '霧の群れ', () => () => { go(songs(upTo(3), 'fog', 0, [[1, 2, 3], [5, 3, 1, 4], [2, 2, 5, 1]]), 'fog:0'); });
scene('fogrow', '霧の並びを当てる', () => () => { go(songs(upTo(4, { all: true }), 'fog', 2, [[1, 2, 3], [5, 3, 1, 4], [2, 2, 5, 1]]), 'fog:2'); DO.mode('row'); ['suzume', 'onaga', 'hibari'].forEach((x) => fogPlace(x)); });
scene('bud', 'つぼみ（はじめ）', () => () => { go(know(G.newGame(1), ['suzume', 'shijukara']), 'bud:0'); C.place('suzume'); });
scene('budlong', 'つぼみ（4羽・2つの歌）', () => () => { go(upTo(5, { all: true }), 'bud:9'); });
scene('budtwin', 'つぼみ（2つの歌・まだ）', () => () => { const s = upTo(4); go(know({ ...s, buds: s.buds.map((b, i) => (i > 5 ? { open: false, hints: 0 } : b)) }, G.treeOf(s).free[4]), 'bud:7'); G.chainers(app.s).slice(-2).forEach((x) => C.place(x)); });
scene('echo', 'こだま谷', () => () => { const s = upTo(5, { all: true }); go(s, 'echo'); G.treeOf(s).echo.ids[2].forEach((x) => C.place(x)); });
scene('first', 'はじまりの歌', () => () => { go(upTo(4, { all: true }), 'first'); F.fv.comp.set([1, 3, 2, 5, 4, 4, 2, 1]); });
scene('firstshard', 'はじまりの歌（かけら2つ）', () => () => { const s = upTo(5, { all: true }); go({ ...s, echo: { ...s.echo, got: 2 }, first: [1, 3, 2, 5, 4, 4, 2, 1] }, 'first'); });
scene('dawn', '朝', () => () => go({ ...upTo(5, { all: true }), dawn: true }));
scene('book', '鳥の帖', () => () => go(upTo(4), 'book'));
scene('how', '遊び方', () => () => { go(G.newGame(1), 'book'); DO.tab('how'); });
scene('trees', '木と記録', () => () => go(upTo(4), 'trees'));
scene('settings', '設定', () => () => { go(G.newGame(1), 'book'); DO.tab('set'); });
scene('kotodori', 'まねる鳥', () => () => go(songs(upTo(5, { all: true }), 'bird', 'kotodori', [[1, 2, 3], [4, 2, 5]], 'suzume'), 'bird:kotodori'));

// ── 始める
T.buildTree(); T.goTask(false);
if (TEST && SCENES[SCENE]) SCENES[SCENE].setup()?.();
if (!TEST) startPlaylog();
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note })); window.__app = app; window.__G = G; window.__busy = busy; window.__see = { L, C, F }; window.__ready = true;
let keep = 5000;
loop((dt) => { if (document.hidden) return; app.rec.playMs += dt; app.s.ms = (app.s.ms ?? 0) + dt; keep -= dt; if (keep < 0) { keep = 5000; persist(); } });
export { FAM };
