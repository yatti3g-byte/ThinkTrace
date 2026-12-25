#!/usr/bin/env node
// 共通の単語リスト（shared/words.js）と、それを使う GroupBundle のなかま（bundle/themes.js）・SquareKnot の盤面（knot/puzzles.js）を機械的にチェックする。
// 使い方（リポジトリのルートで）: node tools/check-words.mjs [words.js のパス]
// エラーが1つでもあれば終了コード1で終わる（GitHub Actions で PR ごとに実行）。
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = process.argv[2] || path.join(root, "shared/words.js");
const WORDS = vm.runInNewContext(fs.readFileSync(file, "utf8") + "\n;WORDS", {}, { filename: file });

const GRADES = ["5", "4", "3"];
const POS = new Set(["名詞", "動詞", "形容詞", "副詞", "前置詞", "接続詞", "数詞", "代名詞", "助動詞", "間投詞", "冠詞", "限定詞"]);
// A1語は一律に4級とせず、基本語のなかまは5級に置く。5級に置くA1語はここで明示する。
const GRADE5_A1 = new Set([
  // 2文字の語
  "am", "an", "as", "at", "be", "by", "do", "go", "he", "if", "in", "is", "it", "me", "my", "no", "of", "on", "or", "so", "to", "up", "us", "we",
  // 体の部分
  "head", "hand", "eye", "ear", "nose", "mouth", "face", "foot", "leg", "arm", "hair",
  // 数
  "one", "two", "three", "four", "five", "seven", "eight", "nine", "ten", "twenty", "thirty",
  // 曜日
  "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
  // 月
  "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  // その他
  "eraser", "ruler", "pizza", "quarter", "help", "home", "color", "thank", "sad", "near", "dance", "sing", "work", "beautiful",
  // 基本の機能語・動詞など（ThreeStep の英文に出てくる5級の語）
  "after", "before", "because", "every", "each", "other", "think", "ask", "get", "say", "sit", "try", "wait", "again", "around", "away", "first", "last", "please", "funny", "pick", "ride", "move", "classroom", "classmate", "panda", "pancake", "snowman", "road", "heart", "lot",
  // ThreeStep の英文に出てくる基本語（64語）
  "afternoon", "air", "art", "back", "bad", "ball", "basketball", "big", "body", "buy", "carrot", "cloud", "cook", "cool", "dad", "far",
  "feel", "field", "find", "fly", "food", "fun", "grandfather", "grandmother", "grow", "gym", "hard", "homework", "kid", "light", "little", "live",
  "math", "meet", "name", "need", "now", "paper", "parent", "pool", "put", "ready", "red", "rocket", "sandwich", "see", "show", "smile",
  "snack", "sound", "stay", "stop", "sweet", "talk", "tell", "tomato", "tomorrow", "tonight", "top", "video", "want", "well", "world", "yard",
]);
// WordSphere（A〜Z の円環）：各級・各文字に必要な語の数。Q・X・Y・Z は「その文字を含む語」でもよい
const SPHERE_MIN = 2, SPHERE_RARE_MIN = { "5": { q: 3, x: 2, z: 3 }, "4": { q: 2, x: 3, z: 3 }, "3": { q: 3, x: 3, z: 3 } }, CONTAINS_OK = "qxyz";
// WordNexus（9文字で最長の単語）：各級に必要な 6〜9 文字の語の数
const NEXUS_MIN = 15;

const errors = [], notes = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const note = (id, msg) => notes.push(`${id}: ${msg}`);

if (!Array.isArray(WORDS) || !WORDS.length) { console.error("WORDS が配列ではありません"); process.exit(1); }

const seen = new Map();
for (const [i, w] of WORDS.entries()) {
  const id = w && w.word ? w.word : `(${i + 1}番目)`;
  if (!w || typeof w.word !== "string" || !/^[a-z]+$/.test(w.word)) { err(id, "word は小文字の a〜z だけで書いてください"); continue; }
  if (seen.has(w.word)) err(id, `重複しています（${seen.get(w.word)}級と${w.grade}級）`);
  seen.set(w.word, w.grade);
  if (!GRADES.includes(w.grade)) err(id, `grade が "5" "4" "3" のどれでもありません（${w.grade}）`);
  if (typeof w.pos !== "string" || !w.pos.split("・").every(p => POS.has(p))) err(id, `pos が決まった品詞ではありません（${w.pos}）`);
  if (typeof w.ja !== "string" || !w.ja.trim()) err(id, "ja がありません");
  else if (new RegExp(`\\b${w.word}\\b`, "i").test(w.ja)) err(id, `ja に答えの単語「${w.word}」が含まれています`);
  if ("cefr" in w) {
    const gradeForCefr = { A1: ["5", "4"], A2: ["4", "3"], B1: ["3"] };
    if (!Object.prototype.hasOwnProperty.call(gradeForCefr, w.cefr)) err(id, `cefr は A1・A2・B1 のどれかにしてください（${w.cefr}）`);
    else if (!gradeForCefr[w.cefr].includes(w.grade)) err(id, `cefr ${w.cefr} は ${gradeForCefr[w.cefr].join("・")}級でなければなりません（grade: ${w.grade}）`);
    if (w.cefr === "A1" && w.grade === "5" && !GRADE5_A1.has(w.word)) err(id, "5級に置くA1語は、基本語として認めた単語だけにしてください");
  }
  if ("proper" in w && w.proper !== true) err(id, "proper は true か、書かないかのどちらかにしてください");
  if ("from" in w && (typeof w.from !== "string" || !/^[a-z]+$/.test(w.from))) err(id, "from はもとの単語の小文字のつづりで書いてください");
  for (const k of Object.keys(w)) if (!["word", "grade", "pos", "ja", "proper", "cefr", "from"].includes(k)) err(id, `知らない項目です: ${k}`);
}

const wordSet = new Set(WORDS.filter(w => w && typeof w.word === "string").map(w => w.word));
for (const w of WORDS) {
  if (!w || !("from" in w)) continue;
  const id = w.word || "(単語)";
  if (w.from === w.word) err(id, "from が自分自身を指しています");
  if (typeof w.from === "string" && w.from.toLowerCase() === w.word.toLowerCase()) err(id, "from のつづりが元の単語と同じです");
  if (!wordSet.has(w.from)) err(id, `from の単語「${w.from}」が共通の単語リストにありません`);
}
for (const g of GRADES) {
  const ws = WORDS.filter(w => w && w.grade === g);
  // ---- WordSphere：A〜Z の各文字に語があるか ----
  for (const c of "abcdefghijklmnopqrstuvwxyz") {
    const starts = ws.filter(w => w.word[0] === c).length;
    const contains = CONTAINS_OK.includes(c) ? ws.filter(w => w.word[0] !== c && w.word.includes(c)).length : 0;
    const min = SPHERE_RARE_MIN[g]?.[c] ?? SPHERE_MIN;
    if (starts + contains < min) err(`${g}級`, `WordSphere 用に「${c.toUpperCase()}」の語が${starts + contains}語しかありません（${min}語以上必要${CONTAINS_OK.includes(c) ? "。含む語も可" : ""}）`);
    if ("qxz".includes(c)) console.log(`WordSphere ${g}級：${c.toUpperCase()} ${starts + contains}語`);
  }
  // ---- WordSphere：同じ文字で始まる語の意味が同じだと、問題文から1語に決まらない ----
  const byKey = new Map();
  const sameJa = new Map();
  for (const w of ws) {
    const meaning = w.ja.trim();
    if (sameJa.has(meaning)) err(`${g}級`, `ja が同じ ${sameJa.get(meaning)} と ${w.word} があります（${meaning}）`);
    else sameJa.set(meaning, w.word);
    const key = `${w.word[0]}|${w.ja.trim()}`;
    if (byKey.has(key)) err(`${g}級`, `「${w.word[0].toUpperCase()}」で始まる ${byKey.get(key)} と ${w.word} の意味が同じ「${w.ja}」です（円環クイズで答えが決まりません）`);
    else byKey.set(key, w.word);
  }
  // ---- WordNexus：6〜9 文字の語が足りるか ----
  const longs = ws.filter(w => w.word.length >= 6 && w.word.length <= 9).length;
  if (longs < NEXUS_MIN) err(`${g}級`, `WordNexus 用の 6〜9 文字の語が${longs}語です（${NEXUS_MIN}語以上必要）`);
}
// ---- GroupBundle：なかま（bundle/themes.js）の単語が共通の単語リストにあり、どの級でもパズルが作れるか ----
{
  const ctx = { Math };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "shared/rand.js"), "utf8").replace('typeof window !== "undefined" ? window : globalThis', "this"), ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "bundle/themes.js"), "utf8") + "\n;this.BUNDLE = BUNDLE;", ctx, { filename: "bundle/themes.js" });
  const { BUNDLE, Rand } = ctx;
  const have = new Set(WORDS.map(w => w && w.word));
  const ids = new Set();
  const meaningThemes = BUNDLE.THEMES.filter(t => !t.test);
  console.log(`GroupBundle：意味のなかま ${meaningThemes.length}種類`);
  if (meaningThemes.length !== 36) err("GroupBundle", `意味のなかまが${meaningThemes.length}種類です（36種類必要）`);
  for (const t of BUNDLE.THEMES) {
    const id = `GroupBundle「${t.id}」`;
    if (typeof t.rate !== "number" || !Number.isFinite(t.rate) || t.rate < 0 || t.rate > 1) err(id, "rate は0以上1以下の数にしてください");
    if (!/^[a-z]+$/.test(t.id) || ids.has(t.id)) err(id, "id は英小文字で、ほかのなかまと重ならないようにしてください");
    ids.add(t.id);
    if (typeof t.name !== "string" || !t.name.trim()) err(id, "name がありません");
    if (t.test) { if (t.core || t.maybe || t.pairs) err(id, "つづりのなかま（test）には core・maybe・pairs を書きません"); continue; }
    if (t.pairs) {
      if (t.id === "synonyms" && Array.isArray(t.pairs) && t.pairs.length !== 11) err(id, "似た意味の名詞は11組にしてください");
      if (t.core || !Array.isArray(t.pairs) || t.pairs.length < 2 || t.pairs.some(p => !Array.isArray(p) || p.length !== 2 || p[0] === p[1])) err(id, "pairs は重ならない2語組を2組以上書いてください");
      const pairWords = (t.pairs || []).flat();
      if (new Set(pairWords).size !== pairWords.length) err(id, "pairs の単語は重ねて使わないでください");
      for (const w of [...pairWords, ...(t.maybe || [])]) if (!have.has(w)) err(id, `「${w}」は共通の単語リスト（shared/words.js）にありません`);
      for (const w of t.maybe || []) if (pairWords.includes(w)) err(id, `「${w}」が pairs と maybe の両方にあります`);
      continue;
    }
    if (!Array.isArray(t.core) || t.core.length < 4) err(id, "core に4語以上書いてください");
    if (["event", "environment"].includes(t.id) && (!Array.isArray(t.core) || t.core.length < 6)) err(id, "場面のなかまの core は6語以上にしてください");
    for (const w of [...(t.core || []), ...(t.maybe || [])]) if (!have.has(w)) err(id, `「${w}」は共通の単語リスト（shared/words.js）にありません`);
    for (const w of t.core || []) if ((t.maybe || []).includes(w)) err(id, `「${w}」が core と maybe の両方にあります`);
  }
  const pairThemeWords = new Map(BUNDLE.THEMES.filter(t => t.pairs).map(t => [t.id, new Set([...t.pairs.flat(), ...(t.maybe || [])])]));
  // 基本語のなかまは、指定級と同じか、よりやさしい級に置く。
  // 5級のなかまは5級だけ。4級のなかまは4級または5級を認める。
  const GRADE5_THEMES = new Set(["body", "number", "weekday", "month", "stationery"]);
  const GRADE4_THEMES = new Set(["clothes", "vehicle", "tableware"]);
  for (const [grade, allowedGrades, themeIds] of [
    ["5", ["5"], GRADE5_THEMES],
    ["4", ["4", "5"], GRADE4_THEMES],
  ]) {
    for (const t of BUNDLE.THEMES.filter(t => themeIds.has(t.id))) {
      for (const word of t.core || []) {
        const entry = WORDS.find(w => w.word === word);
        if (!entry || !allowedGrades.includes(entry.grade)) err(`GroupBundle「${t.id}」`, `このなかまの「${word}」は${grade}級か、それよりやさしい級に置いてください`);
      }
    }
  }
  // 決まった乱数で、級ごとに200問作って確かめる：作れるか・16語がちがうか・どの語も選んだなかまの1つだけに当てはまるか
  const TRIES = 200;
  const synonymStats = new Map(["4", "3"].map(level => [level, { count: 0, examples: [] }]));
  const contextStats = new Map(["event", "environment"].map(id => [id, { count: 0, examples: [] }]));
  for (const level of GRADES) {
    const variety = new Set();
    const themeCounts = new Map(BUNDLE.THEMES.map(t => [t.id, 0]));
    for (let i = 0; i < TRIES; i++) {
      const p = BUNDLE.make(level, Rand.seeded(`check-${level}-${i}`), WORDS, Rand.shuffle);
      if (!p) { err(`GroupBundle ${level}級`, `パズルを作れませんでした（${i}問目）`); break; }
      const themes = p.groups.map(g => BUNDLE.THEMES.find(t => t.id === g.id));
      const all = p.groups.flatMap(g => g.words);
      if (p.groups.length !== 4 || p.groups.some(g => g.words.length !== 4) || new Set(all.map(w => w.word)).size !== 16) { err(`GroupBundle ${level}級`, "4つのなかま×4語（16語ちがう単語）になっていません"); break; }
      const allowed = BUNDLE.LEVELS[level];
      for (const g of p.groups) {
        const theme = BUNDLE.THEMES.find(t => t.id === g.id);
        if (contextStats.has(g.id) && level === "3") {
          const stats = contextStats.get(g.id);
          stats.count++;
          if (stats.examples.length < 6) stats.examples.push(p.groups.map(group => `${group.name}［${group.words.map(w => w.word).join(" / ")}］`).join(" ｜ "));
        }
        for (const w of g.words) {
          if (!allowed.includes(w.grade)) err(`GroupBundle ${level}級`, `${w.word}（${w.grade}級）は${level}級のパズルに出せません`);
          const n = themes.filter(t => BUNDLE.fits(t, w.word)).length;
          if (n !== 1) err(`GroupBundle ${level}級`, `${w.word} が、選んだなかまの${n}つに当てはまります（答えが1つに決まりません）`);
        }
        if (theme.pairs) {
          const selected = new Set(g.words.map(w => w.word));
          const complete = theme.pairs.filter(pair => pair.every(word => selected.has(word)));
          if (complete.length !== 2 || g.words.length !== 4) err(`GroupBundle ${level}級`, "ペアのなかまは、そろった2組（4語）になっていません");
          // ペアの単語が、同じ問題の別のなかまの core / maybe に当てはまらないことを fits で確認する。
          for (const word of g.words) for (const other of themes.filter(t => t.id !== g.id)) {
            if (BUNDLE.fits(other, word.word)) err(`GroupBundle ${level}級`, `ペアの単語「${word.word}」が別のなかま「${other.name}」にも当てはまります`);
          }
          if (theme.id === "synonyms" && synonymStats.has(level)) {
            const stats = synonymStats.get(level);
            stats.count++;
            if (stats.examples.length < 6) stats.examples.push(complete.map(pair => pair.join(" / ")).join(" ＋ "));
          }
        }
        if (theme.pairs) for (const other of p.groups.filter(x => x.id !== g.id)) for (const w of other.words) if (pairThemeWords.get(g.id).has(w.word)) err(`GroupBundle ${level}級`, `「${theme.name}」が出た問題の別グループに関係語「${w.word}」が入っています`);
        themeCounts.set(g.id, (themeCounts.get(g.id) || 0) + 1);
      }
      variety.add(all.map(w => w.word).sort().join(","));
    }
    if (level === "5") for (const id of GRADE5_THEMES) {
      if (!themeCounts.get(id)) err("GroupBundle 5級", `基本のなかま「${id}」が200問に1回も出ません`);
    }
    if (variety.size < TRIES * 0.9) err(`GroupBundle ${level}級`, `${TRIES}問のうち、ちがうパズルが${variety.size}問しかありません`);
  }
  for (const [id, stats] of contextStats) {
    console.log(`GroupBundle 3級：${id} ${stats.count}/${TRIES}問（${Math.round(stats.count / TRIES * 100)}%）`);
    console.log(`  出題例：${stats.examples.length ? [...new Set(stats.examples)].join("；") : "なし"}`);
    if (stats.count < 8) err(`GroupBundle 3級`, `場面のなかま「${id}」が${stats.count}/${TRIES}問しか出ません（8問以上必要）`);
  }
  for (const [level, stats] of synonymStats) {
    console.log(`GroupBundle ${level}級：似た意味の名詞 ${stats.count}/${TRIES}問（${Math.round(stats.count / TRIES * 100)}%）`);
    console.log(`  出題例：${stats.examples.length ? [...new Set(stats.examples)].join("；") : "なし"}`);
    if (stats.count < 20) err(`GroupBundle ${level}級`, `似た意味の名詞が${stats.count}/${TRIES}問しか出ません（20問以上必要）`);
  }
  // 全級ミックス：選んだ級に関係なく、3つの級すべてから出題できる
  for (let i = 0; i < TRIES; i++) {
    const p = BUNDLE.make("5", Rand.seeded(`check-mix-${i}`), WORDS, Rand.shuffle, "mix");
    if (!p) { err("GroupBundle 全級ミックス", `パズルを作れませんでした（${i}問目）`); break; }
    const all = p.groups.flatMap(g => g.words);
    if (p.groups.length !== 4 || all.length !== 16 || new Set(all.map(w => w.word)).size !== 16) err("GroupBundle 全級ミックス", "4つのなかま×4語（16語ちがう単語）になっていません");
    if (new Set(all.map(w => w.grade)).size !== 3) err("GroupBundle 全級ミックス", "5級・4級・3級の単語がそろっていません");
    const themes = p.groups.map(g => BUNDLE.THEMES.find(t => t.id === g.id));
    for (const g of p.groups) {
      const theme = BUNDLE.THEMES.find(t => t.id === g.id);
      for (const w of g.words) {
        if (!GRADES.includes(w.grade)) err("GroupBundle 全級ミックス", `${w.word} の級が正しくありません`);
        if (themes.filter(t => BUNDLE.fits(t, w.word)).length !== 1) err("GroupBundle 全級ミックス", `${w.word} の答えが1つに決まりません`);
      }
      if (theme.pairs) {
        const selected = new Set(g.words.map(w => w.word));
        const complete = theme.pairs.filter(pair => pair.every(word => selected.has(word)));
        if (complete.length !== 2 || g.words.length !== 4) err("GroupBundle 全級ミックス", "ペアのなかまは、そろった2組（4語）になっていません");
      }
      if (theme.pairs) for (const other of p.groups.filter(x => x.id !== g.id)) for (const w of other.words) if (pairThemeWords.get(g.id).has(w.word)) err("GroupBundle 全級ミックス", `「${theme.name}」が出た問題の別グループに関係語「${w.word}」が入っています`);
    }
  }

}

// ---- SquareKnot：共通の単語リストから盤面を作り、どの盤面も解答例で解けるか（knot/puzzles.js） ----
{
  const ctx = { WORDS };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "shared/rand.js"), "utf8") + "\n;this.Rand = Rand;", ctx, { filename: "shared/rand.js" });
  vm.runInContext(fs.readFileSync(path.join(root, "knot/puzzles.js"), "utf8") + "\n;this.KNOT = KNOT;", ctx, { filename: "knot/puzzles.js" });
  const { KNOT, Rand } = ctx, byWord = new Map(WORDS.map(w => [w.word, w]));
  const TRIES = 200;
  for (const level of GRADES) {
    const allowed = KNOT.LEVELS[level], boards = new Set(), lengths = {};
    for (let i = 0; i < TRIES; i++) {
      const p = KNOT.make(level, Rand.seeded(`check-knot-${level}-${i}`), WORDS, Rand.shuffle);
      const id = `SquareKnot ${level}級`;
      if (!p) { err(id, `盤面を作れませんでした（${i}問目）`); break; }
      const letters = p.sides.flat();
      if (p.sides.length !== 4 || p.sides.some(s => s.length !== 3) || new Set(letters).size !== 12) { err(id, "4つの辺×3文字（12種類の文字）になっていません"); continue; }
      const sol = p.solution.map(w => w.word);
      if (sol.length < 2 || sol.length > 4) err(id, `解答例が${sol.length}語です（2〜4語）`);
      if (new Set(sol.join("")).size !== 12) err(id, `解答例 ${sol.join("→")} で12文字を使い切れません`);
      for (let k = 1; k < sol.length; k++) if (sol[k][0] !== sol[k - 1].slice(-1)) err(id, `解答例 ${sol.join("→")} がしりとりでつながっていません`);
      for (const w of p.solution) {
        if (!KNOT.canForm(w.word, p.sideOf)) err(id, `解答例の「${w.word}」が盤面で作れません（同じ辺の文字が続く）`);
        if (!allowed.includes(w.grade)) err(id, `解答例の「${w.word}」（${w.grade}級）は${level}級の盤面に出せません`);
      }
      if (!p.solution.some(w => w.grade === level)) err(id, `解答例に${level}級の単語がありません`);
      for (const w of Object.keys(p.dict)) if (!byWord.has(w) || !KNOT.canForm(w, p.sideOf)) err(id, `答えとして受けつける「${w}」が単語リストにないか、盤面で作れません`);
      boards.add(p.sides.map(s => s.join("")).join("|"));
      lengths[sol.length] = (lengths[sol.length] || 0) + 1;
    }
    console.log(`SquareKnot ${level}級：${TRIES}問中ちがう盤面 ${boards.size}問・解答例の語数 ${Object.entries(lengths).map(([k, v]) => `${k}語×${v}`).join("・")}`);
    if (boards.size < TRIES * 0.95) err(`SquareKnot ${level}級`, `${TRIES}問のうち、ちがう盤面が${boards.size}問しかありません`);
  }
}

// 級をまたいで同じ意味の語（間違いではないが、確かめてほしい）
const jaMap = new Map();
for (const w of WORDS) { if (!w || !w.ja) continue; const k = w.ja.trim(); jaMap.set(k, [...(jaMap.get(k) || []), w.word]); }
for (const [ja, ws] of jaMap) if (ws.length > 1) note(ws.join(" / "), `意味が同じ「${ja}」です`);

const count = g => WORDS.filter(w => w && w.grade === g).length;
console.log(`単語 ${WORDS.length}語（5級 ${count("5")}・4級 ${count("4")}・3級 ${count("3")}）`);
if (notes.length) console.log(`\n注意 ${notes.length}件（確認してください。エラーではありません）\n` + notes.map(s => "  - " + s).join("\n"));
if (errors.length) {
  console.error(`\nエラー ${errors.length}件\n` + errors.map(s => "  ✗ " + s).join("\n"));
  process.exit(1);
}
console.log("\nエラーはありません ✓");
