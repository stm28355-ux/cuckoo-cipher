// てっぺんの巣：はじまりの歌（8音）を、鳥たちの覚えから逆にたどる。
import * as G from '../core/game.js';
import { FAM } from '../core/birds.js';
import { tasteOf } from '../core/owls.js';
import { FIRST_LEN, FOGS } from '../core/layout.js';
import { app, set, persist } from './app.js';
import { birdSvg, owlSvg, fogSvg, sunSvg } from './art.js';
import { Composer, icon } from './compose.js';
import { timeline, busy } from './anim.js';
import { noteSound, play } from './audio.js';
import { strip, nameOf } from './listen.js';
import { say as petals } from './fx.js';
import { num } from './chain.js';

export const fv = { comp: null, msg: '', fits: null };
let $ = null;
const who = (m) => (m.type === 'bird' ? birdSvg(m.id) : m.type === 'owl' ? owlSvg(m.id) : fogSvg({ birds: FOGS[m.id].k }));
const tag = (m) => (m.type === 'bird' ? G.varOf(app.s, m.id).tag : m.type === 'owl' ? tasteOf(G.treeOf(app.s).owls[m.id]).tag : G.treeOf(app.s).fogs[m.id].chain.map((b) => G.varOf(app.s, b).tag).join('→<wbr>'));

// 歌の形が残る覚え（鳥・霧）を上に、うなずくだけのふくろうを下に
const order = (s) => { const w = { fog: 0, bird: 0, owl: 1 }; return [...G.memos(s)].sort((a, b) => w[a.type] - w[b.type]); };
export function openFirst(el) {
  $ = el; const fixed = Object.fromEntries(G.shards(app.s).map((x) => [x.at, x.note])); fv.msg = '';
  fv.comp = new Composer({ max: FIRST_LEN, notes: app.s.dawn ? G.treeOf(app.s).first : app.s.first, fixed, holes: true, onChange: () => { app.s.first = [...fv.comp.notes]; persist(); live(); } });
  render();
}
// あてはまる歌の数。数えるのに少しかかるので、描いた後に
function countFits() {
  const c = $.querySelector('[data-fits]'); if (c) setTimeout(() => { fv.fits = G.fits(app.s); if (c.isConnected) c.textContent = num(fv.fits); }, 60);
}
export function render() {
  const s = app.s; const ms = order(s); const total = G.treeOf(s).memo.length;
  $.innerHTML = `<section class="firstv${s.dawn ? ' dawn' : ''}" style="background-image:url(${app.close[5]})"><button class="lf back" data-act="back"><span>${icon('tree')}木へ</span></button>
    <div class="ls-left"><div class="nest">${sunSvg()}<h2>はじまりの歌</h2></div>${s.dawn ? '' : `<p class="fits"><b data-fits>…</b>通りの歌が あてはまる<span class="shn">こだまの かけら${[0, 1, 2].map((i) => `<i class="${i < s.echo.got ? 'on' : ''}"></i>`).join('')}</span></p>`}<p class="say wide" ${fv.msg || !ms.length ? '' : 'data-empty'}>${fv.msg || (ms.length ? '' : '8つの音の歌。だれかが 癖のついた形で 覚えているらしい')}</p>${fv.comp.html()}<div class="btns">${s.dawn ? '<button class="lf main" data-act="listenfirst"><span>もう一度 聞く</span></button><button class="lf sub" data-act="trees"><span>ほかの木へ</span></button>' : '<button class="lf main" data-act="trysong"><span>この歌を 歌う</span></button>'}</div></div>
    <div class="ls-right"><div class="log memos"><h3>みんなの 覚え<i>${ms.length} / ${total}</i></h3><p class="hint">濃い方が 覚え。薄い方は 作った歌を 同じ癖で 歌った形</p>${ms.map((m, i) => `<div class="mem m-${m.type}" data-mem="${i}"><span class="face">${who(m)}<i class="tag">${tag(m)}</i></span><span class="lines"><span class="heard">${Array.isArray(m.heard) ? strip(m.heard) : `<b class="yn ${m.heard ? 'y' : 'n'}">${icon(m.heard ? 'ok' : 'no')}${m.heard ? 'うなずいた' : '首をふった'}</b>`}</span><span class="now"></span></span><i class="ex o">${icon('ok')}</i></div>`).join('')}${ms.length < total ? `<div class="mem unknown"><span class="face"><b>？</b></span><span class="lines">覚えている者が あと ${total - ms.length}</span></div>` : ''}</div></div></section>`;
  fv.comp.mount($); live(); countFits();
}
// 今の歌を、それぞれの癖で歌うとどうなるか
function live() {
  if (!$) return; const n = fv.comp.notes.filter(Boolean); const b = $.querySelector('[data-act=trysong]'); if (b) b.toggleAttribute('disabled', !fv.comp.full);
  order(app.s).forEach((m, i) => { const el = $.querySelector(`[data-mem="${i}"]`); if (!el) return; const full = n.length === FIRST_LEN; const now = n.length ? G.recall(app.s, m, n) : null; el.classList.toggle('hit', full && G.agrees(app.s, m, n)); el.querySelector('.now').innerHTML = now === null || Array.isArray(now) === false ? (full ? `<b class="yn ${now ? 'y' : 'n'}">${icon(now ? 'ok' : 'no')}${now ? 'うなずく' : '首をふる'}</b>` : '') : strip(now); });
}
export async function trySong() {
  if (busy() || !fv.comp.full) return; const song = [...fv.comp.notes]; const r = G.tryFirst(app.s, song); set(r.s); const b = 230;
  const items = song.map((p, i) => ({ at: i * b, fn: (fast) => { if (!fast) { noteSound(p, 'flute', 0.3); if (r.ok) noteSound(p, 'kakko', 0.3); } $.querySelectorAll('.comp-staff .nt')[i]?.classList.add('pop'); } }));
  const t0 = song.length * b + 160; const at = order(app.s); r.list.forEach((x) => { x.i = at.findIndex((m) => m.type === x.type && m.id === x.id); }); [...r.list].sort((a, b) => a.i - b.i).forEach((m, i) => items.push({ at: t0 + i * 110, fn: (fast) => { if (!fast) play(m.ok ? 'berry' : 'shake'); const el = $.querySelector(`[data-mem="${i}"]`); el?.classList.remove('nodm', 'shakem'); void el?.getBoundingClientRect(); el?.classList.add(m.ok ? 'nodm' : 'shakem'); } })); items.push({ at: t0 + r.list.length * 110 + 260, fn: () => {} }); await timeline(items); if (!$.querySelector('.firstv')) return r.ok ? 'dawn' : null;
  if (r.ok) return 'dawn';
  const bad = r.list.filter((m) => !m.ok); fv.msg = !bad.length ? (r.cracks ? (r.list.length < G.treeOf(app.s).memo.length ? 'みんな うなずいた。でも 別の歌みたい。ほかの覚えも 集めよう' : app.s.echo.got < 3 ? 'みんな うなずいた。でも 別の歌みたい。こだま谷の かけらが 手がかり' : 'みんな うなずいた。でも 別の歌みたい') : 'こだまの かけらと 合わない所がある') : bad.length === 1 ? `${nameOf(bad[0].type, bad[0].id)}の 覚えと 合わない` : `${bad.length}つの 覚えと 合わない`; play('wrong'); const el = $.querySelector('.say'); el.textContent = fv.msg; el.removeAttribute('data-empty'); return null;
}
export async function playFirst() { if (busy()) return; const song = G.treeOf(app.s).first; petals($.querySelector('.nest'), 'party'); await timeline(song.map((p, i) => ({ at: i * 260, fn: (fast) => { if (!fast) { noteSound(p, 'flute', 0.34); noteSound(p, ['kakko', 'mejiro', 'hibari', 'kijibato'][i % 4], 0.3); } } }))); }
export { FAM };
