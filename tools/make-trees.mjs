// 木（問題の一式）を種から作り、確かめて src/data/trees.js に書く。node tools/make-trees.mjs [木の番号…]（省くと 1〜6。約1分）
// 1本ごとに：鳥の癖の型・起きている鳥・ふくろうの好み・つぼみの問題（答えの並びを全部探す）・霧の群れ・はじまりの歌と、それを覚えている鳥
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { echoScore } from '../src/core/echo.js';
import { FAMILIES, FAM } from '../src/core/birds.js';
import { TASTES, tasteOf } from '../src/core/owls.js';
import { rngFrom, pick, shuffle } from '../src/core/rng.js';
import { solve, through, steps, differ } from '../src/core/chain.js';
import { BUDS, FOGS, FIRST_LEN, FREE } from '../src/core/layout.js';

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const N = 5 ** FIRST_LEN;
const ALL = Array.from({ length: N }, (_, i) => { const s = []; let x = i; for (let j = 0; j < FIRST_LEN; j++) { s.push((x % 5) + 1); x = Math.floor(x / 5); } return s; });

function randomSong(r, len) { return Array.from({ length: len }, () => 1 + Math.floor(r() * 5)); }

export function makeTree(no, seed, hard) {
  const r = rngFrom(seed);
  const vars = {};
  for (const f of FAMILIES) vars[f.id] = pick(r, (() => { const deep = f.variants.filter((v) => v.hard); const base = f.variants.filter((v) => !v.hard); return deep.length && r() < hard ? deep : base; })()).key;
  // 起きている鳥と、つぼみで眠っている鳥
  const free = {}; const asleep = {};
  for (let h = 1; h <= 5; h++) {
    let list = shuffle(r, FAMILIES.filter((f) => f.h === h).map((f) => f.id));
    if (h === 1) list = ['suzume', 'shijukara', ...shuffle(r, ['hibari', 'kijibato'])];
    if (h === 5) list = [...list.filter((x) => x !== 'kotodori'), 'kotodori']; // ことどりは最後に起きる
    if (h === 4) { list = list.filter((x) => x !== 'yotaka'); list.splice(1, 0, 'yotaka'); } // よたかは最初から起きている
    free[h] = list.slice(0, FREE[h]); asleep[h] = list.slice(FREE[h]);
  }
  // ふくろう：高さごとに1羽
  const owls = [1, 2, 3, 4, 5].map((h) => pick(r, TASTES.filter((t) => t.lv === h || (hard && t.lv === Math.min(5, h + 1)))).key);
  if (new Set(owls).size < 5) return null;
  // 霧の群れ
  const fogs = [];
  for (const F of FOGS) {
    const known = FAMILIES.filter((f) => f.h < F.h && !f.loner && !f.mimic).map((f) => f.id);
    let made = null;
    for (let tries = 0; tries < 300 && !made; tries++) {
      const ids = shuffle(r, known).slice(0, F.k);
      if (fogs.some((g) => g.chain.filter((x) => ids.includes(x)).length > 1)) continue;
      if (known.some((b) => !differ(ids, [b], vars))) continue; // 1羽と同じ働きなら群れの意味がない
      if (!differ(ids, [...ids].reverse(), vars)) continue; // 順番が答えを変える組だけ
      const outs = [[1, 2, 3], [5, 3, 1, 4], [2, 2, 5, 1], [4, 1, 3, 3, 5]].map((s) => through(s, ids, vars));
      if (outs.some((o) => !o.length || o.length > 14)) continue;
      made = { h: F.h, chain: ids };
    }
    if (!made) return null;
    fogs.push(made);
  }
  // はじまりの歌：覚え（癖のついた形）だけから、ちょうど1つに決まる歌を探す
  const LOSSY = ['kawasemi', 'mejiro', 'karasu', 'kasasagi'];
  const carriers = [];
  const birdMemo = (id) => ({ type: 'bird', id, h: FAM[id].h, run: (s) => through(s, [id], vars) });
  for (const id of LOSSY) carriers.push(birdMemo(id));
  owls.forEach((key, i) => carriers.push({ type: 'owl', id: i, h: i + 1, run: (s) => [tasteOf(key).ok(s) ? 1 : 0] }));
  fogs.forEach((g, i) => carriers.push({ type: 'fog', id: i, h: g.h, run: (s) => through(s, g.chain, vars, 60) }));
  let found = null;
  for (let tries = 0; tries < 14 && !found; tries++) {
    const F = randomSong(r, FIRST_LEN);
    if (new Set(F).size < 4) continue;
    if (F.some((p, i) => i > 1 && p === F[i - 1] && p === F[i - 2])) continue;
    let left = ALL; const curve = []; const memo = [];
    for (let h = 1; h <= 5; h++) {
      const cs = shuffle(r, carriers.filter((c) => c.h === h)).sort((a, b) => (a.type === 'owl' ? 0 : 1) - (b.type === 'owl' ? 0 : 1));
      for (const c of cs) {
        const t = c.run(F);
        if (c.type !== 'owl' && (same(t, F) || !t.length || t.length > 16)) continue;
        const next = left.filter((s) => same(c.run(s), t));
        if (next.length < [0, 50000, 500, 25, 4, 1][h]) continue; // 早く決まりすぎる覚えは「覚えていない」にする（高さごとの下限）
        if (c.type !== 'owl' && next.length === left.length) continue;
        left = next; memo.push({ type: c.type, id: c.id });
      }
      curve.push(left.length);
      if (h === 2 && left.length > 12000) break;
      if (h === 3 && (left.length > curve[1] * 0.6)) break;
      if (h === 4 && (left.length > 90 || left.length > curve[2] * 0.6)) break; // どの高さでも、ちゃんと絞れていく
    }
    if (curve.length < 5 || left.length !== 1) continue;
    if (memo.filter((m) => m.type === 'bird').length < 3) continue;
    found = { first: F, memo, curve };
  }
  if (!found) return null;
  // つぼみ
  const buds = [];
  const woken = [];
  for (const [bi, B] of BUDS.entries()) {
    const opens = asleep[B.h][buds.filter((b) => b.h === B.h).length];
    // 使える鳥：下の高さの全部＋この高さで起きている鳥（1段目の2つ目だけは、1つ目で起きた鳥も使う）
    const known = FAMILIES.filter((f) => f.h < B.h && !f.loner).map((f) => f.id).concat(free[B.h].filter((x) => !FAM[x].loner));
    if (bi === 1) known.push(asleep[1][0]);
    const must = bi === 1 ? [asleep[1][0]] : free[B.h].filter((x) => !FAM[x].loner);
    let made = null;
    for (let tries = 0; tries < 6000 && !made; tries++) {
      const ids = shuffle(r, known).slice(0, B.k);
      if (bi === 0 && !(ids.includes('suzume') && ids.includes('shijukara'))) continue;
      if (!ids.some((x) => must.includes(x))) continue;
      const src = Array.from({ length: B.twin ? 2 : 1 }, () => randomSong(r, B.h === 1 ? 3 : 3 + Math.floor(r() * 3)));
      const st = src.map((s) => steps(s, ids, vars));
      if (st.some((t) => t.some((s, i) => !s.length || s.length > 10 || (i && same(s, t[i - 1]))))) continue; // どの鳥も必ず何かを変える
      const goal = st.map((t) => t.at(-1));
      if (goal.some((g, i) => g.length < 3 || g.length > 9 || same(g, src[i]))) continue;
      if (goal.some((g) => new Set(g).size < 2)) continue;
      if (B.twin && same(src[0], src[1])) continue;
      const at = B.fixed ? Math.floor(r() * B.k) : -1;
      const fixed = B.fixed ? { [at]: ids[at] } : {};
      let short = false;
      for (let k = 1; k < B.k && !short; k++) if (solve({ src, goal, k, birds: known, vars, limit: 1 }).length) short = true;
      if (short) continue;
      const sols = solve({ src, goal, k: B.k, birds: known, vars, fixed, limit: 40 });
      const lim = B.k <= 2 ? 1 : B.k === 3 ? 3 : 6;
      if (!sols.length || sols.length > lim) continue;
      made = { h: B.h, opens, src, goal, k: B.k, fixed, sol: ids, n: sols.length, sets: [...new Set(sols.map((x) => [...x].sort().join()))].map((x) => x.split(',')) };
    }
    if (!made) return null;
    buds.push(made); woken.push(opens);
  }
  const drip = [1, 2, 3, 4].map(() => 1 + Math.floor(r() * 5));
  return { no, seed, hard, vars, free, buds, owls, fogs, ...found, drip, echo: echoGoals(drip, vars) };
}

// こだま谷の目当て：止まり木 3・5・7 で探して見つかった一番のひびきから決める（幅をしぼった探し）
export function echoBest(drip, vars, k, width = 400) {
  const birds = FAMILIES.filter((f) => !f.loner).map((f) => f.id);
  let beam = [{ ids: [], sum: echoScore(drip).sum }]; let best = beam[0];
  for (let i = 0; i < k; i++) {
    const next = [];
    for (const b of beam) for (const id of birds) if (!b.ids.includes(id)) { const ids = [...b.ids, id]; const e = echoScore(through(drip, ids, vars)); next.push({ ids, sum: e.sum, v: e.sum + e.len * e.len }); }
    next.sort((x, y) => y.v - x.v);
    beam = next.slice(0, width);
    for (const b of next) if (b.sum > best.sum) best = b;
  }
  return best;
}
const nice = (x) => { const d = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.floor(x / d) * d; };
function echoGoals(drip, vars) {
  const bests = [3, 5, 7].map((k) => echoBest(drip, vars, k, k === 7 ? 150 : 400));
  return { goals: [nice(bests[0].sum * 0.6), nice(bests[1].sum * 0.4), nice(bests[2].sum * 0.25)], best: bests.map((b) => b.sum), ids: bests.map((b) => b.ids) };
}

const DEEP = [0, 0.35, 0.6]; // 深い癖の割合（4本目からは 0.85）
const line = (t) => `${t.no}本目（種 ${t.seed}・深い癖 ${t.hard}）：つぼみの答えの数 ${t.buds.map((b) => b.n).join(' ')}／ふくろう ${t.owls.join(' ')}／霧 ${t.fogs.map((f) => f.chain.join('>')).join(' ')}／あてはまる歌 ${t.curve.join('→')}／覚え ${t.memo.map((m) => m.type + m.id).join(' ')}／こだま ${t.echo.best.join(' ')}`;
// 1本の木を、違う種のいくつかの流れで同時に探し、早く見つかった物を使う
if (!isMainThread) {
  const { no, lane, lanes, from } = workerData;
  let k = 0; let t = null;
  while (!t) t = makeTree(no, from * 10000 + no * 1000 + lane + lanes * k++, DEEP[no - 1] ?? 0.85);
  parentPort.postMessage(t);
} else {
  // できた木から順に書く。55秒で止め、できなかった番号を出す（続きは番号を付けてもう一度。始める種は毎回ずれる）
  const { TREES } = await import('../src/data/trees.js').catch(() => ({ TREES: [] }));
  const nos = process.argv.slice(2).map(Number); if (!nos.length) nos.push(1, 2, 3, 4, 5, 6);
  const lanes = Math.max(3, Math.floor(18 / nos.length)); const t0 = Date.now();
  let trees = TREES.filter((t) => !nos.includes(t.no)); const left = new Set(nos);
  const save = () => writeFileSync(new URL('../src/data/trees.js', import.meta.url), `// tools/make-trees.mjs が作った（手で直さない）。木ごとの癖の型・問題・はじまりの歌\nexport const TREES = [\n${trees.map((t) => JSON.stringify(t)).join(',\n')},\n];\n`);
  const end = () => { console.log(`src/data/trees.js に ${trees.length} 本${left.size ? `。まだ：${[...left].join(' ')}` : ''}`); process.exit(0); };
  setTimeout(end, 55000);
  for (const no of nos) {
    const ws = Array.from({ length: lanes }, (_, lane) => new Worker(new URL(import.meta.url), { workerData: { no, lane, lanes, from: Math.floor(t0 / 1000) % 100000 } }));
    for (const w of ws) w.on('message', (t) => {
      if (!left.has(no)) return;
      left.delete(no); for (const x of ws) x.terminate();
      trees = [...trees, t].sort((a, b) => a.no - b.no); save();
      console.log(((Date.now() - t0) / 1000).toFixed(0) + '秒 ' + line(t));
      if (!left.size) end();
    });
  }
}
