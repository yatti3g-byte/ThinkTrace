#!/usr/bin/env node
// LetterTrail の問題データ（trail/puzzles.js）を機械的にチェックする。
// 使い方（リポジトリのルートで）: node tools/check-trail.mjs
//   node tools/check-trail.mjs --report   # 1問ずつ、最短の手数と道すじを出す（語が級に合うかを人の目で見る用）
// 最短の手数は、ゲームと同じ計算（trailRules）と、ここに別に書いた計算の両方で出して、くらべる。
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const load = (files, names) => { const c = {}; vm.runInNewContext(files.map(read).join("\n") + `\n;this.V = { ${names} };`, c); return c.V; };
const { WORDS, Rand, TRAIL_PUZZLES, trailRules, trailDaily, trailGenerated } = load(["shared/words.js", "shared/rand.js", "trail/puzzles.js"], "WORDS, Rand: globalThis.Rand, TRAIL_PUZZLES, trailRules, trailDaily, trailGenerated");
const RANK = { 5: 0, 4: 1, 3: 2 };
const LEVELS = { 5: { len: 3, min: 2, max: 4 }, 4: { len: 4, min: 3, max: 4 }, 3: { len: 4, min: 4, max: 6 } };
const PER_GRADE = 20, TOTAL = 60; // 手で書いた問題の数。問題を増やすときは、ページ・README・CLAUDE.md の数も合わせる
// 単語リストから自動で作る問題（Brief #122）の、各級のいちばん少ない数。単語リストを変えて、問題が急にへったときに気づくため
const MIN_GENERATED = { 5: 60, 4: 300, 3: 300 };
let errors = 0;
const err = (id, msg) => { console.error(`✗ ${id}：${msg}`); errors++; };

// 使える語：同じ文字数の全級の語。固有名詞は除く
const list = WORDS.filter(w => !w.proper && /^[a-z]+$/.test(w.word)), grades = new Map(list.map(w => [w.word, w.grade]));
const rules = trailRules(WORDS);
if (rules.usable.size !== grades.size || [...grades.keys()].some(w => !rules.usable.has(w))) err("使える語", "ゲームで使える語が、共通の単語リスト（固有名詞を除く全級）と合っていません");
// 別の方法での最短の手数：start から1手ずつ、行ける語の集まりを広げる
function steps(start, goal, allowed) {
  let now = new Set([start]), seen = new Set(now);
  for (let n = 0; now.size; n++) {
    if (now.has(goal)) return n;
    const next = new Set();
    for (const w of now) for (let i = 0; i < w.length; i++) for (const c of "abcdefghijklmnopqrstuvwxyz") {
      const v = w.slice(0, i) + c + w.slice(i + 1);
      if (allowed(v) && !seen.has(v)) { next.add(v); seen.add(v); }
    }
    now = next;
  }
  return null;
}

const GENERATED = trailGenerated(WORDS, TRAIL_PUZZLES);
// 同じ単語リストなら、何度作っても同じ問題・同じ id になる（記録のキーなので）
if (JSON.stringify(trailGenerated(WORDS, TRAIL_PUZZLES)) !== JSON.stringify(GENERATED)) err("自動の問題", "作るたびに、ちがう問題になります");
const ids = new Set(), pairs = new Set(), counts = {}, genCounts = {};
for (const row of [...TRAIL_PUZZLES, ...GENERATED]) {
  const [id, grade, start, goal] = row, level = LEVELS[grade], generated = !/^t\d-\d{2}$/.test(id);
  if (row.length !== 4) err(id, "[id, 級, スタート, ゴール] の4つだけを書いてください（最短の手数は書かない）");
  if (ids.has(id)) err(id, "id が重なっています");
  ids.add(id);
  if (!level) { err(id, "級がちがいます"); continue; }
  if (generated) {
    if (id !== `t${grade}-${start}-${goal}` || start >= goal) err(id, "自動の問題の id が「t級-スタート-ゴール」の形（スタートはアルファベット順で先）になっていません");
    genCounts[grade] = (genCounts[grade] || 0) + 1;
  } else {
    if (!new RegExp(`^t${grade}-\\d{2}$`).test(id)) err(id, "id の形が、級と合っていません");
    counts[grade] = (counts[grade] || 0) + 1;
  }
  const missing = [start, goal].filter(w => !grades.has(w));
  if (missing.length) { err(id, `「${missing.join("・")}」は使える語ではありません（単語リストにないか、固有名詞）`); continue; }
  const pair = [start, goal].sort().join("-");
  if (pairs.has(pair)) err(id, `「${start}」と「${goal}」の組が重なっています`);
  pairs.add(pair);
  if (start.length !== level.len || goal.length !== level.len) err(id, `${grade}級は${level.len}文字の語にしてください`);
  if (grades.get(start) !== grade && grades.get(goal) !== grade) err(id, `スタートかゴールの少なくとも一方は${grade}級の語にしてください`);
  const n = steps(start, goal, w => grades.has(w)), easy = steps(start, goal, w => grades.has(w) && RANK[grades.get(w)] <= RANK[grade]);
  if (n === null) { err(id, "ゴールまでの道がありません"); continue; }
  if (n < level.min || n > level.max) err(id, `最短が${n}手です（${grade}級は${level.min}〜${level.max}手）`);
  if (easy !== n) err(id, `${grade}級以下の語だけで進める最短の道がありません（最短${n}手・${grade}級以下だけだと${easy ?? "行けない"}${easy === null ? "" : "手"}）`);
  const route = rules.shortest(start, goal, grade);
  if (!route || route.length - 1 !== n) err(id, "ゲームの計算と、最短の手数が合いません");
  else if (route.some((w, i) => !grades.has(w) || (i && !rules.oneApart(route[i - 1], w)))) err(id, "ゲームが見せる道に、1文字ちがいでない所か、使えない語があります");
  else if (easy === n && route.some(w => RANK[grades.get(w)] > RANK[grade])) err(id, "ゲームが見せる道に、上の級の語があります");
  if (generated && (RANK[grades.get(start)] > RANK[grade] || RANK[grades.get(goal)] > RANK[grade])) err(id, `自動の問題は、スタートもゴールも${grade}級以下の語にしてください`);
  if (process.argv.includes("--report")) console.log(`${id} 最短${n}手　${(route || []).map(w => `${w}(${grades.get(w)})`).join(" → ")}`);
}
for (const g of ["5", "4", "3"]) if (counts[g] !== PER_GRADE) err(`${g}級`, `${counts[g] || 0}問あります（${PER_GRADE}問にしてください）`);
if (TRAIL_PUZZLES.length !== TOTAL) err("合計", `${TRAIL_PUZZLES.length}問あります（${TOTAL}問にしてください）`);
for (const g of ["5", "4", "3"]) if ((genCounts[g] || 0) < MIN_GENERATED[g]) err(`${g}級`, `自動の問題が${genCounts[g] || 0}問です（${MIN_GENERATED[g]}問以上ないと、単語リストを変えて問題がへっています）`);

// 今日のパズル：同じ日は同じ問題、となりの日はちがう問題。60日ごとのまとまりで60問すべてが出る（30年分。まとまりの境目は数が少なく、1年分では見のがすため）
const dates = Array.from({ length: 365 * 30 }, (_, i) => new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10));
const daily = dates.map(d => trailDaily(TRAIL_PUZZLES, d, Rand)[0]);
if (dates.some((d, i) => trailDaily(TRAIL_PUZZLES, d, Rand)[0] !== daily[i])) err("今日のパズル", "同じ日に、ちがう問題が出ます");
daily.forEach((id, i) => { if (i && id === daily[i - 1]) err("今日のパズル", `${dates[i]} が前の日と同じ問題です`); });
const size = TRAIL_PUZZLES.length, from = dates.findIndex(d => (Date.parse(d) / 86400000) % size === 0);
for (let i = from; i + size <= daily.length; i += size) if (new Set(daily.slice(i, i + size)).size !== size) err("今日のパズル", `${dates[i]} からの${size}日で、出ない問題があります`);

if (errors) process.exit(1);
console.log(`LetterTrail 手で書いた問題${TRAIL_PUZZLES.length}問（各級${PER_GRADE}問）＋単語リストから作る問題${GENERATED.length}問（5級${genCounts[5]}・4級${genCounts[4]}・3級${genCounts[3]}）・今日のパズル：エラーはありません ✓`);
