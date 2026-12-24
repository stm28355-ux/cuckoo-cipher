// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、ボタンだけを押して遊ぶ。
//  A：木1を、最初の鳥から朝が来るまで通す（答えは心臓部に聞くが、入れるのは笛・枝・ボタンだけ）
//  B：もどる道・閉じる道・まちがい・ヒント・答えを見る・ドラッグ・キー・読み込み直し・消すボタン
// node tools/check.mjs（合わない所があれば終わりの番号が 1）。A と B は別の入口で同時に走る
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ports = [5392, 5393]; const servers = await Promise.all(ports.map((x) => serve(x)));
const conn = await launch({ headless: true, port: 9392, userDataDir: join(tmpdir(), `pc-${Date.now()}`), args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] }); // 裏のタブの時計を遅らせない
const errors = []; const bad = [];
const ok = (name, v, more = '') => { console.log(`${v ? '○' : '×'} ${name}${more ? `（${more}）` : ''}`); if (!v) bad.push(name); };
const tab = async (port) => {
  const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank' }); const p = await attach(conn, targetId);
  await p.send('Page.enable'); await p.send('Runtime.enable'); await p.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 657, deviceScaleFactor: 1, mobile: false });
  p.open = async (q) => { await p.send('Page.navigate', { url: 'about:blank' }); await p.send('Page.navigate', { url: `http://localhost:${port}/${q}` }); for (let i = 0; i < 80 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100); await p.evaluate(`(${HELP})()`); };
  return p;
};
conn.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' ')); });

// ページの中の道具：押す・笛で吹く・動きが終わるのを待つ（押して早送り）
const HELP = () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const next = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); }); const $ = (s) => document.querySelector(s);
  const idle = async () => { for (let i = 0; i < 400; i++) { await next(); await next(); if (!window.__busy()) return; document.body.click(); await next(); } throw new Error('動きが終わらない'); };
  const tap = async (sel) => { const e = $(sel); if (!e) throw new Error(`押す物がない：${sel}（${document.body.dataset.screen}）`); if (e.disabled) throw new Error(`押せない：${sel}`); const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') throw new Error(`見えていない物を押そうとした：${sel}（${document.body.dataset.screen}）`); e.click(); await idle(); };
  const pipe = async (song) => { await tap('[data-comp-act=clear]'); for (const n of song) await tap(`[data-pipe="${n}"]`); };
  const pipeFirst = async (song) => { await tap('[data-comp-act=clear]'); const c = window.__see.F.fv.comp; for (let i = 0; i < song.length; i++) if (!c.fixed[i]) await tap(`[data-pipe="${song[i]}"]`); }; // かけらの音は もう入っている
  window.__t = { wait, $, idle, tap, pipe, pipeFirst };
};
// A：木1を通す
const PLAY = async () => {
  const { tap, pipe, pipeFirst, $ } = window.__t; const G = window.__G; const S = () => window.__app.s; const out = []; let n = 0; const t0 = performance.now();
  const songs = [[1, 3, 2], [4, 2, 5, 1], [3, 3, 1, 4], [5, 2, 2, 3], [1, 4, 5]];
  const setBirds = async (ids) => { for (let i = 0; i < ids.length; i++) { const now = window.__see.C.cv.ids[i]; if (!ids[i] || now === ids[i]) continue; await tap(`[data-pal="${ids[i]}"]`); } };
  for (; n < 400 && !S().dawn; n++) {
    if (performance.now() - t0 > 55000) throw new Error(`55秒で止めた（用事 ${n}・高さ ${G.height(S())}）`);
    const task = G.nextTask(S()); let k = task.kind; let id = task.id;
    if (G.echoOpen(S()) && S().echo.got < 3 && G.height(S()) === 5 && G.friends(S()).length === 25 && k === 'first') k = 'echo';
    if (k === 'bird' || k === 'owl') {
      await tap(`[data-act="${k}:${id}"]`); if (k === 'bird' && S().birds[id]?.known) throw new Error('もう友だち');
      const ear = window.__see.L.view.comp.ear; // 聞いてくれる歌に直す
      for (const x0 of songs.slice(0, k === 'owl' ? 4 : 2)) { let x = x0; if (ear?.pipes) x = x.map((v) => ear.pipes[(v - 1) % ear.pipes.length]); if (ear?.once) x = [...new Set(x)]; if (ear?.len) x = x.slice(0, ear.len); await pipe(x); await tap('[data-act=sing]'); }
      await tap('[data-act=exam]');
      if (k === 'owl') { for (let i = 0; i < 6; i++) await tap(`[data-act="sort:${i}:${S().exam.qs[i].out ? 1 : 0}"]`); await tap('[data-act=sortdone]'); } else while (S().exam) { await pipe(S().exam.qs[S().exam.i].out); await tap('[data-act=answer]'); }
      if (!G.isKnown(S(), k, id)) throw new Error(`見抜けない ${k}${id}`); if (!$('.rule p').textContent) throw new Error('癖の文がない');
      await tap('.lf.main[data-act=back]');
    } else if (k === 'bud') {
      await tap(`[data-act="bud:${id}"]`); const { show } = G.hintBud({ ...S(), buds: S().buds.map((b) => ({ ...b, hints: 9 })) }, id); await setBirds(show); await tap('[data-act=flow]'); if (!S().buds[id].open) throw new Error(`咲かない ${id}`); await tap('[data-act^=visit]'); if (document.body.dataset.screen !== 'listen') throw new Error('会いに行けない'); await tap('.lf.back');
    } else if (k === 'fog') {
      await tap(`[data-act="fog:${id}"]`); await pipe([1, 3, 2, 5]); await tap('[data-act=sing]'); await tap('[data-act="mode:row"]'); for (const b of G.treeOf(S()).fogs[id].chain) await tap(`[data-pal="${b}"]`); if (document.querySelectorAll('.strip.unfit').length) throw new Error('合う並びに × が出る'); await tap('[data-act=fogguess]'); if (!S().fogs[id].known) throw new Error('霧が晴れない'); await tap('.lf.main[data-act=back]');
    } else if (k === 'echo') {
      await tap('[data-act=echo]'); const full = G.friends(S()).length === 25; const ids = full ? G.treeOf(S()).echo.ids.at(-1) : G.chainers(S()); const slots = document.querySelectorAll('.perch').length; await tap('[data-act=unperch]'); await setBirds(ids.slice(0, slots)); await tap('[data-act=flow]'); out.push(`こだま ${S().echo.best}・かけら ${S().echo.got}・止まり木 ${slots}`); await tap('.lf.back'); if (full && S().echo.got < 3) throw new Error('かけらが出ない');
    } else if (k === 'first') {
      await tap('[data-act=first]'); await pipeFirst([1, 1, 1, 1, 1, 1, 1, 1]); await tap('[data-act=trysong]'); if (S().dawn) throw new Error('ちがう歌で朝が来た'); await window.__t.wait(200); out.push(`あてはまる歌 ${$('[data-fits]').textContent}`); await pipeFirst(G.treeOf(S()).first); if (document.querySelectorAll('.mem.hit').length !== G.memos(S()).length) throw new Error('覚えと合わない所がある'); await tap('[data-act=trysong]');
    } else throw new Error(`知らない用事 ${k}`);
  }
  return { dawn: S().dawn, n, berries: G.berries(S()), songs: S().songs, friends: G.friends(S()).length, buds: S().buds.filter((b) => b.open).length, out };
};

async function runA() {
  const p = await tab(ports[0]); await p.open('?test=start');
  const t0 = Date.now(); const r = await p.evaluate(`(${PLAY})()`).catch((e) => ({ err: String(e.message).split('\n')[0] }));
  ok('A 木1を ボタンだけで 朝まで通す', r.dawn && r.friends === 25 && r.buds === 12, r.err ?? `用事 ${r.n}・歌 ${r.songs}・木の実 ${r.berries}・${r.out.join('・')}・${((Date.now() - t0) / 1000).toFixed(0)}秒`);
  if (r.err) return;
  await sleep(4300); ok('A 朝の後に はじまりの歌の画面が開く', await p.evaluate('document.body.dataset.screen === "first" && !!document.querySelector(".firstv.dawn")'));
  await p.evaluate('(async () => { const { tap } = window.__t; await tap(".lf.back"); await tap("[data-act=trees]"); await tap("[data-act=\'totree:2\']"); })()');
  ok('A 朝が来ると 木2へ行ける', await p.evaluate('window.__app.s.tree === 2 && document.body.dataset.screen === "tree"'));
  await p.open('?test'); ok('A 読み込み直しても 木2の続き', await p.evaluate('window.__app.s.tree === 2 && !!window.__app.rec.trees[1]'));
}
async function runB() {
  const p = await tab(ports[1]); const ev = (f) => p.evaluate(`(${f})()`); const key = async (k, code = k) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: { Escape: 27, Enter: 13, Backspace: 8 }[k] ?? k.charCodeAt(0), text: k.length === 1 ? k : k === 'Enter' ? '\r' : undefined }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code }); await sleep(30); };
  const at = (sel) => p.evaluate(`(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); const mouse = (type, [x, y], b = 1) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: b, clickCount: 1 });
  // 別の目での確かめで見つかった物（2度と起きないように）
  await p.open('?test=start'); await ev(async () => { await window.__t.tap('[data-act=goto]'); }); ok('B 小鳥の案内を押すと その相手の所へ行く', await ev(() => document.body.dataset.screen === 'listen' && window.__see.L.view.id === 'suzume'));
  await p.open('?test=bud'); ok('B 花が咲く途中で 木へもどっても、木では咲いている', await ev(async () => { const { wait, $ } = window.__t; window.__see.C.cv.ids = window.__G.hintBud(window.__app.s, 0, undefined, 9).show; window.__see.C.render(); $('[data-act=flow]').click(); await wait(60); const mid = window.__busy(); $('.lf.back').click(); await wait(80); return mid && window.__app.s.buds[0].open && !!$(`[data-act="bird:${window.__G.treeOf(window.__app.s).buds[0].opens}"]`); }));
  await p.open('?test=empty'); ok('B 歌っている間に押した管も 効く', await ev(async () => { const { wait, $, pipe } = window.__t; await pipe([1, 2]); $('[data-act=sing]').click(); await wait(80); const mid = window.__busy(); $('[data-pipe="4"]').click(); await wait(60); return mid && window.__see.L.view.comp.notes.join('') === '124' && window.__app.s.songs === 1; }));
  ok('B 続けて2回押しても 歌は1曲だけ', await ev(async () => { const { wait, $, idle } = window.__t; const n = window.__app.s.songs; $('[data-act=sing]').click(); await wait(30); $('[data-act=sing]').click(); await idle(); await wait(40); return window.__app.s.songs === n + 1; }));
  await p.open('?test=earpipes'); ok('B 葉のつまった管は 鳴らない', await ev(async () => { const { wait } = window.__t; const c = window.__see.L.view.comp; c.clear(); document.querySelector('.pipe.plug').click(); c.key({ key: String(c.ear.pipes.includes(2) ? 4 : 2), preventDefault() {} }); await wait(20); return !c.notes.length; }));
  await p.open('?test=earonce'); ok('B 1回だけの管は 吹くと休む', await ev(async () => { const c = window.__see.L.view.comp; c.clear(); c.press(3); c.press(3); return c.notes.join('') === '3' && document.querySelectorAll('.pipe.spent').length === 1; }));
  await p.open('?test=first'); ok('B 歌を歌う途中で 木へもどっても エラーが出ない', await ev(async () => { const { wait, $ } = window.__t; $('[data-act=trysong]').click(); await wait(60); $('.lf.back').click(); await wait(80); return document.body.dataset.screen === 'tree'; }));
  await p.open('?test=fog'); ok('B 霧：ヒントの後も 一覧の鳥を押すと 空いた枝にとまる', await ev(async () => { const { tap, wait } = window.__t; await tap('[data-act=hint]'); await tap('[data-act="mode:row"]'); const L = window.__see.L; const a = L.view.ids.filter(Boolean).length; const id = [...document.querySelectorAll('.pal:not(.used)')][0].dataset.pal; await tap(`[data-pal="${id}"]`); await wait(20); return a === 1 && L.view.ids.filter(Boolean).length === 2 && !document.querySelector('.chain.full'); }));
  await p.open('?test=play'); ok('B ヒントの続けた2回押しは 1回分。文は 歌った後も 残る', await ev(async () => { const { $, tap, pipe, idle } = window.__t; const S = () => window.__app.s.birds[window.__see.L.view.id]; $('[data-act=hint]').click(); $('[data-act=hint]').click(); await idle(); const one = S().hints === 1; const text = $('.say').textContent; await pipe([1, 1, 2]); await tap('[data-act=sing]'); await tap('.lf.back'); await tap(`[data-act="bird:${window.__see.L.view.id}"]`); return one && text.startsWith('ヒント：') && $('.say').textContent === text; }));
  await p.open('?test=first'); await sleep(500); ok('B 大きさを変えても あてはまる歌の数が もどる', await ev(async () => { const { $, wait } = window.__t; const a = $('[data-fits]').textContent; window.dispatchEvent(new Event('resize')); await wait(700); return a !== '…' && $('[data-fits]').textContent === a; }));
  await p.open('?test=empty'); ok('B 歌の途中で大きさを変えても 返しの音が全部見える', await ev(async () => { const { $, wait, pipe, idle } = window.__t; await pipe([1, 2, 3, 4, 5]); $('[data-act=sing]').click(); window.dispatchEvent(new Event('resize')); await wait(260); await idle(); await wait(200); return !document.querySelector('.strip.wait, .strip.new') && document.querySelectorAll('.strip .out .nt').length === 5; }));
  // 人の感想（12/24）：音を外せない。どの大きさでも「消す」「空に」が見えて、押す・もう一度押す・右クリックで外れる
  for (const [w, h] of [[1920, 1080], [1366, 657], [1024, 768], [812, 375], [375, 812]]) {
    await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
    await p.open('?test=tree4'); ok(`B ${w}×${h} 木の実の残りが 右の札に隠れない`, await ev(() => { const a = document.querySelector('.count').getBoundingClientRect(); return document.querySelector('.count small').getBoundingClientRect().width > 0 && [...document.querySelectorAll('.rope button')].every((b) => { const r = b.getBoundingClientRect(); return !r.width || r.left >= a.right || r.right <= a.left || r.top >= a.bottom || r.bottom <= a.top; }); }));
    for (const sc of ['empty', 'first']) { await p.open('?test=' + sc); ok(`B ${w}×${h} ${sc}：音を外せる`, await ev(async () => {
      const { $, wait } = window.__t; const c = window.__see.L.view.comp && document.body.dataset.screen === 'listen' ? window.__see.L.view.comp : window.__see.F.fv.comp; const n = () => c.notes.filter(Boolean).length;
      c.set([1, 2, 3, 4, 5, 1, 2, 3]); const full = n(); const see = (e) => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2; const y = r.top + r.height / 2; const t = document.elementFromPoint(x, y); return r.width > 20 && r.height > 20 && t && (e === t || e.contains(t)); };
      if (!see($('[data-comp-act=back]')) || !see($('[data-comp-act=clear]'))) return false;
      const slot = (i) => $(`[data-slot="${i}"]`); const hit = (e, type) => e.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
      hit(slot(1), 'click'); if (!document.querySelector('.del')) return false; hit(slot(1), 'click'); if (n() !== full - 1) return false;
      hit(slot(0), 'contextmenu'); if (n() !== full - 2) return false; $('[data-comp-act=back]').click(); if (n() !== full - 3) return false; $('[data-comp-act=clear]').click(); await wait(20); return n() === 0;
    })); }
  }
  await p.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 657, deviceScaleFactor: 1, mobile: false });
  await p.open('?test=firstshard'); ok('B かけらの音は 場所が見え、消しても残り、外した所は空きのまま', await ev(async () => { const { $, wait } = window.__t; const c = window.__see.F.fv.comp; const at = Object.keys(c.fixed); $('[data-comp-act=clear]').click(); await wait(20); if (at.length !== 2 || c.notes.filter(Boolean).length !== 2 || document.querySelectorAll('.shardm').length !== 2) return false; c.set([1, 1, 1, 1, 1, 1, 1, 1]); const free = [0, 1, 2, 3, 4, 5, 6, 7].find((i) => !c.fixed[i]); c.drop(free); return c.notes[free] === 0 && c.notes.filter(Boolean).length === 7; }));
  await p.open('?test=empty');
  for (const k of ['1', '3', '5', 'Backspace', '2']) await key(k); ok('B キーで 1・3・2 が入る', await ev(() => window.__see.L.view.comp.notes.join('') === '132'));
  await key('Enter'); await ev(() => window.__t.idle()); ok('B Enter で 歌を聞かせる', await ev(() => window.__app.s.birds.suzume.log.length === 1));
  ok('B 返事の紙を押すと その歌が笛へ', await ev(async () => { const { tap } = window.__t; await tap('[data-comp-act=clear]'); await tap('[data-act="reuse:0"]'); return window.__see.L.view.comp.notes.join('') === '132'; }));
  ok('B まちがえると 正しい返しが並んで見え、歌を続けられる', await ev(async () => { const { tap, pipe, $ } = window.__t; await tap('[data-act=exam]'); await pipe([1]); await tap('[data-act=answer]'); return !!$('.diff') && !window.__app.s.exam && !!$('[data-act=sing]') && window.__app.s.birds.suzume.miss === 1; }));
  ok('B 確かめの途中で「もう少し聞く」', await ev(async () => { const { tap, $ } = window.__t; await tap('[data-act=exam]'); await tap('[data-act=quit]'); return !window.__app.s.exam && !!$('[data-act=sing]') && window.__app.s.birds.suzume.miss === 1; }));
  ok('B 確かめの途中で Esc しても 進める', await ev(async () => { await window.__t.tap('[data-act=exam]'); return true; }) && (await key('Escape'), await ev(async () => { const a = !window.__app.s.exam && document.body.dataset.screen === 'tree'; await window.__t.tap('[data-act="bird:suzume"]'); return a && !!window.__t.$('[data-act=sing]'); })));
  ok('B ヒントは 1回目が種類・2回目から歌', await ev(async () => { const { tap, $, wait } = window.__t; await wait(950); await tap('[data-act=hint]'); const a = $('.say').textContent; await wait(950); await tap('[data-act=hint]'); return /順番/.test(a) && /この歌/.test($('.say').textContent) && window.__see.L.view.comp.notes.length > 2; }));
  ok('B 答えを見るは 2回押し', await ev(async () => { const { tap } = window.__t; await tap('[data-act=giveup]'); const a = window.__app.s.birds.suzume.known; await tap('[data-act=giveup]'); return !a && window.__app.s.birds.suzume.known && window.__app.s.birds.suzume.got === 0; }));
  ok('B 見抜いた後も また歌を聞かせられる', await ev(async () => { const { tap, pipe, $ } = window.__t; await tap('[data-act=again]'); await pipe([1, 2]); await tap('[data-act=sing]'); const n = window.__app.s.birds.suzume.log.length; await tap('[data-act=card]'); return n >= 3 && !!$('.rule'); }));
  await key('Escape'); await sleep(900);
  const press = async (sel) => { const xy = await at(sel); await mouse('mousePressed', xy); await mouse('mouseReleased', xy, 0); await sleep(120); };
  await press('[data-act="bird:shijukara"]'); for (const k of ['2', '4']) await key(k); await press('[data-pipe="1"]'); await key('Enter'); await ev(() => window.__t.idle());
  ok('B マウスで押した後の Enter も「歌を聞かせる」', await ev(() => window.__app.s.birds.shijukara?.log.map((e) => e.in.join('')).join() === '241'));
  await key('Escape'); ok('B Esc で 木へもどる', await ev(() => document.body.dataset.screen === 'tree'));
  await p.open('?test=bud');
  const drag = async (a, b) => { const [p1, p2] = [await at(a), await at(b)]; await mouse('mousePressed', p1); for (let i = 1; i <= 6; i++) await mouse('mouseMoved', [p1[0] + ((p2[0] - p1[0]) * i) / 6, p1[1] + ((p2[1] - p1[1]) * i) / 6]); await mouse('mouseReleased', p2, 0); await sleep(120); };
  const ids = () => p.evaluate('window.__see.C.cv.ids.join()');
  await drag('[data-pal=shijukara]', '[data-perch="1"]'); ok('B ドラッグで 枝にとまる', (await ids()) === 'suzume,shijukara', await ids());
  await drag('[data-perch="0"]', '[data-perch="1"]'); ok('B 枝の上で 入れかわる', (await ids()) === 'shijukara,suzume', await ids());
  await drag('[data-perch="0"]', '.cap'); ok('B 枝の外へ引くと 降りる', (await ids()) === ',suzume', await ids());
  ok('B ヒントで 答えの鳥が うすく見える', await ev(async () => { await window.__t.tap('[data-act=unperch]'); await window.__t.tap('[data-act=budhint]'); return !!document.querySelector('.gh .bird'); }));
  await p.open('?test=settings');
  ok('B 初めからは 2回押し', await ev(async () => { const { tap } = window.__t; window.__app.s.songs = 7; await tap('[data-act=reset]'); const a = window.__app.s.songs; await tap('[data-act=reset]'); return a === 7 && window.__app.s.songs === 0 && document.body.dataset.screen === 'tree'; }));
  ok('B 帖の4つの面が どれも開く', await ev(async () => { const { tap, $ } = window.__t; await tap('[data-act=book]'); let n = 0; for (const k of ['how', 'trees', 'set', 'birds']) { await tap(`[data-act="tab:${k}"]`); if ($('.page').textContent.length > 30) n++; } await tap('.lf.back'); return n === 4 && document.body.dataset.screen === 'tree'; }));
}
try { await Promise.all([runA(), runB()]); ok(`エラー 0（${errors.length}）`, !errors.length); if (errors.length) console.log([...new Set(errors)].slice(0, 5).join('\n')); } finally { await conn.close(); servers.forEach((s) => s.close()); }
process.exitCode = bad.length ? 1 : 0;
