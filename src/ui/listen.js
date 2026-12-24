// 近づいて聞く所：鳥・ふくろう・霧の群れ。左に相手と笛、右の木肌に、これまでの返事の紙。
import * as G from '../core/game.js';
import { FAM, CATS } from '../core/birds.js';
import { earWords } from '../core/ear.js';
import { tasteOf } from '../core/owls.js';
import { app, set } from './app.js';
import { birdSvg, owlSvg, fogSvg, staff, berrySvg } from './art.js';
import { Composer, icon } from './compose.js';
import { timeline, busy } from './anim.js';
import { noteSound, play } from './audio.js';
import { chainHtml, paletteHtml } from './chain.js';
import { say as petals } from './fx.js';

export const OWL_NAMES = ['このはずく', 'みみずく', 'おおこのはずく', 'しろふくろう', 'しまふくろう'];
export const nameOf = (kind, id) => (kind === 'bird' ? FAM[id].name : kind === 'owl' ? OWL_NAMES[id] : '霧の群れ');
const narrow = () => innerWidth < 760;
const S = () => (narrow() ? { cell: 17, r: 7.6, step: 5.6 } : { cell: 24, r: 10, step: 7 });
export const strip = (song, cols = song.length, o = {}) => { const z = S(); const cell = song.length > 13 ? Math.max(9, (narrow() ? 200 : 316) / song.length) : z.cell; const r = Math.min(z.r, cell * 0.46); return song.length ? staff(song, { ...z, cell, r, cols: Math.max(cols, song.length), num: r > 7, ...o }) : '<em class="hush">しーん</em>'; };

export const view = { kind: null, id: null, comp: null, mode: 'try', msg: '', last: null, by: null, sort: [], ids: [], card: false };
let $ = null;
const P = () => G.probeOf(app.s, view.kind, view.id);

const alive = () => !!$?.querySelector('.listen'); // 動きの途中で木へもどったら、続きは描かない
const tryComp = (notes = []) => new Composer({ max: G.MAX_SONG, notes, ear: G.earOf(app.s, view.kind, view.id), onChange: () => buttons() });
const examComp = () => new Composer({ max: 12, onChange: () => buttons() });
export function openListen(kind, id, el) {
  const s = app.s; $ = el;
  Object.assign(view, { kind, id, mode: s.exam && s.exam.kind === kind && s.exam.id === id ? 'exam' : 'try', msg: '', last: null, by: view.kind === kind && view.id === id ? view.by : null, sort: [], ids: [], card: false, again: false });
  if (s.exam && view.mode !== 'exam') set(G.leaveExam(s));
  if (view.mode === 'exam' && kind === 'owl') view.sort = app.s.exam.qs.map(() => null);
  view.comp = view.mode === 'exam' ? examComp() : tryComp(P().log.at(-1)?.in ?? []);
  if (FAM[id]?.mimic && !view.by) view.by = G.leaders(s)[0] ?? G.chainers(s).find((x) => x !== id) ?? null;
  if (kind === 'fog') view.ids = G.treeOf(s).fogs[id].chain.map((b, i) => (i < G.fogShown(s, id) ? b : null)); // ヒントで見えた鳥は とまったまま
  render();
}
const isFog = () => view.kind === 'fog';
const art = () => (view.kind === 'bird' ? birdSvg(view.id) : view.kind === 'owl' ? owlSvg(view.id) : fogSvg({ birds: G.treeOf(app.s).fogs[view.id].chain.length }));

const fogAll = () => isFog() && G.fogShown(app.s, view.id) >= G.treeOf(app.s).fogs[view.id].chain.length; // 全部見せたら ヒントはおしまい
function firstWords() {
  const p = P(); const n = p.log.length;
  if (view.msg) return view.msg;
  if (p.known) return '';
  if (isFog() && !G.fogReady(app.s, view.id)) return 'まだ 会っていない鳥が 霧の中に いるみたい';
  if (n && p.hints && !isFog()) return `ヒント：${G.hintText(app.s, view.kind, view.id)}`; // 木の実を払った文は 消さない
  if (view.kind === 'owl') return n ? (n < 3 ? 'うなずく歌と 首をふる歌。何が違う？' : '') : '歌を聞いて うなずくか 首をふるだけ。どんな歌が好き？';
  if (isFog()) return n ? '' : '知っている鳥が 霧の中に 並んでいる。だれが どの順で？';
  if (FAM[view.id].mimic) return n ? '' : 'この鳥は 前の鳥の歌を 聞いている';
  if (!n && G.earOf(app.s, view.kind, view.id)) return earWords(G.earOf(app.s, view.kind, view.id));
  return n ? (n === 1 ? '見くらべて。音の順番？ 数？ 高さ？' : '') : '笛で 歌を作って 聞かせよう';
}
export function basket() {
  const p = P(); const n = G.BASKET[view.kind]; const left = p.known ? p.got : G.basketLeft(view.kind, p);
  return `<div class="basket" title="1曲歌うと 1つ食べる。残りは 見抜いた時に もらえる">${Array.from({ length: n }, (_, i) => berrySvg(i < left)).join('')}</div>`;
}
function logHtml() {
  const p = P(); const s = app.s;
  if (view.kind === 'owl') {
    const card = (e, i) => `<button class="strip" data-act="reuse:${i}" aria-label="この歌を笛へ">${strip(e.in, 6)}${e.exam ? `<i class="ex ${e.exam}">${icon(e.exam === 'o' ? 'ok' : 'no')}</i>` : ''}</button>`;
    const col = (v, t, k) => `<div class="pile ${k}"><h3>${t}</h3>${p.log.map((e, i) => [e, i]).filter(([e]) => e.out === v).reverse().map(([e, i]) => card(e, i)).join('')}</div>`;
    return `<div class="piles">${col(true, 'うなずいた', 'yes')}${col(false, '首をふった', 'no')}</div>`;
  }
  if (!p.log.length) return `<p class="blank">返ってきた歌が ここに 貼られていく</p>`;
  const vars = G.treeOf(s).vars;
  const mine = isFog() && view.ids.filter(Boolean).length === G.treeOf(s).fogs[view.id].chain.length ? view.ids : null;
  return p.log.map((e, i) => {
    const mid = e.by ? G.makeQ(s, 'bird', view.id, e.in, e.by).in : null;
    const fit = mine ? (G.fogSays(s, mine, e.in).join() === e.out.join() ? 'fit' : 'unfit') : '';
    return `<button class="strip ${fit}${i === p.log.length - 1 && view.last ? ' new' : ''}" data-act="reuse:${i}" data-i="${i}" aria-label="この歌を笛へ"><span class="in">${strip(e.in, mid ? e.in.length : 6)}</span>${mid ? `<span class="by">${birdSvg(e.by)}</span><span class="in">${strip(mid)}</span>` : ''}<span class="ar">${icon('arrow')}</span><span class="out">${strip(e.out)}</span>${fit ? `<i class="ex ${fit === 'fit' ? 'o' : 'x'}">${icon(fit === 'fit' ? 'ok' : 'no')}</i>` : e.exam ? `<i class="ex ${e.exam}">${icon(e.exam === 'o' ? 'ok' : 'no')}</i>` : ''}</button>`;
  }).reverse().join('');
}
// 見抜いた後の札：癖の文・見本・はじまりの歌の覚え
export function ruleCard(kind, id, s = app.s) {
  const p = G.probeOf(s, kind, id); const t = G.treeOf(s);
  let text; let demo = '';
  if (kind === 'owl') { const k = tasteOf(t.owls[id]); text = k.text; const y = p.log.find((e) => e.out); const n = p.log.find((e) => !e.out); demo = `${y ? `<span class="dm">${icon('ok')}${strip(y.in)}</span>` : ''}${n ? `<span class="dm">${icon('no')}${strip(n.in)}</span>` : ''}`; } else if (kind === 'fog') { text = t.fogs[id].chain.map((b) => FAM[b].name).join(' → '); demo = `<span class="dm row">${(p.ans ?? t.fogs[id].chain).map((b) => birdSvg(b)).join('')}</span>`; } else { const v = G.varOf(s, id); text = v.text; const e = p.log.filter((x) => !x.by && x.in.length > 2 && x.in.join() !== x.out.join() && x.out.length).at(-1); if (e) demo = `<span class="dm">${strip(e.in)}${icon('arrow')}${strip(e.out)}</span>`; }
  const m = G.memos(s).find((x) => x.type === kind && x.id === id);
  const memo = m ? `<div class="memo"><b>${icon('sun')}はじまりの歌の 覚え</b>${Array.isArray(m.heard) ? strip(m.heard) : `<span class="yn">${m.heard ? 'この歌には うなずいた' : 'この歌には 首をふった'}</span>`}</div>` : '';
  return `<div class="rule"><p>${text}</p>${demo}${memo}</div>`;
}

function workHtml() {
  const s = app.s; const p = P();
  if (view.mode === 'exam' && view.kind === 'owl') {
    return `<div class="exam owlx"><p class="ask">うなずく歌は どれ？　6つ全部 分けよう</p><div class="sorts">${s.exam.qs.map((q, i) => `<div class="sort ${view.sort[i] === null ? '' : view.sort[i] ? 'y' : 'n'}">${strip(q.in, 6)}<span><button data-act="sort:${i}:1" aria-label="うなずく">${icon('ok')}</button><button data-act="sort:${i}:0" aria-label="首をふる">${icon('no')}</button></span></div>`).join('')}</div><div class="btns"><button class="lf main" data-act="sortdone"><span>こう分ける</span></button><button class="lf sub" data-act="quit"><span>もう少し聞く</span></button></div></div>`;
  }
  if (view.mode === 'exam') {
    const q = s.exam.qs[s.exam.i]; const mid = q.by ? G.makeQ(s, 'bird', view.id, q.in, q.by).in : null;
    return `<div class="exam"><p class="ask"><span class="pips">${s.exam.qs.map((_, i) => `<i class="${i < s.exam.i ? 'on' : i === s.exam.i ? 'now' : ''}"></i>`).join('')}</span>この歌を聞くと どう歌い返す？</p><div class="q">${strip(q.in)}${mid ? `<span class="by">${birdSvg(q.by)}</span>${strip(mid)}` : ''}</div>${view.comp.html()}<div class="btns"><button class="lf main" data-act="answer"><span>こう歌う！</span></button><button class="lf sub" data-act="copyq"><span>歌を写す</span></button><button class="lf sub" data-act="quit"><span>もう少し聞く</span></button></div></div>`;
  }
  if (view.card || (p.known && !view.again)) return `${ruleCard(view.kind, view.id)}<div class="btns"><button class="lf main" data-act="back"><span>木へもどる</span></button><button class="lf sub" data-act="again"><span>また歌を聞かせる</span></button></div>`;
  if (isFog() && view.mode === 'row') return `${chainHtml({ k: G.treeOf(s).fogs[view.id].chain.length, ids: view.ids, small: true })}<div class="btns"><button class="lf main" data-act="fogguess"><span>この並びだ！</span></button><button class="lf sub" data-act="mode:try"><span>歌を聞かせる</span></button></div>${paletteHtml(view.ids)}`;
  const mimic = view.kind === 'bird' && FAM[view.id].mimic;
  return `${mimic ? `<div class="byline"><b>前にとまる鳥</b><button class="bybtn" data-act="by">${view.by ? birdSvg(view.by) + `<span>${FAM[view.by].name}<i class="tag">${G.varOf(s, view.by).tag}</i></span>` : ''}</button></div>` : ''}${view.comp.html()}<div class="btns"><button class="lf main" data-act="sing"><span>歌を聞かせる</span></button>${p.known ? '' : isFog() ? '<button class="lf hot" data-act="mode:row"><span>並びを当てる</span></button>' : '<button class="lf hot" data-act="exam"><span>見抜いた！</span></button>'}${p.known ? '<button class="lf sub" data-act="card"><span>癖を見る</span></button>' : `<button class="lf sub" data-act="hint" ${fogAll() ? 'disabled' : ''}><span>${icon('hint')}ヒント${fogAll() || G.hintFree(s, view.kind, view.id) || !G.basketLeft(view.kind, p) ? '' : `<i class="cost">${berrySvg(true)}−2</i>`}</span></button>${p.hints >= 2 ? '<button class="lf sub giveup" data-act="giveup"><span>答えを見る</span></button>' : ''}`}</div>`;
}
export function render() {
  if (!$ || !view.kind) return;
  const p = P(); const h = view.kind === 'bird' ? FAM[view.id].h : view.kind === 'owl' ? view.id + 1 : G.treeOf(app.s).fogs[view.id].h;
  const keep = $.querySelector('.log')?.scrollTop ?? 0;
  $.innerHTML = `<section class="listen k-${view.kind}" style="background-image:url(${app.close[h]})"><button class="lf back" data-act="back"><span>${icon('tree')}木へ</span></button>
    <div class="ls-left"><div class="stagebox"><div class="actor">${art()}</div><div class="who"><h2>${nameOf(view.kind, view.id)}${p.known && view.kind === 'bird' ? `<i class="tag">${G.varOf(app.s, view.id).tag}</i>` : ''}</h2>${basket()}<p class="say" ${firstWords() ? '' : 'data-empty'}>${firstWords()}</p></div></div><div class="work">${workHtml()}</div></div>
    <div class="ls-right"><div class="log">${logHtml()}</div></div></section>`;
  view.comp.mount($); buttons();
  const log = $.querySelector('.log'); if (log && !view.last) log.scrollTop = keep;
}
function buttons() {
  if (!$) return; const b = (a) => $.querySelector(`[data-act="${a}"]`); const p = P();
  const off = (el, v) => { if (el) el.toggleAttribute('disabled', v); };
  off(b('sing'), !view.comp.notes.length || busy()); off(b('exam'), p.log.length < (view.kind === 'owl' ? 3 : 1) || busy()); off(b('answer'), !view.comp.notes.length || busy());
  off(b('sortdone'), view.sort.some((x) => x === null)); off(b('fogguess'), view.ids.filter(Boolean).length < (isFog() ? G.treeOf(app.s).fogs[view.id].chain.length : 0));
}
const msg = (t) => { view.msg = t; const el = $.querySelector('.say'); if (el) { el.textContent = t; el.toggleAttribute('data-empty', !t); } };

// 相手が歌う動き：音ごとに口を開け、体をはずませる
const beat = () => (app.settings.fast ? 95 : 165);
function act(cls, ms = 110) { const a = $?.querySelector('.actor svg'); if (!a) return; a.classList.remove(cls); void a.getBoundingClientRect(); a.classList.add(cls); setTimeout(() => a.classList.remove(cls), ms); }
function singItems(song, voice, t0, step, sel, each) { return song.map((p, i) => ({ at: t0 + i * step, fn: (fast) => { if (!fast) { noteSound(p, voice, step / 1000 + 0.03); each?.(); } $?.querySelectorAll(sel)[i]?.classList.add('pop'); } })); }
const voiceOf = () => (view.kind === 'bird' ? view.id : view.kind === 'owl' ? 'flute' : 'fog');

export async function doSing() {
  if (busy() || !view.comp.notes.length) return;
  const song = [...view.comp.notes]; const r = G.sing(app.s, view.kind, view.id, song, view.by);
  if (r.out === null) return;
  set(r.s); view.msg = ''; view.last = 'new'; render();
  const b = beat(); const items = []; const el = $.querySelector('.strip.new'); el?.classList.add('wait');
  song.forEach((p, i) => items.push({ at: i * b, fn: (fast) => { if (!fast) noteSound(p, 'flute', b / 1000 + 0.04); $.querySelectorAll('.comp-staff .nt')[i]?.classList.add('pop'); } }));
  let t = song.length * b + 190;
  if (view.kind === 'owl') items.push({ at: t, fn: (fast) => { if (!fast) { play(r.out ? 'nod' : 'shake'); act(r.out ? 'nodding' : 'shaking', 700); } petals($.querySelector('.actor'), r.out ? 'ok' : 'no'); } });
  else {
    if (view.by) { const mid = G.makeQ(app.s, 'bird', view.id, song, view.by).in; mid.forEach((p, i) => items.push({ at: t + i * b, fn: (fast) => { if (!fast) noteSound(p, view.by, b / 1000 + 0.03); } })); t += mid.length * b + 160; }
    const st = r.out.length > 12 ? b * 0.55 : b;
    items.push({ at: t - 60, fn: () => el?.classList.remove('wait') });
    items.push(...singItems(r.out, voiceOf(), t, st, '.strip.new .out .nt', () => act('chirp', st * 0.8)));
    if (!r.out.length) items.push({ at: t, fn: () => act('shaking', 600) });
    t += r.out.length * st;
  }
  if (r.ate) items.push({ at: t + 80, fn: (fast) => { if (!fast) play('berry'); } });
  items.push({ at: t + 120, fn: () => {} });
  buttons(); await timeline(items); if (!alive()) return; view.last = null; el?.classList.remove('wait', 'new'); if ($?.isConnected) buttons();
}
export function doExam() {
  if (busy()) return; const s = G.beginExam(app.s, view.kind, view.id); if (!s.exam) return;
  set(s); play('page'); view.mode = 'exam'; view.msg = ''; view.sort = s.exam.qs.map(() => null); view.comp = examComp(); render();
}
export async function doAnswer() {
  if (busy() || !view.comp.notes.length) return;
  const q = app.s.exam.qs[app.s.exam.i]; const mine = [...view.comp.notes]; const r = G.answer(app.s, mine);
  set(r.s); const b = beat(); const items = singItems(r.truth, voiceOf(), 60, b, '.none', () => act('chirp', b * 0.8));
  if (r.ok) {
    items.push({ at: 90 + r.truth.length * b, fn: (fast) => { if (!fast) play('right'); petals($.querySelector('.actor'), 'ok'); } }); await timeline(items); if (!alive()) return;
    if (r.done) return learned();
    view.comp = examComp(); view.msg = 'その通り！'; render();
  } else {
    view.mode = 'try'; view.comp = tryComp(q.in); view.msg = ''; render();
    const w = $.querySelector('.work'); w.insertAdjacentHTML('afterbegin', `<div class="diff"><span><b>あなた</b>${strip(mine)}</span><span><b>${nameOf(view.kind, view.id)}</b>${strip(r.truth)}</span></div>`); msg('おしい。まだ 試していない所が あるみたい'); play('wrong'); act('shaking', 600); await timeline(items); if (alive()) view.comp.draw();
  }
}
export function sortSet(i, v) { view.sort[i] = view.sort[i] === v ? null : v; play('press'); const el = $.querySelectorAll('.sort')[i]; el.classList.toggle('y', view.sort[i] === true); el.classList.toggle('n', view.sort[i] === false); buttons(); }
export async function doSort() {
  if (busy() || view.sort.some((x) => x === null)) return;
  const r = G.answerOwl(app.s, view.sort); set(r.s);
  const items = r.right.map((ok, i) => ({ at: i * 170, fn: (fast) => { if (!fast) play(ok ? 'berry' : 'shake'); $.querySelectorAll('.sort')[i]?.classList.add(ok ? 'good' : 'bad'); } })); items.push({ at: 1250, fn: () => {} }); await timeline(items); if (!alive()) return;
  if (r.ok) return learned();
  view.mode = 'try'; view.msg = `${r.right.filter((x) => !x).length}つ ちがった。答えは 右に 足したよ`; play('wrong'); view.comp = tryComp(); render(); act('shaking', 600);
}
function learned() { view.mode = 'try'; view.card = true; view.msg = view.kind === 'owl' ? '通ってよし。上の枝へ どうぞ' : view.kind === 'fog' ? '霧が 晴れた' : '友だちになった！'; if (P().got) view.msg += `。木の実を ${P().got}こ もらった`; render(); play('friend'); act('joy', 1200); petals($.querySelector('.actor'), 'party'); }
let hintAt = -1e9;
export function doHint() {
  const now = performance.now(); if (busy() || now - hintAt < 900) return; hintAt = now; // 続けて押しても 2回分は払わない
  const r = G.hint(app.s, view.kind, view.id); if (r.type === 'none') return; set(r.s); play('page');
  if (r.type === 'cat') { view.msg = `ヒント：${r.text}`; render(); } else if (r.type === 'fog') { view.msg = `ヒント：${r.at + 1}羽目は ${FAM[r.bird].name}`; view.ids = view.ids.map((x, i) => (i === r.at ? r.bird : x === r.bird ? null : x)); render(); } else { view.msg = 'ヒント：この歌を 聞かせると よく分かる'; if (r.by) view.by = r.by; render(); view.comp.set(r.song); }
}
export function again() { view.again = true; view.card = false; view.comp = tryComp(P().log.at(-1)?.in ?? []); render(); }
export function setBy(id) { view.by = id; render(); }
export function giveUp() { set(G.giveUp(app.s, view.kind, view.id)); view.mode = 'try'; learned(); }
export function reuse(i) { if (busy() || view.mode !== 'try' || view.card) return; const e = P().log[i]; if (!e) return; if (P().known && !view.again) return; play('page'); if (e.by) view.by = e.by; view.comp.set(e.in); }
export async function guessFog() {
  if (busy()) return; const r = G.guessFog(app.s, view.id, view.ids); set(r.s);
  if (r.ok) return learned();
  view.msg = 'ちがうみたい。右の 新しい紙を 見て'; play('wrong'); render(); act('shaking', 600);
}
export function setMode(m) { view.mode = m; view.msg = ''; play('page'); render(); }
export function setIds(ids) { view.ids = ids; render(); }
export { CATS, buttons as refresh, msg };
