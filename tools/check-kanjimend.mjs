#!/usr/bin/env node
// KanjiMend の問題データ（kanji/mend/questions.js）をチェックする（Brief #139）。
// 使い方（リポジトリのルートで）: node tools/check-kanjimend.mjs [--report]
//
// 確かめること
//   - 形：[id, 級, 文（誤字を [誤|正] と書く）, 熟語, ヒント, 解説]、id が重ならないか、級ごとの数
//   - 誤字は1文に1か所。誤字と正しい字は1字ずつで、ちがう字
//   - 正しい字はその級の字（4級の問題なら4級の字）
//   - 熟語は熟語データ（shared/jukugo.js）にあり、正しい字をふくみ、直した文の中にある。熟語の級は問題の級以下
//   - 誤字は、正しい字と「同じ読みの字」（KanjiRules.sameSound）か「形の似た字」（KanjiRules.similarShape）
//   - 誤字を入れた語が、熟語データにない（あると、まちがいが2つに読めてしまう）
//   - ヒントに正しい字を書かない。解説に正しい字と熟語を書く
//   - 文の長さ（25〜70字くらい）
//   - タイル（mendRules.tiles。ゲームと同じもの）：どの問題でも何回作っても、8枚あり、重ならない。
//     まちがいの場所では正しい字が入り、誤字は入らない。ちがう場所では、押した字は入らない
// 文として自然か・ほかに直し方がないかは、人の目で確かめる（--report で1問ずつ出す）。
import fs from "node:fs";
import vm from "node:vm";

const ctx = {};
vm.runInNewContext(["shared/rand.js", "shared/kanji.js", "shared/jukugo.js", "shared/kanji-rules.js", "kanji/mend/questions.js"]
  .map(f => fs.readFileSync(f, "utf8")).join("\n;\n") + "\n;this.KanjiData = KanjiData; this.Q = MEND_QUESTIONS; this.mendRules = mendRules;", ctx);
const { KanjiData, KanjiRules, Q, mendRules, Rand } = ctx;
const REPORT = process.argv.includes("--report");

const PER_GRADE = { "4": 40, "3": 40, p2: 40 };
let errors = 0;
const fail = (id, msg) => { console.error(`✗ ${id}：${msg}`); errors++; };
const ids = new Set(), count = {};
const rank = g => KanjiData.rank(g);

for (const q of Q) {
  const id = Array.isArray(q) ? q[0] : JSON.stringify(q);
  if (!Array.isArray(q) || q.length !== 6 || q.some(v => typeof v !== "string")) { fail(id, "[id, 級, 文, 熟語, ヒント, 解説] の形ではありません"); continue; }
  const [, grade, text, word, hint, expl] = q;
  if (ids.has(id)) fail(id, "id が重なっています");
  ids.add(id);
  if (!PER_GRADE[grade]) { fail(id, `級「${grade}」は 4・3・p2 のどれかにします`); continue; }
  if (!new RegExp(`^km${grade}-\\d{2}$`).test(id)) fail(id, `id は km${grade}-01 の形にします`);
  count[grade] = (count[grade] || 0) + 1;
  const p = mendRules.parse(text);
  if (!p) { fail(id, "誤字を [誤|正] の形で、1か所だけ書きます"); continue; }
  const { wrong, right, fixed } = p;
  const rk = KanjiData.get(right);
  if (!rk) { fail(id, `正しい字「${right}」が漢字データにありません`); continue; }
  if (rk.grade !== grade) fail(id, `正しい字「${right}」は${KanjiRules.gradeName(rk.grade)}の字です（${KanjiRules.gradeName(grade)}の字にします）`);
  const w = KanjiRules.word(word);
  if (!w) fail(id, `熟語「${word}」が熟語データにありません`);
  else if (rank(w.grade) > rank(grade)) fail(id, `熟語「${word}」は${KanjiRules.gradeName(w.grade)}の語です`);
  if (!word.includes(right)) fail(id, `熟語「${word}」に正しい字「${right}」が入っていません`);
  if (!fixed.includes(word)) fail(id, `直した文に熟語「${word}」がありません`);
  if (!mendRules.covers(text, word)) fail(id, `熟語「${word}」が、誤字のある所をふくんでいません`);
  const kind = mendRules.kind(wrong, right, grade);
  if (!kind) fail(id, `誤字「${wrong}」は、「${right}」と同じ読みの字でも、形の似た字でもありません（その級までの読みで）`);
  const mis = word.replace(right, wrong);
  if (KanjiRules.word(mis)) fail(id, `誤字を入れた「${mis}」も熟語データにある語です（まちがいが2つに読めます）`);
  if (hint.includes(right)) fail(id, `ヒントに正しい字「${right}」が書いてあります`);
  if (!expl.includes(right) || !expl.includes(word)) fail(id, "解説に、正しい字と熟語を書きます");
  const len = [...fixed].length;
  if (len < 25 || len > 70) fail(id, `文の長さが${len}字です（25〜70字にします）`);
  if (!/。$/.test(fixed)) fail(id, "文は「。」で終えます");
  if (REPORT) console.log(`${id}\t${kind || "?"}\t${wrong}→${right}\t${word}\t${fixed}`);
}
for (const [g, n] of Object.entries(PER_GRADE)) if ((count[g] || 0) !== n) fail(`${KanjiRules.gradeName(g)}`, `問題が${count[g] || 0}問です（${n}問にします）`);
// 同じ級で、同じ正しい字を使いすぎない（1字につき2問まで）
const perRight = {};
for (const q of Q) { const p = Array.isArray(q) && mendRules.parse(q[2]); if (p) { const k = q[1] + p.right; perRight[k] = (perRight[k] || 0) + 1; } }
for (const [k, n] of Object.entries(perRight)) if (n > 2) fail(k, `同じ級で、正しい字が同じ問題が${n}問あります（2問までにします）`);

// タイル：全問で、乱数を変えて何回も作って確かめる
const TRIALS = 200, TILES = 8;
let tileRuns = 0;
for (const q of Q) {
  const p = Array.isArray(q) && mendRules.parse(q[2]);
  if (!p) continue;
  const kanjiAt = [...p.shown].map((c, i) => (/[\u4e00-\u9fff々]/.test(c) ? i : -1)).filter(i => i >= 0);
  const otherPos = kanjiAt.find(i => i !== p.index);
  let bad = "";
  for (let t = 0; t < TRIALS && !bad; t++) {
    const rnd = Rand.seeded(`${q[0]}-${t}`);
    const at = mendRules.tiles(q[2], p.index, q[1], TILES, rnd);
    if (at.length !== TILES) bad = `まちがいの場所のタイルが${at.length}枚です`;
    else if (!at.includes(p.right)) bad = `まちがいの場所のタイルに正しい字「${p.right}」がありません（${at.join("")}）`;
    else if (at.includes(p.wrong)) bad = `まちがいの場所のタイルに誤字「${p.wrong}」があります（${at.join("")}）`;
    else if (new Set(at).size !== at.length) bad = `タイルが重なっています（${at.join("")}）`;
    if (bad || otherPos === undefined) continue;
    const picked = [...p.shown][otherPos], away = mendRules.tiles(q[2], otherPos, q[1], TILES, rnd);
    if (away.length !== TILES || away.includes(picked) || new Set(away).size !== away.length) bad = `ちがう場所（「${picked}」）のタイルがおかしいです（${away.join("")}）`;
    tileRuns += 2;
  }
  if (bad) fail(q[0], bad);
}

if (errors) { console.error(`\nKanjiMend の問題に ${errors} 件のエラーがあります。`); process.exit(1); }
console.log(`KanjiMend ${Q.length}問（${Object.entries(count).map(([g, n]) => `${KanjiRules.gradeName(g)}${n}問`).join("・")}）・タイル${tileRuns}回：エラーはありません ✓（文として自然か・ほかに直し方がないかは、人の目で確かめてください）`);
