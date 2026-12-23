import test from 'node:test';
import assert from 'node:assert/strict';
import { auditRules, auditTree } from '../src/core/audit.js';
import { TREES } from '../src/data/trees.js';

test('癖と好み：印の長さ・重なり・同じ働きの考えがない（手順22）', () => assert.deepEqual(auditRules(), []));
for (const t of TREES) test(`木${t.no}：つぼみ・霧・ふくろう・こだま谷に おかしな所がない`, () => assert.deepEqual(auditTree(t), []));
test('木1に 深い癖はいない。後の木ほど増える', () => { const n = TREES.map((t) => t.hard); assert.equal(n[0], 0); assert.ok(n.at(-1) > n[1], n.join()); });
