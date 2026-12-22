// 通しのボットを何回か回し、高さごとの手数と、見抜くまでの歌の数を出す。
// node tools/bot.mjs [--seeds 6] [--tree 1] [--mono <scratchpad>/mono.json]
import { writeFileSync } from 'node:fs';
import { playThrough } from '../src/core/bot.js';
import { FAM, variantOf } from '../src/core/birds.js';
import { treeOf } from '../src/core/game.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const seeds = Number(arg('--seeds', 6)); const tree = Number(arg('--tree', 1)); const mono = arg('--mono', null);
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
for (const [label, care] of [['思いつきで歌う人', 1], ['よく考える人', 8]]) {
  const runs = Array.from({ length: seeds }, (_, i) => playThrough({ tree, seed: i + 1, care }));
  console.log(`木${tree}・${label}：朝まで ${runs.filter((r) => r.over).length}/${seeds}、歌 ${avg(runs.map((r) => r.songs)).toFixed(0)}、木の実 ${avg(runs.map((r) => r.berries)).toFixed(0)}、ふくろうの後のあてはまる歌 ${runs[0].fitsAt.join('→')}`);
  const t = treeOf(runs[0].s);
  console.log('  ' + Object.keys(runs[0].each).map((k) => { const xs = runs.map((r) => r.each[k]).filter(Boolean); const id = k.replace(/^bird/, ''); const name = FAM[id] ? `${FAM[id].name}(${variantOf(id, t.vars[id]).tag})` : k; return `${name} ${avg(xs.map((x) => x.songs)).toFixed(1)}曲${avg(xs.map((x) => x.miss)) ? '外' + avg(xs.map((x) => x.miss)).toFixed(1) : ''}`; }).join('・'));
  if (mono && care === 1) {
    const segs = runs[0].segs.map((g, i) => { const actions = {}; for (const r of runs) for (const [k, v] of Object.entries(r.segs[i].actions)) actions[k] = (actions[k] ?? 0) + v; return { name: g.name, actions }; });
    writeFileSync(mono, JSON.stringify({ game: 'Cuckoo Cipher', unit: '高さ', segments: segs }, null, 1));
  }
}
