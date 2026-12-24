// 笛（パンパイプ）で歌を作る所。試す歌・確かめの答え・はじまりの歌で、同じ物を使う。
import { cut, noteG, NOTE_COLOR, poly } from './art.js';
import { noteSound, play } from './audio.js';

export class Composer {
  // ear … 聞いてくれる歌の決まり（core/ear.js）。使えない管には葉がつまり、短い歌だけなら紙が短く、1回だけの管は吹くと休む
  // holes … 長さの決まった歌（はじまりの歌）。外した所は空きのまま残る。fixed … もう分かっている音 { 何番目: 高さ }（動かせない）
  constructor({ max = 6, notes = [], fixed = {}, holes = false, ear = null, onChange = () => {} } = {}) { this.ear = ear; this.max = Math.min(max, ear?.len ?? max, ear?.once ? 5 : max); this.fixed = fixed; this.holes = holes; this.notes = this.fit(notes); this.sel = null; this.onChange = onChange; this.root = null; }
  fit(notes) { return this.holes ? Array.from({ length: this.max }, (_, i) => this.fixed[i] ?? notes[i] ?? 0) : notes.slice(0, this.max); }
  get full() { return this.notes.length === this.max && this.notes.every(Boolean); }
  free() { return this.holes ? this.notes.indexOf(0) : this.notes.length; } // 次に音が入る所（なければ -1 か max）
  html() { return `<div class="comp" data-comp><div class="comp-staff" data-comp-staff></div><div class="pipes">${[1, 2, 3, 4, 5].map((p) => `<button class="pipe p${p}${this.plugged(p) ? ' plug' : ''}" data-pipe="${p}" aria-label="${p}の音" ${this.plugged(p) ? 'disabled' : ''}>${pipeSvg(p)}${this.plugged(p) ? leafSvg() : ''}</button>`).join('')}<div class="comp-tools"><button class="tool" data-comp-act="back" aria-label="1つ消す">${icon('back')}<b>消す</b></button><button class="tool" data-comp-act="clear" aria-label="全部消す">${icon('clear')}<b>空に</b></button></div></div></div>`; }
  plugged(p) { return !!this.ear?.pipes && !this.ear.pipes.includes(p); }
  spent(p) { return !!this.ear?.once && this.notes.some((x, i) => x === p && i !== this.sel); }
  mount(scope) { this.root = scope.querySelector('[data-comp]'); this.draw(); }
  draw() {
    if (!this.root) return;
    if (this.ear?.once) this.root.querySelectorAll('[data-pipe]').forEach((b) => b.classList.toggle('spent', this.spent(Number(b.dataset.pipe))));
    const n = Math.max(this.max, 1); const box = this.root.clientWidth || 560; const cell = Math.min(62, Math.max(20, (box - 16) / n)); const r = Math.min(21, cell * 0.42); const step = Math.min(19, r * 1.02); const pad = 8;
    const w = n * cell + pad * 2; const h = step * 4 + r * 2.9 + 6; const Y = (p) => r * 1.45 + 2 + (5 - p) * step;
    const at = this.free(); const cur = this.sel ?? (at < 0 ? n : at); const mark = this.sel !== null && this.notes[this.sel] && !this.fixed[this.sel]; const cx = pad + (cur + 0.5) * cell;
    this.root.querySelector('[data-comp-staff]').innerHTML = `<svg class="staff big" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${[1, 2, 3, 4, 5].map((p) => `<line x1="3" x2="${w - 3}" y1="${Y(p)}" y2="${Y(p)}" class="ln"/>`).join('')}${Object.keys(this.fixed).map((i) => `<rect class="shard" x="${pad + i * cell + 2}" y="1" width="${cell - 4}" height="${h - 2}" rx="7"/><path class="shardm" d="M${pad + (Number(i) + 0.5) * cell} ${h - 17}l7 7-7 7-7-7z"/>`).join('')}${cur < n ? `<rect class="cur${this.sel === null ? '' : ' on'}" x="${pad + cur * cell + 2}" y="1" width="${cell - 4}" height="${h - 2}" rx="7"/>` : ''}${Array.from({ length: n }, (_, i) => (this.notes[i] ? noteG(this.notes[i], pad + (i + 0.5) * cell, Y(this.notes[i]), r) : `<circle cx="${pad + (i + 0.5) * cell}" cy="${Y(3)}" r="2.6" class="dot"/>`)).join('')}${Array.from({ length: n }, (_, i) => `<rect class="hit" data-slot="${i}" x="${pad + i * cell}" y="0" width="${cell}" height="${h}"/>`).join('')}${mark ? `<g class="del"><circle cx="${cx}" cy="${this.notes[this.sel] === 5 ? h - 13 : 13}" r="10"/><path d="M${cx - 4} ${(this.notes[this.sel] === 5 ? h - 13 : 13) - 4}l8 8M${cx + 4} ${(this.notes[this.sel] === 5 ? h - 13 : 13) - 4}l-8 8"/></g>` : ''}</svg>`;
  }
  changed() { this.draw(); this.onChange(this.notes); }
  press(p, quiet) { if (this.plugged(p) || this.spent(p)) { play('shake'); return; } const at = this.sel ?? this.free(); if (at < 0 || at >= this.max || this.fixed[at]) { play('shake'); return; } if (!this.notes[at]) this.sel = null; this.notes[at] = p; if (!quiet) noteSound(p); this.changed(); }
  // i 番目の音を外す。ふつうの歌は後ろがつまり、はじまりの歌は空きが残る
  drop(i) { if (!this.notes[i] || this.fixed[i]) { play('shake'); return; } if (this.holes) this.notes[i] = 0; else this.notes.splice(i, 1); this.sel = null; play('press'); this.changed(); }
  back() { const last = this.notes.findLastIndex((x, i) => x && !this.fixed[i]); const at = this.sel !== null && this.notes[this.sel] ? this.sel : last; if (at >= 0) this.drop(at); }
  clear() { this.notes = this.fit([]); this.sel = null; play('page'); this.changed(); }
  set(notes) { this.notes = this.fit(notes); this.sel = null; this.changed(); }
  slot(i) { if (this.sel === i && this.notes[i]) { this.drop(i); return; } if (this.fixed[i]) { play('shake'); return; } this.sel = (this.notes[i] || this.holes) && this.sel !== i ? i : null; play('press'); this.draw(); }
  move(d) { const at = this.sel ?? (this.free() < 0 ? this.notes.length : this.free()); const to = at + d; this.sel = to < 0 ? 0 : to >= this.notes.length ? null : to; if (!this.notes.length) this.sel = null; this.draw(); }
  key(e) {
    if (/^[1-5]$/.test(e.key)) this.press(Number(e.key)); else if (e.key === 'Backspace' || e.key === 'Delete') this.back(); else if (e.key === 'ArrowLeft') this.move(-1); else if (e.key === 'ArrowRight') this.move(1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { if (this.sel === null || !this.notes[this.sel]) return false; const d = e.key === 'ArrowUp' ? 1 : -1; let q = this.notes[this.sel] + d; while (q >= 1 && q <= 5 && (this.plugged(q) || this.spent(q))) q += d; if (q >= 1 && q <= 5) this.press(q); } else return false;
    e.preventDefault(); return true;
  }
  // 右クリック：その音を外す
  menu(t) { const s = t.closest('[data-slot]'); if (!s || !this.root?.contains(s)) return false; this.drop(Number(s.dataset.slot)); return true; }
  click(t) { const p = t.closest('[data-pipe]'); if (p) { this.press(Number(p.dataset.pipe)); return true; } const s = t.closest('[data-slot]'); if (s && this.root?.contains(s)) { this.slot(Number(s.dataset.slot)); return true; } const a = t.closest('[data-comp-act]'); if (a) { this[a.dataset.compAct](); return true; } return false; }
}
// つまった葉
const leafSvg = () => `<svg class="stuck" viewBox="0 0 64 64" aria-hidden="true">${cut('M8 40C10 16 34 6 56 12C54 38 34 54 12 48Z', '#4f9a3f')}${cut('M22 58C18 40 30 26 50 28C52 48 40 60 22 58Z', '#7cbf52')}<path d="M12 47C26 38 40 26 54 14M24 56C32 48 40 40 49 30" fill="none" stroke="#2f6b2c" stroke-width="2" opacity=".6"/></svg>`;
// 高い音ほど短い管
const pipeSvg = (p) => { const H = 118 - p * 13; return `<svg viewBox="0 0 64 120" aria-hidden="true">${cut(poly([[9, 120 - H], [55, 120 - H + 2], [54, 118], [11, 117]]), NOTE_COLOR[p])}${cut(poly([[7, 120 - H - 7], [57, 120 - H - 6], [57, 120 - H + 9], [7, 120 - H + 8]]), '#f6e3bc', { sh: 0.5 })}${noteG(p, 32, 98, 14)}</svg>`; };
export function icon(k) {
  const P = { back: '<path d="M20 5L6 14l14 9z"/><path d="M26 5v18"/>', clear: '<path d="M6 9h20l-3 16H9zM12 9V5h8v4"/>', copy: '<path d="M11 21V6h14v15zM7 10v15h13"/>', tree: '<path d="M18 5L7 14l11 9M8 14h18"/>', hint: '<path d="M16 4a8 8 0 0 0-5 14v4h10v-4a8 8 0 0 0-5-14zM12 26h8"/>', ok: '<path d="M7 16l6 7L26 7"/>', no: '<path d="M8 7l16 16M24 7L8 23"/>', book: '<path d="M4 7c5-2 9-1 12 2 3-3 7-4 12-2v17c-5-2-9-1-12 2-3-3-7-4-12-2zM16 9v17"/>', sun: '<circle cx="16" cy="15" r="6"/><path d="M16 2v4M16 24v4M3 15h4M25 15h4M7 6l3 3M22 21l3 3M25 6l-3 3M7 24l3-3"/>', up: '<path d="M16 25V6M8 14l8-8 8 8"/>', arrow: '<path d="M4 15h22M19 8l7 7-7 7"/>' };
  return `<svg class="ic" viewBox="0 0 32 30" aria-hidden="true">${P[k]}</svg>`;
}
