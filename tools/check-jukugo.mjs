#!/usr/bin/env node
// 熟語データ（shared/jukugo.js）をチェックする（Brief #133）。
// 使い方（リポジトリのルートで）: node tools/check-jukugo.mjs [--report] [--jmdict=<jmdict-eng.json のパス>]
//
// 確かめること
//   - 行の形（熟語・読み・構成・意味・中学生が知っている語か）、同じ熟語が重ならないか
//   - 熟語の字がすべて漢字データ（shared/kanji.js）にあるか。かなは送り仮名のひらがなだけ
//   - 読みを、漢字データの読みで1字ずつに分けられるか（連濁・促音・訓の語幹を認める。熟字訓などは ! を付ける）
//   - 熟語の級（字と読みのいちばん上の級）が4級以上か。小学校の字と読みだけの熟語は入れない
//   - 構成は漢字2字の語だけに書き、決まった記号を使う
//   - 意味に、その熟語そのものを書いていないか（答えが見えてしまう）
//   - 4級・3級・準2級の字が、それぞれ2語以上の熟語で出てくるか（--report で字ごとの数と、1字ずつの読み方を出す）
//   - --jmdict を付けたときだけ：熟語と読みの組が JMdict（手元に置いた辞書。リポジトリには入れない）にあるか
import fs from "node:fs";
import vm from "node:vm";

const ctx = {};
vm.runInNewContext(
  fs.readFileSync("shared/kanji.js", "utf8") + "\n" + fs.readFileSync("shared/jukugo.js", "utf8") +
    "\n;this.KanjiData = KanjiData; this.JUKUGO_ROWS = JUKUGO_ROWS; this.JukugoData = JukugoData;",
  ctx
);
const { KanjiData, JUKUGO_ROWS, JukugoData } = ctx;
const REPORT = process.argv.includes("--report");
const JMDICT = (process.argv.find(a => a.startsWith("--jmdict=")) || "").slice(9);

// 字ごとに、少なくともこの数の熟語に出てくるようにする（Brief #133：新しい字1つに3語ほど）
const MIN_PER_KANJI = { "4": 2, "3": 2, p2: 2 };
// 熟語を作りにくい字は、少ない数でよいことにする（字: 数）
//   壱・弐：お金の書類に使う字で、熟語がほとんどない　伺：常用漢字表の読みが「うかがう」の動詞だけで使われる
//   寂・怖・肪・茂（4級）、穫・欺・憩・娯・墾・祉・諮・牲・措・嬢・桑・逮・陪・赴・倣・妨・揺・吏・厘（3級）：中学生向けの熟語が1つしか見当たらない
//   翁・拐・劾・嚇・憾・拷・訟・壌・娠・堕・秩・眺・迭・把・雰・剖・猶（準2級）：中学生向けの熟語が1つしか見当たらない
//   滝（3級）・虞・且・但・岬（準2級）：常用漢字表の読みが訓だけか、熟語をほとんど作らない
//   朕（準2級）：昔の天子が自分を指した言葉で、熟語をほとんど作らない
const FEW = { 壱: 1, 弐: 1, 伺: 0, 寂: 1, 怖: 1, 肪: 1, 茂: 1,
  穫: 1, 欺: 1, 憩: 1, 娯: 1, 墾: 1, 祉: 1, 諮: 1, 牲: 1, 措: 1, 嬢: 1, 桑: 1, 逮: 1, 陪: 1, 赴: 1, 倣: 1, 妨: 1, 揺: 1, 吏: 1, 厘: 1, 滝: 0,
  翁: 1, 拐: 1, 劾: 1, 嚇: 1, 憾: 1, 拷: 1, 訟: 1, 壌: 1, 娠: 1, 堕: 1, 秩: 1, 眺: 1, 迭: 1, 把: 1, 雰: 1, 剖: 1, 猶: 1,
  虞: 0, 且: 0, 但: 0, 岬: 0, 朕: 0 };
const KOUSEI = ["", "似", "反", "修", "目", "否"];
let errors = 0;
const fail = (where, msg) => { console.error(`✗ ${where}：${msg}`); errors++; };

const seen = new Set();
for (const row of JUKUGO_ROWS) {
  const where = JSON.stringify(row[0]);
  if (!Array.isArray(row) || row.length !== 5 || row.slice(0, 4).some(v => typeof v !== "string") || (row[4] !== 0 && row[4] !== 1)) {
    fail(where, "[熟語, 読み, 構成, 意味, 0か1] の形ではありません");
    continue;
  }
  const [w, yomi, kousei, imi] = row;
  if (seen.has(w)) fail(where, "同じ熟語が2回あります");
  seen.add(w);
  const chars = [...w];
  const kanji = chars.filter(c => !/^[ぁ-ゖ]$/.test(c)); // 々 は前の字のくり返し
  if (kanji.length < 2) fail(where, "漢字が2字以上の語にします");
  if (/^[ぁ-ゖ]/.test(w)) fail(where, "かなで始まる語は入れません");
  for (const c of kanji) if (c !== "々" && !KanjiData.get(c)) fail(where, `「${c}」は漢字データ（常用漢字）にありません`);
  const rs = yomi.split("|");
  if (new Set(rs).size !== rs.length) fail(where, "同じ読みが2回あります");
  for (const s of rs) {
    if (!/^!?[ぁ-ゖー]+$/.test(s)) { fail(where, `読み「${s}」はひらがなで書きます（特別な読みは先頭に !）`); continue; }
    if (!s.startsWith("!") && !JukugoData.split(w, s))
      fail(where, `読み「${s}」を、漢字データの読みで1字ずつに分けられません（熟字訓などの特別な読みなら先頭に ! を付けます）`);
  }
  if (!KOUSEI.includes(kousei)) fail(where, `構成「${kousei}」は ${KOUSEI.filter(Boolean).join("・")} か空にします`);
  if (kousei && (chars.length !== 2 || kanji.length !== 2)) fail(where, "構成は漢字2字の語だけに書きます");
  if (!imi.trim()) fail(where, "意味が空です");
  if (imi.includes(w)) fail(where, "意味に熟語そのものを書かないようにします");
  if (/[。]$/.test(imi) === false) fail(where, "意味は「。」で終えます");
}

// 読みの分け方の決まりを確かめる
const expectSplit = (w, r, ok) => { if (!!JukugoData.split(w, r) !== ok) fail("JukugoData.split", `「${w}（${r}）」を${ok ? "分けられません" : "分けられてしまいます"}`); };
expectSplit("缶詰", "かんづめ", true); // 連濁・連用形
expectSplit("稲妻", "いなずま", true); // つ がにごると ず
expectSplit("一匹", "いっぴき", true); // 促音と半濁音
expectSplit("手遅れ", "ておくれ", true); // 送り仮名が続くときは語幹
expectSplit("徐々", "じょじょ", true); // 々 は前の字のくり返し
expectSplit("切符", "きっぷ", true); // り の促音（きる→きり→きっ）
expectSplit("白髪", "しらが", false); // 熟字訓は分けられない（! を付ける）
expectSplit("握手", "あくしゅう", false); // ない読み

const byGrade = {};
const perKanji = new Map();
for (const x of JukugoData.list) {
  byGrade[x.grade] = (byGrade[x.grade] || 0) + 1;
  if (x.grade === "5") fail(JSON.stringify(x.w), "小学校の字と読みだけの熟語です（4級以上の字か読みを使う語にします）");
  for (const c of new Set([...x.w])) {
    const k = KanjiData.get(c);
    if (k && k.grade !== "5") (perKanji.get(c) || perKanji.set(c, []).get(c)).push(x.w);
  }
}
// データに入っている級の字は、どれも決まった数の熟語に出てくるようにする
const covered = Object.keys(MIN_PER_KANJI);
for (const g of covered)
  for (const k of KanjiData.list.filter(k => k.grade === g)) {
    const n = (perKanji.get(k.k) || []).length;
    const min = k.k in FEW ? FEW[k.k] : MIN_PER_KANJI[g];
    if (n < min) fail(`${k.k}（${g === "p2" ? "準2" : g}級）`, `熟語が${n}語しかありません（${min}語以上にします）`);
  }

if (JMDICT) {
  // 手元の JMdict（jmdict-simplified の JSON）で、熟語と読みの組があるかを確かめる。ない組は知らせるだけ（人の目で確かめる）
  const dict = JSON.parse(fs.readFileSync(JMDICT, "utf8"));
  const pairs = new Set();
  for (const e of dict.words) for (const k of e.kanji) for (const r of e.kana)
    if (r.appliesToKanji.includes("*") || r.appliesToKanji.includes(k.text)) pairs.add(k.text + "\t" + r.text);
  let missing = 0;
  for (const x of JukugoData.list) for (const r of x.readings)
    if (!pairs.has(x.w + "\t" + r.r)) { console.log(`  ? JMdict に「${x.w}（${r.r}）」がありません`); missing++; }
  console.log(`JMdict：${missing}組が見つかりませんでした（送り仮名のちがいなどもあるので、人の目で確かめます）`);
}

if (REPORT) {
  for (const x of JukugoData.list)
    console.log(`${x.grade}\t${x.w}\t${x.readings.map((r, i) => (x.splits[i] ? x.splits[i].parts.map(p => `${p.k}=${p.as}`).join(" ") : "!" + r.r)).join(" | ")}\t${x.imi}`);
  for (const g of covered)
    console.log(`\n${g}級の字ごとの熟語の数\n` + KanjiData.list.filter(k => k.grade === g).map(k => `${k.k}${(perKanji.get(k.k) || []).length}`).join(" "));
}

if (errors) { console.error(`\n熟語データに ${errors} 件のエラーがあります。`); process.exit(1); }
const name = { "4": "4級", "3": "3級", p2: "準2級", "2": "2級" };
console.log(`熟語データ ${JUKUGO_ROWS.length}語（${Object.entries(byGrade).map(([g, n]) => `${name[g] || g}${n}`).join("・")}）：エラーはありません ✓`);
