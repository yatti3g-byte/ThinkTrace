#!/usr/bin/env node
// 漢字のアプリ共通の部品のテスト（Brief #133 の PR 5）。
// 使い方（リポジトリのルートで）: node tools/test-kanji.mjs
//
// 確かめること
//   - KanjiRules：答えの判定（別解・データにない語）、同じ読みの字、形の似た字の組、タイル盤のタイル
//   - KanjiCards：★・要復習・ほかのタブの記録を消さない・データにない語を記録しない・こわれた記録
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const read = f => fs.readFileSync(f, "utf8");
const ctx = {};
vm.runInNewContext(["shared/rand.js", "shared/kanji.js", "shared/jukugo.js", "shared/kanji-rules.js", "shared/kanji-cards.js"].map(read).join("\n;\n") +
  "\n;this.KanjiData = KanjiData; this.JukugoData = JukugoData;", ctx);
const { KanjiRules, KanjiData, Rand, createKanjiCards } = ctx;

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1; } };
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));

console.log("KanjiRules");
test("級の名前：準2級は p2", () => {
  same(KanjiRules.GRADES, ["4", "3", "p2"]);
  assert.equal(KanjiRules.gradeName("p2"), "準2級");
  assert.equal(KanjiRules.gradeName("4"), "4級");
});
test("判定：正解・別解・全角半角と空白はそろえる", () => {
  assert.equal(KanjiRules.judge("影響", "影響").ok, true);
  assert.equal(KanjiRules.judge(" 影響 ", ["影響"]).ok, true);
  assert.equal(KanjiRules.judge("支援", ["応援", "支援"]).ok, true);
});
test("判定：データにある別の語はまちがい、データにない語は「リストにない語」と出す", () => {
  same(KanjiRules.judge("支援", "応援"), { ok: false, known: true, message: "" });
  const r = KanjiRules.judge("応縁", "応援");
  assert.equal(r.ok, false); assert.equal(r.known, false);
  assert.equal(r.message, "このアプリの熟語リストにない語です");
  assert.equal(KanjiRules.judge("", "応援").ok, false);
});
test("同じ読みの字：その級までの字だけ", () => {
  const s = KanjiRules.sameSound("援", "4");
  assert.ok(s.includes("円") && s.includes("煙") && s.includes("鉛"), s.join(""));
  assert.ok(!s.includes("援"));
  assert.ok(s.every(k => KanjiData.rank(KanjiData.get(k).grade) <= KanjiData.rank("4")));
  assert.ok(!KanjiRules.sameSound("援", "4").includes("宴"), "宴は3級");
  assert.ok(KanjiRules.sameSound("援", "3").includes("宴"));
  same(KanjiRules.sameSound("あ"), []);
});
test("同じ読みの字：読みを入れると、その読みで同じ字だけ", () => {
  const gyo = KanjiRules.sameSound("行", "4", "ギョウ"), ko = KanjiRules.sameSound("行", "4", "コウ");
  assert.ok(gyo.includes("業") && !gyo.includes("皇"), gyo.join(""));
  assert.ok(ko.includes("皇") && !ko.includes("業"), ko.join(""));
  same(KanjiRules.sameSound("行", "4", "ない読み"), []);
});
test("同じ読みの字：一致した読みの級が、両方の字とも選んだ級以下のものだけ", () => {
  same(KanjiRules.sameSound("押", "4"), []); // 押のオウは高校の読み（準2級）
  assert.ok(KanjiRules.sameSound("押", "p2").includes("王"));
  assert.ok(!KanjiRules.sameSound("悪", "4").includes("汚"), "悪のオは準2級の読み");
  assert.ok(KanjiRules.sameSound("悪", "4").includes("握"), "アクは4級まででそろう");
  for (const [k, g] of [["援", "4"], ["行", "3"], ["悪", "p2"]])
    for (const o of KanjiRules.sameSound(k, g)) {
      const a = KanjiData.get(k).yomi.filter(y => y.on && !y.special && KanjiData.rank(y.grade) <= KanjiData.rank(g)).map(y => y.r);
      assert.ok(KanjiData.get(o).yomi.some(y => a.includes(y.r) && !y.special && KanjiData.rank(y.grade) <= KanjiData.rank(g)), `${k}→${o}（${g}）`);
    }
});
test("タイル盤：まぜる字にも、読みの級のしぼり込みが効く", () => {
  for (let i = 0; i < 20; i++) {
    const t = KanjiRules.tiles({ answer: "押収", count: 6, grade: "4", rnd: Rand.seeded("押" + i) });
    assert.ok(!t.includes("王"), t.join(""));
  }
});
test("形の似た字：組は常用漢字だけ・2字以上・同じ組は1回だけ", () => {
  const bad = [];
  for (const g of KanjiRules.SHAPE_GROUPS) {
    if (g.length < 2) bad.push(`${g.join("")}：1字だけ`);
    for (const k of g) if (!KanjiData.get(k)) bad.push(`${g.join("")}：「${k}」は常用漢字ではありません`);
  }
  const keys = KanjiRules.SHAPE_GROUPS.map(g => [...g].sort().join(""));
  keys.forEach((k, i) => { if (keys.indexOf(k) !== i) bad.push(`${k}：同じ組が2回あります`); });
  same(bad, []);
  assert.ok(KanjiRules.similarShape("末").includes("未"));
  assert.ok(!KanjiRules.similarShape("壌", "4").includes("嬢"), "嬢は3級だが、壌は準2級なので4級では出さない");
});
test("タイル盤：答えの字をすべてふくみ、数がそろい、重ならない。同じ乱数なら同じ並び", () => {
  for (const [answer, grade] of [["応援", "4"], ["遭遇", "3"], ["把握", "p2"]]) {
    const t = KanjiRules.tiles({ answer, count: 8, grade, rnd: Rand.seeded("t-" + answer) });
    assert.equal(t.length, 8);
    assert.equal(new Set(t).size, 8);
    for (const k of answer) assert.ok(t.includes(k), `${answer}：${t.join("")}`);
    same(KanjiRules.tiles({ answer, count: 8, grade, rnd: Rand.seeded("t-" + answer) }), t);
  }
});

console.log("KanjiCards");
const memStore = (init = null) => {
  let raw = init == null ? null : JSON.stringify(init);
  return {
    read: (k, fb) => { try { return raw == null ? fb : JSON.parse(raw); } catch (e) { return fb; } },
    write: (k, v) => { raw = JSON.stringify(v); return true; },
    get raw() { return raw; }, set raw(v) { raw = v; },
  };
};
const lookup = item => ({ 影響: { grade: "4" }, 遭遇: { grade: "3" }, 援: { grade: "4" } })[item] || null;
let day = "2027-01-02";
const mk = st => createKanjiCards({ store: st, today: () => day, lookup });

test("★は正解した日の数（同じ日は1つ、最大3）。まちがえたら要復習", () => {
  const st = memStore(), C = mk(st);
  day = "2027-01-02";
  same(C.record({ item: "影響", result: "ok", app: "kanjiscout" }).added, ["影響"]);
  C.record({ item: "影響", result: "ok" });
  assert.equal(C.stars(C.read().items["影響"]), 1);
  for (const d of ["2027-01-03", "2027-01-04", "2027-01-05"]) { day = d; C.record({ item: "影響", result: "ok" }); }
  assert.equal(C.stars(C.read().items["影響"]), 3);
  C.record({ item: "影響", result: "miss" });
  assert.equal(C.read().items["影響"].review, true);
  C.record({ item: "影響", result: "ok" });
  assert.equal(C.read().items["影響"].review, false);
  same(C.read().items["影響"].apps, ["kanjiscout"]);
});
test("データにない語や字は記録しない", () => {
  const st = memStore(), C = mk(st);
  C.record([{ item: "応縁", result: "miss" }, { item: "apple", result: "ok" }]);
  assert.equal(st.raw, null);
});
test("保存の前に読み直す（ほかのタブで増えたカードを消さない）", () => {
  const st = memStore(), A = mk(st), B = mk(st);
  A.record({ item: "影響", result: "ok" });
  B.record({ item: "遭遇", result: "miss" });
  same(Object.keys(A.read().items).sort(), ["影響", "遭遇"]);
});
test("要復習：級で選べる。まちがいの多い順", () => {
  const st = memStore(), C = mk(st);
  C.record([{ item: "影響", result: "miss" }, { item: "遭遇", result: "miss" }, { item: "遭遇", result: "miss" }]);
  same(C.reviewItems().map(x => x.item), ["遭遇", "影響"]);
  same(C.reviewItems({ grade: "4" }).map(x => x.item), ["影響"]);
  same(C.reviewItems({ limit: 1 }).map(x => x.item), ["遭遇"]);
});
test("こわれた記録・形のちがう記録でも動く", () => {
  const st = memStore(); st.raw = "not json";
  same(mk(st).read(), { v: 1, items: {} });
  const st2 = memStore({ items: { 影響: { okDays: ["x", "2027-01-01"], ok: -3, review: "yes" } } });
  same(mk(st2).read().items["影響"], { okDays: ["2027-01-01"], ok: 0, miss: 0, review: false, seen: null, apps: [] });
});
test("ページで読みこむと、熟語データと漢字データで語や字を調べる", () => {
  const w = {};
  const store = { read: () => null, write: () => true };
  vm.runInNewContext(["shared/rand.js", "shared/kanji.js", "shared/jukugo.js", "shared/kanji-rules.js", "shared/kanji-cards.js"].map(read).join("\n;\n"),
    Object.assign(w, { window: w, Store: store, Study: { today: () => "2027-01-02" } }));
  assert.equal(w.KanjiCards.record({ item: "影響", result: "ok" }).added.length, 1);
  assert.equal(w.KanjiCards.record({ item: "援", result: "ok" }).added.length, 1);
  assert.equal(w.KanjiCards.record({ item: "応縁", result: "ok" }).added.length, 0);
});

if (!process.exitCode) console.log(`${passed}件のテストがすべて通りました ✓`);
