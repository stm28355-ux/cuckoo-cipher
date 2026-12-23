// 音（WebAudio でその場で作る）：笛（パンパイプ）と、鳥ごとに違う声。歌の高さは ドレミソラ なので、何を重ねても濁らない。
let ctx = null; let master = null; let settings = { volume: 0.5, mute: false }; let noise = null;
export function setAudio(o) { settings = { ...settings, ...o }; if (master) master.gain.value = settings.mute ? 0 : settings.volume * 0.5; }
export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination); setAudio(settings);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}
const on = () => ctx && !settings.mute && ctx.state === 'running';
export const PITCH = [0, 523.25, 587.33, 659.25, 783.99, 880];

function osc(freq, t, dur, { type = 'sine', vol = 0.3, from = 1, to = 1, trill = 0, depth = 0, att = 0.012 } = {}) {
  const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(freq * from, t); o.frequency.exponentialRampToValueAtTime(freq, t + dur * 0.28); o.frequency.exponentialRampToValueAtTime(freq * to, t + dur);
  if (trill) { const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = trill; lg.gain.value = freq * depth; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function breath(t, dur, freq, vol) { const n = ctx.createBufferSource(); n.buffer = noise; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + dur); }

// 鳥の声：oct … 何倍の高さか、from … 出だしのずれ、trill/depth … ふるえ、type … 音色
const VOICE = {
  suzume: { oct: 2, from: 1.25, to: 0.94 }, shijukara: { oct: 2, from: 0.86, two: 1.5 }, hibari: { oct: 2, trill: 26, depth: 0.05 }, kijibato: { oct: 0.5, type: 'triangle', from: 0.9, trill: 7, depth: 0.02 },
  mejiro: { oct: 2, trill: 18, depth: 0.03, from: 1.1 }, kawasemi: { oct: 2, from: 1.5, to: 1.05 }, mozu: { oct: 1, type: 'sawtooth', vol: 0.09, trill: 34, depth: 0.06 }, tsubame: { oct: 2, from: 0.8, to: 1.2 }, sekirei: { oct: 2, two: 2, from: 1.06 },
  kitsutsuki: { oct: 1, knock: true }, onaga: { oct: 1, type: 'sawtooth', vol: 0.08, from: 0.8 }, hiyodori: { oct: 1, from: 1.3, to: 0.8, vol: 0.26 }, yamasemi: { oct: 1, trill: 22, depth: 0.08 }, hojiro: { oct: 2, from: 1.12, to: 0.92, two: 1.25 },
  hototogisu: { oct: 1, from: 0.75, to: 1.1, two: 2 }, kasasagi: { oct: 1, type: 'square', vol: 0.06, trill: 30, depth: 0.05 }, karasu: { oct: 0.5, type: 'sawtooth', vol: 0.11, from: 1.12, to: 0.84 }, hayabusa: { oct: 2, from: 0.7, to: 0.9, trill: 14, depth: 0.03 }, yotaka: { oct: 0.5, type: 'square', vol: 0.05, trill: 40, depth: 0.03 }, uzura: { oct: 1, from: 1.4, two: 1.5 },
  kakko: { oct: 1, type: 'triangle', to: 0.98, vol: 0.34 }, tsuru: { oct: 0.5, type: 'sawtooth', vol: 0.08, two: 2, trill: 12, depth: 0.02 }, hachidori: { oct: 4, from: 1.2, vol: 0.14 }, kujaku: { oct: 1, type: 'sawtooth', vol: 0.07, from: 0.7, to: 1.15 }, kotodori: { oct: 1, trill: 9, depth: 0.04, two: 3 },
  flute: { oct: 1, flute: true }, fog: { oct: 1, vol: 0.14, trill: 5, depth: 0.02, two: 0.5 },
};
export function noteSound(p, voice = 'flute', dur = 0.17, at = 0) {
  if (!on()) return; const v = VOICE[voice] ?? VOICE.flute; const f = PITCH[p] * (v.oct ?? 1); const t = ctx.currentTime + at;
  if (v.flute) { osc(f, t, dur * 1.25, { type: 'triangle', vol: 0.26, from: 0.985, trill: 5, depth: 0.004 }); osc(f * 2, t, dur, { vol: 0.05 }); breath(t, dur * 0.7, f * 2, 0.05); return; }
  if (v.knock) { for (let i = 0; i < 3; i++) breath(t + i * 0.035, 0.03, f * 2, 0.5); osc(f, t, dur, { type: 'triangle', vol: 0.2 }); return; }
  osc(f, t, dur, { vol: 0.24, ...v }); if (v.two) osc(f * v.two, t, dur * 0.8, { ...v, vol: (v.vol ?? 0.24) * 0.28 });
}
const seq = (ps, step, voice = 'flute', dur = 0.2) => ps.forEach((p, i) => noteSound(p, voice, dur, i * step));
const SOUNDS = {
  press: () => breath(ctx.currentTime, 0.04, 1800, 0.18), page: () => { breath(ctx.currentTime, 0.12, 3200, 0.2); breath(ctx.currentTime + 0.06, 0.1, 2200, 0.14); },
  nod: () => { osc(330, ctx.currentTime, 0.14, { type: 'triangle', vol: 0.3 }); osc(440, ctx.currentTime + 0.14, 0.24, { type: 'triangle', vol: 0.3 }); }, shake: () => osc(220, ctx.currentTime, 0.26, { type: 'triangle', vol: 0.28, to: 0.86 }),
  right: () => seq([3, 5], 0.09), wrong: () => { osc(247, ctx.currentTime, 0.2, { type: 'triangle', vol: 0.3 }); osc(220, ctx.currentTime + 0.16, 0.34, { type: 'triangle', vol: 0.3, to: 0.9 }); },
  friend: () => { seq([1, 3, 4, 5], 0.1); seq([3, 5, 5], 0.1, 'mejiro', 0.3); }, bloom: () => [1, 2, 3, 4, 5, 4, 5].forEach((p, i) => { noteSound(p, 'flute', 0.3, i * 0.075); }),
  perch: () => { breath(ctx.currentTime, 0.05, 900, 0.3); osc(520, ctx.currentTime, 0.06, { type: 'triangle', vol: 0.16 }); }, berry: () => osc(1180, ctx.currentTime, 0.09, { vol: 0.2, from: 0.8 }),
  dawn: () => [[1, 3], [2, 4], [3, 5], [4, 5], [1, 5]].forEach((c, i) => c.forEach((p) => { noteSound(p, 'flute', 0.7, i * 0.32); noteSound(p, 'kakko', 0.6, i * 0.32); })),
  tick: (n) => osc(500 + Math.min(n, 40) * 22, ctx.currentTime, 0.05, { type: 'triangle', vol: 0.12 }),
};
export function play(kind, n = 0) { if (on() && SOUNDS[kind]) SOUNDS[kind](n); }
