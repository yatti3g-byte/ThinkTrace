#!/usr/bin/env node
// 共通の単語リスト（shared/words.js）を機械的にチェックする。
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
// WordSphere（A〜Z の円環）：各級・各文字に必要な語の数。Q・X・Y・Z は「その文字を含む語」でもよい
const SPHERE_MIN = 2, CONTAINS_OK = "qxyz";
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
    const gradeForCefr = { A1: ["5", "4"], A2: ["3"], B1: ["3"] };
    if (!Object.prototype.hasOwnProperty.call(gradeForCefr, w.cefr)) err(id, `cefr は A1・A2・B1 のどれかにしてください（${w.cefr}）`);
    else if (!gradeForCefr[w.cefr].includes(w.grade)) err(id, `cefr ${w.cefr} は ${gradeForCefr[w.cefr].join("・")}級でなければなりません（grade: ${w.grade}）`);
  }
  if ("proper" in w && w.proper !== true) err(id, "proper は true か、書かないかのどちらかにしてください");
  for (const k of Object.keys(w)) if (!["word", "grade", "pos", "ja", "proper", "cefr"].includes(k)) err(id, `知らない項目です: ${k}`);
}

for (const g of GRADES) {
  const ws = WORDS.filter(w => w && w.grade === g);
  // ---- WordSphere：A〜Z の各文字に語があるか ----
  for (const c of "abcdefghijklmnopqrstuvwxyz") {
    const starts = ws.filter(w => w.word[0] === c).length;
    const contains = CONTAINS_OK.includes(c) ? ws.filter(w => w.word[0] !== c && w.word.includes(c)).length : 0;
    if (starts + contains < SPHERE_MIN) err(`${g}級`, `WordSphere 用に「${c.toUpperCase()}」の語が${starts + contains}語しかありません（${SPHERE_MIN}語以上必要${CONTAINS_OK.includes(c) ? "。含む語も可" : ""}）`);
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
