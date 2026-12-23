// 木（問題の一式）を種から作り、確かめて src/data/trees.js に書く。node tools/make-trees.mjs [木の番号…]（省くと 1〜4。約1分）
// 癖の型・ふくろうの好みは、4本の木で重ならないように先に割り当てる（SALT で決まる）。どの木のどの鳥も、初めて会う癖になる。
// 1本ごとに：鳥の癖の型・起きている鳥・ふくろうの好み・つぼみの問題（答えの並びを全部探す）・霧の群れ・はじまりの歌と、それを覚えている鳥
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { echoScore } from '../src/core/echo.js';
import { FAMILIES, FAM } from '../src/core/birds.js';
import { TASTES, tasteOf } from '../src/core/owls.js';
import { rngFrom, pick, shuffle } from '../src/core/rng.js';
import { hypotheses, truthOf, inferBot, keyOf } from '../src/core/infer.js';
import { earSongs } from '../src/core/ear.js';
import { solve, through, steps, differ } from '../src/core/chain.js';
import { BUDS, FOGS, FIRST_LEN, FREE } from '../src/core/layout.js';

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const N = 5 ** FIRST_LEN;
const ALL = Array.from({ length: N }, (_, i) => { const s = []; let x = i; for (let j = 0; j < FIRST_LEN; j++) { s.push((x % 5) + 1); x = Math.floor(x / 5); } return s; });

// 8音の歌 39万通りぜんぶの返事を、先に数にして覚えておく（鳥とふくろうは木ごとに決まっているので、歌を何度選び直しても使える）
const code = (t) => (t.length > 16 ? -1 : t.reduce((a, p) => a * 6 + p, 0));
const memoAll = new Map();
const allOf = (key, run) => { if (!memoAll.has(key)) memoAll.set(key, Float64Array.from(ALL, (s) => code(run(s)))); return memoAll.get(key); };
const IDX = Array.from({ length: N }, (_, i) => i);

function randomSong(r, len) { return Array.from({ length: len }, () => 1 + Math.floor(r() * 5)); }

export const COUNT = 4;
const SALT = 20261223;
// 木ごとの癖：系統ごとに、やさしい型を先・深い型を後に並べ、1本に1つずつ。2本目には深い型を少し混ぜる
export function varsFor(no) {
  const r = rngFrom(SALT); const out = {};
  for (const f of FAMILIES) {
    const base = shuffle(r, f.variants.filter((v) => !v.hard)); const deep = shuffle(r, f.variants.filter((v) => v.hard));
    const list = [...base, ...deep]; if (!list[1].hard && r() < 0.3) { const i = list.findIndex((v) => v.hard); [list[1], list[i]] = [list[i], list[1]]; }
    out[f.id] = list[no - 1].key;
  }
  return out;
}
export function owlsFor(no) { const r = rngFrom(SALT + 1); return [1, 2, 3, 4, 5].map((h) => shuffle(r, TASTES.filter((t) => t.lv === h))[no - 1].key); }
// 耳の縛り：どの歌を聞かせても別の考えと見分けられない縛りは、付けない
const EAR_RATE = [[0, 0, 0.6, 0.7, 0.8, 0.8], [0, 0.7, 0.8, 0.9, 0.9, 0.9]];
export function earsFor(no, vars) {
  const r = rngFrom(SALT + 10 + no); const out = {}; let was = '';
  for (const f of FAMILIES) {
    if (f.loner || f.mimic || r() >= EAR_RATE[Math.min(1, no - 1)][f.h]) continue;
    const three = () => ({ pipes: shuffle(r, [1, 2, 3, 4, 5]).slice(0, 3).sort() }); const two = () => ({ pipes: shuffle(r, [1, 2, 3, 4, 5]).slice(0, 2).sort() });
    const kinds = shuffle(r, [() => ({ len: 3 }), () => ({ once: true }), three, three, no > 1 ? two : three]).sort((a, b) => (a().len ? 'len' : a().once ? 'once' : 'pipes') === was ? 1 : (b().len ? 'len' : b().once ? 'once' : 'pipes') === was ? -1 : 0);
    const hyps = hypotheses(f.id); const truth = truthOf(f.id, vars[f.id]);
    for (const make of [...kinds, three, three, three]) {
      const ear = make(); const all = earSongs(ear).map((s) => [s, keyOf(truth({ in: s }))]);
      if (all.filter(([s, k]) => k !== keyOf(s) && k.length).length < all.length * 0.25) continue; // 何も変わらない歌ばかりは×
      if (hyps.some((h) => h.key !== `${f.id}:${vars[f.id]}` && all.every(([s, k]) => keyOf(h.ask({ in: s })) === k))) continue;
      const runs = [1, 2, 3, 4].map((seed) => inferBot({ hyps, truth, seed, care: 5, ear })); if (runs.some((x) => !x.done) || runs.reduce((a, x) => a + x.songs, 0) > 24) continue;
      out[f.id] = ear; was = Object.keys(ear)[0]; break;
    }
  }
  return out;
}

export function makeTree(no, seed, { vars, owls, ears }) {
  const r = rngFrom(seed);
  // 起きている鳥と、つぼみで眠っている鳥
  const free = {}; const asleep = {};
  for (let h = 1; h <= 5; h++) {
    let list = shuffle(r, FAMILIES.filter((f) => f.h === h).map((f) => f.id));
    if (h === 1) list = ['suzume', 'shijukara', ...shuffle(r, ['hibari', 'kijibato'])];
    if (h === 5) list = [...list.filter((x) => x !== 'kotodori'), 'kotodori']; // ことどりは最後に起きる
    if (h === 4) { list = list.filter((x) => x !== 'yotaka'); list.splice(1, 0, 'yotaka'); } // よたかは最初から起きている
    free[h] = list.slice(0, FREE[h]); asleep[h] = list.slice(FREE[h]);
  }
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
  // はじまりの歌：覚え（癖のついた形）を全部集めると 数通りまで、こだまのかけら3つを足すと ちょうど1つに決まる歌を探す
  const LOSSY = ['mozu', 'kawasemi', 'mejiro', 'hiyodori', 'karasu', 'kasasagi', 'uzura'];
  const carriers = [];
  const birdMemo = (id) => ({ key: id, type: 'bird', id, h: FAM[id].h, run: (s) => through(s, [id], vars) });
  for (const id of LOSSY) carriers.push(birdMemo(id));
  owls.forEach((key, i) => carriers.push({ key: `o${i}`, type: 'owl', id: i, h: i + 1, run: (s) => [tasteOf(key).ok(s) ? 1 : 0] }));
  fogs.forEach((g, i) => carriers.push({ type: 'fog', id: i, h: g.h, run: (s) => through(s, g.chain, vars, 60) }));
  let found = null;
  for (let tries = 0; tries < 400 && !found; tries++) {
    const F = randomSong(r, FIRST_LEN);
    if (new Set(F).size < 4) continue;
    if (F.some((p, i) => i > 1 && p === F[i - 1] && p === F[i - 2])) continue;
    let left = null; const curve = []; const memo = [];
    for (let h = 1; h <= 5; h++) {
      // その高さの覚えを、控えめに絞る物から順に足す（覚えている者が多いほど、集める楽しみが続く）
      const rest = shuffle(r, carriers.filter((c) => c.h === h));
      while (rest.length) {
        const from = left ?? IDX; let pickd = null;
        for (const c of rest) {
          if (c.type === 'bird' && memo.filter((m) => m.type === 'bird').length >= 4) continue;
          const t = c.run(F); if (c.type !== 'owl' && (same(t, F) || !t.length || t.length > 16)) continue;
          const want = code(t); const vals = c.key ? allOf(c.key, c.run) : null; const next = [];
          for (const x of from) if ((vals ? vals[x] : code(c.run(ALL[x]))) === want) next.push(x);
          if (next.length < [0, 40000, 500, 60, 20, 10][h] || next.length > from.length * 0.9) continue; // 早く決まりすぎる覚えと、ほとんど絞れない覚えは「覚えていない」
          if (!pickd || next.length > pickd.next.length) pickd = { c, next };
        }
        if (!pickd) break;
        left = pickd.next; memo.push({ type: pickd.c.type, id: pickd.c.id }); rest.splice(rest.indexOf(pickd.c), 1);
      }
      if (!left || (h === 2 && left.length > 40000)) break;
      curve.push(left.length);
    }
    if (curve.length < 5 || left.length > 50 || !memo.some((m) => m.type === 'owl' && m.id === 4)) continue;
    if (memo.filter((m) => m.type === 'bird').length < 2 || !memo.some((m) => m.type === 'fog') || memo.length < (no === 4 ? 5 : 6)) continue;
    left = left.map((i) => ALL[i]);
    // かけら：1つごとに ちゃんと減り、3つで1つに決まる場所
    const at = [0, 1, 2, 3, 4, 5, 6, 7]; let cut = null;
    for (const a of at) for (const b of at) for (const c of at) { if (a === b || b === c || a === c) continue; const n1 = left.filter((s) => s[a] === F[a]); const n2 = n1.filter((s) => s[b] === F[b]); const n3 = n2.filter((s) => s[c] === F[c]); if (n3.length !== 1 || n1.length >= left.length || n2.length >= n1.length || n3.length >= n2.length) continue; const v = Math.min(Math.log(left.length / n1.length), Math.log(n1.length / n2.length), Math.log(n2.length)); if (!cut || v > cut.v) cut = { v, shardAt: [a, b, c], cuts: [left.length, n1.length, n2.length, 1] }; }
    if (!cut) continue;
    found = { first: F, memo, curve, shardAt: cut.shardAt, cuts: cut.cuts };
  }
  if (!found) return null;
  let drip; let echo; // しずくの4音：目当てが 高さごとに ちゃんと大きくなる物
  for (let i = 0; i < 30; i++) { drip = [1, 2, 3, 4].map(() => 1 + Math.floor(r() * 5)); if (new Set(drip).size < 3) continue; const g = (k, h) => mid([1, 2, 3].map((x) => echoTry(drip, vars, k, h, x).sum)); const a = g(3, 2); if (a < 45) continue; const b = g(5, 3); if (b < a * 2.2 || g(7, 5) < b * 4) continue; echo = echoGoals(drip, vars); if (echo.goals[1] >= echo.goals[0] * 2 && echo.goals[2] >= echo.goals[1] * 4) break; echo = null; }
  if (!echo) return null;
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
  return { no, seed, vars, ears, free, buds, owls, fogs, ...found, drip, echo };
}

// こだま谷の目当て：みきの鳥で3羽・えだの鳥まで5羽・全部で7羽。人のように並べてみた 41回の、真ん中の人が出したひびき
// 人の代わりに並べてみる：止まり木ごとに 8羽ほど試して一番響く鳥を置き、その後 24回だけ 1羽を替えてみる（画面には、置くたびに ひびきの見込みが出る）
export function echoTry(drip, vars, k, h, seed) {
  const r = rngFrom(seed); const birds = FAMILIES.filter((f) => !f.loner && f.h <= h).map((f) => f.id); const val = (ids) => echoScore(through(drip, ids, vars)).sum;
  let ids = []; let v = val(ids);
  for (let i = 0; i < k; i++) { let b = null; for (const id of shuffle(r, birds.filter((x) => !ids.includes(x))).slice(0, 8)) { const x = val([...ids, id]); if (!b || x > b.x) b = { id, x }; } if (b && b.x >= v) { ids.push(b.id); v = b.x; } }
  for (let i = 0; i < 24; i++) { const id = pick(r, birds.filter((x) => !ids.includes(x))); const at = Math.floor(r() * k); const next = [...ids]; next[Math.min(at, next.length)] = id; const x = val(next); if (x > v) { ids = next; v = x; } }
  return { ids, sum: v };
}
const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const nice = (x) => { const d = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.floor(x / d) * d; };
function echoGoals(drip, vars) {
  const runs = [[3, 2], [5, 3], [7, 5]].map(([k, h]) => Array.from({ length: 41 }, (_, i) => echoTry(drip, vars, k, h, i + 1)).sort((a, b) => a.sum - b.sum));
  const bests = runs.map((x) => x.at(-1)); const human = runs.map((x) => x[20].sum);
  return { goals: human.map(nice), human, best: bests.map((b) => b.sum), ids: bests.map((b) => b.ids) };
}

const line = (t) => `${t.no}本目（種 ${t.seed}）：耳の縛り ${Object.keys(t.ears).length}羽／つぼみの答えの数 ${t.buds.map((b) => b.n).join(' ')}／ふくろう ${t.owls.join(' ')}／霧 ${t.fogs.map((f) => f.chain.join('>')).join(' ')}／あてはまる歌 ${t.curve.join('→')}（かけらで ${t.cuts.join('→')}）／覚え ${t.memo.map((m) => m.type + m.id).join(' ')}／こだま 一番 ${t.echo.best.join(' ')} 人 ${t.echo.human.join(' ')} 目当て ${t.echo.goals.join(' ')}`;
// 1本の木を、違う種のいくつかの流れで同時に探し、早く見つかった物を使う
if (!isMainThread) {
  const { no, lane, lanes, from, fixed } = workerData;
  let k = 0; let t = null;
  while (!t) t = makeTree(no, from * 10000 + no * 1000 + lane + lanes * k++, fixed);
  parentPort.postMessage(t);
} else if (process.argv[1]?.endsWith("make-trees.mjs")) {
  // できた木から順に書く。55秒で止め、できなかった番号を出す（続きは番号を付けてもう一度。始める種は毎回ずれる）
  const { TREES } = await import('../src/data/trees.js').catch(() => ({ TREES: [] }));
  const nos = process.argv.slice(2).map(Number); if (!nos.length) for (let i = 1; i <= COUNT; i++) nos.push(i);
  const lanes = Math.max(2, Math.floor(8 / nos.length)); const t0 = Date.now();
  let trees = TREES.filter((t) => !nos.includes(t.no) && t.no <= COUNT && JSON.stringify(t.vars) === JSON.stringify(varsFor(t.no))); const left = new Set(nos);
  const save = () => writeFileSync(new URL('../src/data/trees.js', import.meta.url), `// tools/make-trees.mjs が作った（手で直さない）。木ごとの癖の型・問題・はじまりの歌\nexport const TREES = [\n${trees.map((t) => JSON.stringify(t)).join(',\n')},\n];\n`);
  const end = () => { console.log(`src/data/trees.js に ${trees.length} 本${left.size ? `。まだ：${[...left].join(' ')}` : ''}`); process.exit(0); };
  setTimeout(end, 55000);
  for (const no of nos) {
    const vars = varsFor(no); const fixed = { vars, owls: owlsFor(no), ears: earsFor(no, vars) };
    const ws = Array.from({ length: lanes }, (_, lane) => new Worker(new URL(import.meta.url), { workerData: { no, lane, lanes, fixed, from: Math.floor(t0 / 1000) % 100000 } }));
    for (const w of ws) w.on('message', (t) => {
      if (!left.has(no)) return;
      left.delete(no); for (const x of ws) x.terminate();
      trees = [...trees, t].sort((a, b) => a.no - b.no); save();
      console.log(((Date.now() - t0) / 1000).toFixed(0) + '秒 ' + line(t));
      if (!left.size) end();
    });
  }
}
