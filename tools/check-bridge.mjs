#!/usr/bin/env node
// ClueBridge の問題データ（bridge/questions.js）を機械的にチェックする。
// 使い方（リポジトリのルートで）: node tools/check-bridge.mjs
// 「正解が1つに決まるか」「英語が自然か」は自動では分からないので、人の目で確かめる。
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (file, name) => { const c = {}; vm.runInNewContext(fs.readFileSync(path.join(root, file), "utf8") + `\n;this.V = ${name};`, c); return c.V; };
const words = new Map(load("shared/words.js", "WORDS").map(w => [w.word, w]));
const questions = load("bridge/questions.js", "BRIDGE_QUESTIONS");
const RANK = { 5: 0, 4: 1, 3: 2 }, MODES = { phrase: "p", semantic: "s" };
// 各級・各モードの問題数と合計。問題を増やすときは、ページ・README・CLAUDE.md の数も合わせる（Brief #124 で各級40問にふやしている）
const PER_POOL_BY = { 5: 40, 4: 20, 3: 20 }, TOTAL = 160;
let errors = 0;
const err = (id, msg) => { console.error(`✗ ${id}：${msg}`); errors++; };
const ids = new Set(), pools = {}, counts = {};

for (const [id, grade, mode, left, right, answer, wrong, note] of questions) {
  if (ids.has(id)) err(id, "id が重なっています");
  ids.add(id);
  if (!(grade in RANK) || !MODES[mode]) { err(id, "級かモードがちがいます"); continue; }
  counts[`${grade}級・${mode}`] = (counts[`${grade}級・${mode}`] || 0) + 1;
  if (!new RegExp(`^${MODES[mode]}${grade}-\\d{2}$`).test(id)) err(id, "id の形が、級・モードと合っていません");
  if (!Array.isArray(wrong) || wrong.length !== 3) { err(id, "誤答は3語にしてください"); continue; }
  const all = [left, right, answer, ...wrong];
  if (new Set(all).size !== 6) err(id, "ヒントと選択肢に、同じ単語があります");
  for (const w of all) {
    if (!words.has(w)) err(id, `「${w}」が共通の単語リストにありません`);
    else if (RANK[words.get(w).grade] > RANK[grade]) err(id, `「${w}」は${words.get(w).grade}級の単語です`);
  }
  if (!note) err(id, "説明がありません");
  if (mode === "phrase") {
    const [a = "", b = ""] = String(note).toLowerCase().split("／").map(s => s.replace(/（.*/, ""));
    const order = (s, x, y) => { const t = s.match(/[a-z]+/g) || []; return t.includes(x) && t.indexOf(y) > t.indexOf(x); };
    if (!order(a, left, answer) || !order(b, answer, right)) err(id, "説明が「左＋正解／正解＋右」の順になっていません");
  } else for (const h of [left, right]) if (!String(note).toLowerCase().includes(`（${h}）`)) err(id, `説明にヒントの「${h}」がありません`);
  const pool = pools[`${grade}級・${mode}`] ||= new Set();
  if (pool.has(answer)) err(id, `同じ級・モードに、正解が「${answer}」の問題がもう1つあります`);
  pool.add(answer);
}
for (const g of ["5", "4", "3"]) for (const m of Object.keys(MODES)) {
  const n = counts[`${g}級・${m}`] || 0;
  if (n !== PER_POOL_BY[g]) err(`${g}級・${m}`, `${n}問あります（${PER_POOL_BY[g]}問にしてください）`);
}
if (questions.length !== TOTAL) err("合計", `${questions.length}問あります（${TOTAL}問にしてください）`);
if (errors) process.exit(1);
console.log(`ClueBridge ${questions.length}問（${["5", "4", "3"].map(g => `${g}級：連語${PER_POOL_BY[g]}問・意味連想${PER_POOL_BY[g]}問`).join("、")}）：エラーはありません ✓`);
