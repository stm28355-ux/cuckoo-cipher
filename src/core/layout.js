// 木の作り：高さごとの鳥・つぼみ・霧・ふくろう。どの木も同じ数で、だれが最初からいるか・癖の型・問題は木ごとに違う
export const HEIGHTS = [null, 'ねもと', 'みき', 'えだ', 'こずえ', 'てっぺん'];
// 高さごとの つぼみ：k … 止まり木の数、twin … 2つの歌を同じ並びで、fixed … もう1羽とまっている
export const BUDS = [
  { h: 1, k: 2 }, { h: 1, k: 3 },
  { h: 2, k: 2 }, { h: 2, k: 3 },
  { h: 3, k: 3, fixed: true }, { h: 3, k: 2, twin: true },
  { h: 4, k: 3 }, { h: 4, k: 3, twin: true }, { h: 4, k: 4, fixed: true },
  { h: 5, k: 3, twin: true }, { h: 5, k: 4 }, { h: 5, k: 4, fixed: true },
];
export const FOGS = [{ h: 3, k: 2 }, { h: 4, k: 2 }, { h: 5, k: 3 }];
export const FIRST_LEN = 8;
export const FREE = [0, 2, 3, 3, 3, 2]; // 高さごとの、最初から起きている鳥の数
