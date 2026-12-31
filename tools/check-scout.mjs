#!/usr/bin/env node
// GrammarScout の問題データ（scout/questions.js）を機械的にチェックする。
// 使い方（リポジトリのルートで）: node tools/check-scout.mjs
//   node tools/check-scout.mjs --report   # 1問ずつ、まちがいの文・正しい文・意味と、単語リストにない語を出す（人の目で見る用）
// 英語が自然か、直し方が本当に1つに決まるか、ほかの正しい直し方がないかは、機械では分からないので、人の目で確かめる。
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const c = {};
vm.runInNewContext(["shared/words.js", "scout/questions.js"].map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n") + "\n;this.V = { WORDS, SCOUT_TAGS, SCOUT_QUESTIONS, scoutRules };", c);
const { WORDS, SCOUT_TAGS, SCOUT_QUESTIONS, scoutRules: R } = c.V;
// 級ごとの問題数と、文法ごとのいちばん少ない問題数。問題を増やすときは、ページ・README・CLAUDE.md・AGENTS.md の数も合わせる
// （Brief #118：各級40問・どの文法も4問以上にする。5級 → 4級 → 3級の順に PR を分けてふやしている）
const PER_GRADE_BY = { "5": 40, "4": 40, "3": 20 }, MIN_PER_TAG_BY = { "5": 4, "4": 4, "3": 1 }, TOTAL = 100;
let errors = 0;
const err = (id, msg) => { console.error(`✗ ${id}：${msg}`); errors++; };
const words = new Set(WORDS.map(w => w.word.toLowerCase()));

const ids = new Set(), texts = new Set(), counts = {}, tags = {}, tagCounts = {};
for (const row of SCOUT_QUESTIONS) {
  const [id, grade, tag, text, ja, fixes, hint, point, also = []] = row;
  if (ids.has(id)) err(id, "id が重なっています");
  ids.add(id);
  if (!SCOUT_TAGS[grade]) { err(id, "級がちがいます"); continue; }
  if (!new RegExp(`^s${grade}-\\d{2}$`).test(id)) err(id, "id の形が、級と合っていません");
  counts[grade] = (counts[grade] || 0) + 1;
  if (!SCOUT_TAGS[grade].includes(tag)) err(id, `${grade}級の文法「${tag}」は SCOUT_TAGS にありません`);
  (tags[grade] ||= new Set()).add(tag);
  (tagCounts[grade] ||= {})[tag] = (tagCounts[grade][tag] || 0) + 1;
  if (!/^[^[\]]*\[[^[\]]+\][^[\]]*$/.test(text)) { err(id, "まちがいを [ ] で1か所だけかこんでください"); continue; }
  if (!/^[A-Z[][^ぁ-んァ-ヶ一-龥]*[.?!]$/.test(text) || / {2}/.test(text)) err(id, "英文の書き方を見直してください（大文字で始め、. ? ! で終わる。空白は1つ）");
  if (!Array.isArray(fixes) || !fixes.length || !fixes[0]) { err(id, "直し方がありません"); continue; }
  if (!/[ぁ-ん]/.test(ja) || !/。$/.test(ja)) err(id, "意味は、「。」で終わる日本語にしてください");
  if (!/[ぁ-ん]/.test(hint) || !/[ぁ-ん]/.test(point)) err(id, "ヒントと解説を日本語で書いてください");
  const q = R.parse(row), key = R.plain(q.wrong);
  if (texts.has(key)) err(id, "同じ英文があります");
  texts.add(key);
  if (q.from < 0 || q.to < q.from) { err(id, "まちがいの場所を読めません"); continue; }
  if (q.words.map(w => w.text + w.after).join(" ") !== q.wrong) err(id, "語に分けて、もとの文にもどせません");
  // どの正解も、まちがいの文とちがい、正解と判定される
  if (new Set(q.answers.map(R.plain)).size !== q.answers.length) err(id, "同じ正解が2回書かれています");
  for (const a of q.answers) {
    if (R.plain(a) === key) err(id, `正解「${a}」が、まちがいの文と同じです`);
    if (!/^[A-Z].*[.?!]$/.test(a)) err(id, `正しい文「${a}」が、大文字で始まり . ? ! で終わる形になりません`);
  }
  for (const f of fixes) if (f && R.judge(q, q.from, q.to, f) !== "ok") err(id, `直し方「${f}」が正解になりません`);
  // 大文字・小文字、空白、全角、記号のちがいは正解のまま。広く選んでも、正しい文になれば正解
  const loose = `  ${fixes[0].toUpperCase().replace(/ /g, "　")} `;
  if (R.judge(q, q.from, q.to, loose) !== "ok") err(id, "大文字・全角・空白のちがいで、まちがいになります");
  if (R.judge(q, 0, q.words.length - 1, q.answer) !== "ok") err(id, "広く選んで正しい文にしても、正解になりません");
  // もとのままは「変えていない」、でたらめは場所だけを見る
  if (R.judge(q, q.from, q.to, q.words.slice(q.from, q.to + 1).map(w => w.text).join(" ")) !== "same") err(id, "もとのままなのに、変えていないと判定されません");
  if (R.judge(q, q.from, q.to, "zzz") !== "fix") err(id, "場所が合っていて直し方がちがうとき、そう判定されません");
  q.words.forEach((w, i) => { if ((i < q.from || i > q.to) && R.judge(q, i, i, "zzz") !== "place") err(id, `「${w.text}」を選んだとき、場所がちがうと判定されません`); });
  // ヒントで答えを見せない（英文にもともとある語は、書いてよい）
  const given = new Set(key.split(" ")), said = new Set((hint.match(/[A-Za-z']+/g) || []).flatMap(w => R.plain(w).split(" ")));
  for (const f of fixes) for (const w of R.plain(f).split(" ")) if (w && !given.has(w) && said.has(w)) err(id, `ヒントに答えの語「${w}」があります`);
  // 解説には、画面に出す答えの語が全部ある
  const told = ` ${R.plain((point.match(/[A-Za-z']+/g) || []).join(" "))} `;
  if (!R.plain(fixes[0]).split(" ").every(w => told.includes(` ${w} `))) err(id, `解説に答え「${fixes[0]}」がありません`);
  if (process.argv.includes("--report")) {
    const out = R.plain(q.answer).split(" ").filter(w => /^[a-z]+$/.test(w) && !words.has(w));
    console.log(`${id}【${tag}】× ${q.wrong}\n  ○ ${q.answers.join(" ／ ")}\n  ${ja}${out.length ? `　（単語リストにない形：${out.join("・")}）` : ""}`);
  }
}
for (const g of ["5", "4", "3"]) {
  if (counts[g] !== PER_GRADE_BY[g]) err(`${g}級`, `${counts[g] || 0}問あります（${PER_GRADE_BY[g]}問にしてください）`);
  for (const t of SCOUT_TAGS[g]) if ((tagCounts[g]?.[t] || 0) < MIN_PER_TAG_BY[g]) err(`${g}級`, `文法「${t}」の問題が${tagCounts[g]?.[t] || 0}問です（${MIN_PER_TAG_BY[g]}問以上にしてください）`);
}
if (SCOUT_QUESTIONS.length !== TOTAL) err("合計", `${SCOUT_QUESTIONS.length}問あります（${TOTAL}問にしてください）`);
// 判定の決まり
for (const [a, b, same] of [["don't", "do not", true], ["don’t", "DO NOT", true], ["can't", "cannot", true], ["won't", "will not", true], ["I'm", "I am", true], ["likes", "like", false], ["its", "it's", false]])
  if ((R.plain(a) === R.plain(b)) !== same) err("判定", `「${a}」と「${b}」のくらべ方がちがいます`);

if (errors) process.exit(1);
console.log(`GrammarScout ${SCOUT_QUESTIONS.length}問（5級${PER_GRADE_BY["5"]}問・4級${PER_GRADE_BY["4"]}問・3級${PER_GRADE_BY["3"]}問）：エラーはありません ✓（英語が自然か・ほかの直し方がないかは、人の目で確かめてください）`);
