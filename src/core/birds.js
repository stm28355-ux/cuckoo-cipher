// 鳥の癖。歌は 1〜5 の高さの並び。癖は純粋な関数 run(歌, 前に聞いた歌)。
// 1羽は1つの系統（family）で、型（variant）を4つずつ持つ。4本の木に1つずつ出るので、どの木でも初めての癖になる。
// tag … 並べる時に見る短い印（4字まで）。text … 見抜いた後に帖に出る説明。cat … 癖の種類（ヒントに出す）。
export const HIGH = 5;
export const NOTES = [1, 2, 3, 4, 5];
export const CATS = {
  order: { name: 'ならび', text: '音のならぶ順番が変わる' },
  length: { name: 'かず', text: '音の数が増えたり減ったりする' },
  pitch: { name: 'たかさ', text: '音の高さが変わる' },
  next: { name: 'となり', text: 'となりの音しだいで変わる' },
  swap: { name: 'すりかえ', text: '決まった音が 別の音に すりかわる' },
  cond: { name: 'ばあい', text: '歌によって 変わる時と 変わらない所がある' },
  memory: { name: 'おぼえ', text: '前に聞いた歌を引きずる' },
  mimic: { name: 'まね', text: '前にいる鳥しだいで変わる' },
};

const flat = (a) => a.flat();
const rev = (s) => [...s].reverse();
const clamp = (p) => Math.min(HIGH, Math.max(1, p));
const wrap = (p) => ((p - 1 + HIGH * 4) % HIGH) + 1;
const uniqAll = (s) => s.filter((p, i) => s.indexOf(p) === i);
const max = (s) => Math.max(...s);
const min = (s) => Math.min(...s);
const fill = (s, ok = () => true) => {
  const out = [];
  s.forEach((p, i) => {
    out.push(p);
    const q = s[i + 1];
    if (q === undefined || !ok(p, q)) return;
    for (let x = p + Math.sign(q - p); x !== q && q !== p; x += Math.sign(q - p)) out.push(x);
  });
  return out;
};
const pairs = (s) => { const o = [...s]; for (let i = 0; i + 1 < o.length; i += 2) [o[i], o[i + 1]] = [o[i + 1], o[i]]; return o; };
const ends = (s) => { const o = [...s]; if (o.length > 1) [o[0], o[o.length - 1]] = [o[o.length - 1], o[0]]; return o; };
const halves = (s) => { const h = Math.floor(s.length / 2); const m = s.length % 2; return [...s.slice(h + m), ...s.slice(h, h + m), ...s.slice(0, h)]; };
// 音ごとに n 回ずつ歌う。こだま谷で何百万音にもならないよう、4,000音をこえたら止める
const grow = (s, n) => { const o = []; for (let i = 0; i < s.length && o.length <= 4000; i++) for (let k = n(s[i], i); k > 0; k--) o.push(s[i]); return o; };
const count = (s, p) => s.filter((x) => x === p).length;
const after = (s, a, f) => { const i = s.indexOf(a); return i < 0 ? [...s] : [...s.slice(0, i + 1), ...f(s.slice(i + 1))]; };

// hard … 2本目の木から出る、深い癖
const VH = (key, tag, text, run) => ({ key, tag, text, run, hard: true });
const V = (key, tag, text, run, cat) => ({ key, tag, text, run, ...(cat ? { cat } : {}) }); // cat … 系統の区分と違う時だけ

// 高さ（h）1〜5。順は出てくる順
export const FAMILIES = [
  // 1 ねもと
  { id: 'suzume', name: 'すずめ', h: 1, cat: 'order', variants: [
    V('rev', '逆さ', '歌を うしろから 歌う', rev),
    VH('revTail', '尾残し逆', '最後の音だけ残して 逆さに 歌う', (s) => [...rev(s.slice(0, -1)), ...s.slice(-1)]),
    VH('revKeepFirst', '頭残し逆', '最初の音だけ残して 逆さに 歌う', (s) => [...s.slice(0, 1), ...rev(s.slice(1))]),
    VH('mirrorEcho', '往復', '歌った後 続けて 逆さにも 歌う', (s) => [...s, ...rev(s)]),
  ] },
  { id: 'shijukara', name: 'しじゅうから', h: 1, cat: 'length', variants: [
    V('dupLast', '尾×2', '最後の音を 2回 歌う', (s) => (s.length ? [...s, s.at(-1)] : [])),
    V('dupFirst', '頭×2', '最初の音を 2回 歌う', (s) => (s.length ? [s[0], ...s] : [])),
    VH('dupMax', '天×2', 'その歌で 一番高い音を 2回 歌う', (s) => flat(s.map((p) => (p === max(s) ? [p, p] : [p])))),
    VH('dupMid', '中×2', '最初と最後をのぞいて どの音も 2回 歌う', (s) => flat(s.map((p, i) => (i && i < s.length - 1 ? [p, p] : [p])))),
  ] },
  { id: 'hibari', name: 'ひばり', h: 1, cat: 'pitch', variants: [
    V('upClamp', '上げ', '全部 1つ高く歌う。一番高い音は そのまま', (s) => s.map((p) => clamp(p + 1))),
    V('upWrap', '上げ回り', '全部 1つ高く歌う。一番高い音は 一番低い音になる', (s) => s.map((p) => wrap(p + 1))),
    V('downWrap', '下げ回り', '全部 1つ低く歌う。一番低い音は 一番高い音になる', (s) => s.map((p) => wrap(p - 1))),
    VH('upOdd', '奇番上げ', '1番目・3番目・5番目…だけ 1つ高く歌う。５は １になる', (s) => s.map((p, i) => (i % 2 ? p : wrap(p + 1)))),
  ] },
  { id: 'kijibato', name: 'きじばと', h: 1, cat: 'length', variants: [
    V('dropFirst', '頭とり', '最初の音を 忘れる', (s) => s.slice(1)),
    V('dropLast', '尾とり', '最後の音を 忘れる', (s) => s.slice(0, -1)),
    VH('dropMax', '天わすれ', 'その歌で 一番高い音を 忘れる', (s) => s.filter((p) => p !== max(s))),
    VH('dropMid', '中わすれ', '真ん中の音を 忘れる。偶数なら 真ん中の右', (s) => s.filter((_, i) => i !== Math.floor(s.length / 2))),
  ] },
  // 2 みき
  { id: 'mejiro', name: 'めじろ', h: 2, cat: 'length', variants: [
    V('dedupe', 'まとめ', '同じ音が続くと 1つに まとめる', (s) => s.filter((p, i) => p !== s[i - 1])),
    V('uniq', '一度きり', '一度歌った音は もう歌わない', uniqAll),
    VH('uniqLast', '最後だけ', '同じ音は 最後に出た時だけ 歌う', (s) => s.filter((p, i) => s.lastIndexOf(p) === i)),
    VH('sameCut', '続き消し', '同じ音が 続いた所を 歌わない', (s) => s.filter((p, i) => p !== s[i - 1] && p !== s[i + 1])),
  ] },
  { id: 'kawasemi', name: 'かわせみ', h: 2, cat: 'order', variants: [
    V('asc', '低→高', '低い音から順に 並べて歌う', (s) => [...s].sort((a, b) => a - b)),
    V('desc', '高→低', '高い音から順に 並べて歌う', (s) => [...s].sort((a, b) => b - a)),
    VH('hiFirst', '高組が先', '３より高い音を 先に歌い、残りを 後に歌う', (s) => [...s.filter((p) => p > 3), ...s.filter((p) => p <= 3)]),
    VH('oddFirst', '奇番が先', '1番目・3番目・5番目…を 先に歌い、残りを 後に歌う', (s) => [...s.filter((_, i) => i % 2 === 0), ...s.filter((_, i) => i % 2)]),
  ] },
  { id: 'mozu', name: 'もず', h: 2, cat: 'swap', variants: [
    V('no3', '３ぬき', '３の音だけ 歌わない', (s) => s.filter((p) => p !== 3), 'length'),
    V('no2', '２ぬき', '２の音だけ 歌わない', (s) => s.filter((p) => p !== 2), 'length'),
    V('r42', '４を２', '４の音を ２に すりかえる', (s) => s.map((p) => (p === 4 ? 2 : p))),
    VH('r3prev', '３は前', '３の音を 1つ前に聞いた音に すりかえる', (s) => s.map((p, i) => (p === 3 && i ? s[i - 1] : p))),
  ] },
  { id: 'tsubame', name: 'つばめ', h: 2, cat: 'pitch', variants: [
    V('inv', '上下', '高い音と低い音を 入れかえる。１は５、２は４', (s) => s.map((p) => 6 - p)),
    V('invIn', '中で上下', 'その歌の一番高い音と 低い音の間で 高い低いを ひっくり返す', (s) => (s.length ? s.map((p) => max(s) + min(s) - p) : [])),
    VH('invEven', '偶番上下', '2番目・4番目・6番目…だけ 高い低いを 入れかえる', (s) => s.map((p, i) => (i % 2 ? 6 - p : p))),
    VH('invFirst', '頭で上下', '最初の音を境に 高い低いを ひっくり返す。はみ出すと 端の音', (s) => s.map((p) => clamp(2 * s[0] - p))),
  ] },
  { id: 'sekirei', name: 'せきれい', h: 2, cat: 'order', variants: [
    V('pairs', '２つ替え', '2つずつ となりと 入れかえる', pairs),
    V('ends', '端替え', '最初の音と 最後の音を 入れかえる', ends),
    VH('threes', '３つ逆', '3つずつ 区切って 逆さに 歌う', (s) => { const o = []; for (let i = 0; i < s.length; i += 3) o.push(...rev(s.slice(i, i + 3))); return o; }),
    VH('revInner', '中だけ逆', '最初と最後は そのまま、間だけ 逆さに 歌う', (s) => (s.length > 2 ? [s[0], ...rev(s.slice(1, -1)), s.at(-1)] : [...s])),
  ] },
  // 3 えだ
  { id: 'kitsutsuki', name: 'きつつき', h: 3, cat: 'length', variants: [
    V('hi2', '高い×2', '高い音（４と５）を 2回 歌う', (s) => flat(s.map((p) => (p >= 4 ? [p, p] : [p])))),
    V('lo2', '低い×2', '低い音（１と２）を 2回 歌う', (s) => flat(s.map((p) => (p <= 2 ? [p, p] : [p])))),
    V('top3', '天×3', 'その歌で 一番高い音を 3回 歌う', (s) => flat(s.map((p) => (p === max(s) ? [p, p, p] : [p])))),
    VH('afterLow', '低次×2', '低い音（１と２）の 次の音を 2回 歌う', (s) => flat(s.map((p, i) => (i && s[i - 1] <= 2 ? [p, p] : [p])))),
  ] },
  { id: 'onaga', name: 'おなが', h: 3, cat: 'order', variants: [
    V('rotL', '頭を尾', '最初の音を 最後に まわす', (s) => [...s.slice(1), ...s.slice(0, 1)]),
    V('rotR', '尾を頭', '最後の音を 最初に まわす', (s) => [...s.slice(-1), ...s.slice(0, -1)]),
    VH('rotMax', '天を頭', '一番高い音が 最初にくるまで まわす', (s) => { const i = s.indexOf(max(s)); return s.length ? [...s.slice(i), ...s.slice(0, i)] : []; }),
    V('rot2', '２音回し', '最初の2音を 最後に まわす', (s) => [...s.slice(2), ...s.slice(0, 2)]),
  ] },
  { id: 'hiyodori', name: 'ひよどり', h: 3, cat: 'next', variants: [
    V('climb2', '上り×2', '前より高くなった音を 2回 歌う', (s) => flat(s.map((p, i) => (i && p > s[i - 1] ? [p, p] : [p])))),
    V('fall2', '下り×2', '前より低くなった音を 2回 歌う', (s) => flat(s.map((p, i) => (i && p < s[i - 1] ? [p, p] : [p])))),
    V('fallCut', '下り消', '前より低くなった音を 歌わない', (s) => s.filter((p, i) => !(i && p < s[i - 1]))),
    VH('leap2', 'とび×2', '2つ以上 とんだ先の音を 2回 歌う', (s) => flat(s.map((p, i) => (i && Math.abs(p - s[i - 1]) >= 2 ? [p, p] : [p])))),
  ] },
  { id: 'yamasemi', name: 'やませみ', h: 3, cat: 'next', variants: [
    V('fill', '間うめ', '音がとぶと 間の音を うめる', (s) => fill(s)),
    V('fillUp', '上り間', '上へとぶ時だけ 間の音を うめる', (s) => fill(s, (p, q) => q > p)),
    VH('fillOne', '間に１つ', '音がとぶと 次の音へ 1つ近い音を はさむ', (s) => flat(s.map((p, i) => (i + 1 < s.length && Math.abs(s[i + 1] - p) >= 2 ? [p, p + Math.sign(s[i + 1] - p)] : [p])))),
    V('fillDown', '下り間', '下へとぶ時だけ 間の音を うめる', (s) => fill(s, (p, q) => q < p)),
  ] },
  { id: 'hojiro', name: 'ほおじろ', h: 3, cat: 'length', variants: [
    V('odd', '１つ飛び', '1番目・3番目・5番目…と 1つおきに 歌う', (s) => s.filter((_, i) => i % 2 === 0)),
    V('even2', '偶番×2', '2番目・4番目・6番目…の音を 2回 歌う', (s) => flat(s.map((p, i) => (i % 2 ? [p, p] : [p])))),
    VH('rest3', '３番休み', '3番目・6番目…の音を 歌わない', (s) => s.filter((_, i) => i % 3 !== 2)),
    V('evenOnly', '偶番だけ', '2番目・4番目・6番目…だけ 歌う', (s) => s.filter((_, i) => i % 2)),
  ] },
  // 4 こずえ
  { id: 'hototogisu', name: 'ほととぎす', h: 4, cat: 'cond', variants: [
    V('revIfDown', '下りで逆', '終わりが始まりより低い歌だけ 逆さに 歌う', (s) => (s.length && s.at(-1) < s[0] ? rev(s) : [...s])),
    V('revIf5', '５なら逆', '５の音がある歌だけ 逆さに 歌う', (s) => (s.includes(5) ? rev(s) : [...s])),
    V('revIfEven', '偶数で逆', '音の数が 偶数の歌だけ 逆さに 歌う', (s) => (s.length % 2 ? [...s] : rev(s))),
    VH('updown', '上逆下返', '終わりが始まりより 高い歌は 逆さに、低い歌は 高い低いを 入れかえて 歌う', (s) => (s.length && s.at(-1) > s[0] ? rev(s) : s.length && s.at(-1) < s[0] ? s.map((p) => 6 - p) : [...s])),
  ] },
  { id: 'kasasagi', name: 'かささぎ', h: 4, cat: 'length', variants: [
    V('repeated', 'なかま', '2回以上 出てくる音だけ 歌う', (s) => s.filter((p) => count(s, p) >= 2)),
    V('single', 'ひとり', '1回しか出てこない音だけ 歌う', (s) => s.filter((p) => count(s, p) === 1)),
    VH('notMost', '人気消し', '一番多く出てくる音を 歌わない。同じ数なら どれも歌わない', (s) => { const m = Math.max(0, ...s.map((p) => count(s, p))); return s.filter((p) => count(s, p) < m); }),
    VH('onlyMost', '人気だけ', '一番多く出てくる音だけ 歌う。同じ数なら どれも歌う', (s) => { const m = Math.max(0, ...s.map((p) => count(s, p))); return s.filter((p) => count(s, p) === m); }),
  ] },
  { id: 'karasu', name: 'からす', h: 4, cat: 'next', variants: [
    V('runMax', '高止まり', 'それまでで 一番高い音より 低くならない', (s) => { let m = 0; return s.map((p) => (m = Math.max(m, p))); }),
    V('runMin', '低止まり', 'それまでで 一番低い音より 高くならない', (s) => { let m = 9; return s.map((p) => (m = Math.min(m, p))); }),
    VH('lift', '高へ合せ', '1つ前に聞いた音より低い音は、その前の音の高さで 歌う', (s) => s.map((p, i) => (i ? Math.max(p, s[i - 1]) : p))),
    VH('sink', '低へ合せ', '1つ前に聞いた音より高い音は、その前の音の高さで 歌う', (s) => s.map((p, i) => (i ? Math.min(p, s[i - 1]) : p))),
  ] },
  { id: 'hayabusa', name: 'はやぶさ', h: 4, cat: 'cond', variants: [
    V('after3Rev', '３の後逆', '３の音を歌うと そこから先が 逆さになる', (s) => after(s, 3, rev)),
    V('after4Down', '４の後下', '４の音を歌うと そこから先が 1つ低くなる。１は そのまま', (s) => after(s, 4, (t) => t.map((p) => clamp(p - 1)))),
    V('after2Up', '２の後上', '２の音を歌うと そこから先が 1つ高くなる。５は そのまま', (s) => after(s, 2, (t) => t.map((p) => clamp(p + 1)))),
    VH('toggle3', '３で裏表', '３の音が出るたび 高い低いの 入れかえが 始まったり 終わったりする', (s) => { let on = false; return s.map((p) => { const q = on ? 6 - p : p; if (p === 3) on = !on; return q; }); }),
  ] },
  { id: 'yotaka', name: 'よたか', h: 4, cat: 'memory', loner: true, variants: [
    V('prevLast', '前の尾', '1つ前に聞いた歌の 最後の音を 頭につける', (s, prev) => (prev?.length ? [prev.at(-1), ...s] : [...s])),
    V('prevWhole', '１つ遅れ', '1つ前に聞いた歌を 歌う', (s, prev) => [...(prev ?? [])]),
    V('prevCut', '前の数', '1つ前に聞いた歌の 音の数だけ 歌う', (s, prev) => (prev ? s.slice(0, prev.length) : [...s])),
    VH('prevFloor', '前頭以上', '1つ前に聞いた歌の 最初の音より 低い音を 歌わない', (s, prev) => (prev?.length ? s.filter((p) => p >= prev[0]) : [...s])),
  ] },
  { id: 'uzura', name: 'うずら', h: 4, cat: 'length', variants: [
    V('firstCount', '頭の数', '最初の音の高さと 同じ数だけ 続きを歌う', (s) => s.slice(1, 1 + (s[0] ?? 0))),
    V('firstTimes', '頭の回', '最初の音は歌わず、その高さと 同じ回数 次の音を歌い、残りも歌う', (s) => (s.length < 2 ? [] : [...Array(s[0]).fill(s[1]), ...s.slice(2)])),
    VH('lastCount', '尾の数', '最後の音の高さと 同じ数だけ 頭から歌う', (s) => (s.length ? s.slice(0, s.at(-1)) : [])),
    VH('lenTimes', '数だけ尾', '最後の音を 歌の音の数と 同じ回数 歌って 終わる', (s) => (s.length ? [...s.slice(0, -1), ...Array(s.length).fill(s.at(-1))] : [])),
  ] },
  // 5 てっぺん
  { id: 'kakko', name: 'かっこう', h: 5, cat: 'swap', variants: [
    V('egglow', '低い卵', '一番低い音を ５・３ に すりかえる', (s) => flat(s.map((p) => (p === min(s) ? [5, 3] : [p])))),
    V('egghigh', '高い卵', '一番高い音を ５・３ に すりかえる', (s) => flat(s.map((p) => (p === max(s) ? [5, 3] : [p])))),
    VH('eggmid', '中の卵', '真ん中の音を ５・３ に すりかえる。偶数なら 真ん中の右', (s) => { const m = Math.floor(s.length / 2); return flat(s.map((p, i) => (i === m ? [5, 3] : [p]))); }),
    VH('eggsame', '続き卵', '1つ前と同じ音を ５・３ に すりかえる', (s) => flat(s.map((p, i) => (i && p === s[i - 1] ? [5, 3] : [p])))),
  ] },
  { id: 'tsuru', name: 'つる', h: 5, cat: 'order', variants: [
    V('halves', '前後替え', '前半分と 後ろ半分を 入れかえる。真ん中は そのまま', halves),
    V('fold', '前半逆', '前半分だけ 逆さに 歌う。真ん中は そのまま', (s) => { const h = Math.floor(s.length / 2); return [...rev(s.slice(0, h)), ...s.slice(h)]; }),
    VH('weave', '交ぜ', '前半分と 後ろ半分を 1音ずつ 交ぜて 歌う', (s) => { const h = Math.ceil(s.length / 2); return flat(Array.from({ length: h }, (_, i) => (h + i < s.length ? [s[i], s[h + i]] : [s[i]]))); }),
    V('foldBack', '後半逆', '後ろ半分だけ 逆さに 歌う。真ん中は そのまま', (s) => { const h = Math.ceil(s.length / 2); return [...s.slice(0, h), ...rev(s.slice(h))]; }),
  ] },
  { id: 'hachidori', name: 'はちどり', h: 5, cat: 'next', variants: [
    V('toNext', '次へ寄る', 'どの音も 次の音へ 1つ近づく', (s) => s.map((p, i) => (i + 1 < s.length ? p + Math.sign(s[i + 1] - p) : p))),
    V('toPrev', '前へ寄る', 'どの音も 前の音へ 1つ近づく', (s) => s.map((p, i) => (i ? p + Math.sign(s[i - 1] - p) : p))),
    VH('toEnd', '尾へ寄る', 'どの音も 最後の音へ 1つ近づく', (s) => s.map((p) => p + Math.sign(s.at(-1) - p))),
    VH('fromPrev', '前を避け', 'どの音も 前の音から 1つ遠ざかる。はみ出すと 端の音', (s) => s.map((p, i) => (i ? clamp(p + Math.sign(p - s[i - 1])) : p))),
  ] },
  { id: 'kujaku', name: 'くじゃく', h: 5, cat: 'length', variants: [
    V('byPitch', '高さの数', 'どの音も 高さと同じ数だけ 歌う。３なら3回', (s) => grow(s, (p) => p)),
    V('byRank', '順の数', '1番目は1回、2番目は2回…と だんだん多く歌う', (s) => grow(s, (p, i) => i + 1)),
    VH('byStep', '差の数', '前の音との 差の数だけ 歌う。最初の音は 1回', (s) => grow(s, (p, i) => (i ? Math.abs(p - s[i - 1]) : 1))),
    VH('byLeft', '減る数', '最後の音は1回、その前は2回…と 前の音ほど 多く歌う', (s) => grow(s, (_, i) => s.length - i)),
  ] },
  { id: 'kotodori', name: 'ことどり', h: 5, cat: 'mimic', mimic: true, variants: [
    V('again', 'もう一度', '前の鳥の癖を もう一度 くりかえす', null),
    V('both', '前も今も', '前の鳥が聞いた歌と 歌った歌を 続けて歌う', null),
    VH('flip', '今も前も', '前の鳥が歌った歌と 聞いた歌を 続けて歌う', null),
    VH('againRev', '逆に一度', '前の鳥が歌った歌を 逆さにして、前の鳥の癖を もう一度 かける', null),
  ] },
];
export const FAM = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));
export const variantOf = (id, key) => FAM[id].variants.find((v) => v.key === key);
// ヒントの文。種類の文では言い足りない癖だけ、別に書く
const HINTS = { 'karasu:runMax': '前の音ぜんぶと くらべて 高さが変わる', 'karasu:runMin': '前の音ぜんぶと くらべて 高さが変わる', 'hachidori:toEnd': '決まった場所の音に 引かれて 高さが変わる', 'suzume:mirrorEcho': '音の順番が変わる。数も増える' };
export const hintOf = (id, key) => HINTS[`${id}:${key}`] ?? CATS[catOf(id, key)].text;
export const catOf = (id, key) => variantOf(id, key).cat ?? FAM[id].cat;

// ことどり：heard＝前の鳥が聞いた歌、song＝前の鳥が歌った歌、f＝前の鳥の癖
export function mimicRun(key, heard, song, f) {
  if (!f) return [...song];
  return key === 'again' ? f(song) : key === 'flip' ? [...song, ...heard] : key === 'againRev' ? f(rev(song)) : [...heard, ...song];
}

// 確かめで「まだ見分けていない別の考え」に使う、鳥にいない癖（人が思いつきそうな外れ）
export const DECOYS = [
  ['revIfUp', (s) => (s.length && s.at(-1) > s[0] ? rev(s) : [...s])],
  ['revIf1', (s) => (s.includes(1) ? rev(s) : [...s])],
  ['revIfOdd', (s) => (s.length % 2 ? rev(s) : [...s])],
  ['revIfLong', (s) => (s.length >= 4 ? rev(s) : [...s])],
  ['same', (s) => [...s]],
  ['echo', (s) => [...s, ...s]],
  ['dupAll', (s) => flat(s.map((p) => [p, p]))],
  ['dupBoth', (s) => (s.length ? [s[0], ...s, s.at(-1)] : [])],
  ['tripleLast', (s) => (s.length ? [...s, s.at(-1), s.at(-1)] : [])],
  ['tripleFirst', (s) => (s.length ? [s[0], s[0], ...s] : [])],
  ['dupMin', (s) => flat(s.map((p) => (p === min(s) ? [p, p] : [p])))],
  ['dup5', (s) => flat(s.map((p) => (p === 5 ? [p, p] : [p])))],
  ['dup4', (s) => flat(s.map((p) => (p === 4 ? [p, p] : [p])))],
  ['dup1', (s) => flat(s.map((p) => (p === 1 ? [p, p] : [p])))],
  ['dup3', (s) => flat(s.map((p) => (p === 3 ? [p, p] : [p])))],
  ['dup2nd', (s) => flat(s.map((p, i) => (i === 1 ? [p, p] : [p])))],
  ['dupOdd', (s) => flat(s.map((p, i) => (i % 2 ? [p] : [p, p])))],
  ['downClamp', (s) => s.map((p) => clamp(p - 1))],
  ['up2', (s) => s.map((p) => clamp(p + 2))],
  ['upNot5', (s) => s.filter((p) => p < 5).map((p) => p + 1)],
  ['lastUp', (s) => s.map((p, i) => (i === s.length - 1 ? clamp(p + 1) : p))],
  ['firstUp', (s) => s.map((p, i) => (i ? p : clamp(p + 1)))],
  ['cap4', (s) => s.map((p) => Math.min(p, 4))],
  ['cap3', (s) => s.map((p) => Math.min(p, 3))],
  ['floor2', (s) => s.map((p) => Math.max(p, 2))],
  ['r53', (s) => s.map((p) => (p === 5 ? 3 : p))],
  ['swap24', (s) => s.map((p) => (p === 2 ? 4 : p === 4 ? 2 : p))],
  ['no1', (s) => s.filter((p) => p !== 1)],
  ['no4', (s) => s.filter((p) => p !== 4)],
  ['no5', (s) => s.filter((p) => p !== 5)],
  ['r24', (s) => s.map((p) => (p === 2 ? 4 : p))],
  ['r3to2', (s) => s.map((p) => (p === 3 ? 2 : p))],
  ['noMin', (s) => s.filter((p) => p !== min(s))],
  ['cut3', (s) => s.slice(0, 3)],
  ['cut4', (s) => s.slice(0, 4)],
  ['drop2nd', (s) => s.filter((_, i) => i !== 1)],
  ['ascUniq', (s) => uniqAll(s).sort((a, b) => a - b)],
  ['descUniq', (s) => uniqAll(s).sort((a, b) => b - a)],
  ['swapFirst2', (s) => (s.length > 1 ? [s[1], s[0], ...s.slice(2)] : [...s])],
  ['swapLast2', (s) => (s.length > 1 ? [...s.slice(0, -2), s.at(-1), s.at(-2)] : [...s])],
  ['maxFirst', (s) => { const i = s.indexOf(max(s)); return s.length ? [s[i], ...s.filter((_, j) => j !== i)] : []; }],
  ['minFirst', (s) => { const i = s.indexOf(min(s)); return s.length ? [s[i], ...s.filter((_, j) => j !== i)] : []; }],
  ['fill2', (s) => fill(s, (p, q) => Math.abs(p - q) >= 3)],
  ['climbCut', (s) => s.filter((p, i) => !(i && p > s[i - 1]))],
  ['after3Up', (s) => after(s, 3, (t) => t.map((p) => clamp(p + 1)))],
  ['after3Down', (s) => after(s, 3, (t) => t.map((p) => clamp(p - 1)))],
  ['after5Rev', (s) => after(s, 5, rev)],
  ['after4Rev', (s) => after(s, 4, rev)],
  ['after4Cut', (s) => after(s, 4, () => [])],
  ['halvesRevAll', (s) => { const h = Math.ceil(s.length / 2); return [...rev(s.slice(0, h)), ...rev(s.slice(h))]; }],
  ['halfOnly', (s) => s.slice(0, Math.ceil(s.length / 2))],
  ['lag', (s) => s.map((p, i) => (i ? s[i - 1] : p))],
  ['eggFirst', (s) => (s.length ? [5, 3, ...s.slice(1)] : [])],
  ['eggLast', (s) => (s.length ? [...s.slice(0, -1), 5, 3] : [])],
  ['egg1', (s) => flat(s.map((p) => (p === 1 ? [5, 3] : [p])))],
  ['byRev', (s) => flat(s.map((p) => Array(6 - p).fill(p)))],
].map(([key, run]) => ({ key, run }));
