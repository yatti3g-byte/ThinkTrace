// StudyDesk 共通の乱数とシャッフル
//
//   Rand.shuffle(配列)             まぜた新しい配列を返す（元の配列は変えない）。どの並びも同じ確率で出る
//   Rand.pick(配列)                1つ選ぶ（空なら undefined）
//   Rand.int(n)                    0〜n-1 の整数
//   Rand.seeded("wordsphere-5-2026-12-09")
//                                  同じ文字からは、いつも同じ順番の乱数を出す関数（「今日のチャレンジ」用）。
//                                  ほかの関数の最後の引数に渡すと、その乱数でまぜる・選ぶ：Rand.pick(list, rnd)
//
// 決まり：ページで Math.random を直接使わない（tools/test-rand.mjs が止める）。
// seeded の計算は WordSphere の「今日のチャレンジ」の問題を決めているので、変えない
// （変えると、同じ日のチャレンジの問題が、公開前と後で変わってしまう）。
(function (root) {
  "use strict";
  function seeded(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h += h << 13; h ^= h >>> 7; h += h << 3; h ^= h >>> 17; h += h << 5; return (h >>> 0) / 4294967296; };
  }
  const int = (n, rnd = Math.random) => Math.floor(rnd() * n);
  const pick = (arr, rnd = Math.random) => (arr.length ? arr[int(arr.length, rnd)] : undefined);
  function shuffle(arr, rnd = Math.random) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = int(i + 1, rnd); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  root.Rand = { seeded, int, pick, shuffle };
})(typeof window !== "undefined" ? window : globalThis);
