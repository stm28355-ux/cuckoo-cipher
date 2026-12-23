// 順に鳴る・動くを1本の道で。押すと残りを一気に済ませる（待たせない）。
let run = null;
export const busy = () => !!run;
export function timeline(items) { // [{ at: ミリ秒, fn(fast) }]
  skip();
  return new Promise((ok) => {
    const list = [...items].sort((a, b) => a.at - b.at); let i = 0; const t0 = performance.now(); let timer = 0;
    const me = { finish() { clearTimeout(timer); run = null; while (i < list.length) list[i++].fn(true); ok(); } };
    const go = () => { const t = performance.now() - t0; while (i < list.length && list[i].at <= t) { const f = list[i++].fn; f(false); if (run !== me) return; } if (i >= list.length) { run = null; ok(); return; } timer = setTimeout(go, Math.max(4, list[i].at - (performance.now() - t0))); };
    run = me; go();
  });
}
export function skip() { run?.finish(); }
