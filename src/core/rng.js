// 種から決まる乱数（mulberry32）。state に種を持たせ、[0〜1 の値, 次の種] を返す（書き換えない）
export function rand(seed) {
  let t = (seed + 0x6d2b79f5) >>> 0;
  const next = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

// 種から、呼ぶたびに 0〜1 を返す関数を作る（1つの計算の中だけで使う）
export function rngFrom(seed) {
  let s = seed >>> 0;
  return () => { const [v, n] = rand(s); s = n; return v; };
}
export const pick = (r, list) => list[Math.floor(r() * list.length)];
export const shuffle = (r, list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
// 文字と数から種を作る
export const seedOf = (...xs) => { let h = 2166136261; for (const c of xs.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
