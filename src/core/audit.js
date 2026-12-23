// 見せる物の総点検（手順22）。癖・好み・木の問題が、遊ぶ人に見せてよい形かを調べる。
// 問題の一覧を返す。test/audit.test.js が「空であること」を見張る。
import { FAMILIES, FAM } from './birds.js';
import { TASTES, catOfTaste } from './owls.js';
import { hypotheses, tasteHypotheses, songPool, same, keyOf } from './infer.js';
import { steps, checkSongs } from './chain.js';
import { rngFrom } from './rng.js';
import { earSongs } from './ear.js';
import { truthOf } from './infer.js';
import { BUDS, FOGS, FIRST_LEN } from './layout.js';
import { TREES } from '../data/trees.js';

const signOf = (h, songs) => songs.map((s, i) => { const a = h.ask ? h.ask({ in: s, prev: songs[(i * 7 + 3) % songs.length] }) : h.ok(s); return Array.isArray(a) ? keyOf(a) : a; }).join('|');
// 癖と好み：短い印は4字まで・名前や文の重なりなし・ほかの考えと同じ働きの物なし（あると、いくら歌っても見分けられない）
export function auditRules() {
  const out = []; const tags = new Map(); const texts = new Map();
  const see = (map, k, who) => { if (map.has(k)) out.push(`${who}：「${k}」が ${map.get(k)} と同じ`); map.set(k, who); };
  for (const f of FAMILIES) for (const v of f.variants) { const who = `${f.name}:${v.key}`; if ([...v.tag].length > 4) out.push(`${who}：印「${v.tag}」が長い`); if ([...v.text].length > 46) out.push(`${who}：文が長い`); see(tags, v.tag, who); see(texts, v.text, who); }
  for (const t of TASTES) { const who = `ふくろう:${t.key}`; if ([...t.tag].length > 4) out.push(`${who}：印「${t.tag}」が長い`); see(tags, t.tag, who); see(texts, t.text, who); if (!catOfTaste(t.key)) out.push(`${who}：ヒントの種類がない`); }
  const songs = checkSongs();
  for (const [name, hyps] of [['鳥', hypotheses('suzume')], ['よたか', hypotheses('yotaka')], ['ふくろう', tasteHypotheses()]]) { const seen = new Map(); for (const h of hyps) { const k = signOf(h, songs); if (seen.has(k)) out.push(`${name}：${h.key} と ${seen.get(k)} が同じ働き`); seen.set(k, h.key); } }
  const pool = songPool(rngFrom(3), { n: 400 });
  for (const t of TASTES) { const p = pool.filter((s) => t.ok(s)).length / pool.length; if (p < 0.02 || p > 0.93) out.push(`${t.key}：うなずく割合が かたよる ${p.toFixed(2)}`); }
  return out;
}
// 木：つぼみの答えが合う・余分な鳥がいない・まだ会えない鳥を使わない・同じ癖が続きすぎない
export function auditTree(t) {
  const out = []; const no = `木${t.no}`; const opened = new Set(Object.values(t.free).flat());
  if (Object.keys(t.vars).length !== FAMILIES.length) out.push(`${no}：癖の決まっていない鳥がいる`);
  if (t.buds.length !== BUDS.length || t.fogs.length !== FOGS.length || t.owls.length !== 5) out.push(`${no}：数がちがう`);
  if (new Set(t.owls).size !== 5) out.push(`${no}：同じ好みのふくろう`);
  t.buds.forEach((b, i) => {
    const who = `${no}のつぼみ${i + 1}`; if (b.sol.length !== b.k) out.push(`${who}：答えの数`);
    b.src.forEach((x, j) => { const st = steps(x, b.sol, t.vars); if (!same(st.at(-1), b.goal[j])) out.push(`${who}：答えが合わない`); if (same(x, b.goal[j])) out.push(`${who}：始めと終わりが同じ`); if (b.goal[j].length > 12) out.push(`${who}：歌が長い`); });
    b.sol.forEach((id, at) => { const without = b.sol.filter((_, k) => k !== at); if (b.src.every((x, j) => same(steps(x, without, t.vars).at(-1), b.goal[j]))) out.push(`${who}：${FAM[id].name}がいなくても 答えになる`); if (!opened.has(id) || FAM[id].h > b.h) out.push(`${who}：まだ会えない ${FAM[id].name}`); if (id === b.opens) out.push(`${who}：開く鳥を 使っている`); });
    opened.add(b.opens);
  });
  t.fogs.forEach((f, i) => { for (const id of f.chain) if (FAM[id].h > f.h || FAM[id].loner || FAM[id].mimic) out.push(`${no}の霧${i + 1}：使えない ${id}`); });
  // 耳の縛りがあっても、癖は1つに決まる（聞いてくれる歌の全部で、同じ返事をする別の考えがない）
  for (const [id, ear] of Object.entries(t.ears)) { const run = truthOf(id, t.vars[id]); const all = earSongs(ear).map((s) => [s, keyOf(run({ in: s }))]); const same2 = hypotheses(id).filter((h) => h.key !== `${id}:${t.vars[id]}` && all.every(([s, k]) => keyOf(h.ask({ in: s })) === k)); if (same2.length) out.push(`${no}：${FAM[id].name}は 耳の縛りで ${same2[0].key} と見分けられない`); }
  if (t.first.length !== FIRST_LEN || new Set(t.first).size < 3) out.push(`${no}：はじまりの歌`);
  if (t.echo.goals.some((g, i) => i && g <= t.echo.goals[i - 1])) out.push(`${no}：こだまの目当ての順`);
  return out;
}
export const auditShown = () => [...auditRules(), ...TREES.flatMap(auditTree)];
