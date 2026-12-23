// 画面どうしで共有する物：今の進み・記録・設定と、書きかえる道（1つだけ）
import * as G from '../core/game.js';
import { TREES } from '../data/trees.js';
import { load, save, loadSettings, saveSettings, loadRecords, saveRecords } from './store.js';

const book = load() ?? { v: G.SAVE_VERSION, cur: 1, games: { 1: G.newGame(1) } };
export const app = { s: book.games[book.cur], book, rec: loadRecords(), settings: loadSettings(), paper: '', close: {}, busy: false };
app.rec.dex ??= {}; app.rec.trees ??= {}; app.rec.playMs ??= 0;

export function set(s) {
  const before = app.s; app.s = s; book.games[book.cur] = s;
  for (const id of G.friends(s)) { const k = `${id}:${G.treeOf(s).vars[id]}`; if (!app.rec.dex[k] && !s.birds[id].gave) app.rec.dex[k] = 1; }
  const m = app.rec.max; m.echo = Math.max(m.echo ?? 0, s.echo.best); m.berries = Math.max(m.berries ?? 0, G.berries(s));
  app.rec.counts.songs = (app.rec.counts.songs ?? 0) + Math.max(0, s.songs - before.songs);
  if (s.dawn) app.rec.trees[s.tree] ??= { songs: s.songs, sec: Math.round((s.ms ?? 0) / 1000), berries: G.berries(s) };
  persist();
}
export function persist() { save(book); saveRecords(app.rec); saveSettings(app.settings); }
export const treeCount = TREES.length;
export const treeOpen = (n) => n === 1 || !!app.rec.trees[n - 1] || !!book.games[n];
export function goTree(n) { book.cur = n; book.games[n] ??= G.newGame(n); app.s = book.games[n]; persist(); }
export function resetTree() { book.games[book.cur] = G.newGame(book.cur); app.s = book.games[book.cur]; persist(); }
