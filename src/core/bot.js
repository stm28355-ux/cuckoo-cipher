// 通しのボット。人の道具（sing・beginExam・answer…）だけで、木の一番上まで遊ぶ。
// care … 歌を選ぶ時に見くらべる数（1＝思いつきで歌う人、8＝よく考える人）。sure … どれだけ確かなら「見抜いた」と言うか
import * as G from './game.js';
import { songPool, keyOf, same, hypotheses, tasteHypotheses, consistent } from './infer.js';
import { rngFrom, shuffle, pick, seedOf } from './rng.js';
import { through, solve } from './chain.js';
import { FAM, CATS } from './birds.js';
import { FOGS } from './layout.js';
import { catOfTaste, TASTE_CATS } from './owls.js';

const eq = (a, b) => (Array.isArray(a) ? same(a, b) : a === b);
const str = (a) => (Array.isArray(a) ? keyOf(a) : String(a));

// 残った考えのうち、一番ありそうな物と、その確かさ
function best(left) { const sum = new Map(); let total = 0; let top = null; for (const h of left) { total += h.w; if (!top || h.w > top.w) top = h; } sum.clear(); return { top, p: top ? top.w / total : 0 }; }

function studyStep(s, kind, id, r, { care, sure }) {
  const hyps = kind === 'owl' ? tasteHypotheses() : hypotheses(id);
  const ask = (h) => (kind === 'owl' ? (q) => h.ok(q.in) : h.ask);
  const p = G.probeOf(s, kind, id);
  const left = consistent(hyps, G.unpack(s, kind, id, p.log));
  const { top, p: conf } = best(left);
  const need = kind === 'owl' ? 4 : 2;
  if (top && p.log.length >= need && (conf >= sure || p.songs > 40)) {
    let t = G.beginExam(s, kind, id);
    if (kind === 'owl') return G.answerOwl(t, t.exam.qs.map((q) => ask(top)({ in: q.in }))).s;
    while (t.exam) {
      const e = t.exam.qs[t.exam.i];
      const q = G.makeQ(t, kind, id, e.in, e.by, G.probeOf(t, kind, id).log.at(-1)?.in);
      t = G.answer(t, ask(top)(q)).s;
    }
    return t;
  }
  const by = kind === 'bird' && FAM[id].mimic ? pick(r, G.leaders(s)) : null;
  let song = null; let v = -Infinity;
  for (const c of songPool(r, { n: p.log.length ? care : 1, min: 3, max: 5, ear: G.earOf(s, kind, id) })) {
    const q = G.makeQ(s, kind, id, c, by, p.log.at(-1)?.in);
    const bins = new Map();
    for (const h of left) { const k = str(ask(h)(q)); bins.set(k, (bins.get(k) ?? 0) + h.w); }
    const e = -Math.max(0, ...bins.values());
    if (e > v) { v = e; song = c; }
  }
  return G.sing(s, kind, id, song, by).s;
}

function fogStep(s, id, r) {
  const t = G.treeOf(s); const k = FOGS[id].k; const p = s.fogs[id];
  const birds = G.chainers(s).filter((b) => !FAM[b].mimic);
  const go = (n, pre) => (n ? birds.filter((b) => !pre.includes(b)).flatMap((b) => go(n - 1, [...pre, b])) : [pre]);
  const left = go(k, []).filter((c) => p.log.every((e) => eq(through(e.in, c, t.vars, 60), e.out)));
  if (!left.length) return null; // まだ会っていない鳥がいる
  if (p.log.length >= 2 && (left.length <= 3 || p.log.length > 8)) return G.guessFog(s, id, left[0]).s;
  return G.sing(s, 'fog', id, pick(r, songPool(r, { n: 6, min: 4, max: 6 }))).s;
}

// こだま谷：置くたびに出る見込みの数だけを見て、少しずつ良くする人（echoTry と同じ考え方）
export function echoStep(s, r, tries = 24) {
  const birds = G.chainers(s); const k = G.echoPerches(s); const val = (ids) => G.tryEcho(s, ids).score.sum;
  let ids = [...s.echo.ids]; let v = ids.length ? val(ids) : 0;
  while (ids.length < Math.min(k, birds.length)) { let b = null; for (const id of shuffle(r, birds.filter((x) => !ids.includes(x))).slice(0, 8)) { const x = val([...ids, id]); if (!b || x > b.x) b = { id, x }; } if (!b || b.x < v) break; ids.push(b.id); v = b.x; }
  for (let i = 0; i < tries; i++) { const left = birds.filter((x) => !ids.includes(x)); if (!left.length) break; const next = [...ids]; next[Math.floor(r() * k)] = pick(r, left); const list = next.filter(Boolean); const x = val(list); if (x > v) { ids = list; v = x; } }
  return G.tryEcho(s, ids).s;
}

export function playThrough({ tree = 1, seed = 1, care = 4, sure = 0.75, maxSteps = 3000 } = {}) {
  const r = rngFrom(seedOf(tree, seed));
  let s = G.newGame(tree);
  const segs = [1, 2, 3, 4, 5].map((h) => ({ name: `高さ${h}`, actions: {}, songs: 0 }));
  const add = (k, n = 1) => { const a = segs[G.height(s) - 1].actions; a[k] = (a[k] ?? 0) + n; };
  const each = {}; const skip = new Set(); let n = 0; const fitsAt = []; const echoAt = []; let echoed = 0;
  for (; n < maxSteps && !s.dawn; n++) {
    // 高さが変わるたびと、止まり木が増えるたびに、こだま谷をのぞく
    const mark = G.height(s) * 10 + G.echoPerches(s);
    if (G.echoOpen(s) && s.echo.got < 3 && mark !== echoed && G.chainers(s).length >= G.echoPerches(s) + 3) { echoed = mark; const g = s.echo.got; s = echoStep(s, r); add('こだま谷'); if (s.echo.got > g) echoAt.push(`高さ${G.height(s)}・止まり木${G.echoPerches(s)}・${G.berries(s)}個で ${s.echo.best}（${s.echo.got}つ目）`); }
    let task = G.nextTask(s);
    if (task.kind === 'echo') { s = echoStep(s, r); add('こだま谷'); continue; }
    if (skip.has(task.kind + task.id)) task = { kind: 'owl', id: G.height(s) - 1 };
    if (task.kind === 'owl' && s.owls[task.id].known) task = { kind: 'first' };
    const before = s; const h = G.height(s);
    if (task.kind === 'bird' || task.kind === 'owl') {
      const p0 = G.probeOf(s, task.kind, task.id).songs;
      s = studyStep(s, task.kind, task.id, r, { care, sure });
      const p = G.probeOf(s, task.kind, task.id);
      if (p.songs > p0) segs[h - 1].songs++;
      if (p.known) { const c = task.kind === 'owl' ? 'ふくろう：' + TASTE_CATS[catOfTaste(G.treeOf(s).owls[task.id])].name : '鳥：' + CATS[G.catOfBird(s, task.id)].name; const a = segs[h - 1].actions; a[c] = (a[c] ?? 0) + 1; each[task.kind + task.id] = { songs: p.songs, miss: p.miss, got: p.got }; if (task.kind === 'owl') fitsAt.push(G.fits(s)); }
    } else if (task.kind === 'bud') {
      const b = G.treeOf(s).buds[task.id];
      const sol = solve({ src: b.src, goal: b.goal, k: b.k, birds: [...new Set([...G.chainers(s), ...Object.values(b.fixed)])], vars: G.treeOf(s).vars, fixed: b.fixed, limit: 1 })[0];
      s = G.tryBud(s, task.id, sol).s;
      add(b.src.length > 1 ? 'つぼみ：2つの歌' : Object.keys(b.fixed).length ? 'つぼみ：先客' : `つぼみ：${b.k}羽`);
    } else if (task.kind === 'fog') {
      const t = fogStep(s, task.id, r);
      if (!t) { skip.add('fog' + task.id); continue; }
      s = t;
      if (s.fogs[task.id].known) { add('霧の群れ'); each['fog' + task.id] = { songs: s.fogs[task.id].songs, miss: s.fogs[task.id].miss, got: s.fogs[task.id].got }; }
    } else if (task.kind === 'first') { for (let i = 0; i < 6 && s.echo.got < 3; i++) { s = echoStep(s, r); add('こだま谷'); } fitsAt.push(G.fits(s)); s = G.tryFirst(s, G.treeOf(s).first).s; add('はじまりの歌'); }
    if (s === before) break;
  }
  return { over: s.dawn, turns: n, segs, each, berries: G.berries(s), songs: s.songs, s, fitsAt, echoAt };
}
// 木ごとのこだま谷の目当て（道具が決めた数）が、続けて上がっているか、など総点検用
export { shuffle };
