// 門番のふくろう。歌を聞いて、うなずく（true）か首をふる（false）かだけ。好みは純粋な関数。
// lv 1〜5 … 出てくる高さの目安。text … 見抜いた後に帖に出る説明
const max = (s) => Math.max(...s);
const min = (s) => Math.min(...s);
const kinds = (s) => new Set(s).size;
const count = (s, p) => s.filter((x) => x === p).length;
const steps = (s) => s.slice(1).map((p, i) => p - s[i]);
const P = (key, lv, tag, text, ok) => ({ key, lv, tag, text, ok: (s) => s.length > 0 && ok(s) });

export const TASTES = [
  P('endUp', 1, '終わり高', '終わりの音が 始まりより高い', (s) => s.at(-1) > s[0]),
  P('endDown', 1, '終わり低', '終わりの音が 始まりより低い', (s) => s.at(-1) < s[0]),
  P('sameEnds', 1, '同じ端', '始まりと終わりが 同じ音', (s) => s.at(-1) === s[0]),
  P('has5', 1, '５あり', '一番高い ５の音が 入っている', (s) => s.includes(5)),
  P('no3', 1, '３なし', '３の音が 入っていない', (s) => !s.includes(3)),
  P('even', 2, '偶数', '音の数が 偶数', (s) => s.length % 2 === 0),
  P('twin', 2, 'ふたご', '同じ音が となりに並ぶ所がある', (s) => steps(s).includes(0)),
  P('noTwin', 2, 'ふたご無', '同じ音が となりに並ばない', (s) => !steps(s).includes(0)),
  P('startMax', 2, '頭が天', '始まりの音が その歌で一番高い', (s) => s[0] === max(s)),
  P('endMin', 2, '尾が底', '終わりの音が その歌で一番低い', (s) => s.at(-1) === min(s)),
  P('allDiff', 3, 'みな違う', 'どの音も 1回ずつしか出てこない', (s) => kinds(s) === s.length),
  P('neverDown', 3, '下りなし', '前より低くなる所が ない', (s) => steps(s).every((d) => d >= 0)),
  P('three', 3, '３種類', 'ちょうど 3種類の音で できている', (s) => kinds(s) === 3),
  P('two', 3, '２種類', 'ちょうど 2種類の音で できている', (s) => kinds(s) === 2),
  P('leap3', 3, '大とび', 'となりの音へ 3つ以上とぶ所がある', (s) => steps(s).some((d) => Math.abs(d) >= 3)),
  P('smooth', 4, 'なめらか', 'となりの音との差が どこも 1つまで', (s) => steps(s).every((d) => Math.abs(d) <= 1)),
  P('topOnce', 4, '天は１回', '一番高い音が 1回しか出てこない', (s) => count(s, max(s)) === 1),
  P('hiMore', 4, '高い多め', '高い音（４・５）が 低い音（１・２）より多い', (s) => s.filter((p) => p >= 4).length > s.filter((p) => p <= 2).length),
  P('hill', 4, '山ひとつ', '上ってから下る 山の形をしている', (s) => { const d = steps(s).filter((x) => x); const i = d.findIndex((x) => x < 0); return i > 0 && d.slice(i).every((x) => x < 0); }),
  // 5羽目は、はじまりの歌を覚えている役なので、どの歌でも半々に近く分かれる好みにする
  P('moreUp', 5, '上り多め', '上る所が 下る所より多い', (s) => steps(s).filter((d) => d > 0).length > steps(s).filter((d) => d < 0).length),
  P('firstAgain', 5, '頭が再び', '始まりの音が もう一度 出てくる', (s) => s.indexOf(s[0], 1) > 0),
  P('odd3', 5, '３が奇数', '３の音が 奇数回 出てくる', (s) => count(s, 3) % 2 === 1),
  P('mirror', 4, '回文', '逆さに歌っても 同じ歌になる', (s) => s.every((p, i) => p === s.at(-1 - i))),
  P('range2', 3, 'せまい', '一番高い音と 一番低い音の差が 2つまで', (s) => max(s) - min(s) <= 2),
  P('peakMid', 5, '天は中', '一番高い音が 始まりにも終わりにもない', (s) => s[0] !== max(s) && s.at(-1) !== max(s)),
  P('zigzag', 4, 'ぎざぎざ', '上る・下るを 1音ごとに くりかえす', (s) => { const d = steps(s); return d.length > 1 && d.every((x, i) => x && (!i || Math.sign(x) !== Math.sign(d[i - 1]))); }),
];
export const TASTE_CATS = {
  ends: { name: 'はし', text: '始まりや 終わりの音を ほかの音と くらべている' },
  has: { name: 'たかさ', text: 'どの高さの音が 入っているかを 見ている' },
  num: { name: 'かず', text: '音の数や 種類の数を 数えている' },
  next: { name: 'となり', text: 'となりの音との 上り下りを 見ている' },
};
const CAT = {'ends':['endUp','endDown','sameEnds','startMax','endMin','peakMid','mirror','firstAgain'],'has':['has5','no3','odd3','hiMore','range2','topOnce'],'num':['even','allDiff','three','two'],'next':['twin','noTwin','leap3','smooth','neverDown','hill','zigzag','moreUp']};
export const catOfTaste = (key) => Object.keys(CAT).find((c) => CAT[c].includes(key));
export const tasteOf = (key) => TASTES.find((t) => t.key === key);

// 確かめで「まだ見分けていない別の考え」に使う、だれも持っていない好み
export const TASTE_DECOYS = [
  ['has1', (s) => s.includes(1)], ['has3', (s) => s.includes(3)], ['has2', (s) => s.includes(2)], ['has4', (s) => s.includes(4)],
  ['no1', (s) => !s.includes(1)], ['no5', (s) => !s.includes(5)], ['no2', (s) => !s.includes(2)], ['no4', (s) => !s.includes(4)],
  ['long4', (s) => s.length >= 4], ['short3', (s) => s.length <= 3], ['odd', (s) => s.length % 2 === 1], ['long5', (s) => s.length >= 5],
  ['end5', (s) => s.at(-1) === 5], ['start5', (s) => s[0] === 5], ['start1', (s) => s[0] === 1], ['end1', (s) => s.at(-1) === 1],
  ['startHi', (s) => s[0] >= 4], ['endHi', (s) => s.at(-1) >= 4], ['startLo', (s) => s[0] <= 2], ['endLo', (s) => s.at(-1) <= 2],
  ['endMax', (s) => s.at(-1) === max(s)], ['startMin', (s) => s[0] === min(s)], ['firstUp', (s) => s.length > 1 && s[1] > s[0]], ['firstDown', (s) => s.length > 1 && s[1] < s[0]],
  ['endNotUp', (s) => s.at(-1) >= s[0]], ['endNotDown', (s) => s.at(-1) <= s[0]], ['neverUp', (s) => steps(s).every((d) => d <= 0)], ['rising', (s) => steps(s).every((d) => d > 0)],
  ['lastUp', (s) => s.length > 1 && s.at(-1) > s.at(-2)], ['lastDown', (s) => s.length > 1 && s.at(-1) < s.at(-2)],
  ['leap2', (s) => steps(s).some((d) => Math.abs(d) >= 2)], ['step1', (s) => steps(s).some((d) => Math.abs(d) === 1)], ['repeat', (s) => kinds(s) < s.length],
  ['kinds3', (s) => kinds(s) >= 3], ['kinds4', (s) => kinds(s) >= 4], ['botOnce', (s) => count(s, min(s)) === 1], ['loMore', (s) => s.filter((p) => p <= 2).length > s.filter((p) => p >= 4).length],
  ['sum10', (s) => s.reduce((a, b) => a + b, 0) >= 10], ['sum12', (s) => s.reduce((a, b) => a + b, 0) >= 12], ['sumEven', (s) => s.reduce((a, b) => a + b, 0) % 2 === 0],
  ['range3', (s) => max(s) - min(s) >= 3], ['valley', (s) => { const d = steps(s).filter((x) => x); const i = d.findIndex((x) => x > 0); return i > 0 && d.slice(i).every((x) => x > 0); }],
  ['one5', (s) => count(s, 5) === 1], ['one3', (s) => count(s, 3) === 1], ['odd5', (s) => count(s, 5) % 2 === 1], ['two5', (s) => count(s, 5) >= 2],
  ['turn', (s) => { const d = steps(s).filter((x) => x); return d.some((x, i) => i && Math.sign(x) !== Math.sign(d[i - 1])); }],
  ['more3', (s) => s.filter((p) => p >= 3).length > s.length / 2],
].map(([key, f]) => ({ key, ok: (s) => s.length > 0 && f(s) }));
