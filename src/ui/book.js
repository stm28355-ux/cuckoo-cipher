// 鳥の帖（画面ぜんぶ）：会った鳥・遊び方・記録と設定・ほかの木。横の紙の見出しで切り替える。
import * as G from '../core/game.js';
import { FAM, FAMILIES } from '../core/birds.js';
import { TASTES } from '../core/owls.js';
import { FOGS, HEIGHTS, BUDS } from '../core/layout.js';
import { app, treeCount, treeOpen, persist } from './app.js';
import { birdSvg, owlSvg, fogSvg, staff, budSvg, flowerSvg, berrySvg, sunSvg, noteG } from './art.js';
import { icon, Composer } from './compose.js';
import { ruleCard, nameOf } from './listen.js';
import { VERSION } from '../version.js';

let $ = null; export const bk = { tab: 'birds' };
const TABS = [['birds', '鳥'], ['how', '遊び方'], ['trees', '木と記録'], ['set', '設定']];
const z = { cell: 25, r: 10.5, step: 7.4 };
const st = (a) => staff(a, z); const ar = icon('arrow');
const time = (ms) => { const m = Math.floor(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}時間${String(m % 60).padStart(2, '0')}分` : `${m}分${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}秒`; };
export function openBook(tab, el) { $ = el; if (tab) bk.tab = tab; render(); }

// 遊び方：絵と、短い文（3行まで）
export const HOW = [
  { id: 'cycle', name: '歌を聞かせる', fig: () => `<div class="fg">${st([1, 3, 5])}${ar}<span class="fb">${birdSvg('suzume')}</span>${ar}${st([5, 3, 1])}</div>`, text: ['笛で 6音までの歌を作り 鳥に聞かせる', '鳥は 自分の癖をつけて 歌い返す'] },
  { id: 'compare', name: '見くらべる', fig: () => `<div class="fg two">${st([2, 4, 4])}${ar}${st([4, 4, 2])}</div><div class="fg two">${st([2, 4, 1])}${ar}${st([1, 4, 2])}</div>`, text: ['前の歌を 1音だけ変えて もう一度', '紙を押すと その歌が 笛にもどる', '音を押すと えらべる。もう一度押すと 外れる'] },
  { id: 'ear', name: '鳥の耳', fig: () => `<div class="fg earfig">${new Composer({ ear: { pipes: [1, 3, 5] } }).html().match(/<button class="pipe[\s\S]*?<\/button>/g).map((x) => x.replace('<button', '<span').replace('</button>', '</span>').replace(/data-pipe="\d"|disabled/g, '')).join('')}</div>`, text: ['鳥によって 聞いてくれる歌が 決まっている', '管に葉がつまる・3音まで・同じ管は1回まで', '友だちになると どんな歌でも聞く'] },
  { id: 'exam', name: '見抜いた！', fig: () => `<div class="fg"><span class="fb">${birdSvg('mejiro')}</span>${st([1, 2, 2, 5])}${ar}<b class="qm">？</b></div>`, text: ['知らない歌の返しを 全部当てると 友だちになる', 'まだ試していない所を 聞かれる'] },
  { id: 'berry', name: '木の実', fig: () => `<div class="fg">${[1, 1, 1, 0, 0].map((x) => `<span class="bb">${berrySvg(!!x)}</span>`).join('')}</div>`, text: ['1曲で1つ へる。はずすと2つ、ヒントも2つ', '残りが もらえる。なくなっても 歌は聞ける', '集めると こだま谷の 止まり木が ふえる'] },
  { id: 'bud', name: 'つぼみ', fig: () => `<div class="fg">${st([1, 2, 3])}<span class="fb">${birdSvg('suzume')}</span><span class="fb">${birdSvg('shijukara')}</span><span class="ff">${budSvg(0)}</span></div>`, text: ['友だちを並べ 左の歌を 右の歌にすると 咲く', '歌は 左から伝わる。順番で 答えが変わる', '木の実3つ。ヒントを使うと 1つ'] },
  { id: 'owl', name: '門番の ふくろう', fig: () => `<div class="fg"><span class="fb">${owlSvg(1)}</span><b class="yn y">${icon('ok')}</b><b class="yn n">${icon('no')}</b></div>`, text: ['うなずくか 首をふるだけ', 'どんな歌が好きか 見抜くと 上へ登れる'] },
  { id: 'fog', name: '霧の群れ', fig: () => `<div class="fg"><span class="fw">${fogSvg()}</span></div>`, text: ['知っている鳥が 霧の中に並んでいる', '最後の返事だけ聞いて だれが どの順か当てる'] },
  { id: 'echo', name: 'こだま谷', fig: () => `<div class="fg">${st([1, 2, 3, 3, 1])}${ar}<b class="calc">1 ＋ 2×2 ＋ 3×3 ＋ 3×4 ＋ 1</b></div>`, text: ['低くならずに続くほど 1音の重みが上がる', '大きく ひびくと かけらが 返ってくる', 'かけらは はじまりの歌の 1音。場所も分かる'] },
  { id: 'memo', name: '覚え', fig: () => `<div class="fg"><span class="fb">${birdSvg('kawasemi')}</span>${icon('sun')}${st([1, 2, 3, 3, 5])}</div>`, text: ['はじまりの歌を その鳥の癖で 歌った物', '太陽の印の 鳥・ふくろう・霧の群れが 覚えている'] },
  { id: 'first', name: 'はじまりの歌', fig: () => `<div class="fg"><span class="ff">${sunSvg()}</span><svg width="210" height="60" viewBox="0 0 210 60">${Array.from({ length: 8 }, (_, i) => (i % 3 ? `<circle cx="${14 + i * 26}" cy="30" r="4" fill="#b79a7a"/>` : noteG([3, 5, 2][i / 3], 14 + i * 26, 30, 11))).join('')}</svg></div>`, text: ['てっぺんで 8音の歌を 思い出すと 朝が来る', '覚えから 元の歌を たどる。いつ試してもよい'] },
];
const dexCount = () => FAMILIES.reduce((a, f) => a + f.variants.filter((v) => app.rec.dex[`${f.id}:${v.key}`]).length, 0);
function birdsTab() {
  const s = app.s; const dex = dexCount(); const all = FAMILIES.reduce((a, f) => a + f.variants.length, 0);
  const card = (kind, id, h) => { const p = G.probeOf(s, kind, id); const ok = G.reachable(s, kind, id); const art = kind === 'bird' ? birdSvg(id) : kind === 'owl' ? owlSvg(id) : fogSvg({ birds: FOGS[id].k }); return `<div class="card ${p.known ? 'known' : ok ? 'met' : 'dark'}"><div class="face">${art}</div><div><h3>${ok ? nameOf(kind, id) : '？'}${p.known && kind === 'bird' ? `<i class="tag">${G.varOf(s, id).tag}</i>` : ''}</h3>${p.known ? ruleCard(kind, id) : `<p class="dim">${ok ? (p.log.length ? `${p.log.length}曲 聞かせた` : 'まだ 聞かせていない') : HEIGHTS[h]}</p>`}${kind === 'bird' ? `<p class="dots" title="ほかの木も合わせて 見抜いた癖">${FAM[id].variants.map((v) => `<i class="${app.rec.dex[`${id}:${v.key}`] ? 'on' : ''}"></i>`).join('')}</p>` : ''}</div></div>`; };
  return `<p class="lead">見抜いた癖 <b>${dex}</b> / ${all}　<small>同じ鳥でも 木ごとに 癖が違う</small></p>${[1, 2, 3, 4, 5].map((h) => `<h3 class="hh">${HEIGHTS[h]}</h3><div class="cards">${FAMILIES.filter((f) => f.h === h).map((f) => card('bird', f.id, h)).join('')}${card('owl', h - 1, h)}${FOGS.map((f, i) => (f.h === h ? card('fog', i, h) : '')).join('')}</div>`).join('')}`;
}
const howTab = () => `<div class="hows">${HOW.map((x) => `<div class="how" id="how-${x.id}">${x.fig()}<h3>${x.name}</h3>${x.text.map((t) => `<p>${t}</p>`).join('')}</div>`).join('')}</div>`;
function treesTab() {
  const r = app.rec; const s = app.s;
  const fr = G.friends(s);
  return `<div class="grove">${Array.from({ length: treeCount }, (_, i) => { const n = i + 1; const g = app.book.games[n]; const open = treeOpen(n); return `<button class="gt ${n === s.tree ? 'now' : ''}" data-act="totree:${n}" ${open ? '' : 'disabled'}><span class="ta">${g?.dawn ? sunSvg() : open ? flowerSvg(n) : budSvg(n)}</span><b>木 ${n}</b><small>${r.trees[n] ? `朝が来た・${r.trees[n].songs}曲` : open ? (g ? `友だち ${G.friends(g).length} / ${FAMILIES.length}` : 'これから') : `木 ${n - 1} に 朝が来ると 行ける`}</small>${n >= 2 ? '<small>深い癖の鳥がいる</small>' : ''}</button>`; }).join('')}</div>
  <h3 class="hh">記録</h3><dl class="recs"><div><dt>聞かせた歌</dt><dd>${(r.counts.songs ?? 0).toLocaleString('en-US')}</dd></div><div><dt>見抜いた癖</dt><dd>${dexCount()}</dd></div><div><dt>咲いた花</dt><dd>${Object.values(app.book.games).reduce((a, g) => a + g.buds.filter((b) => b.open).length, 0)}</dd></div><div><dt>一番のひびき</dt><dd>${(r.max.echo ?? 0).toLocaleString('en-US')}</dd></div><div><dt>一番多い木の実</dt><dd>${r.max.berries ?? 0}</dd></div><div><dt>遊んだ時間</dt><dd>${time(r.playMs)}</dd></div></dl>
  <h3 class="hh">木 ${s.tree} の 友だち</h3>${fr.length ? `<div class="group">${fr.map((id) => `<span>${birdSvg(id)}</span>`).join('')}</div>` : '<p class="dim">見抜いた鳥が ここに 並ぶ</p>'}`;
}
function setTab() {
  const o = app.settings;
  return `<div class="sets"><label><span>音の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${o.volume}" data-set="volume"></label><label><span>音を消す</span><input type="checkbox" ${o.mute ? 'checked' : ''} data-set="mute"></label><label><span>歌を 速く進める</span><input type="checkbox" ${o.fast ? 'checked' : ''} data-set="fast"></label><div><span>操作の記録</span><button class="lf sub" data-act="playlog"><span>書き出す</span></button></div><div><span>木 ${app.s.tree} を 初めから</span><button class="lf sub" data-act="reset"><span>消して始める</span></button></div><p class="dim">キー：1〜5 音・Backspace 消す・Enter 歌う・← → えらぶ・Esc もどる　／　版 ${VERSION}</p></div>`;
}
export function render() {
  $.innerHTML = `<section class="bookv" style="background-image:url(${app.close[3]})"><button class="lf back" data-act="back"><span>${icon('tree')}木へ</span></button><nav class="tabs">${TABS.map(([k, n]) => `<button data-act="tab:${k}" class="${bk.tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="page">${{ birds: birdsTab, how: howTab, trees: treesTab, set: setTab }[bk.tab]()}</div></section>`;
}
export { persist, TASTES, BUDS };
