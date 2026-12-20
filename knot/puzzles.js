// SquareKnot の盤面の作り方（共通の単語リスト shared/words.js だけを使う）
//
// 盤面：正方形の4つの辺に3文字ずつ、ちがう12文字をならべる。
// ルール：同じ辺の文字は続けて選べない。単語はしりとりでつなぐ（前の単語の最後の文字から始める）。
//         12文字を全部使ったらクリア。
//
// 作り方：
//   1. その級で使える単語から、しりとりでつながる2〜4語で、ちょうど12種類の文字を使う組み合わせ（解答例）を探す。
//   2. 12文字を4つの辺に3文字ずつ分ける。解答例の単語の中でとなり合う文字は、同じ辺に置かない。
//   3. 盤面で作れる単語（共通の単語リストにある2文字以上の語）を、答えとして受けつける。
// どの盤面も、作った時点で解答例で解けることが決まっている（tools/check-words.mjs が確かめる）。
const KNOT = (() => {
  "use strict";
  const SIDES = 4, PER_SIDE = 3, LETTERS = SIDES * PER_SIDE;
  const LEVELS = { "5": ["5"], "4": ["5", "4"], "3": ["5", "4", "3"] };

  // 盤面で使える形の単語か（a〜z だけ・2文字以上・同じ文字が続かない）
  const usable = w => /^[a-z]{2,}$/.test(w) && !/(.)\1/.test(w);

  // 単語が盤面で作れるか（文字がすべて盤面にあり、となり合う文字が同じ辺にない）
  function canForm(word, sideOf) {
    if (!usable(word)) return false;
    for (let i = 0; i < word.length; i++) {
      if (sideOf[word[i]] === undefined) return false;
      if (i && sideOf[word[i]] === sideOf[word[i - 1]]) return false;
    }
    return true;
  }

  // 12文字を4辺に3文字ずつ分ける。edges にある2文字は同じ辺にしない。
  function assignSides(letters, edges, rnd, shuffle) {
    const order = shuffle(letters.slice(), rnd);
    const sideOf = {}, count = [0, 0, 0, 0];
    const bad = (a, s) => (edges[a] || []).some(b => sideOf[b] === s);
    const go = k => {
      if (k === order.length) return true;
      const a = order[k];
      for (const s of shuffle([0, 1, 2, 3], rnd)) {
        if (count[s] >= PER_SIDE || bad(a, s)) continue;
        sideOf[a] = s; count[s]++;
        if (go(k + 1)) return true;
        delete sideOf[a]; count[s]--;
      }
      return false;
    };
    return go(0) ? sideOf : null;
  }

  // しりとりでつながり、ちょうど12種類の文字を使う2〜4語を探す
  function findChain(pool, mainSet, rnd, shuffle, maxLen, tries = 400, priority = new Set()) {
    const byStart = {};
    for (const w of pool) (byStart[w.word[0]] = byStart[w.word[0]] || []).push(w);
    const starts = shuffle(pool.filter(w => w.word.length >= 3), rnd);
    // 要復習語を解答例の先頭候補にし、盤面そのものに入るように試す。
    starts.sort((a, b) => Number(priority.has(b.word)) - Number(priority.has(a.word)));
    let n = 0;
    for (const first of starts) {
      if (++n > tries) break;
      const chain = [first];
      const grow = () => {
        const letters = new Set(chain.map(w => w.word).join(""));
        if (letters.size === LETTERS) return chain.length >= 2 && chain.some(w => mainSet.has(w.grade));
        if (letters.size > LETTERS || chain.length >= maxLen) return false;
        const last = chain[chain.length - 1].word;
        for (const next of shuffle((byStart[last[last.length - 1]] || []).slice(), rnd)) {
          if (next.word.length < 3 || chain.includes(next)) continue;
          // 新しい文字が1つもない単語はつながないで、まわり道をさける
          if (![...next.word].some(c => !letters.has(c))) continue;
          chain.push(next);
          if (grow()) return true;
          chain.pop();
        }
        return false;
      };
      if (grow()) return chain;
    }
    return null;
  }

  // 盤面を1つ作る。level は "5" | "4" | "3"。rnd は Rand.seeded などの乱数、shuffle は Rand.shuffle。
  // もどり値：{ level, sides: [["a","b","c"], ...], sideOf: {文字: 辺}, solution: [単語の項目], dict: {英単語: 項目} }
  function make(level, rnd, WORDS, shuffle, priorityWords = []) {
    const grades = LEVELS[level];
    if (!grades) return null;
    const pool = WORDS.filter(w => grades.includes(w.grade) && usable(w.word));
    const mainSet = new Set([level]);
    const priority = new Set(Array.isArray(priorityWords) ? priorityWords.filter(word => pool.some(w => w.word === word)) : []);
    for (let attempt = 0; attempt < 30; attempt++) {
      // なるべく少ない語数（3語）で解ける盤面にする。見つからなければ4語までゆるめる
      const chain = findChain(pool, mainSet, rnd, shuffle, 3, 400, priority) || findChain(pool, mainSet, rnd, shuffle, 4, 400, priority);
      if (!chain) continue;
      const letters = [...new Set(chain.map(w => w.word).join(""))];
      const edges = {};
      for (const { word } of chain) for (let i = 1; i < word.length; i++) {
        (edges[word[i]] = edges[word[i]] || []).push(word[i - 1]);
        (edges[word[i - 1]] = edges[word[i - 1]] || []).push(word[i]);
      }
      const sideOf = assignSides(letters, edges, rnd, shuffle);
      if (!sideOf) continue;
      const sides = [[], [], [], []];
      for (const c of letters) sides[sideOf[c]].push(c);
      const dict = {};
      // 答えとして受けつけるのは、共通の単語リストにある語ぜんぶ（級は問わない）
      for (const w of WORDS) if (canForm(w.word, sideOf) && !dict[w.word]) dict[w.word] = w;
      return { level, sides, sideOf, solution: chain, dict };
    }
    return null;
  }

  return { SIDES, PER_SIDE, LETTERS, LEVELS, usable, canForm, make };
})();
