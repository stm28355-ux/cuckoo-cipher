// 遊びの進行。state は書き換えず、新しい state を返す。画面・ボット・テストが同じ関数を使う。
import { FAM, FAMILIES, CATS, variantOf, catOf, hintOf } from './birds.js';
import { fitsEar } from './ear.js';
import { tasteOf, TASTE_CATS, catOfTaste } from './owls.js';
import { hypotheses, tasteHypotheses, truthOf, pickExam, bestProbe, consistent, same } from './infer.js';
import { solve, steps, through, differ } from './chain.js';
import { echoScore, perches } from './echo.js';
import { BUDS, FOGS, FIRST_LEN } from './layout.js';
import { seedOf, pick } from './rng.js';
import { TREES } from '../data/trees.js';

export const BASKET = { bird: 8, owl: 14, fog: 10 }; // 最初にかごに入っている木の実。1曲で1つ食べる
export const examN = (kind, id) => (kind === 'owl' ? 6 : FAM[id].h <= 3 ? 2 : 3); // 確かめの数。下の枝の鳥は2問
export const MISS_COST = 2;
export const HINT_COST = 2;
export const SAVE_VERSION = 2; // 2 … 木4本・癖100型（1 は木6本の試作。読まずに新しく始める）
export const MAX_SONG = 6; // 笛で吹ける長さ
export const BUD_BERRIES = 3;

const probe0 = () => ({ log: [], songs: 0, miss: 0, hints: 0, known: false, got: 0 });
export function newGame(no = 1) {
  return {
    v: SAVE_VERSION, tree: no, birds: {}, owls: Array.from({ length: 5 }, probe0), fogs: FOGS.map(probe0),
    buds: BUDS.map(() => ({ open: false, hints: 0 })), echo: { best: 0, ids: [], got: 0 }, first: [], tries: 0, dawn: false, exam: null, songs: 0,
  };
}
export const treeOf = (s) => TREES[(s.tree - 1) % TREES.length];
export const varOf = (s, id) => variantOf(id, treeOf(s).vars[id]);
export const catOfBird = (s, id) => catOf(id, treeOf(s).vars[id]);

// ── どこまで登れるか
export const height = (s) => { let h = 1; while (h < 5 && s.owls[h - 1].known) h++; return h; };
export const budOf = (s, id) => treeOf(s).buds.findIndex((b) => b.opens === id);
export const awake = (s, id) => { const b = budOf(s, id); return b < 0 || s.buds[b].open; };
export const canHear = (s, id) => FAM[id].h <= height(s) && awake(s, id);
const slot = (s, kind, id) => (kind === 'bird' ? s.birds[id] ?? probe0() : kind === 'owl' ? s.owls[id] : s.fogs[id]);
export const probeOf = slot;
// 聞いてくれる歌の決まり。友だちになった後は、どんな歌でも聞く
export const earOf = (s, kind, id) => (kind === 'bird' && !slot(s, kind, id).known ? treeOf(s).ears[id] ?? null : null);
export const isKnown = (s, kind, id) => slot(s, kind, id).known;
const put = (s, kind, id, p) => (kind === 'bird' ? { ...s, birds: { ...s.birds, [id]: p } } : kind === 'owl' ? { ...s, owls: s.owls.map((x, i) => (i === id ? p : x)) } : { ...s, fogs: s.fogs.map((x, i) => (i === id ? p : x)) });
export const reachable = (s, kind, id) => (kind === 'bird' ? canHear(s, id) : kind === 'owl' ? id + 1 <= height(s) : FOGS[id].h <= height(s));

export const friends = (s) => FAMILIES.filter((f) => s.birds[f.id]?.known).map((f) => f.id);
export const chainers = (s) => friends(s).filter((id) => !FAM[id].loner);
export const berries = (s) => Object.values(s.birds).reduce((a, p) => a + p.got, 0) + s.owls.reduce((a, p) => a + p.got, 0) + s.fogs.reduce((a, p) => a + p.got, 0) + s.buds.reduce((a, b) => a + (b.open ? (b.hints ? 1 : BUD_BERRIES) : 0), 0);
export const basketLeft = (kind, p) => Math.max(0, BASKET[kind] - p.songs - p.miss * MISS_COST - p.hints * HINT_COST);

// ── 返事
export function truth(s, kind, id) {
  const t = treeOf(s);
  if (kind === 'owl') return (q) => tasteOf(t.owls[id]).ok(q.in);
  if (kind === 'fog') return (q) => through(q.in, t.fogs[id].chain, t.vars, 60);
  return truthOf(id, t.vars[id]);
}
// ことどりの前にとまる鳥 by。元の歌 song を by が歌い、それを ことどりが聞く
export function makeQ(s, kind, id, song, by, prev) {
  if (kind === 'bird' && FAM[id].mimic && by) { const run = varOf(s, by).run; return { in: run(song), by: { id: by, heard: song, run } }; }
  if (kind === 'bird' && FAM[id].loner) return { in: song, prev };
  return { in: song };
}
const pack = (q, out) => ({ in: q.by ? q.by.heard : q.in, ...(q.by ? { by: q.by.id } : {}), out });
// 記録（保存する形）を、見分けの計算に使う形へ戻す
export function unpack(s, kind, id, log) {
  let prev;
  return log.map((e) => { const q = makeQ(s, kind, id, e.in, e.by, prev); prev = e.in; return { q, out: e.out }; });
}

export function sing(s, kind, id, song, by = null) {
  if (!reachable(s, kind, id) || !song.length || song.length > MAX_SONG || s.exam || !fitsEar(earOf(s, kind, id), song)) return { s, out: null };
  const p = slot(s, kind, id);
  // 前に聞かせた歌をもう一度：木の実は食べない。その紙を一番新しい所へ動かして 聞き直す（前の歌で変わる鳥は別）
  const old = kind === 'bird' && FAM[id].loner ? -1 : p.log.findIndex((e) => same(e.in, song) && (e.by ?? null) === (kind === 'bird' && FAM[id].mimic ? by : null));
  if (old >= 0) return { s: put(s, kind, id, { ...p, log: [...p.log.filter((_, i) => i !== old), p.log[old]] }), out: p.log[old].out, ate: false, again: true };
  const q = makeQ(s, kind, id, song, by, p.log.at(-1)?.in);
  const out = truth(s, kind, id)(q);
  const np = { ...p, log: [...p.log, pack(q, out)], songs: p.known ? p.songs : p.songs + 1 };
  return { s: { ...put(s, kind, id, np), songs: s.songs + 1 }, out, ate: basketLeft(kind, p) > basketLeft(kind, np) };
}

const hypsOf = (kind, id) => (kind === 'owl' ? tasteHypotheses() : hypotheses(id));
const PLAIN = ['pitch', 'order', 'length', 'swap'];
export const leaders = (s) => chainers(s).filter((x) => !FAM[x].mimic && PLAIN.includes(catOfBird(s, x))); // ことどりの前にとまるとよい鳥
const examMake = (s, kind, id) => {
  if (kind === 'bird' && FAM[id].mimic) { const list = leaders(s); return (song, prev, r) => makeQ(s, kind, id, song, list.length ? pick(r, list) : null, prev); }
  if (kind === 'bird' && FAM[id].loner) return (song, prev) => makeQ(s, kind, id, song, null, prev);
  return (song) => ({ in: song });
};

// ── 見抜いた！（確かめ）
export function beginExam(s, kind, id) {
  const p = slot(s, kind, id);
  if (p.known || !p.log.length || kind === 'fog') return s;
  const log = unpack(s, kind, id, p.log);
  const qs = pickExam({ hyps: hypsOf(kind, id), truth: truth(s, kind, id), log, seed: seedOf(s.tree, kind, id, p.miss, p.log.length), n: examN(kind, id), make: examMake(s, kind, id), balance: kind === 'owl', maxOut: 12, ear: earOf(s, kind, id) });
  return { ...s, exam: { kind, id, qs: qs.map((q) => pack(q, q.ans)), i: 0 } };
}
export const leaveExam = (s) => ({ ...s, exam: null });
const learn = (s, kind, id, p) => put(s, kind, id, { ...p, known: true, got: Math.max(1, basketLeft(kind, p)) });

// 鳥：1問ずつ、返しの歌を答える
export function answer(s, ans) {
  const e = s.exam; const q = e.qs[e.i]; const p = slot(s, e.kind, e.id);
  const ok = same(ans, q.out);
  const np = { ...p, log: [...p.log, { ...q, exam: ok ? 'o' : 'x' }], miss: p.miss + (ok ? 0 : 1) };
  if (!ok) return { s: { ...put(s, e.kind, e.id, np), exam: null }, ok, truth: q.out, done: true };
  const done = e.i + 1 >= e.qs.length;
  const t = put(s, e.kind, e.id, np);
  return { s: done ? { ...learn(t, e.kind, e.id, np), exam: null } : { ...t, exam: { ...e, i: e.i + 1 } }, ok, truth: q.out, done };
}
// ふくろう：6曲を まとめて分ける
export function answerOwl(s, list) {
  const e = s.exam; const p = slot(s, 'owl', e.id);
  const right = e.qs.map((q, i) => q.out === list[i]);
  const ok = right.every(Boolean);
  const np = { ...p, log: [...p.log, ...e.qs.map((q, i) => ({ ...q, exam: right[i] ? 'o' : 'x' }))], miss: p.miss + (ok ? 0 : 1) };
  const t = put(s, 'owl', e.id, np);
  return { s: { ...(ok ? learn(t, 'owl', e.id, np) : t), exam: null }, ok, right };
}

// ── ヒント：1回目は癖の種類、2回目からは次に聞かせるとよい歌。教えた歌をまだ聞かせていない間は、同じ歌をただで見せる
export const hintText = (s, kind, id) => (kind === 'owl' ? TASTE_CATS[catOfTaste(treeOf(s).owls[id])].text : hintOf(id, treeOf(s).vars[id]));
export const fogShown = (s, id) => Math.min(s.fogs[id].hints, treeOf(s).fogs[id].chain.length); // 霧のヒントで もう見えた羽数
export const fogReady = (s, id) => { const has = chainers(s); return treeOf(s).fogs[id].chain.every((b) => has.includes(b)); };
export const hintFree = (s, kind, id) => { const p = slot(s, kind, id); return kind !== 'fog' && p.hintAt === p.log.length; };
export function hint(s, kind, id) {
  const p = slot(s, kind, id); if (kind === 'fog' && fogShown(s, id) >= treeOf(s).fogs[id].chain.length) return { s, type: 'none' };
  const np = { ...p, hints: p.hints + (hintFree(s, kind, id) ? 0 : 1), hintAt: p.hints ? p.log.length : undefined };
  const t = put(s, kind, id, np);
  if (kind === 'fog') return { s: t, type: 'fog', bird: treeOf(s).fogs[id].chain[p.hints], at: p.hints };
  if (!p.hints) return { s: t, type: 'cat', text: hintText(s, kind, id) };
  const b = bestProbe({ hyps: hypsOf(kind, id), log: unpack(s, kind, id, p.log), seed: seedOf(s.tree, id, p.log.length), make: examMake(s, kind, id), ear: earOf(s, kind, id) });
  return { s: t, type: 'song', song: b.song.slice(0, MAX_SONG), by: b.q.by?.id ?? null };
}
// 答えを見る：木の実はもらえないが、友だちになる
export function giveUp(s, kind, id) { const p = slot(s, kind, id); return { ...put(s, kind, id, { ...p, known: true, gave: true, got: 0 }), exam: null }; }

// 残っている考えの数（ボットと確かめの道具だけが使う。画面には出さない）
export const thoughts = (s, kind, id) => consistent(hypsOf(kind, id), unpack(s, kind, id, slot(s, kind, id).log));

// ── 霧の群れ：だれが、どの順で並んでいるか
export function guessFog(s, id, ids) {
  const t = treeOf(s); const p = s.fogs[id];
  const bad = differ(ids, t.fogs[id].chain, t.vars);
  if (!bad) return { s: learn(s, 'fog', id, { ...p, ans: ids }), ok: true };
  const out = through(bad, t.fogs[id].chain, t.vars, 60);
  return { s: put(s, 'fog', id, { ...p, miss: p.miss + 1, log: [...p.log, { in: bad, out, exam: 'x' }] }), ok: false, song: bad, out, yours: through(bad, ids, t.vars, 60) };
}

// ── つぼみ
export const budReach = (s, i) => BUDS[i].h <= height(s);
export const budReady = (s, i) => { const has = new Set(chainers(s)); return treeOf(s).buds[i].sets.some((x) => x.every((b) => has.has(b) || Object.values(treeOf(s).buds[i].fixed).includes(b))); };
export const budSteps = (s, i, ids) => treeOf(s).buds[i].src.map((x) => steps(x, ids, treeOf(s).vars, 60));
export function tryBud(s, i, ids) {
  const b = treeOf(s).buds[i];
  const ok = ids.length > 0 && ids.length <= b.k && Object.entries(b.fixed).every(([at, id]) => ids[at] === id) && budSteps(s, i, ids).every((st, j) => same(st.at(-1), b.goal[j]));
  return { s: ok && !s.buds[i].open ? { ...s, buds: s.buds.map((x, j) => (j === i ? { ...x, open: true, ids } : x)) } : s, ok };
}
// つぼみのヒント：答えの並びの、最後の鳥から1羽ずつ見せる
// add … 0 なら、もう見せた分だけを もう一度
export function hintBud(s, i, has = chainers(s), add = 1) {
  const b = treeOf(s).buds[i];
  const sol = solve({ src: b.src, goal: b.goal, k: b.k, birds: [...new Set([...has, ...Object.values(b.fixed)])], vars: treeOf(s).vars, fixed: b.fixed, limit: 1 })[0] ?? b.sol;
  const back = sol.map((_, at) => at).filter((at) => b.fixed[at] === undefined).reverse(); // 先客は、もう見えているので数えない
  const n = Math.min(back.length, s.buds[i].hints + add); const open = new Set(back.slice(0, n));
  return { s: { ...s, buds: s.buds.map((x, j) => (j === i ? { ...x, hints: n } : x)) }, show: sol.map((id, at) => (open.has(at) ? id : null)), n };
}

// ── こだま谷
export const echoOpen = (s) => height(s) >= 2;
export function tryEcho(s, ids) {
  const t = treeOf(s);
  const st = steps(t.drip, ids, t.vars);
  const score = echoScore(st.at(-1));
  const best = Math.max(s.echo.best, score.sum);
  const got = t.echo.goals.filter((g) => best >= g).length;
  return { s: { ...s, echo: { best, ids: score.sum >= s.echo.best ? ids : s.echo.ids, got } }, st, score, fresh: got - s.echo.got, record: score.sum > s.echo.best };
}
export const echoPerches = (s) => perches(berries(s));
// こだまのかけら：はじまりの歌の、何番目かの音が1つずつ分かる
export const shards = (s) => { const at = treeOf(s).shardAt.slice(0, s.echo.got); return at.map((i) => ({ at: i, note: treeOf(s).first[i] })); };

// ── はじまりの歌
export const memoOf = (s, type, id) => treeOf(s).memo.some((m) => m.type === type && m.id === id);
export const memos = (s) => treeOf(s).memo.filter((m) => isKnown(s, m.type, m.id)).map((m) => ({ ...m, heard: recall(s, m, treeOf(s).first) }));
// 覚えている者 m が、歌 song を聞いたら何と返すか
export const recall = (s, m, song) => { const t = treeOf(s); return m.type === 'owl' ? tasteOf(t.owls[m.id]).ok(song) : through(song, m.type === 'fog' ? t.fogs[m.id].chain : [m.id], t.vars, 60); };
export const agrees = (s, m, song) => { const a = recall(s, m, song); return Array.isArray(a) ? same(a, m.heard) : a === m.heard; };
export function tryFirst(s, song) {
  const list = memos(s).map((m) => ({ ...m, ok: song.length === FIRST_LEN && agrees(s, m, song) }));
  const cracks = shards(s).every((x) => song[x.at] === x.note);
  const ok = same(song, treeOf(s).first);
  return { s: { ...s, first: song, tries: s.tries + 1, dawn: s.dawn || ok }, ok, list, cracks };
}
// あてはまる歌の数。前に数えた残りから続きを数える（一度に全部は数えない）
let cache = { key: '', left: null, n: 0 };
export function fits(s) {
  const ms = memos(s); const sh = shards(s);
  const key = `${s.tree}|${ms.map((m) => m.type + m.id).join()}|${sh.length}`;
  if (cache.key === key) return cache.n;
  let left = cache.key && key.startsWith(cache.key.split('|').slice(0, 1).join()) && cache.ms && cache.ms.every((x) => ms.some((m) => m.type + m.id === x)) && cache.sh <= sh.length ? cache.left : null;
  const skip = left ? new Set(cache.ms) : new Set();
  const todo = ms.filter((m) => !skip.has(m.type + m.id)).sort((a, b) => (a.type === 'owl' ? 1 : 0) - (b.type === 'owl' ? 1 : 0));
  const good = (song) => sh.every((x) => song[x.at] === x.note) && todo.every((m) => agrees(s, m, song));
  if (left) left = left.filter(good);
  else {
    left = [];
    for (let i = 0; i < 5 ** FIRST_LEN; i++) { const a = []; let x = i; for (let j = 0; j < FIRST_LEN; j++) { a.push((x % 5) + 1); x = Math.floor(x / 5); } if (good(a)) left.push(a); }
  }
  cache = { key, left, n: left.length, ms: ms.map((m) => m.type + m.id), sh: sh.length };
  return cache.n;
}

// ── 次にすること（小鳥のとまる所）
export function nextTask(s) {
  const t = treeOf(s); const h = height(s);
  if (s.dawn) return { kind: 'dawn', text: '朝が来た。ほかの木へも 行ける' };
  const half = Object.entries(s.birds).find(([id, p]) => !p.known && p.log.length && canHear(s, id));
  if (half) return { kind: 'bird', id: half[0], text: `${FAM[half[0]].name}の癖を 見抜こう` };
  const bird = FAMILIES.find((f) => canHear(s, f.id) && !s.birds[f.id]?.known);
  if (bird) return { kind: 'bird', id: bird.id, text: `${bird.name}に 歌を聞かせよう` };
  const bud = t.buds.findIndex((b, i) => !s.buds[i].open && budReach(s, i) && budReady(s, i));
  if (bud >= 0) return { kind: 'bud', id: bud, text: '鳥を並べて つぼみを咲かせよう' };
  if (echoOpen(s) && !s.echo.best) return { kind: 'echo', id: 0, text: 'こだま谷で 鳥を並べて 歌わせてみよう' };
  if (h <= 5 && !s.owls[h - 1].known) return { kind: 'owl', id: h - 1, text: 'ふくろうの好みを 見抜けば 上へ登れる' };
  const fog = FOGS.findIndex((f, i) => f.h <= h && !s.fogs[i].known);
  if (fog >= 0) return { kind: 'fog', id: fog, text: '霧の中の だれが並んでいるか 当てよう' };
  return { kind: 'first', id: 0, text: 'てっぺんで はじまりの歌を 思い出そう' };
}
export { FAM, FAMILIES };
// 霧の群れ：置いてみた並びなら、その歌に何と返すか（右の紙に ○× を出す）
export const fogSays = (s, ids, song) => through(song, ids, treeOf(s).vars, 60);
export const stepsOf = (song, ids, vars) => steps(song, ids, vars);
