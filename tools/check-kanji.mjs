#!/usr/bin/env node
// 漢字データ（shared/kanji.js）をチェックする（Brief #133）。
// 使い方（リポジトリのルートで）: node tools/check-kanji.mjs
//
// 確かめること
//   - 行の形（字・級・読み）、字が1字で重ならないか
//   - 級ごとの字の数（漢検の級別漢字表 2020年度から：4級313字・3級284字・準2級328字・2級185字、小学校の1,026字）、合計2,136字（常用漢字表）
//   - 読み：音はカタカナ・訓はひらがな、学校段階が 小・中・高 のどれか、同じ字で読みが重ならないか、全部で4,388音訓（常用漢字表）
//   - KanjiData（読みの級などを求める部品）が、決まりどおりに答えるか
import fs from "node:fs";
import vm from "node:vm";

const ctx = {};
vm.runInNewContext(fs.readFileSync("shared/kanji.js", "utf8") + "\n;this.KANJI_ROWS = KANJI_ROWS; this.KanjiData = KanjiData;", ctx);
const { KANJI_ROWS, KanjiData } = ctx;

const EXPECTED = { "5": 1026, "4": 313, "3": 284, "p2": 328, "2": 185 };
const TOTAL = 2136, TOTAL_YOMI = 4388;
let errors = 0;
const fail = (where, msg) => { console.error(`✗ ${where}：${msg}`); errors++; };

const seen = new Set();
const count = {};
let yomiCount = 0;
for (const row of KANJI_ROWS) {
  const where = JSON.stringify(row);
  if (!Array.isArray(row) || row.length !== 3 || row.some(v => typeof v !== "string")) { fail(where, "[字, 級, 読み] の形ではありません"); continue; }
  const [k, g, yomi] = row;
  if ([...k].length !== 1 || !/\p{Script=Han}/u.test(k)) fail(where, "字が1字の漢字ではありません");
  if (seen.has(k)) fail(where, "同じ字が2回あります");
  seen.add(k);
  if (!(g in EXPECTED)) fail(where, `級「${g}」は ${Object.keys(EXPECTED).join("・")} のどれかにします`);
  count[g] = (count[g] || 0) + 1;
  const rs = new Set();
  for (const s of yomi.split(" ")) {
    const m = s.match(/^(\*?)([ぁ-ゖァ-ヶー]+):([小中高])$/);
    if (!m) { fail(where, `読み「${s}」の形がちがいます（例：アイ:中、*なの:小）`); continue; }
    const r = m[2];
    if (!/^[ァ-ヶー]+$/.test(r) && !/^[ぁ-ゖ]+$/.test(r)) fail(where, `読み「${r}」は、カタカナ（音）かひらがな（訓）のどちらかだけで書きます`);
    if (rs.has(r)) fail(where, `読み「${r}」が2回あります`);
    rs.add(r);
    yomiCount++;
  }
}
for (const [g, n] of Object.entries(EXPECTED)) if ((count[g] || 0) !== n) fail(`級 ${g}`, `${count[g] || 0}字あります（${n}字のはず）`);
if (KANJI_ROWS.length !== TOTAL) fail("合計", `${KANJI_ROWS.length}字あります（${TOTAL}字のはず）`);
if (yomiCount !== TOTAL_YOMI) fail("読み", `${yomiCount}あります（${TOTAL_YOMI}音訓のはず）`);

// KanjiData の決まり：読みの級＝字の級と学校段階の級の、上のほう
const expectEq = (label, got, want) => { if (got !== want) fail("KanjiData", `${label} が ${JSON.stringify(got)} です（${JSON.stringify(want)} のはず）`); };
expectEq('readingGrade("悪", "アク")', KanjiData.readingGrade("悪", "アク"), "5"); // 小学校の字・小学校の読み
expectEq('readingGrade("悪", "オ")', KanjiData.readingGrade("悪", "オ"), "p2"); // 小学校の字でも、高校の読みは準2級
expectEq('readingGrade("哀", "あわれむ")', KanjiData.readingGrade("哀", "あわれむ"), "3"); // 3級の字・中学校の読み
expectEq('readingGrade("悪", "あく")', KanjiData.readingGrade("悪", "あく"), null); // ない読み
expectEq('inGrade("哀", "4")', KanjiData.inGrade("哀", "4"), false);
expectEq('inGrade("哀", "3")', KanjiData.inGrade("哀", "3"), true);
for (const x of KanjiData.list) for (const y of x.yomi) if (KanjiData.rank(y.grade) < KanjiData.rank(x.grade)) fail(x.k, `読み「${y.r}」の級が、字の級よりやさしくなっています`);

if (errors) { console.error(`\n漢字データに ${errors} 件のエラーがあります。`); process.exit(1); }
const byGrade = Object.fromEntries(KanjiData.GRADES.map(g => [g, 0]));
for (const x of KanjiData.list) for (const y of x.yomi) byGrade[y.grade]++;
console.log(`漢字データ ${KANJI_ROWS.length}字・${yomiCount}音訓（5級以下${count["5"]}・4級${count["4"]}・3級${count["3"]}・準2級${count["p2"]}・2級${count["2"]}字）：エラーはありません ✓`);
console.log(`  読みの級：5級以下${byGrade["5"]}・4級${byGrade["4"]}・3級${byGrade["3"]}・準2級${byGrade["p2"]}・2級${byGrade["2"]}`);
