// 遊び方：どの項目にも図があり、文は3行まで・短い。画面のコードは DOM が要るので、書いた物を読んで調べる
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ui/book.js', import.meta.url), 'utf8');
const items = [...src.matchAll(/\{ id: '(\w+)', name: '([^']+)', fig: \(\) => `(.*?)`, text: \[(.*?)\] \}/g)];
test('遊び方の10項目に 図と短い文がある', () => {
  assert.equal(items.length, 10);
  for (const [, id, name, fig, text] of items) { const lines = text.split(/', '/).map((x) => x.replace(/^'|'$/g, '')); assert.ok(fig.includes('fg'), id); assert.ok(lines.length <= 3, id); for (const l of lines) assert.ok([...l].length <= 32, `${name}：${l}（${[...l].length}字）`); }
});
test('画面の文に、名前の隣のかっこ説明・開発の言葉がない', () => {
  for (const f of ['book', 'listen', 'chain', 'first', 'tree']) { const t = readFileSync(new URL(`../src/ui/${f}.js`, import.meta.url), 'utf8').split('\n').map((l) => l.replace(/\/\/ .*$/, '')).join('\n'); const shown = [...t.matchAll(/>([^<>`${}]*[ぁ-ん一-龠][^<>`${}]*)</g)].map((m) => m[1]); for (const x of shown) { assert.ok(!/[（(]/.test(x), `${f}：${x}`); assert.ok(!/ボット|テスト|バグ|変数|癖型/.test(x), `${f}：${x}`); } }
});
