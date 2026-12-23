// 鳥の耳：その鳥が聞いてくれる歌の決まり（木ごと・鳥ごと。友だちになると、どんな歌でも聞く）。
//   { len: 3 } … 3音まで　{ pipes: [1, 3, 4] } … この管だけ　{ once: true } … 同じ管は1回まで
// いつも同じ歌で足りる遊びにしないため。見抜けるかどうかは、木を作る道具が全部の歌で確かめる。
export const fitsEar = (ear, song) => !ear || ((!ear.len || song.length <= ear.len) && (!ear.pipes || song.every((p) => ear.pipes.includes(p))) && (!ear.once || new Set(song).size === song.length));
export const earWords = (ear) => (!ear ? '' : ear.len ? `この鳥は ${ear.len}音までの 歌しか 聞かない` : ear.pipes ? 'この鳥には 葉のつまった管が 聞こえない' : 'この鳥は 同じ管を 2回 使うと 聞かない');
// 聞いてくれる歌の全部
export function earSongs(ear, max = 6) {
  const out = []; const notes = ear?.pipes ?? [1, 2, 3, 4, 5];
  const go = (s) => { if (s.length) out.push(s); if (s.length >= Math.min(max, ear?.len ?? max)) return; for (const p of notes) if (!ear?.once || !s.includes(p)) go([...s, p]); };
  go([]); return out;
}
