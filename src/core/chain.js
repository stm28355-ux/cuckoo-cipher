// 鳥を並べて歌を渡す。1羽は1つの並びに1回だけ。
import { FAM, mimicRun, variantOf } from './birds.js';

export const MAX_OUT = 4000; // こだま谷で歌がふくらみすぎた時の上限

// 並び ids に歌 song を渡し、途中の歌を全部返す（長さ ids.length+1、[0] は元の歌）
export function steps(song, ids, vars, cap = MAX_OUT) {
  const out = [song];
  let f = null; let heard = song; // ことどり用：前の鳥の癖と、その鳥が聞いた歌
  let cur = song;
  for (const id of ids) {
    let next;
    if (FAM[id].mimic) {
      const g = f; const h = heard;
      next = mimicRun(vars[id], h, cur, g);
      heard = cur;
      f = g && vars[id] === 'again' ? g : null;
    } else {
      const v = variantOf(id, vars[id]);
      next = v.run(cur);
      heard = cur; f = v.run;
    }
    if (next.length > cap) next = next.slice(0, cap);
    cur = next;
    out.push(cur);
  }
  return out;
}
export const through = (song, ids, vars, cap) => steps(song, ids, vars, cap).at(-1);

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// 元の歌（1つか2つ）を狙いの歌に変える並びを、ちょうど k 羽で全部探す。fixed … { 場所: 鳥 }
export function solve({ src, goal, k, birds, vars, fixed = {}, limit = 500, maxLen = 24 }) {
  const out = [];
  const held = new Set(Object.values(fixed));
  const free = birds.filter((b) => !held.has(b) && !FAM[b].loner);
  const ids = [];
  const used = new Set();
  const go = (songs, prev) => {
    if (out.length >= limit) return;
    if (ids.length === k) { if (songs.every((s, i) => same(s, goal[i]))) out.push([...ids]); return; }
    const at = ids.length;
    for (const b of fixed[at] ? [fixed[at]] : free) {
      if (used.has(b)) continue;
      const v = FAM[b].mimic ? null : variantOf(b, vars[b]).run;
      const next = songs.map((s, i) => (v ? v(s) : mimicRun(vars[b], prev?.heard[i] ?? s, s, prev?.f)));
      if (next.some((s) => !s.length || s.length > maxLen)) continue;
      if (!fixed[at] && next.every((s, i) => same(s, songs[i]))) continue; // 何も変えない鳥は数えない
      ids.push(b); used.add(b);
      go(next, { heard: songs, f: v ?? (vars[b] === 'again' ? prev?.f : null) });
      ids.pop(); used.delete(b);
    }
  };
  go(src, null);
  return out;
}

// 2つの並びが、どんな歌でも同じ返事をするか（霧の群れの答え合わせ。見た目が違っても、同じ働きなら正解）
let CHECK = null;
export function checkSongs() {
  if (CHECK) return CHECK;
  CHECK = [];
  for (let len = 1; len <= 4; len++) for (let i = 0; i < 5 ** len; i++) { const s = []; let x = i; for (let j = 0; j < len; j++) { s.push((x % 5) + 1); x = Math.floor(x / 5); } CHECK.push(s); }
  let h = 7;
  for (let i = 0; i < 500; i++) { const s = []; const len = 5 + (i % 3); for (let j = 0; j < len; j++) { h = (h * 1103515245 + 12345) & 0x7fffffff; s.push(((h >> 12) % 5) + 1); } CHECK.push(s); }
  return CHECK;
}
export function differ(a, b, vars) {
  const list = checkSongs().filter((s) => !same(through(s, a, vars), through(s, b, vars)));
  return list.find((s) => s.length === 3) ?? list.find((s) => s.length === 4) ?? list.at(-1) ?? null; // 見くらべやすい長さの反例
}
