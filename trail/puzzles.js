// LetterTrail の問題と、道すじの計算。1行1問。id は公開後に変えない・消さない。
// [id, 級, スタート, ゴール]
// 決まり：
// - 途中で使えるのは、shared/words.js にある同じ文字数の語（全級。固有名詞は除く）。
// - 最短の手数はここに書かず、いつも単語リストから計算する（trailRules。ゲームと tools/check-trail.mjs が同じものを使う）。
// - スタートかゴールの少なくとも一方は、その級の語。最短の道のうち1本以上は、その級以下の語だけで進める。
// - 最短は、5級（3文字）が2〜4手、4級（4文字）が3〜4手、3級（4文字）が4〜6手。
const TRAIL_PUZZLES = [
  // 5級：3文字
  ["t5-01", "5", "box", "buy"],
  ["t5-02", "5", "run", "son"],
  ["t5-03", "5", "pig", "bag"],
  ["t5-04", "5", "sky", "pay"],
  ["t5-05", "5", "see", "bed"],
  ["t5-06", "5", "ear", "cat"],
  ["t5-07", "5", "pet", "cut"],
  ["t5-08", "5", "cow", "hot"],
  ["t5-09", "5", "pie", "bag"],
  ["t5-10", "5", "red", "dad"],
  ["t5-11", "5", "bed", "day"],
  ["t5-12", "5", "eat", "put"],
  ["t5-13", "5", "dad", "big"],
  ["t5-14", "5", "cat", "pen"],
  ["t5-15", "5", "hot", "new"],
  ["t5-16", "5", "bee", "say"],
  ["t5-17", "5", "cut", "ten"],
  ["t5-18", "5", "big", "day"],
  ["t5-19", "5", "bad", "pie"],
  ["t5-20", "5", "red", "say"],
  // 4級：4文字
  ["t4-01", "4", "boat", "cook"],
  ["t4-02", "4", "dark", "work"],
  ["t4-03", "4", "sock", "pink"],
  ["t4-04", "4", "ship", "snow"],
  ["t4-05", "4", "lake", "give"],
  ["t4-06", "4", "tool", "door"],
  ["t4-07", "4", "race", "nine"],
  ["t4-08", "4", "deer", "head"],
  ["t4-09", "4", "wild", "king"],
  ["t4-10", "4", "ring", "long"],
  ["t4-11", "4", "bell", "walk"],
  ["t4-12", "4", "goat", "food"],
  ["t4-13", "4", "easy", "park"],
  ["t4-14", "4", "wife", "cake"],
  ["t4-15", "4", "fear", "road"],
  ["t4-16", "4", "lend", "bank"],
  ["t4-17", "4", "sell", "hill"],
  ["t4-18", "4", "poor", "book"],
  ["t4-19", "4", "gate", "bike"],
  ["t4-20", "4", "wide", "face"],
  // 3級：4文字で、道のりが長い
  ["t3-01", "3", "fair", "hill"],
  ["t3-02", "3", "weak", "meat"],
  ["t3-03", "3", "goal", "book"],
  ["t3-04", "3", "root", "gold"],
  ["t3-05", "3", "line", "king"],
  ["t3-06", "3", "data", "cake"],
  ["t3-07", "3", "task", "bell"],
  ["t3-08", "3", "hold", "moon"],
  ["t3-09", "3", "keep", "head"],
  ["t3-10", "3", "safe", "face"],
  ["t3-11", "3", "mild", "song"],
  ["t3-12", "3", "fuel", "hair"],
  ["t3-13", "3", "rude", "fish"],
  ["t3-14", "3", "form", "good"],
  ["t3-15", "3", "mood", "park"],
  ["t3-16", "3", "heat", "hand"],
  ["t3-17", "3", "lead", "back"],
  ["t3-18", "3", "bore", "fire"],
  ["t3-19", "3", "host", "look"],
  ["t3-20", "3", "wish", "cake"],
];

// 単語リストから、道すじを計算する関数を作る
function trailRules(words) {
  const RANK = { 5: 0, 4: 1, 3: 2 };
  const usable = new Map(words.filter(w => /^[a-z]+$/.test(w.word) && !w.proper).map(w => [w.word, w]));
  const oneApart = (a, b) => a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1;
  const cache = new Map();
  // 1文字だけ変えて行ける語
  function next(word) {
    if (!cache.has(word)) cache.set(word, [...usable.keys()].filter(w => oneApart(w, word)));
    return cache.get(word);
  }
  // goal までの手数（語 → 手数）。grade を渡すと、その級以下の語だけで計算する
  function distances(goal, grade) {
    const ok = w => !grade || RANK[usable.get(w).grade] <= RANK[grade];
    const dist = new Map([[goal, 0]]), queue = [goal];
    for (const w of queue) for (const n of next(w)) if (!dist.has(n) && ok(n)) { dist.set(n, dist.get(w) + 1); queue.push(n); }
    return dist;
  }
  // from から goal までの最短の道の1つ（from と goal も入る）。その級以下の語だけで最短になるなら、そちらを選ぶ
  function shortest(from, goal, grade) {
    const all = distances(goal), easy = grade ? distances(goal, grade) : all;
    if (!all.has(from)) return null;
    const dist = easy.get(from) === all.get(from) ? easy : all, path = [from];
    while (path[path.length - 1] !== goal) {
      const w = path[path.length - 1];
      path.push(next(w).find(n => dist.get(n) === dist.get(w) - 1));
    }
    return path;
  }
  return { usable, oneApart, next, distances, shortest };
}

// 単語リストから自動で作る問題（Brief #122）。[id, 級, スタート, ゴール] の形で返す。ゲームと tools/check-trail.mjs が同じものを使う。
// - 決まりは手で書いた問題と同じ（上の「決まり」）。スタートとゴールは、どちらもその級以下の語で、少なくとも一方はその級の語。
// - 手で書いた問題と同じ組（向きを入れかえた組も）は作らない。
// - 向きは、アルファベット順で先の語をスタートにする。id は「t級-スタート-ゴール」。同じ組なら、いつ作っても同じ id になる（記録のキー）。
function trailGenerated(words, fixed) {
  const LEVELS = { 5: { len: 3, min: 2, max: 4 }, 4: { len: 4, min: 3, max: 4 }, 3: { len: 4, min: 4, max: 6 } }, RANK = { 5: 0, 4: 1, 3: 2 };
  const rules = trailRules(words), taken = new Set(fixed.map(([, , a, b]) => [a, b].sort().join("-"))), out = [];
  for (const g of ["5", "4", "3"]) {
    const { len, min, max } = LEVELS[g];
    const list = [...rules.usable.keys()].filter(w => w.length === len && RANK[rules.usable.get(w).grade] <= RANK[g]).sort();
    for (const goal of list) {
      const all = rules.distances(goal), easy = rules.distances(goal, g);
      for (const start of list) {
        if (start >= goal) continue; // 向きはアルファベット順で先の語をスタートに
        if (rules.usable.get(start).grade !== g && rules.usable.get(goal).grade !== g) continue;
        const n = all.get(start);
        if (n === undefined || n < min || n > max || easy.get(start) !== n) continue;
        if (taken.has(`${start}-${goal}`)) continue;
        out.push([`t${g}-${start}-${goal}`, g, start, goal]);
      }
    }
  }
  return out;
}

// 今日のパズル：60問を日付でひと回りさせる（同じ日ならだれでも同じ。となりの日とは必ずちがう問題）
function trailDaily(puzzles, date, rand) {
  const [y, m, d] = date.split("-").map(Number), day = Math.floor(Date.UTC(y, m - 1, d) / 86400000), n = puzzles.length;
  const round = r => rand.shuffle(puzzles, rand.seeded(`lettertrail:${r}`));
  const r = Math.floor(day / n), list = round(r);
  // 前の回の最後と同じ問題から始めない。1番目と2番目だけを入れかえるので、どの回も最後の問題は変わらない（前の回とくらべるため）
  if (list[0] === round(r - 1)[n - 1]) [list[0], list[1]] = [list[1], list[0]];
  return list[day % n];
}
