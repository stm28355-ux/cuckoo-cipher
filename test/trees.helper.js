import test from 'node:test';
import assert from 'node:assert/strict';
import { playThrough } from '../src/core/bot.js';
import * as G from '../src/core/game.js';

export function treeTests(list) {
  for (const tree of list) test(`木${tree}：ボットが朝まで届く・歌は1通りに決まる`, () => {
    const r = playThrough({ tree, seed: 2, care: 3 }); assert.equal(r.over, true); assert.ok(r.songs < 260, `歌 ${r.songs}`); assert.equal(G.friends(r.s).length, 25); assert.ok(r.s.buds.every((b) => b.open)); assert.ok(r.berries >= 160, `木の実 ${r.berries}：止まり木が全部そろう`);
    const all = { ...r.s, owls: r.s.owls.map((o) => ({ ...o, known: true })), fogs: r.s.fogs.map((o) => ({ ...o, known: true })), echo: { ...r.s.echo, got: 3 } }; assert.equal(G.fits(all), 1);
  });
}
