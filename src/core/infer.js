// 見分けの計算。「これまでの返事に合う、別の考え」がどれだけ残っているかを数え、
//   ・確かめの問題（人がまだ試していない所を突く）
//   ・ヒントの歌（次に試すと一番よく見分けられる歌）
//   ・ボット（人の代わりに推理する）
// の3つに使う。遊ぶ人には、残りの考えの中身は見せない。
import { FAMILIES, FAM, DECOYS, mimicRun, variantOf } from './birds.js';
import { TASTES, TASTE_DECOYS } from './owls.js';
import { fitsEar } from './ear.js';
import { rngFrom, pick, shuffle } from './rng.js';

export const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const keyOf = (s) => s.join('');

// 考えの一覧。w … 思いつきやすさ（ボット用）。確かめでは全部同じに扱う
const simple = new Set(['rev', 'dupLast', 'dupFirst', 'upClamp', 'dropFirst', 'dropLast', 'dedupe', 'asc', 'desc', 'no3', 'no2', 'same', 'echo', 'dupAll', 'ends', 'swapFirst2']);
const plain = [
  ...FAMILIES.filter((f) => !f.mimic && !f.loner).flatMap((f) => f.variants.map((v) => ({ key: `${f.id}:${v.key}`, run: v.run, w: simple.has(v.key) ? 3 : f.h >= 4 ? 0.7 : 1 }))),
  ...DECOYS.map((d) => ({ key: `x:${d.key}`, run: d.run, w: simple.has(d.key) ? 2 : 0.5 })),
];
// 1回の試し q = { in, prev?, by? }（prev…前に聞いた歌、by…前にいる鳥の癖の関数と、その鳥が歌った歌）
const wrapPlain = (h) => ({ ...h, ask: (q) => h.run(q.in, q.prev) });
const loner = FAM.yotaka.variants.map((v) => ({ key: `yotaka:${v.key}`, w: 1, ask: (q) => v.run(q.in, q.prev) }));
const lonerDecoys = [
  ['pFirst', (s, p) => (p?.length ? [p[0], ...s] : [...s])], ['pLastEnd', (s, p) => (p?.length ? [...s, p.at(-1)] : [...s])],
  ['pBoth', (s, p) => [...(p ?? []), ...s]], ['pRev', (s, p) => [...(p ?? [])].reverse()], ['pMaxFirst', (s, p) => (p?.length ? [Math.max(...p), ...s] : [...s])],
  ['pLess', (s, p) => (p ? s.slice(0, Math.max(1, p.length - 1)) : [...s])], ['pCommon', (s, p) => (p ? s.filter((x) => p.includes(x)) : [...s])],
].map(([key, f]) => ({ key: `x:${key}`, w: 0.6, ask: (q) => f(q.in, q.prev) }));
const mimicH = [
  ...FAM.kotodori.variants.map((v) => ({ key: `kotodori:${v.key}`, w: 1, ask: (q) => (q.by ? mimicRun(v.key, q.by.heard, q.in, q.by.run) : [...q.in]) })),
  { key: 'x:undo', w: 1, ask: (q) => (q.by ? [...q.by.heard] : [...q.in]) },
  { key: 'x:twice', w: 0.6, ask: (q) => (q.by ? [...q.in, ...q.in] : [...q.in]) },
  { key: 'x:revIfBy', w: 0.4, ask: (q) => (q.by ? [...q.in].reverse() : [...q.in]) },
];
const plainAsk = plain.map(wrapPlain);

export function hypotheses(famId) {
  if (famId === 'kotodori') return [...mimicH, ...plainAsk.filter((h) => h.w >= 2)];
  if (famId === 'yotaka') return [...loner, ...lonerDecoys, ...plainAsk];
  return plainAsk;
}
export const tasteHypotheses = () => [...TASTES.map((t) => ({ key: t.key, ok: t.ok, w: t.lv <= 2 ? 2 : 1 })), ...TASTE_DECOYS.map((t) => ({ key: `x:${t.key}`, ok: t.ok, w: 1 }))];

// 本当の癖（鳥の系統と型）を、試し q に対する返事にする
export function truthOf(famId, varKey) {
  if (famId === 'kotodori') return (q) => (q.by ? mimicRun(varKey, q.by.heard, q.in, q.by.run) : [...q.in]);
  const v = variantOf(famId, varKey);
  return (q) => v.run(q.in, q.prev);
}

const eq = (a, b) => (Array.isArray(a) ? same(a, b) : a === b);
const askOf = (h) => h.ask ?? ((q) => h.ok(q.in));

// 記録 log = [{ q, out }] に合う考えだけ残す
export const consistent = (hyps, log) => hyps.filter((h) => log.every((e) => eq(askOf(h)(e.q), e.out)));

// 歌の候補（確かめ・ヒント用）
// ear … その鳥が聞いてくれる歌だけにする
export function songPool(rand, { n = 160, min = 3, max = 6, ear = null } = {}) {
  const out = []; const seen = new Set(); const notes = ear?.pipes ?? [1, 2, 3, 4, 5];
  if (ear?.len) { max = Math.min(max, ear.len); min = Math.min(min, max - 1); } if (ear?.once) max = Math.min(max, 5);
  for (let guard = 0; out.length < n && guard < n * 8; guard++) {
    const len = min + Math.floor(rand() * (max - min + 1));
    const s = ear?.once ? shuffle(rand, notes).slice(0, len) : Array.from({ length: len }, () => notes[Math.floor(rand() * notes.length)]);
    if (!ear?.once && rand() < 0.35 && len > 2) { const i = 1 + Math.floor(rand() * (len - 1)); s[i] = s[i - 1]; }
    const k = keyOf(s);
    if (!seen.has(k)) { seen.add(k); out.push(s); }
  }
  return out;
}

// 確かめの問題を選ぶ。残っている別の考えを、できるだけ多く落とす歌から順に（反例を選ぶのは計算機の得意な所）。
// make(歌の候補, 前の問題) → q。n 問
export function pickExam({ hyps, truth, log, seed, n = 3, make = (s) => ({ in: s }), maxOut = 10, balance = false, ear = null }) {
  const rand = rngFrom(seed);
  let left = consistent(hyps, log);
  const seen = new Set(log.map((e) => keyOf(e.q.in)));
  const pool = songPool(rand, { n: 240, min: 3, max: balance ? 6 : 5, ear }).filter((s) => !seen.has(keyOf(s)));
  const out = [];
  let prev = log.at(-1)?.q.in;
  let yes = 0; const want3 = balance ? [2, 3, 3, 4][Math.floor(rand() * 4)] : 0; // うなずく歌の数も、いつも半分にはしない
  for (let i = 0; i < n; i++) {
    let best = null;
    for (const s of pool) {
      if (out.some((q) => same(q.in, s))) continue;
      const q = make(s, prev, rand);
      const t = truth(q);
      if (Array.isArray(t) && (t.length < 1 || t.length > maxOut)) continue;
      const killed = left.reduce((a, h) => a + (eq(askOf(h)(q), t) ? 0 : 1), 0);
      let v = killed * 10 + rand() * 4;
      if (Array.isArray(t)) { if (!same(t, q.in)) v += 6; if (same(t, [...q.in].reverse())) v -= 2; } else if (balance) { const want = yes * n < want3 * (i + 1); if (t === want) v += 40; }
      if (!best || v > best.v) best = { v, q, t };
    }
    if (!best) break;
    out.push({ ...best.q, ans: best.t });
    if (best.t === true) yes++;
    left = left.filter((h) => eq(askOf(h)(best.q), best.t));
    prev = best.q.in;
  }
  // ○×の確かめは、選んだ順のままだと ○×○× と並び、2列の画面で左が全部 ○ になる。必ず混ぜる
  return balance ? shuffle(rand, out) : out;
}

// 次に試すとよい歌：残っている考えの答えが、一番ばらける歌
export function bestProbe({ hyps, log, seed, make = (s) => ({ in: s }), pool = 200, ear = null }) {
  const rand = rngFrom(seed);
  const left = consistent(hyps, log);
  const prev = log.at(-1)?.q.in;
  const seen = new Set(log.map((e) => keyOf(e.q.in)));
  let best = null;
  for (const s of songPool(rand, { n: pool, min: 3, max: 6, ear })) {
    if (seen.has(keyOf(s))) continue;
    const q = make(s, prev, rand);
    const bins = new Map();
    let total = 0;
    for (const h of left) { const a = askOf(h)(q); const k = Array.isArray(a) ? keyOf(a) : String(a); bins.set(k, (bins.get(k) ?? 0) + h.w); total += h.w; }
    let e = 0;
    for (const w of bins.values()) e -= (w / total) * Math.log2(w / total);
    e -= s.length * 0.02;
    if (!best || e > best.e) best = { e, s, q };
  }
  return { song: best.s, q: best.q, bits: best.e, left: left.length };
}

// 人の代わりに推理するボット。少しだけ考えて歌を選び、「一番ありそうな考えが半分をこえた」ら見抜いたと言う。
// care … 歌を選ぶ時に見くらべる候補の数（1＝でたらめ、12＝よく考える人）
export function inferBot({ hyps, truth, seed, care = 4, sure = 0.75, maxSongs = 30, start = [], make = (s) => ({ in: s }), exam = {}, ear = null }) {
  const rand = rngFrom(seed);
  const log = [...start];
  let songs = 0; let miss = 0; let exams = 0;
  const opening = shuffle(rand, [[1, 2, 3], [3, 1, 4], [1, 3, 5], [5, 3, 1], [2, 4, 1, 3], [1, 1, 2], [1, 4, 2, 5]]);
  while (songs < maxSongs) {
    const left = consistent(hyps, log);
    const total = left.reduce((a, h) => a + h.w, 0);
    const top = left.reduce((a, h) => (h.w > (a?.w ?? 0) ? h : a), null);
    if (songs >= 2 && top && top.w / total >= sure) {
      exams++;
      const qs = pickExam({ hyps, truth, log, seed: seed * 31 + exams, make, ear, ...exam });
      let ok = true;
      for (const q of qs) {
        const a = askOf(top)(q);
        if (!eq(a, q.ans)) { log.push({ q, out: q.ans }); ok = false; miss++; break; }
      }
      if (ok) return { songs, miss, exams, done: true };
      if (exams > 8) break;
      continue;
    }
    let s;
    if (songs < 1 && fitsEar(ear, opening[0])) s = opening[0];
    else {
      const cands = songPool(rand, { n: care, min: 3, max: 5, ear });
      let best = null;
      for (const c of cands) {
        const q = make(c, log.at(-1)?.q.in, rand);
        const bins = new Map();
        for (const h of left) { const a = askOf(h)(q); const k = Array.isArray(a) ? keyOf(a) : String(a); bins.set(k, (bins.get(k) ?? 0) + h.w); }
        const e = -Math.max(...bins.values());
        if (!best || e > best.e) best = { e, c };
      }
      s = best.c;
    }
    const q = make(s, log.at(-1)?.q.in, rand);
    log.push({ q, out: truth(q) });
    songs++;
  }
  return { songs, miss, exams, done: false };
}
export { pick };
