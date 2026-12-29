#!/usr/bin/env node
// ThreeStep の問題データ（reading/questions.js）を機械的にチェックする。
// 使い方（リポジトリのルートで）: node tools/check-questions.mjs [questions.js のパス]
// エラーが1つでもあれば終了コード1で終わる（GitHub Actions で PR ごとに実行）。
// 「注意」は人の目で確かめてほしい箇所で、終了コードには影響しない。
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = process.argv.slice(2).find(a => !a.startsWith("--")) || path.join(root, "reading/questions.js");
const QUESTIONS = vm.runInNewContext(fs.readFileSync(file, "utf8") + "\n;QUESTIONS", {}, { filename: file });

// 級ごとの問題数。問題を増やす・減らすときは、ここを変える（PR の差分で、問題数を変えたことが分かるようにするため）。
// あわせて reading/index.html と README の「全◯問」「◯級（◯問）」も合わせる（このスクリプトがずれを見つける）。
const EXPECTED = { "5": 50, "4": 50, "3": 50 };
// 級ごとの語数の範囲（3文の合計）。reading/index.html の GRADES の説明と合わせる
const WORDS = { "5": [12, 23], "4": [16, 29], "3": [20, 35] };
// 正解と誤答の長さの比（正解だけが極端に長い／短いと、読まずに当てられる）
const LEN_RATIO = [0.6, 1.4];

const STOP = new Set(("a an the to of in on at for and or but is are was were be been it its they them their he she his her you your we our i my me us " +
  "with by from as that this these those who what when where why how do does did not no only very more much many some all any can could will would should " +
  "speaker so if than then there here just also too about into out up").split(" "));
const stem = w => w.replace(/(ing|ed|es|s)$/, "");
const words = s => s.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(w => w && !STOP.has(w)).map(stem);
const countWords = s => s.trim().split(/\s+/).length;

const errors = [], notes = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const note = (id, msg) => notes.push(`${id}: ${msg}`);
const isStrArr = (a, n) => Array.isArray(a) && a.length === n && a.every(x => typeof x === "string" && x.trim());

if (!Array.isArray(QUESTIONS) || !QUESTIONS.length) { console.error("QUESTIONS が配列ではありません"); process.exit(1); }

const seen = new Set();
for (const q of QUESTIONS) {
  const id = q && q.id || "(id なし)";

  // ---- 形式 ----
  if (typeof q.id !== "string" || !/^g[345]-\d+$/.test(q.id)) { err(id, "id は g5-1 のような形にしてください"); continue; }
  if (seen.has(q.id)) err(id, "id が重複しています");
  seen.add(q.id);
  if (!WORDS[q.grade]) { err(id, `grade が "5" "4" "3" のどれでもありません（${q.grade}）`); continue; }
  if (q.id[1] !== q.grade) err(id, `id の級（${q.id[1]}）と grade（${q.grade}）が違います`);
  for (const k of ["icon", "topic", "question"]) if (typeof q[k] !== "string" || !q[k].trim()) err(id, `${k} がありません`);
  if (!Array.isArray(q.grammar) || !q.grammar.length) err(id, "grammar がありません");
  let ok = true;
  for (const k of ["sentences", "slashes", "translations"]) if (!isStrArr(q[k], 3)) { err(id, `${k} は3つの文にしてください`); ok = false; }
  if (!isStrArr(q.choices, 3)) { err(id, "choices は3つにしてください"); ok = false; }
  if (![0, 1, 2].includes(q.answerIndex)) { err(id, "answerIndex は 0〜2 にしてください"); ok = false; }
  if (!Array.isArray(q.evidence) || !q.evidence.length || q.evidence.some(i => ![0, 1, 2].includes(i)) || new Set(q.evidence).size !== q.evidence.length) {
    err(id, "evidence は 0〜2 の文番号を1つ以上（重複なし）にしてください"); ok = false;
  }
  if (!Array.isArray(q.keywords) || !q.keywords.length || q.keywords.some(k => !k || typeof k.word !== "string" || typeof k.meaning !== "string" || !k.word.trim() || !k.meaning.trim())) {
    err(id, "keywords は { word, meaning } を1つ以上にしてください");
  }
  if (!ok) continue;

  // ---- スラッシュ：/ を外すと本文と一致する ----
  q.slashes.forEach((s, i) => {
    if (!s.includes("/") && countWords(s) > 5) note(id, `${i + 1}文目（${countWords(s)}語）のスラッシュに区切りがありません`);
    const plain = s.replace(/\s*\/\s*/g, " ").replace(/\s+/g, " ").trim();
    if (plain !== q.sentences[i]) err(id, `${i + 1}文目のスラッシュを外した文が本文と違います\n    本文:   ${q.sentences[i]}\n    外した: ${plain}`);
  });

  // ---- 語数 ----
  const n = countWords(q.sentences.join(" ")), [lo, hi] = WORDS[q.grade];
  if (n < lo || n > hi) err(id, `${n}語です（${q.grade}級は${lo}〜${hi}語）`);

  // ---- 選択肢 ----
  const lower = q.choices.map(c => c.trim().toLowerCase());
  if (new Set(lower).size !== 3) err(id, "選択肢が重複しています");
  if (!q.choices.every(c => /[.?!]$/.test(c.trim()))) err(id, "選択肢の終わりにピリオドなどがありません");
  const correct = q.choices[q.answerIndex].length, others = q.choices.filter((_, i) => i !== q.answerIndex).map(c => c.length);
  if (correct > Math.max(...others) * LEN_RATIO[1]) err(id, `正解だけが長すぎます（${q.choices.map(c => c.length).join("/")}文字）`);
  if (correct < Math.min(...others) * LEN_RATIO[0]) err(id, `正解だけが短すぎます（${q.choices.map(c => c.length).join("/")}文字）`);

  // ---- 根拠：根拠の文が、正解や質問とつながっているか ----
  // 根拠の文に正解の語も質問の語もなく、ほかの文に正解の語があるときは、根拠の番号の間違いを疑う。
  // 根拠の文が代名詞（them など）で正解を指すことがあるので、質問の語があれば「注意」にとどめる。
  const qWords = new Set(words(q.question));
  const ans = new Set(words(q.choices[q.answerIndex]).filter(w => !qWords.has(w)));
  const ansScore = q.sentences.map(s => words(s).filter(w => ans.has(w)).length);
  const qScore = q.sentences.map(s => words(s).filter(w => qWords.has(w)).length);
  const ev = q.evidence, evLabel = ev.map(i => i + 1).join("・");
  const evAns = Math.max(...ev.map(i => ansScore[i])), evQ = Math.max(...ev.map(i => qScore[i]));
  const other = ansScore.map((v, i) => ev.includes(i) ? -1 : v), otherBest = Math.max(...other), otherAt = other.indexOf(otherBest) + 1;
  if (ans.size && evAns === 0 && otherBest > 0) {
    if (evQ === 0) err(id, `根拠（${evLabel}文目）に正解の語も質問の語もなく、${otherAt}文目に正解の語があります。根拠の文番号を確かめてください`);
    else note(id, `根拠（${evLabel}文目）に正解の語がなく、${otherAt}文目にあります（代名詞で指しているなら、${otherAt}文目も根拠に入れるか確かめてください）`);
  } else if (ans.size && otherBest >= evAns + 2) note(id, `正解の語が、根拠（${evLabel}文目）より${otherAt}文目に多く出てきます`);

  // ---- カギになる単語が本文にあるか（活用・「〜」・one's などがあるので注意だけ） ----
  const body = q.sentences.join(" ").toLowerCase();
  for (const k of q.keywords) {
    const head = k.word.toLowerCase().replace(/\(.*?\)/g, "").replace(/[~〜]/g, "").replace(/one's/g, "").trim().split(/\s+/)[0];
    // 活用（writing・opportunities など）を許すため、語の頭の部分で探す
    const part = head.length > 4 ? head.slice(0, Math.max(4, head.length - 3)) : head.replace(/e$/, "");
    if (part && !body.includes(part)) note(id, `カギになる単語「${k.word}」が本文に見つかりません`);
  }
}

// ---- 文法のタグ：決めた言い方だけを使う ----
// 「when」「接続詞when」「when節」のように同じものを別の言い方で書かないため、使ってよいタグをここに決めておく。
// あとで、まちがえた問題の文法タグから ThinkTrace の同じ考え方の問題へ案内するときの、対応表の入口にもなる。
// 新しいタグが必要なときは、ここに足す（同じ意味のタグがすでにあれば、そちらを使う）。
const GRAMMAR_TAGS = new Set(["現在形", "三人称単数", "be動詞", "代名詞", "複数形", "否定文", "疑問詞", "現在進行形", "can", "want to", "like to", "like ～ing", "enjoy ～ing", "keep ～ing", "need", "need to", "let's", "help＋人＋動詞", "teach＋人＋物", "start", "頻度副詞", "every day", "every ～", "never", "前置詞", "with", "for", "from", "for free", "each", "and", "so", "before", "when", "if", "because", "because of", "although", "while", "even", "even if", "whether", "接続詞that", "接続副詞", "副詞", "That is why", "That is the reason", "過去形", "will", "be going to", "must", "have to", "should", "比較級", "最上級", "more than", "most", "不定詞", "動名詞", "in order to", "so that", "by ～ing", "instead of", "not only A but also", "take（時間が）かかる", "encourage", "受動態", "現在完了", "現在分詞", "過去分詞", "形容詞的分詞", "関係代名詞who", "関係代名詞that", "関係代名詞what", "目的格関係代名詞", "関係代名詞省略", "間接疑問文", "形式主語"]);
for (const q of QUESTIONS) {
  if (!q || !Array.isArray(q.grammar)) continue;
  for (const t of q.grammar) if (!GRAMMAR_TAGS.has(t)) err(q.id, `文法のタグ「${t}」は決めた言い方にありません（同じ意味のタグを使うか、tools/check-questions.mjs の GRAMMAR_TAGS に足してください）`);
  if (new Set(q.grammar).size !== q.grammar.length) err(q.id, "文法のタグが重複しています");
}

// ---- 文法のタグが本文に合っているか（言葉で決まるタグだけ） ----
// タグは「文法のポイント」として画面に出て、ThinkTrace の考え方への案内にも使う。本文にない文法のタグは付けない。
// 例：every Saturday は「頻度副詞」ではなく「every ～」。質問文の疑問詞は本文の「疑問詞」には数えない。
const TAG_WORDS = {
  "頻度副詞": /\b(always|usually|often|sometimes|never|seldom|rarely)\b/,
  "疑問詞": /\b(what|who|whom|whose|where|when|why|how|which)\b/,
  "can": /\b(can|cannot|could)\b|\bcan't\b|\bcouldn't\b/,
  "will": /\bwill\b|'ll\b|\bwon't\b/,
  "must": /\bmust\b/, "should": /\bshould\b/, "have to": /\b(have|has|had) to\b/,
  "be going to": /\b(am|is|are|was|were|'m|'re|'s)( not)? going to\b/,
  "want to": /\bwant(s|ed)? to\b/, "need to": /\bneed(s|ed)? to\b/, "let's": /\blet's\b/,
  // 「because of」「so that」を、それぞれ単独の「because」「so」と誤判定しない。
  "because": /\bbecause\b(?!\s+of\b)/, "because of": /\bbecause of\b/,
  "so": /\bso\b(?!\s+that\b)/, "before": /\bbefore\b/,
  "when": /\bwhen\b/, "if": /\bif\b/, "although": /\balthough\b/, "while": /\bwhile\b/,
  "and": /\band\b/, "with": /\bwith\b/, "for": /\bfor\b/, "from": /\bfrom\b/, "each": /\beach\b/,
  "never": /\bnever\b/, "every day": /\bevery day\b/, "every ～": /\bevery \w+/,
  "for free": /\bfor free\b/, "more than": /\bmore than\b/, "instead of": /\binstead of\b/,
};

// 「because」と「because of」、「so」と「so that」は別の文法タグ。
// 片方の語句を含むだけで、もう片方のタグまで通してしまわないことを確かめる。
const TAG_WORD_TESTS = [
  ["because", "I stayed home because of the rain.", false],
  ["because", "I stayed home because it rained.", true],
  ["because of", "I stayed home because of the rain.", true],
  ["so", "I saved money so that I could travel.", false],
  ["so", "It was late, so I went home.", true],
];
for (const [tag, sentence, expected] of TAG_WORD_TESTS) {
  if (TAG_WORDS[tag].test(sentence) !== expected) {
    err("文法タグ検査", `「${tag}」の判定が正しくありません: ${sentence}`);
  }
}

for (const q of QUESTIONS) {
  if (!q || !Array.isArray(q.grammar) || !Array.isArray(q.sentences)) continue;
  const text = q.sentences.join(" ").toLowerCase().replace(/’/g, "'");
  for (const t of q.grammar) if (TAG_WORDS[t] && !TAG_WORDS[t].test(text)) err(q.id, `文法のタグ「${t}」に当たる言葉が本文にありません（本文に合うタグにしてください）`);
}


// ---- ThreeStep から ThinkTrace への案内対応表 ----
// 新しい文法タグを追加したら reading/thinktrace-links.js にも必ず追加する（null も可）。
const linksFile = path.join(root, "reading/thinktrace-links.js");
const links = fs.existsSync(linksFile)
  ? vm.runInNewContext(fs.readFileSync(linksFile, "utf8") + "\n;THINKTRACE_LINKS", {}, { filename: linksFile })
  : null;
const thinkTraceFile = path.join(root, "index.html");
const thinkTraceHtml = fs.existsSync(thinkTraceFile) ? fs.readFileSync(thinkTraceFile, "utf8") : null;
let thinkTraceGrades = null;
if (thinkTraceHtml) {
  const at = thinkTraceHtml.indexOf("const GRADES=");
  if (at >= 0) {
    const begin = at + "const GRADES=".length;
    let depth = 0, end = -1, quote = "", escaped = false;
    for (let i = begin; i < thinkTraceHtml.length; i++) {
      const c = thinkTraceHtml[i];
      if (quote) { if (escaped) escaped = false; else if (c === "\\") escaped = true; else if (c === quote) quote = ""; continue; }
      if (c === '"' || c === "'" || c === "`") { quote = c; continue; }
      if (c === "{") depth++;
      else if (c === "}" && --depth === 0) { end = i + 1; break; }
    }
    if (end > 0) thinkTraceGrades = vm.runInNewContext("(" + thinkTraceHtml.slice(begin, end) + ")");
  }
}
if (!links || typeof links !== "object" || !thinkTraceGrades) err("案内対応表", "reading/thinktrace-links.js または index.html の GRADES を読み取れません");
else {
  for (const t of GRAMMAR_TAGS) if (!Object.prototype.hasOwnProperty.call(links, t)) err("案内対応表", `文法タグ「${t}」が対応表にありません（案内しない場合も null を指定してください）`);
  for (const t of Object.keys(links)) if (!GRAMMAR_TAGS.has(t)) err("案内対応表", `対応表のタグ「${t}」は GRAMMAR_TAGS にありません`);
  for (const [tag, byGrade] of Object.entries(links)) {
    if (byGrade === null) continue;
    if (!byGrade || typeof byGrade !== "object" || Array.isArray(byGrade)) { err("案内対応表", `「${tag}」は null または級ごとの対応表にしてください`); continue; }
    for (const [sourceGrade, dest] of Object.entries(byGrade)) {
      if (!["5", "4", "3"].includes(sourceGrade)) { err("案内対応表", `「${tag}」の問題の級「${sourceGrade}」は不正です`); continue; }
      if (!Array.isArray(dest) || dest.length !== 2 || !["5", "4", "3"].includes(String(dest[0])) || typeof dest[1] !== "string") { err("案内対応表", `「${tag}」の${sourceGrade}級の案内先は [級, 考え方] にしてください`); continue; }
      if (+dest[0] < +sourceGrade) err("案内対応表", `「${tag}」の${sourceGrade}級から、より難しい${dest[0]}級へ案内しています`);
      const items = thinkTraceGrades[String(dest[0])]?.groups?.flatMap(g => g.items) || [];
      if (!items.includes(dest[1])) err("案内対応表", `「${tag}」の案内先「${dest[1]}」が ThinkTrace の${dest[0]}級にありません`);
    }
  }
  // ThinkTrace の出題データ（RAW5・RAW4・RAW）から、考え方ごとの問題数を数える。
  // 案内文には「3問」と表示するため、どの案内先にも最低3問必要。
  const readRaw = name => {
    const marker = `const ${name}=`;
    const at = thinkTraceHtml.indexOf(marker);
    if (at < 0) return null;
    const begin = at + marker.length;
    let depth = 0, end = -1, quote = "", escaped = false;
    for (let i = begin; i < thinkTraceHtml.length; i++) {
      const c = thinkTraceHtml[i];
      if (quote) { if (escaped) escaped = false; else if (c === "\\") escaped = true; else if (c === quote) quote = ""; continue; }
      if (c === '"' || c === "'" || c === "`" ) { quote = c; continue; }
      if (c === "[") depth++;
      else if (c === "]" && --depth === 0) { end = i + 1; break; }
    }
    return end > 0 ? vm.runInNewContext("(" + thinkTraceHtml.slice(begin, end) + ")") : null;
  };
  const rawByGrade = { "5": readRaw("RAW5"), "4": readRaw("RAW4"), "3": readRaw("RAW") };
  if (Object.values(rawByGrade).some(x => !Array.isArray(x))) err("案内対応表", "ThinkTrace の問題データ（RAW5・RAW4・RAW）を読み取れません");
  else {
    const destinations = new Map();
    for (const byGrade of Object.values(links)) if (byGrade) for (const dest of Object.values(byGrade)) destinations.set(JSON.stringify(dest), dest);
    for (const [g, skill] of destinations.values()) {
      const count = rawByGrade[g].filter(q => q[0] === skill).length;
      if (count < 3) err("案内対応表", `${g}級「${skill}」は${count}問です（案内文に3問と表示するため、3問以上必要です）`);
    }
    console.log(`ThinkTrace の案内先：${destinations.size}種類（すべて3問以上）`);
  }

  const perQuestion = QUESTIONS.map(q => {
    const found = [];
    for (const tag of q.grammar || []) {
      const dest = links[tag] && links[tag][q.grade];
      if (dest) { const key = JSON.stringify(dest); if (!found.some(x => x.key === key)) found.push({ key, dest }); }
    }
    return { q, found };
  });
  const zero = perQuestion.filter(x => !x.found.length).length;
  const countsByGrade = Object.fromEntries(["5", "4", "3"].map(g => [g, perQuestion.filter(x => x.q.grade === g).reduce((a, x) => (a[x.found.length] = (a[x.found.length] || 0) + 1, a), {})]));
  console.log("ThinkTraceへの案内先（問題ごとの重複を除く）\n" + Object.entries(countsByGrade).map(([g, c]) => `  ${g}級：${Object.entries(c).sort((a,b)=>+a[0]-+b[0]).map(([n,v])=>`${n}個 ${v}問`).join("・")}`).join("\n") + `\n  案内先が0個の問題：${zero}問`);
}

// ---- 質問の種類：同じ種類ばかりにしない・複数文をつなげて読む問題を入れる ----
// multiSentence は、人が本文を読み、複数の文がそろわないと答えを特定できない問題だけに付ける。
// evidence は、その答えに必要な最小限の文番号。複数文の指定と multiSentence の食い違いを検査する。
// このフラグは内容の正しさを自動判定するものではないため、問題ごとの目視確認も続ける。
// 質問の最初の語（What・Who・Where・When・Why・How など）で種類を数える。
const MAX_ONE_KIND = 0.5;   // 1つの種類は、その級の問題の半分まで
const MIN_MULTI = 0.15;     // 複数文をつなげて読む必要がある問題を、その級の15%以上
const kindOf = q => String(q.question || "").trim().split(/\s+/)[0];
const kindSummary = [];
for (const g of ["5", "4", "3"]) {
  const qs = QUESTIONS.filter(q => q && q.grade === g);
  if (!qs.length) continue;
  const kinds = {};
  for (const q of qs) kinds[kindOf(q)] = (kinds[kindOf(q)] || 0) + 1;
  const [top, topN] = Object.entries(kinds).sort((a, b) => b[1] - a[1])[0];
  if (topN > qs.length * MAX_ONE_KIND) err(`${g}級`, `質問の${Math.round(topN / qs.length * 100)}%（${topN}問）が ${top} です。1つの種類は半分までにしてください`);
  for (const q of qs) {
    const evidenceCount = Array.isArray(q.evidence) ? q.evidence.length : 0;
    if (q.multiSentence !== undefined && typeof q.multiSentence !== "boolean") err(q.id, "multiSentence は true / false で指定してください");
    if (evidenceCount > 1 && q.multiSentence !== true) err(q.id, "根拠が複数文ですが multiSentence: true がありません。複数文が本当に必要か確認してください");
    if (q.multiSentence === true && evidenceCount < 2) err(q.id, "multiSentence: true ですが、根拠が2文未満です");
  }
  const multi = qs.filter(q => q.multiSentence === true).length;
  if (multi < Math.ceil(qs.length * MIN_MULTI)) err(`${g}級`, `複数文をつなげて読む問題が${multi}問です（${Math.ceil(qs.length * MIN_MULTI)}問以上にしてください）`);
  kindSummary.push(`${g}級：${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join("・")}（複数文をつなげて読む問題 ${multi}問）`);
}

// ---- 級に合わない文法（4級・5級） ----
// レビューでよく見つかった「上の級の文法」を、本文の言葉の並びで見つける。完全ではないが、見つかったものはエラーにする。
// 3級は制限しない。5級は4級の文法（過去形・未来・比較・must など）も使わない。
// 足すときは GRAMMAR_LEVEL_TESTS に、止めたい文と止めたくない文の例を足す。
// 現在完了・受け身でよく使う不規則な過去分詞。read は have / has / be の後だけで判定する。
const IRREGULAR_PP = "been|done|seen|gone|eaten|written|taken|given|known|found|told|heard|lost|met|bought|brought|built|caught|kept|sent|spent|taught|thought|won|begun|broken|chosen|driven|forgotten|grown|spoken|stolen|worn|flown|drawn|sung|swum|become|read|made|said|had|paid|left|stood|understood|held|run";
// 「be＋〜ed」でも、気持ちやようすを表す形容詞は受け身に数えない
const ED_ADJ = "tired|excited|interested|surprised|bored|worried|pleased|scared|married|closed|crowded|confused|disappointed|amazed|satisfied|relaxed|shocked|surprised|finished|named|called";
const LEVEL_RULES = [
  { name: "名詞のあとに置く過去分詞（a dog named Pochi など）", grades: ["5", "4"], re: /\b(named|called)\s+[A-Z]/ },
  { name: "現在完了（have＋過去分詞）", grades: ["5", "4"], re: new RegExp("\\b(have|has|haven't|hasn't)\\s+(never\\s+|ever\\s+|just\\s+|already\\s+|not\\s+)?(\\w{3,}ed|" + IRREGULAR_PP + ")\\b", "i") },
  { name: "関係代名詞を省いた形（the fruit Mika bought など）", grades: ["5", "4"], re: /\b([Tt]he|[Aa]n?)\s+[a-z]+\s+[A-Z][a-z]+(?:'s\s+[a-z]+)?\s+(?:did not\s+|does not\s+)?(?:has|have|had|bought|took|made|takes|likes|wants|uses|gets|[a-z]{2,}ed)\b/ },
  // 名詞＋代名詞（I・you・we・they・he・she）＋動詞（vegetables they grow・the book I read）。選択肢のような短い名詞句ごと、または the・some などのあとで見つける。
  { name: "関係代名詞を省いた形（vegetables they grow など）", grades: ["5", "4"], re: /^(?!(?:Yes|No|Now|Then|So|And|But|Because|When|If|Today|Here|There|Maybe|Sometimes|Often|Always|Usually|Please|Every|After|Before|How|What|Where|When|Why|Who|Which)\b)(?:(?:The|A|An|Some|Many|Two|Three)\s+)?(?:[A-Za-z]+\s+)?[A-Za-z]+\s+(I|you|we|they|he|she)\s+[a-z]+\.?$|\b(?:the|some|many)\s+[a-z]+\s+(I|you|we|they|he|she)\s+(?:grow|grows|make|makes|have|has|like|likes|want|wants|use|uses|buy|buys|eat|eats|need|needs|read|reads|see|sees|play|plays|cook|cooks|love|loves)\b/ },
  { name: "関係代名詞（who・which・whose）", grades: ["5", "4"], re: /\b[a-z]+\s+(who|which|whose)\s+[a-z]+/i },
  { name: "文の中に入れる疑問文（間接疑問）", grades: ["5", "4"], re: /\b(know|knows|knew|tell|tells|told|ask|asks|asked|wonder|wonders|show|shows|showed|learn|learns|learned|understand|understands)\s+([a-z]+\s+)?(how|what|where|when|why|who|which)\s+(?!to\b)\w+/i },
  { name: "人に〜するように言う・頼む（ask・tell・want 人 to）", grades: ["5", "4"], re: /\b(ask|asks|asked|tell|tells|told|want|wants|wanted)\s+(me|him|her|us|them|you|[A-Z][a-z]+|(?:the|a|an|my|your|his|her|our|their)\s+(?:[a-z]+\s+)?(?:children|child|students|student|friends|friend|brother|sister|mother|father|parents|teacher|teachers|classmates|family|members|people|boy|girl|team|players|visitors|son|daughter))\s+to\b/ },
  { name: "受け身（be＋過去分詞）", grades: ["5", "4"], re: new RegExp("\\b(is|are|was|were|be|been|being)\\s+(?!(?:" + ED_ADJ + ")\\b)(\\w{3,}ed|" + IRREGULAR_PP + ")\\b", "i") },
  { name: "過去形", grades: ["5"], re: /\b(was|were|did|didn't|went|came|saw|got|had|made|took|ate|bought|gave|said|told|met|felt|wanted|liked|played|visited|watched|started|lived|loved|helped|walked|studied|tried|stayed|enjoyed|cleaned|finished|opened|looked|talked|used|decided|moved|cooked|showed|worked|found|wrote|ran|drank|slept|woke|broke|drove|rode|swam|sang|sat|stood|kept|taught|thought|paid|sent|spent|built|caught|held|understood)\b/i },
  { name: "未来（will・be going to）", grades: ["5"], re: /\b(will|won't|going to)\b|'ll\b/i },
  { name: "比較級・最上級", grades: ["5"], re: /\b(\w+er than|more \w+ than|the \w+est|the most)\b/i },
  { name: "must・have to・should", grades: ["5"], re: /\b(must|have to|has to|had to|should)\b/i },
  // 5級で使ってよい「〜すること」は、決まった言い方の want to・like to・like 〜ing・love 〜ing だけ（docs/threestep-prompt.md）。
  // enjoy 〜ing・stop 〜ing や hope to・need to などは4級（中2）で学ぶので、5級では使わない。
  { name: "動名詞・不定詞（want to・like to・like 〜ing・love 〜ing のほか）", grades: ["5"], re: /\b(enjoys?|finish(?:es)?|stops?|starts?|begins?|practices?|keeps?)\s+(?!(?:morning|evening|something|nothing|everything|anything|thing)\b)\w{2,}ing\b|\b(hopes?|tries|try|decides?|needs?|plans?|wish(?:es)?|learns?|forgets?|remembers?|starts?|begins?)\s+to\s+(?!(?:school|the|a|an|my|your|his|her|our|their|me|him|us|them|bed|class|home)\b)[a-z]+/i },
];
const GRAMMAR_LEVEL_TESTS = [
  ["5", "Rina has a dog named Pochi.", true],
  ["4", "Students can bring books they have finished reading.", true],
  ["4", "I have read this book.", true],
  ["4", "The old bridge was made of stone.", true],
  ["4", "Rina who lives next door is my friend.", true],
  ["4", "The fruit Mika bought.", true],
  ["4", "The dog Tom's friend has.", true],
  ["4", "Tom's friend's dog.", false],
  ["4", "On Sunday, Ken played tennis.", false],
  ["4", "The librarian asked her to bring it back.", true],
  ["4", "The teacher asked the children to wait.", true],
  ["4", "My mother told my younger brother to be careful.", true],
  ["4", "He tells visitors how the pandas live.", true],
  ["4", "His sister showed him how to add water.", false],
  ["4", "The children asked to play outside.", false],
  ["4", "I was tired after the game.", false],
  ["4", "The room was cleaned by the students.", true],
  ["4", "I have a red bag.", false],
  ["5", "I want to build more rockets.", false],
  ["5", "I visited the zoo.", true],
  ["5", "I ran to the bus stop.", true],
  ["5", "I drank some water.", true],
  ["5", "Turn left at the station.", false],
  ["4", "I want a new bike to go to school.", false],
  ["4", "She wants her friends to come.", true],
  ["4", "I visited the zoo.", false],
  ["5", "I enjoy playing tennis.", true],
  ["5", "She stops talking.", true],
  ["5", "I hope to see you again.", true],
  ["5", "We need to go home.", true],
  ["5", "I like playing tennis.", false],
  ["5", "I love singing.", false],
  ["5", "I like to read books.", false],
  ["5", "I want to play soccer.", false],
  ["5", "The bus stops near the building.", false],
  ["5", "I need some water.", false],
  ["5", "I need to work hard.", true],
  ["5", "I enjoy building models.", true],
  ["4", "I enjoy playing tennis.", false],
  ["5", "Vegetables they grow.", true],
  ["4", "The book I read.", true],
  ["4", "I like the songs we play at school.", true],
  ["5", "How we feel.", false],
  ["5", "Two kinds of vegetables.", false],
  ["5", "Yes, they do.", false],
  ["5", "Now we eat lunch.", false],
  ["5", "Because they grow.", false],
  ["5", "I know they play tennis.", false],
];
// 公開ずみの問題で、本文（sentences）を変えられないために残す例外（id と、ゆるす決まりの名前）。
// 新しい問題には足さない。例外が要らなくなったら、ここから消す（使われていない例外はエラーにする）。
const LEVEL_EXCEPTIONS = {
  "g5-25": ["動名詞・不定詞（want to・like to・like 〜ing・love 〜ing のほか）"], // I enjoy connecting different countries.（答えに使わない3文目）
};
const levelHit = (grade, text) => LEVEL_RULES.find(r => r.grades.includes(grade) && r.re.test(text));
for (const [grade, sentence, expected] of GRAMMAR_LEVEL_TESTS) {
  if (!!levelHit(grade, sentence) !== expected) err("級の文法の検査", `${grade}級で「${sentence}」の判定が正しくありません`);
}
const usedExceptions = new Set();
for (const q of QUESTIONS) {
  if (!q || !Array.isArray(q.sentences) || !Array.isArray(q.choices)) continue;
  // 例外は本文（sentences）にだけ効かせる。選択肢は、本文と同じ文でも例外にしない。
  for (const [texts, isBody] of [[q.sentences, true], [q.choices, false]]) {
    for (const s of texts) {
      for (const rule of LEVEL_RULES.filter(r => r.grades.includes(q.grade) && r.re.test(s))) {
        if (isBody && (LEVEL_EXCEPTIONS[q.id] || []).includes(rule.name)) { usedExceptions.add(q.id + "|" + rule.name); continue; }
        err(q.id, `${q.grade}級では使わない文法「${rule.name}」があります：${s}`);
      }
    }
  }
}
for (const [id, names] of Object.entries(LEVEL_EXCEPTIONS)) {
  for (const name of names) {
    if (!LEVEL_RULES.some(r => r.name === name)) err(id, `LEVEL_EXCEPTIONS の決まりの名前「${name}」が LEVEL_RULES にありません`);
    else if (!usedExceptions.has(id + "|" + name)) err(id, `LEVEL_EXCEPTIONS の「${name}」は、もう使われていません（消してください）`);
  }
}

// ---- 新しく足した問題だけに出す注意（丸写し・似た場面） ----
// origin/main にない問題を「新しい問題」として、人の目で確かめてほしいところを知らせる（エラーにはしない）。
// 今ある問題もまとめて見たいときは --report を付けて実行する。
const REPORT = process.argv.includes("--report");
const SIMILAR = 0.35;   // 本文の大事な言葉の重なり（0〜1）。これ以上なら「場面が似ている」
const contentWords = s => new Set(words(s).filter(w => w.length > 2));
const norm = s => " " + s.toLowerCase().replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim() + " ";
const copiedAnswer = q => {
  const a = norm(q.choices[q.answerIndex]).trim();
  return a.split(" ").length >= 2 && norm(q.sentences.join(" ")).includes(" " + a + " ");
};
const similarity = (a, b) => { const inter = [...a].filter(x => b.has(x)); return { j: inter.length / (a.size + b.size - inter.length || 1), inter }; };
let published = null;
try {
  const { execSync } = await import("node:child_process");
  const src = execSync("git show origin/main:reading/questions.js", { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString();
  published = new Set(vm.runInNewContext(src + "\n;QUESTIONS", {}).map(q => q.id));
} catch (e) { /* origin/main が読めないとき（手元に main がないなど）は、新しい問題の注意を出さない */ }
const valid = QUESTIONS.filter(q => q && /^g[345]-\d+$/.test(q.id || "") && isStrArr(q.sentences, 3) && isStrArr(q.choices, 3) && [0, 1, 2].includes(q.answerIndex));
const fresh = published ? valid.filter(q => !published.has(q.id)) : [];
const textOf = new Map(valid.map(q => [q.id, contentWords(q.sentences.join(" "))]));
for (const q of fresh) {
  if (copiedAnswer(q)) note(q.id, `正解「${q.choices[q.answerIndex]}」が本文の言葉そのままです。本文の言いかえにできないか確かめてください`);
  for (const o of valid) {
    if (o.id === q.id) continue;
    const { j, inter } = similarity(textOf.get(q.id), textOf.get(o.id));
    if (j >= SIMILAR) note(q.id, `${o.id} と場面が似ています（共通の言葉：${inter.join(", ")}）`);
  }
}
if (REPORT) {
  const W = vm.runInNewContext(fs.readFileSync(path.join(root, "shared/words.js"), "utf8") + "\n;WORDS", {});
  const gradeOf = new Map(W.map(w => [w.word, w.grade]));
  const forms = t => {
    const o = [t];
    if (t.endsWith("ies") || t.endsWith("ied")) o.push(t.slice(0, -3) + "y");
    if (t.endsWith("es")) o.push(t.slice(0, -2));
    if (t.endsWith("s")) o.push(t.slice(0, -1));
    if (t.endsWith("ed")) { o.push(t.slice(0, -2), t.slice(0, -1)); if (/(.)\1ed$/.test(t)) o.push(t.slice(0, -3)); }
    if (t.endsWith("ing")) { o.push(t.slice(0, -3), t.slice(0, -3) + "e"); if (/(.)\1ing$/.test(t)) o.push(t.slice(0, -4)); }
    return o;
  };
  const outside = new Map();
  for (const q of valid) for (const t of (q.sentences.join(" ") + " " + q.choices.join(" ")).toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/)) {
    if (!t || t.length < 3 || STOP.has(t) || forms(t).some(f => gradeOf.has(f) || STOP.has(f))) continue;
    if (!outside.has(t)) outside.set(t, new Set());
    outside.get(t).add(q.grade);
  }
  const copies = valid.filter(copiedAnswer);
  const pairs = [];
  for (let i = 0; i < valid.length; i++) for (let k = i + 1; k < valid.length; k++) {
    const { j, inter } = similarity(textOf.get(valid[i].id), textOf.get(valid[k].id));
    if (j >= SIMILAR) pairs.push(`${valid[i].id} と ${valid[k].id}（${inter.join(", ")}）`);
  }
  console.log(`\n---- 報告（--report） ----`);
  console.log(`正解が本文の言葉そのまま：${copies.length}問\n  ${copies.map(q => `${q.id}「${q.choices[q.answerIndex]}」`).join("\n  ")}`);
  console.log(`場面が似ている組（重なり ${SIMILAR} 以上）：${pairs.length}組\n  ${pairs.join("\n  ")}`);
  const list = [...outside].sort((a, b) => a[0].localeCompare(b[0])).map(([w, gs]) => `${w}(${[...gs].sort().reverse().join("")})`);
  for (const g of ["5", "4", "3"]) console.log(`${g}級の場面の一覧（新しい問題がこれと重ならないように、問題づくりのときに渡す）\n  ${valid.filter(q => q.grade === g).map(q => `${q.id}［${q.topic}］${q.sentences[0]}`).join("\n  ")}`);
  console.log(`共通の単語リストにない語（単語を足すときの候補。かっこは出てくる級）：${list.length}語\n  ${list.join(" ")}`);
}

// ---- 全体：問題数と id のつながり ----
const byGrade = g => QUESTIONS.filter(q => q && q.grade === g);
const total = Object.values(EXPECTED).reduce((a, b) => a + b, 0);
if (QUESTIONS.length !== total) err("全体", `問題が${QUESTIONS.length}問あります（決めた数は${total}問）。増やす・減らすときは、このスクリプトの EXPECTED も変えてください`);
for (const [g, n] of Object.entries(EXPECTED)) {
  const have = byGrade(g);
  if (have.length !== n) err(`${g}級`, `${have.length}問あります（決めた数は${n}問）`);
  // id は学習記録（正解済み・★・まちがえた問題）のキーなので、公開した id を消すと、その問題の記録とカードが消える。
  // g5-1 から g5-30 のように、1から順に欠けずに並んでいることを確かめる
  const nums = new Set(have.map(q => q.id).filter(id => /^g[345]-\d+$/.test(id)).map(id => +id.split("-")[1]));
  const lost = [], extra = [];
  for (let i = 1; i <= n; i++) if (!nums.has(i)) lost.push(`g${g}-${i}`);
  for (const i of nums) if (i < 1 || i > n) extra.push(`g${g}-${i}`);
  if (lost.length) err(`${g}級`, `id がありません：${lost.join(", ")}（公開した問題の id を消すと、その問題の学習記録とカードが消えます）`);
  if (extra.length) err(`${g}級`, `id が1〜${n}の範囲の外です：${extra.join(", ")}（問題を増やしたなら EXPECTED も変えてください）`);
}

// ---- 全体：ページと README に書いた問題数がデータと合っているか ----
const counts = { 全: QUESTIONS.length, ...Object.fromEntries(Object.keys(EXPECTED).map(g => [g, byGrade(g).length])) };
function checkDocCounts(label, text) {
  for (const m of text.matchAll(/全(\d+)問/g)) if (+m[1] !== counts.全) err(label, `「${m[0]}」と書かれていますが、データは${counts.全}問です`);
  for (const m of text.matchAll(/([345])級\s*[（(]?\s*(\d+)問/g)) if (+m[2] !== counts[m[1]]) err(label, `「${m[0]}」と書かれていますが、データの${m[1]}級は${counts[m[1]]}問です`);
}
const readIf = p => fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
const page = readIf(path.join(root, "reading/index.html"));
if (page) checkDocCounts("reading/index.html", page);
const readme = readIf(path.join(root, "README.md"));
// README は ThreeStep の節だけを見る（ThinkTrace の節にも「5級 76問」などがあるため）
const sec = readme && readme.match(/^## ThreeStep[\s\S]*?(?=^## (?!#))/m);
if (sec) checkDocCounts("README.md（ThreeStep の節）", sec[0]);
else if (readme) note("README.md", "ThreeStep の節が見つからないので、問題数の記載を確かめられませんでした");

console.log(`問題 ${QUESTIONS.length}問（5級 ${byGrade("5").length}・4級 ${byGrade("4").length}・3級 ${byGrade("3").length}）`);
console.log("質問の種類\n" + kindSummary.map(x => "  " + x).join("\n"));
if (notes.length) console.log(`\n注意 ${notes.length}件（確認してください。エラーではありません）\n` + notes.map(s => "  - " + s).join("\n"));
if (errors.length) {
  console.error(`\nエラー ${errors.length}件\n` + errors.map(s => "  ✗ " + s).join("\n"));
  process.exit(1);
}
console.log("\nエラーはありません ✓");
