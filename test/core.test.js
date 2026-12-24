import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../src/core/game.js';
import { echoScore, perches, nextPerch } from '../src/core/echo.js';
import { steps, through, solve, differ } from '../src/core/chain.js';
import { TREES } from '../src/data/trees.js';
import { fitsEar, earSongs, earWords } from '../src/core/ear.js';
import { FAMILIES, hintOf } from '../src/core/birds.js';

const freeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };
const V = TREES[0].vars;

test('歌うと 返事が残り、木の実が1つへる（前の状態は書き換えない）', () => {
  const s = freeze(G.newGame(1)); const r = G.sing(s, 'bird', 'suzume', [1, 2, 3]);
  assert.deepEqual(r.out, [3, 2, 1]); assert.equal(r.ate, true); assert.equal(s.birds.suzume, undefined);
  assert.equal(G.basketLeft('bird', r.s.birds.suzume), 7);
  assert.equal(G.sing(s, 'bird', 'kakko', [1]).out, null, '上の鳥には まだ聞かせられない');
  assert.equal(G.sing(s, 'bird', 'suzume', [1, 1, 1, 1, 1, 1, 1]).out, null, '7音は長い');
});
test('確かめ：下の枝の鳥は2つ・上の枝は3つ当てると友だち、外れると2つへって やり直せる', () => {
  let s = freeze(G.sing(G.newGame(1), 'bird', 'suzume', [1, 2, 3]).s);
  let e = freeze(G.beginExam(s, 'bird', 'suzume')); assert.equal(e.exam.qs.length, 2); assert.equal(G.examN('bird', 'kakko'), 3); assert.equal(G.examN('owl', 0), 6);
  const miss = G.answer(e, [9]); assert.equal(miss.ok, false); assert.equal(miss.s.exam, null); assert.equal(miss.s.birds.suzume.miss, 1); assert.equal(G.basketLeft('bird', miss.s.birds.suzume), 5);
  for (let i = 0; i < 2; i++) { const r = G.answer(e, e.exam.qs[e.exam.i].out); assert.equal(r.ok, true); e = freeze(r.s); }
  assert.equal(e.birds.suzume.known, true); assert.equal(e.birds.suzume.got, 7); assert.equal(e.exam, null); assert.equal(G.berries(e), 7);
});
test('確かめの問題は、まだ試していない所を突く（浅い記録では 別の考えが答えられない）', () => {
  const s = G.sing(G.newGame(1), 'bird', 'suzume', [2, 2]).s; const before = G.thoughts(s, 'bird', 'suzume').length; assert.ok(before > 20, `${before}`);
  let e = G.beginExam(s, 'bird', 'suzume'); while (e.exam) e = G.answer(e, e.exam.qs[e.exam.i].out).s;
  assert.ok(G.thoughts(e, 'bird', 'suzume').length <= 2);
});
test('ヒント：1回目は種類、2回目は歌。答えを見ると 木の実は0', () => {
  let s = G.sing(G.newGame(1), 'bird', 'suzume', [1, 2]).s; const a = G.hint(s, 'bird', 'suzume'); assert.equal(a.type, 'cat'); const b = G.hint(a.s, 'bird', 'suzume'); assert.equal(b.type, 'song'); assert.ok(b.song.length <= G.MAX_SONG);
  const c = G.hint(b.s, 'bird', 'suzume'); assert.deepEqual(c.song, b.song); assert.equal(G.basketLeft('bird', c.s.birds.suzume), G.basketLeft('bird', b.s.birds.suzume), '同じ歌の間は ただ');
  const d = G.hint(G.sing(c.s, 'bird', 'suzume', c.song).s, 'bird', 'suzume'); assert.equal(d.s.birds.suzume.hints, 3);
  s = G.giveUp(b.s, 'bird', 'suzume'); assert.equal(s.birds.suzume.known, true); assert.equal(G.berries(s), 0);
});
test('こだま：低くならない間、掛ける数が上がる。遊び方の例と同じ計算', () => {
  assert.equal(echoScore([1, 2, 3, 3, 1]).sum, 1 + 2 * 2 + 3 * 3 + 3 * 4 + 1); assert.equal(echoScore([]).sum, 0);
  assert.equal(perches(0), 3); assert.equal(perches(15), 4); assert.equal(perches(999), 8); assert.equal(nextPerch(0), 15); assert.equal(nextPerch(999), null);
  assert.ok(readFileSync(new URL('../src/ui/book.js', import.meta.url), 'utf8').includes('1 ＋ 2×2 ＋ 3×3 ＋ 3×4 ＋ 1'));
});
test('並べる：左から右へ伝わる。順番で答えが変わる', () => {
  assert.deepEqual(steps([1, 2, 3], ['suzume', 'shijukara'], V), [[1, 2, 3], [3, 2, 1], [3, 3, 2, 1]]);
  assert.deepEqual(through([1, 2, 3], ['shijukara', 'suzume'], V), [3, 2, 1, 1]);
  assert.deepEqual(solve({ src: [[1, 2, 3]], goal: [[3, 3, 2, 1]], k: 2, birds: ['suzume', 'shijukara'], vars: V }), [['suzume', 'shijukara']]);
  assert.equal(differ(['suzume'], ['suzume'], V), null); assert.ok(differ(['suzume'], ['shijukara'], V));
});
test('ことどり：前の鳥が聞いた歌と 歌った歌を 続ける（木1）', () => { const v = { ...V, kotodori: 'both' }; assert.deepEqual(through([1, 2, 3], ['suzume', 'kotodori'], v), [1, 2, 3, 3, 2, 1]); assert.deepEqual(through([1, 2, 3], ['suzume', 'kotodori'], { ...v, kotodori: 'flip' }), [3, 2, 1, 1, 2, 3]); assert.deepEqual(through([1, 2, 3], ['shijukara', 'kotodori'], { ...v, shijukara: 'dupFirst', kotodori: 'againRev' }), [3, 3, 2, 1, 1]); });
test('耳の縛り：聞いてくれない歌には 返事をしない。友だちになると どんな歌でも聞く。確かめとヒントも縛りの中', () => {
  let hit = 0;
  for (const t of TREES) for (const f of FAMILIES) {
    const ear = t.ears[f.id]; if (!ear) continue; hit++; assert.ok(earWords(ear)); let s = G.newGame(t.no); s = { ...s, owls: s.owls.map((o) => ({ ...o, known: true })), buds: s.buds.map((b) => ({ ...b, open: true })) };
    const bad = [[1, 1, 2, 3, 4, 5]]; for (const x of bad) assert.equal(G.sing(s, 'bird', f.id, x).out, null, `${t.no}${f.id}`);
    const song = earSongs(ear).find((x) => x.length === 3); s = G.sing(s, 'bird', f.id, song).s; for (const q of G.beginExam(s, 'bird', f.id).exam.qs) assert.ok(fitsEar(ear, q.in));
    const h = G.hint(G.hint(s, 'bird', f.id).s, 'bird', f.id); assert.ok(fitsEar(ear, h.song)); assert.ok(G.sing(G.giveUp(s, 'bird', f.id), 'bird', f.id, [1, 1, 2, 3, 4, 5]).out);
  }
  assert.ok(hit > 50, `${hit}`);
});
test('つぼみのヒント：先客は数えず、押すたびに 新しい1羽が見える', () => { for (const t of TREES) t.buds.forEach((b, i) => { let s = G.newGame(t.no); let was = 0; for (let k = 0; k < b.k - Object.keys(b.fixed).length; k++) { const r = G.hintBud(s, i, FAMILIES.map((f) => f.id)); s = r.s; const n = r.show.filter((id, at) => id && b.fixed[at] === undefined).length; assert.equal(n, was + 1); was = n; } }); });
test('はじまりの歌：ちがう歌では朝が来ない。合う歌で朝が来る', () => {
  const s = G.newGame(1); assert.equal(G.tryFirst(s, [1, 1, 1, 1, 1, 1, 1, 1]).s.dawn, false); assert.equal(G.tryFirst(s, G.treeOf(s).first).s.dawn, true);
});
test('次にすることは いつも1つ出る（文は28字まで）', () => { for (const n of [1, 2, 3, 4]) { const t = G.nextTask(G.newGame(n)); assert.ok(t.text && [...t.text].length <= 28); } });
test('同じ歌をもう一度：木の実は食べず、紙は1枚のまま一番新しい所へ（よたかは別）', () => {
  let s = G.newGame(1); const a = G.sing(s, 'bird', 'suzume', [1, 2, 3]); s = G.sing(a.s, 'bird', 'suzume', [4, 4]).s; const r = G.sing(s, 'bird', 'suzume', [1, 2, 3]);
  assert.deepEqual(r.out, a.out); assert.equal(r.s.birds.suzume.log.length, 2); assert.deepEqual(r.s.birds.suzume.log[1].in, [1, 2, 3]); assert.equal(r.s.birds.suzume.songs, 2); assert.equal(r.s.songs, s.songs);
  s = { ...s, owls: s.owls.map((o) => ({ ...o, known: true })) }; for (let i = 0; i < 3; i++) s = G.sing(s, 'bird', 'yotaka', [1, 2, 3]).s; assert.equal(s.birds.yotaka.log.length, 3);
});
test('霧のヒント：全部の鳥を見せた後は、木の実を払わせない', () => { let s = G.newGame(1); s = { ...s, owls: s.owls.map((o) => ({ ...o, known: true })), buds: s.buds.map((b) => ({ ...b, open: true })) }; const k = G.treeOf(s).fogs[2].chain.length; for (let i = 0; i < k + 3; i++) s = G.hint(s, 'fog', 2).s; assert.equal(s.fogs[2].hints, k); assert.equal(G.fogShown(s, 2), k); });
test('ヒントの文：どの癖にも ある', () => { for (const f of FAMILIES) for (const v of f.variants) assert.ok(hintOf(f.id, v.key).length > 4); });
test('ふくろうの確かめ：答えの並びが 左右・順番で偏らない', () => {
  const at = Array(6).fill(0); const pats = new Set(); const count = new Set(); let n = 0; const songs = [[1, 3, 2], [4, 2, 5, 1], [3, 3, 1, 4], [5, 2, 2, 3], [1, 4, 5], [2, 2]];
  for (const t of TREES) for (let o = 0; o < 5; o++) for (let k = 3; k <= 6; k++) { let s = G.newGame(t.no); s = { ...s, owls: s.owls.map((x, i) => (i < o ? { ...x, known: true } : x)) }; for (const x of songs.slice(0, k)) s = G.sing(s, 'owl', o, x).s; const q = G.beginExam(s, 'owl', o).exam.qs.map((x) => (x.out ? 1 : 0)); q.forEach((v, i) => { at[i] += v; }); pats.add(q.join('')); count.add(q.reduce((a, b) => a + b, 0)); n++; }
  for (const x of at) assert.ok(x / n > 0.3 && x / n < 0.7, at.map((v) => (v / n).toFixed(2)).join(' ')); assert.ok(pats.size > 15, `${pats.size}通り`); assert.ok(count.size >= 3 && !count.has(0) && !count.has(6), [...count].join());
});
