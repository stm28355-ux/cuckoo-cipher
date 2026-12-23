import test from 'node:test';
import assert from 'node:assert/strict';
import { playThrough } from '../src/core/bot.js';
import * as G from '../src/core/game.js';

export function treeTests(list) {
  for (const tree of list) test(`木${tree}：ボットが朝まで届く・かけらまで集めると 歌は1通りに決まる`, () => {
    const r = playThrough({ tree, seed: 2, care: 3 }); assert.equal(r.over, true); assert.ok(r.songs < 260, `歌 ${r.songs}`); assert.equal(G.friends(r.s).length, 25); assert.ok(r.s.buds.every((b) => b.open)); assert.ok(r.berries >= 170, `木の実 ${r.berries}`); assert.ok(r.s.echo.got >= 2, `かけら ${r.s.echo.got}`);
    const all = { ...r.s, owls: r.s.owls.map((o) => ({ ...o, known: true })), fogs: r.s.fogs.map((o) => ({ ...o, known: true })), echo: { ...r.s.echo, got: 3 } }; assert.equal(G.fits(all), 1); const n = G.fits({ ...all, echo: { ...all.echo, got: 0 } }); assert.ok(n >= 10 && n <= 50, `かけらがない時 ${n}通り`);
  });
}
