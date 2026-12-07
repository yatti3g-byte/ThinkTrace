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
const file = process.argv[2] || path.join(root, "reading/questions.js");
const QUESTIONS = vm.runInNewContext(fs.readFileSync(file, "utf8") + "\n;QUESTIONS", {}, { filename: file });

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

// ---- 全体 ----
const byGrade = g => QUESTIONS.filter(q => q && q.grade === g);
const pos = [0, 0, 0]; QUESTIONS.forEach(q => q && [0, 1, 2].includes(q.answerIndex) && pos[q.answerIndex]++);

console.log(`問題 ${QUESTIONS.length}問（5級 ${byGrade("5").length}・4級 ${byGrade("4").length}・3級 ${byGrade("3").length}）`);
if (notes.length) console.log(`\n注意 ${notes.length}件（確認してください。エラーではありません）\n` + notes.map(s => "  - " + s).join("\n"));
if (errors.length) {
  console.error(`\nエラー ${errors.length}件\n` + errors.map(s => "  ✗ " + s).join("\n"));
  process.exit(1);
}
console.log("\nエラーはありません ✓");
