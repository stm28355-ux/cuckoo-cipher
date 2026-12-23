import test from 'node:test';
import assert from 'node:assert/strict';
import { auditRules, auditTree } from '../src/core/audit.js';
import { FAMILIES, FAM } from '../src/core/birds.js';
import { tasteOf } from '../src/core/owls.js';
import { TREES } from '../src/data/trees.js';

test('癖と好み：印の長さ・重なり・同じ働きの考えがない（手順22）', () => assert.deepEqual(auditRules(), []));
for (const t of TREES) test(`木${t.no}：つぼみ・霧・ふくろう・こだま谷・耳の縛りに おかしな所がない`, () => assert.deepEqual(auditTree(t), []));
test('どの木の どの鳥も、初めて会う癖（全部で100型を 使い切る）', () => { for (const f of FAMILIES) assert.equal(new Set(TREES.map((t) => t.vars[f.id])).size, TREES.length, f.name); assert.equal(TREES.length * FAMILIES.length, FAMILIES.reduce((a, f) => a + f.variants.length, 0)); });
test('ふくろうの好みも、木をまたいで重ならない', () => { const all = TREES.flatMap((t) => t.owls); assert.equal(new Set(all).size, all.length); for (const t of TREES) t.owls.forEach((k, i) => assert.equal(tasteOf(k).lv, i + 1)); });
test('木1に 深い癖はいない。後の木ほど増える', () => { const n = TREES.map((t) => FAMILIES.filter((f) => FAM[f.id].variants.find((v) => v.key === t.vars[f.id]).hard).length); assert.equal(n[0], 0); assert.ok(n.every((x, i) => !i || x > n[i - 1]), n.join()); });
