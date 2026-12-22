// こだま谷：並べた鳥が歌った歌の「ひびき」を数える。
// 前の音より低くならない間、1音ごとに掛ける数が 1 ずつ上がる。低くなると 1 に戻る。ひびき＝音の高さ × 掛ける数 の合計。
export function echoScore(song) {
  let m = 0; let sum = 0; let best = 0;
  song.forEach((p, i) => { m = i && p >= song[i - 1] ? m + 1 : 1; sum += p * m; if (m > best) best = m; });
  return { sum, run: best, len: song.length };
}
// 止まり木の数：集めた木の実で増える
export const PERCH_AT = [0, 0, 0, 15, 40, 75, 115, 160]; // n 羽目の止まり木に要る木の実（1〜3羽目は最初から）
export const perches = (berries) => PERCH_AT.filter((x) => berries >= x).length;
export const nextPerch = (berries) => PERCH_AT.find((x) => berries < x) ?? null;
