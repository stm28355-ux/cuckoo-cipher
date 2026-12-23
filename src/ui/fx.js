// 紙吹雪・印。1つの層（#fx）に出して、終わったら消す。
const COL = ['#d8436a', '#f7b84a', '#2f9a72', '#3d6fc4', '#fff3dc', '#e8743b'];
export function say(el, kind) {
  const fx = document.getElementById('fx'); if (!el || !fx) return; const b = el.getBoundingClientRect(); const x = b.left + b.width / 2; const y = b.top + b.height * 0.36;
  if (kind === 'ok' || kind === 'no') { const s = document.createElement('i'); s.className = `mark ${kind}`; s.style.left = `${x + b.width * 0.34}px`; s.style.top = `${y - b.height * 0.3}px`; s.innerHTML = kind === 'ok' ? '<svg viewBox="0 0 32 30"><path d="M6 16l7 8L27 6"/></svg>' : '<svg viewBox="0 0 32 30"><path d="M7 6l18 18M25 6L7 24"/></svg>'; fx.append(s); setTimeout(() => s.remove(), 900); return; }
  const n = kind === 'party' ? 34 : 16;
  for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.className = 'bit'; const a = Math.random() * 6.28; const d = 70 + Math.random() * 190; s.style.cssText = `left:${x}px;top:${y}px;background:${COL[i % 6]};--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d * 0.8 - 40).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg;animation-delay:${(Math.random() * 90).toFixed(0)}ms`; fx.append(s); setTimeout(() => s.remove(), 1500); }
}
