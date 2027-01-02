#!/usr/bin/env node
// shared/store.js（保存と読み込み）のテストと、保存のキー名のチェック。
// 使い方（リポジトリのルートで）: node tools/test-store.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const ctx = {}; vm.runInNewContext(read("shared/store.js"), ctx);
const create = ctx.createStudyDeskStore;
const sctx = {}; vm.runInNewContext(read("shared/study.js"), sctx);
const createStudy = sctx.createThinkTraceStudy;

const memStorage = (init = {}, { quota = Infinity } = {}) => {
  const m = new Map(Object.entries(init));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { if (!k.startsWith("__") && String(v).length > quota) throw new Error("QuotaExceededError"); m.set(k, String(v)); },
    removeItem: k => m.delete(k),
    _m: m,
  };
};
const blocked = { getItem() { throw new Error("SecurityError"); }, setItem() { throw new Error("SecurityError"); }, removeItem() { throw new Error("SecurityError"); } };

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1; } };

console.log("shared/store.js");

test("書いて読める。ないときは fallback", () => {
  const S = create(memStorage());
  assert.equal(S.available, true);
  assert.equal(JSON.stringify(S.read("threeStepV1", { a: 1 })), '{"a":1}');
  assert.equal(S.write("threeStepV1", { solved: ["5-001"] }), true);
  assert.equal(JSON.stringify(S.read("threeStepV1", {})), '{"solved":["5-001"]}');
  assert.equal(S.writeText("thinkTraceGrade", "4"), true);
  assert.equal(S.readText("thinkTraceGrade"), "4");
  assert.equal(S.readText("wordNexusV1"), null);
});

test("AIパートナーの設定を保存・読み込みでき、バックアップにも含まれる", () => {
  const S = create(memStorage());
  const persona = { relation: "同級生", personality: "熱血", tone: "関西弁", name: "ミライ" };
  assert.equal(S.write("thinkTraceAIPersonaV1", persona), true);
  assert.equal(JSON.stringify(S.read("thinkTraceAIPersonaV1", {})), JSON.stringify(persona));
  const backup = S.exportAll();
  assert.equal(backup.data.thinkTraceAIPersonaV1, JSON.stringify(persona));
});

test("こわれた記録は消さずに「キー名_broken」に残す（最初のものだけ）", () => {
  const st = memStorage({ thinkTraceV4: "{こわれた" });
  const S = create(st);
  assert.equal(S.read("thinkTraceV4", "fb"), "fb");
  assert.equal(st._m.get("thinkTraceV4_broken"), "{こわれた");
  S.write("thinkTraceV4", { qs: {} });
  st._m.set("thinkTraceV4", "{また");
  S.read("thinkTraceV4", null);
  assert.equal(st._m.get("thinkTraceV4_broken"), "{こわれた");
});

test("保存できないブラウザ：available は false、onFail はすぐ呼ばれ、例外は出ない", () => {
  const S = create(blocked);
  assert.equal(S.available, false);
  assert.equal(S.read("threeStepV1", 7), 7);
  assert.equal(S.write("threeStepV1", {}), false);
  let n = 0; S.onFail(() => n++);
  assert.equal(n, 1);
  const N = create(null);
  assert.equal(N.available, false);
  assert.equal(N.readText("x"), null);
});

test("容量がいっぱいで保存に失敗したら、onFail を1回だけ呼ぶ", () => {
  const S = create(memStorage({}, { quota: 10 }));
  let n = 0; S.onFail(() => n++);
  assert.equal(S.write("wordSphereV1", { ok: 1 }), true);
  assert.equal(S.write("wordSphereV1", { best: "x".repeat(50) }), false);
  S.write("wordSphereV1", { best: "y".repeat(50) });
  assert.equal(n, 1);
  assert.equal(S.failed, true);
});

test("shared/study.js も、こわれた連続記録を thinkTraceStudyV1_broken に残す", () => {
  const st = memStorage({ thinkTraceStudyV1: "not json" });
  const Study = createStudy({ storage: st, now: () => new Date("2026-12-09T09:00:00") });
  Study.check();
  assert.equal(st._m.get("thinkTraceStudyV1_broken"), "not json");
});

test("選んだ級（全アプリ共通）：ボタンを押したときだけ書く。5・4・3級だけ", () => {
  const st = memStorage(), S = create(st);
  assert.equal(S.grade(), null);
  assert.equal(S.setGrade("4", 1000), true);
  assert.equal(JSON.stringify(S.grade()), '{"grade":"4","at":1000}');
  assert.equal(S.setGrade("all"), false); assert.equal(S.setGrade("2"), false);
  assert.equal(S.grade().grade, "4");
  st._m.set("thinkTraceSharedGrade", JSON.stringify({ grade: "1", at: 5 }));
  assert.equal(S.grade(), null);
  st._m.set("thinkTraceSharedGrade", JSON.stringify({ grade: "3" }));
  assert.equal(JSON.stringify(S.grade()), '{"grade":"3","at":0}');
});

test("選んだ漢検の級：英検の級とは別に保存する。4級・3級・準2級だけ", () => {
  const st = memStorage(), S = create(st);
  assert.equal(S.kanjiGrade(), null);
  assert.equal(S.setKanjiGrade("p2", 1000), true);
  assert.equal(JSON.stringify(S.kanjiGrade()), '{"grade":"p2","at":1000}');
  assert.equal(S.grade(), null, "英検の級は変わらない");
  assert.equal(S.setKanjiGrade("5"), false); assert.equal(S.setKanjiGrade("2"), false);
  S.setGrade("5", 2000);
  assert.equal(S.kanjiGrade().grade, "p2", "英検の級を選んでも、漢検の級は変わらない");
  st._m.set("kanjiGradeV1", "not json");
  assert.equal(S.kanjiGrade(), null);
});

test("バックアップ：漢検の級と漢字カードも書き出し・読み込みできる", () => {
  const S = create(memStorage({ kanjiGradeV1: '{"grade":"3","at":1}', kanjiCardsV1: '{"v":1,"items":{}}' }));
  const b = S.exportAll();
  assert.deepEqual(Object.keys(b.data).sort(), ["kanjiCardsV1", "kanjiGradeV1"]);
  assert.equal(S.checkBackup(b).ok, true);
  assert.equal(S.checkBackup({ ...b, data: { kanjiGradeV1: '{"grade":"5"}' } }).ok, false);
});

test("watch：ほかのタブが書きかえたときだけ知らせる（自分で書いたときは知らせない）", () => {
  const st = memStorage({ threeStepV1: '{"solved":[]}' }), S = create(st);
  let n = 0; S.watch("threeStepV1", () => n++);
  S.check(); assert.equal(n, 0);
  S.write("threeStepV1", { solved: ["a"] }); S.check(); assert.equal(n, 0);
  st._m.set("threeStepV1", '{"solved":["a","b"]}'); // ほかのタブが書いた
  S.check(); assert.equal(n, 1);
  S.check(); assert.equal(n, 1);
  st._m.set("wordNexusV1", "{}"); S.check(); assert.equal(n, 1);
});

test("バックアップ：書き出し → 読み込みで同じ記録にもどる。ファイルにないキーは消す", () => {
  const a = memStorage({ thinkTraceStudyV1: '{"days":{"2026-12-09":{"n":3}}}', threeStepV1: '{"solved":["5-001"]}', thinkTraceGrade: "4", thinkTraceSfxMuted: "1", thinkTraceV3: '{"old":1}', other: "x" });
  const A = create(a);
  const backup = JSON.parse(JSON.stringify(A.exportAll(Date.UTC(2026, 11, 9))));
  assert.equal(backup.format, "studydesk-backup"); assert.equal(backup.version, 1);
  assert.deepEqual(Object.keys(backup.data).sort(), ["thinkTraceGrade", "thinkTraceSfxMuted", "thinkTraceStudyV1", "thinkTraceV3", "threeStepV1"]);
  const b = memStorage({ threeStepV1: '{"solved":["9-999"]}', wordNexusV1: '{"best":{}}', other: "y" });
  const B = create(b);
  const r = B.importAll(backup, 5);
  assert.equal(r.ok, true); assert.equal(r.count, 5);
  for (const k of Object.keys(backup.data)) assert.equal(b._m.get(k), backup.data[k]);
  assert.equal(b._m.has("wordNexusV1"), false); // ファイルにないので消す
  assert.equal(b._m.get("other"), "y"); // StudyDesk 以外のキーにはさわらない
  assert.equal(B.canUndoImport(), true);
});

test("バックアップ：読み込む前の記録にもどせる。もどしたら、もどす用の記録は消える", () => {
  const b = memStorage({ threeStepV1: '{"solved":["9-999"]}', wordNexusV1: '{"best":{"standard":5}}' });
  const B = create(b);
  B.importAll({ format: "studydesk-backup", version: 1, exportedAt: "2026-12-01T00:00:00Z", data: { threeStepV1: '{"solved":[]}' } });
  assert.equal(b._m.get("threeStepV1"), '{"solved":[]}');
  assert.equal(B.undoImport(), true);
  assert.equal(b._m.get("threeStepV1"), '{"solved":["9-999"]}');
  assert.equal(b._m.get("wordNexusV1"), '{"best":{"standard":5}}');
  assert.equal(B.canUndoImport(), false);
  assert.equal(b._m.has("thinkTraceBeforeRestore"), false);
});

test("バックアップ：StudyDesk の記録でないファイル・こわれたファイルは読まない（記録は変えない）", () => {
  const b = memStorage({ threeStepV1: '{"solved":["a"]}' }), B = create(b);
  for (const bad of [null, {}, { format: "other" }, { format: "studydesk-backup", version: 2, data: {} },
    { format: "studydesk-backup", version: 1, data: { threeStepV1: { solved: [] } } },
    { format: "studydesk-backup", version: 1, data: { unknownKey: "x" } }]) {
    const r = B.importAll(bad);
    assert.equal(r.ok, false); assert.ok(r.error.length > 0);
  }
  assert.equal(b._m.get("threeStepV1"), '{"solved":["a"]}');
  assert.equal(B.canUndoImport(), false);
  // 知らない項目はとばして、知っている項目だけ読む
  assert.equal(B.importAll({ format: "studydesk-backup", version: 1, data: { threeStepV1: '{"solved":[]}', unknownKey: "x" } }).ok, true);
  assert.equal(b._m.has("unknownKey"), false);
});

test("バックアップ：中身の形がちがう記録は読まない（記録は変えない）。昔のキーの形がちがうときは、そこだけ読みとばす", () => {
  const b = memStorage({ threeStepV1: '{"solved":["a"]}' }), B = create(b);
  const file = data => ({ format: "studydesk-backup", version: 1, data });
  for (const data of [{ threeStepV1: "not json" }, { threeStepV1: "[1,2]" }, { threeStepV1: '{"solved":"a"}' }, { thinkTraceStudyV1: "null" },
    { thinkTraceGrade: "9" }, { thinkTraceSfxMuted: "yes" }, { thinkTraceSharedGrade: '{"grade":"1"}' }, { wordNexusV1: '{"best":[1]}' },
    { threeStepV1: '{"solved":[]}', thinkTraceV4: "123" }]) {
    const r = B.importAll(file(data));
    assert.equal(r.ok, false, JSON.stringify(data)); assert.match(r.error, /こわれています/);
  }
  assert.equal(b._m.get("threeStepV1"), '{"solved":["a"]}');
  assert.equal(B.canUndoImport(), false);
  const r = B.importAll(file({ threeStepV1: '{"solved":[]}', thinkTraceV2: "oops" }));
  assert.equal(r.ok, true); assert.equal(b._m.has("thinkTraceV2"), false);
  assert.equal(B.importAll(file({ threeStepV1: JSON.stringify({ solved: ["x".repeat(4.5 * 1024 * 1024)] }) })).ok, false);
});

test("バックアップ：途中で保存できなくなったら、もどせたときだけ「もどしました」と言う", () => {
  // 読み込む前の記録は書けるが、置きかえの途中で書けなくなる
  const make = failUndo => {
    const st = memStorage({ threeStepV1: '{"solved":["mine"]}', wordSphereV1: '{"best":{"5":10}}' });
    let writes = 0; const real = st.setItem;
    st.setItem = (k, v) => {
      if (k.startsWith("__")) return real(k, v);
      writes++;
      if (k === "thinkTraceBeforeRestore") return real(k, v);
      if (writes === 3 || (failUndo && writes > 3)) throw new Error("QuotaExceededError");
      return real(k, v);
    };
    return st;
  };
  const backup = { format: "studydesk-backup", version: 1, data: { threeStepV1: '{"solved":["new"]}', wordSphereV1: '{"best":{}}' } };
  // もどせる場合
  const s1 = make(false), S1 = create(s1);
  const r1 = S1.importAll(backup);
  assert.equal(r1.ok, false); assert.match(r1.error, /読み込む前の状態にもどしました/);
  assert.equal(s1._m.get("threeStepV1"), '{"solved":["mine"]}');
  // もどせない場合：「もどしました」と言わず、もどす用の記録を残す
  const s2 = make(true), S2 = create(s2);
  const r2 = S2.importAll(backup);
  assert.equal(r2.ok, false); assert.equal(r2.partial, true);
  assert.doesNotMatch(r2.error, /もどしました/);
  assert.equal(S2.canUndoImport(), true);
});

test("バックアップ：LetterTrail の記録（letterTrailV1）も書き出し・読み込みでき、形がちがえば読まない", () => {
  const raw = JSON.stringify({ played: 3, cleared: ["t5-01"], stars: ["t5-01"], seen: { "5": ["t5-01"] }, daily: { date: "2026-12-28", result: "star" } });
  const file = create(memStorage({ letterTrailV1: raw })).exportAll();
  assert.equal(file.data.letterTrailV1, raw);
  const st = memStorage(), S = create(st);
  assert.equal(S.importAll(file).ok, true);
  assert.equal(st.getItem("letterTrailV1"), raw);
  for (const bad of ['{"cleared":{}}', '{"stars":"t5-01"}', '{"seen":[]}', '{"daily":[]}', "[]", "{"]) {
    assert.equal(S.checkBackup({ ...file, data: { letterTrailV1: bad } }).ok, false, bad);
  }
  assert.equal(st.getItem("letterTrailV1"), raw);
});

test("バックアップ：GrammarScout の記録（grammarScoutV1）も書き出し・読み込みでき、形がちがえば読まない", () => {
  const raw = JSON.stringify({ qs: { "s5-01": { n: 2, ok: 1, last: "ok", day: "2026-12-29" } }, seen: { "5": ["s5-01"] } });
  const file = create(memStorage({ grammarScoutV1: raw })).exportAll();
  assert.equal(file.data.grammarScoutV1, raw);
  const st = memStorage(), S = create(st);
  assert.equal(S.importAll(file).ok, true);
  assert.equal(st.getItem("grammarScoutV1"), raw);
  for (const bad of ['{"qs":[]}', '{"seen":"s5-01"}', "[]", "{"]) {
    assert.equal(S.checkBackup({ ...file, data: { grammarScoutV1: bad } }).ok, false, bad);
  }
  assert.equal(st.getItem("grammarScoutV1"), raw);
});

test("バックアップ：もどす用の記録（thinkTraceBeforeRestore）は書き出さない", () => {
  const S = create(memStorage({ thinkTraceBeforeRestore: "{}", threeStepV1: "{}" }));
  assert.deepEqual(Object.keys(S.exportAll().data), ["threeStepV1"]);
});

test("バックアップ：保存できないブラウザでは読み込まない", () => {
  const S = create(blocked);
  assert.equal(S.importAll({ format: "studydesk-backup", version: 1, data: { threeStepV1: "{}" } }).ok, false);
});

console.log("保存のキー名");

const S = create(memStorage());
const known = new Set([...Object.keys(S.KEYS), ...Object.keys(S.LEGACY_KEYS)]);
const sources = ["index.html", "reading/index.html", "sphere/index.html", "nexus/index.html", "bundle/index.html", "bundle/themes.js", "knot/index.html", "knot/puzzles.js", "bridge/game.js", "scout/game.js", "scout/questions.js", "scout/index.html", "trail/game.js", "trail/puzzles.js", "trail/index.html", "bridge/questions.js",
  ...fs.readdirSync(path.join(root, "shared")).filter(f => f.endsWith(".js")).map(f => `shared/${f}`)];

test("ページと shared/ で使っているキーは、すべて Store.KEYS か LEGACY_KEYS にある", () => {
  const unknown = [];
  for (const f of sources) {
    for (const m of read(f).matchAll(/["'`]((?:thinkTrace|thinkEnglish|threeStep|wordSphere|wordNexus|groupBundle|squareKnot|clueBridge|letterTrail|grammarScout|wordCards|kanji[A-Z])[A-Za-z0-9]*)["'`]/g)) {
      if (!known.has(m[1])) unknown.push(`${f}: ${m[1]}`);
    }
  }
  assert.deepEqual(unknown, [], "shared/store.js の KEYS に書いてください");
});

test("ページは localStorage を直接さわらない（Store を通す）", () => {
  const direct = ["index.html", "reading/index.html", "sphere/index.html", "nexus/index.html", "bundle/index.html", "knot/index.html", "bridge/index.html", "trail/index.html", "trail/game.js", "trail/puzzles.js", "scout/index.html", "scout/game.js", "scout/questions.js"].filter(f => /localStorage/.test(read(f)));
  assert.deepEqual(direct, []);
});

test("いま使っているキーは、すべて CLAUDE.md の「保存のキー名は変えない」に書いてある", () => {
  const doc = read("CLAUDE.md");
  const missing = Object.keys(S.KEYS).filter(k => !doc.includes(`\`${k}\``));
  assert.deepEqual(missing, []);
});

if (!process.exitCode) console.log(`${passed}件のテストがすべて通りました ✓`);
