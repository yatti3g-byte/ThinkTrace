#!/usr/bin/env node
// shared/study.js（連続記録・シールド・今日の学習）のテスト。
// 使い方（リポジトリのルートで）: node tools/test-study.mjs
// 日付とブラウザの保存場所をテスト用に差しかえて、何日分もの動きを確かめる。
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ctx = {}; vm.runInNewContext(fs.readFileSync(path.join(root, "shared/study.js"), "utf8"), ctx);
const create = ctx.createThinkTraceStudy;

const memStorage = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m }; };
const clock = (start = "2026-12-01T09:00:00") => { let t = new Date(start); return { now: () => new Date(t), next: (days = 1) => { t.setDate(t.getDate() + days); } }; };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1; } };

console.log("shared/study.js");

test("はじめて：連続0日・シールド1個", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  const s = S.check();
  assert.equal(s.streak, 0); assert.equal(s.shields, 1); assert.equal(s.today.n, 0);
});

test("どのアプリでも1回学習すれば今日の連続記録がつく。同じ問題は1日1回分まで", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  const first = S.record("threestep", "g5-1");
  assert.equal(first.counted, true); assert.equal(first.state.streak, 1);
  assert.equal(first.state.today.n, 1); assert.equal(first.state.today.studied, true);
  assert.equal(S.record("threestep", "g5-1").counted, false);
  assert.equal(S.state().today.n, 1, "同じ問題をくり返しても増えない");
  const second = S.record("thinktrace", "q1");
  assert.equal(second.counted, true); assert.equal(second.state.today.n, 2);
  assert.equal(second.state.streak, 1, "同じ日の学習回数が増えても連続記録は1日分");
  assert.deepEqual(Object.keys(second.state.today.apps).sort(), ["thinktrace", "threestep"]);
});

test("正解・不正解を問わず、別々の学習をその日の回数に加える", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  assert.equal(S.record("thinktrace", "wrong-q").counted, true);
  assert.equal(S.record("threestep", "correct-q").counted, true);
  const r = S.record("threestep", "another-wrong-q");
  assert.equal(r.counted, true); assert.equal(r.state.today.n, 3); assert.equal(r.state.today.studied, true);
  assert.equal(S.record("threestep", "wrong-q").counted, true, "別アプリの同じ問題IDは別の問題として扱う");
  assert.equal(S.record("thinktrace", "wrong-q").counted, false, "同じアプリ・同じ問題は同じ日に1回まで");
});

test("毎日学習すると連続記録がのびる。1日あくと途切れかけになり、学習しても本人が選ぶまで変わらない", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  for (let i = 0; i < 3; i++) { S.record("threestep", `d${i}`); c.next(); }
  assert.equal(S.check().streak, 3, "昨日まで3日続いている（今日はまだ学習していない）");
  assert.equal(S.state().pending, 0);
  c.next(); // 1日あける（前回から2日後）
  const s = S.check();
  assert.equal(s.pending, 3); assert.equal(s.streak, 0);
  const r = S.record("wordnexus", null);
  assert.equal(r.askShield, true); assert.equal(r.state.pending, 3, "決めるまで途切れかけのまま");
});

test("シールドで続けると、今日の学習も足される", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  for (let i = 0; i < 4; i++) { S.record("threestep", `d${i}`); c.next(); }
  c.next(); S.check(); S.record("threestep", "today");
  assert.equal(S.useShield(), true);
  const s = S.state();
  assert.equal(s.streak, 5); assert.equal(s.shields, 1); assert.equal(s.pending, 0);
  c.next(); S.record("threestep", "next"); assert.equal(S.state().streak, 6, "次の日もつながる");
});

test("シールドを使う前に学習していなければ、昨日までつながったことになる", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  S.record("threestep", "a"); c.next(); S.record("threestep", "b"); c.next(3); S.check();
  S.useShield();
  assert.equal(S.state().streak, 2);
  S.record("threestep", "c"); assert.equal(S.state().streak, 3);
});

test("リセットすると、今日学習していれば1日目から", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  S.record("threestep", "a"); c.next(3); S.check(); S.record("threestep", "b");
  S.resetStreak(); assert.equal(S.state().streak, 1); assert.equal(S.state().pending, 0);
});

test("1日1回の学習でシールドが進み、5日ごとに1個たまる（最大3個）", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  const studyDay = () => { S.record("wordsphere", ymd(c.now())); c.next(); };
  for (let i = 0; i < 4; i++) studyDay();
  assert.equal(S.state().shields, 1); assert.equal(S.state().shieldDays, 4);
  studyDay(); assert.equal(S.state().shields, 2); assert.equal(S.state().shieldDays, 0);
  for (let i = 0; i < 5; i++) studyDay(); assert.equal(S.state().shields, 3);
  for (let i = 0; i < 10; i++) studyDay(); assert.equal(S.state().shields, 3, "最大3個"); assert.equal(S.state().shieldDays, 0, "最大のときはためない");
  assert.equal(S.state().streak, 20); assert.equal(S.state().best, 20);
});

test("1回だけ学習した日もシールドの進捗に数え、同じ日の2回目は重ねない", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  for (let i = 0; i < 6; i++) {
    S.record("threestep", `day-${i}-a`);
    S.record("threestep", `day-${i}-b`);
    c.next();
  }
  assert.equal(S.state().shieldDays, 1); assert.equal(S.state().shields, 2); assert.equal(S.state().streak, 6);
});

test("古い goalDays の進捗を shieldDays に引き継ぐ", () => {
  const c = clock(), st = memStorage({ thinkTraceStudyV1: JSON.stringify({ shields: 2, goalDays: 3, days: {} }) });
  const S = create({ storage: st, now: c.now });
  assert.equal(S.state().shieldDays, 3);
  S.record("threestep", "today");
  assert.equal(S.state().shieldDays, 4);
  const saved = JSON.parse(st.getItem("thinkTraceStudyV1"));
  assert.equal(saved.shieldDays, 4);
  assert.equal("goalDays" in saved, false, "古い項目は次の保存時に新しい形へ移す");
});

test("旧記録で今日2回学習済み・目標未達なら、今日をシールドの日数に加える", () => {
  const c = clock(), today = ymd(c.now());
  const st = memStorage({ thinkTraceStudyV1: JSON.stringify({
    shields: 1, goalDays: 2, days: { [today]: { n: 2, goal: false, apps: { threestep: 2 }, keys: ["threestep:a", "threestep:b"] } },
  }) });
  const S = create({ storage: st, now: c.now });
  assert.equal(S.state().shieldDays, 2);
  const r = S.record("threestep", "c");
  assert.equal(r.firstToday, false, "今日すでに学習しているため初回通知ではない");
  assert.equal(S.state().shieldDays, 3, "今日のシールド日数は一度だけ加える");
  S.record("threestep", "d");
  assert.equal(S.state().shieldDays, 3, "同じ日の2回目以降は増やさない");
  assert.equal(JSON.parse(st.getItem("thinkTraceStudyV1")).days[today].shield, true);
});

test("旧記録で今日の目標を達成済みなら、シールドの日数に重ねて加えない", () => {
  const c = clock(), today = ymd(c.now());
  const st = memStorage({ thinkTraceStudyV1: JSON.stringify({
    shields: 1, goalDays: 2, days: { [today]: { n: 3, goal: true, apps: { threestep: 3 }, keys: ["threestep:a", "threestep:b", "threestep:c"] } },
  }) });
  const S = create({ storage: st, now: c.now });
  S.record("threestep", "d");
  assert.equal(S.state().shieldDays, 2);
  assert.equal(JSON.parse(st.getItem("thinkTraceStudyV1")).days[today].shield, true);
});

test("新しい記録でも同じ日の2回目以降はシールドの日数を増やさない", () => {
  const c = clock(), S = create({ storage: memStorage(), now: c.now });
  S.record("threestep", "a");
  assert.equal(S.state().shieldDays, 1);
  S.record("threestep", "b");
  S.record("threestep", "c");
  assert.equal(S.state().shieldDays, 1);
});

test("ThreeStep の記録（threeStepV1）を初回だけ引き継ぐ。ThreeStep の記録は消さない", () => {
  const c = clock(), today = ymd(c.now()); const yest = new Date(c.now()); yest.setDate(yest.getDate() - 1);
  const old = { grade: "4", solved: ["g5-1"], streak: 7, shields: 2, last: ymd(yest), pending: 0, daily: { date: today, ids: ["g5-1", "g5-2", "g5-3"] } };
  const st = memStorage({ threeStepV1: JSON.stringify(old) });
  const S = create({ storage: st, now: c.now });
  const s = S.check();
  assert.equal(s.streak, 7); assert.equal(s.shields, 2); assert.equal(s.today.n, 3); assert.equal(s.today.studied, true); assert.equal(s.shieldDays, 1);
  assert.equal(S.record("threestep", "g5-1").counted, false, "今日すでに数えた問題は数えない");
  assert.equal(S.record("threestep", "g5-9").state.streak, 8, "昨日の続きとして8日目");
  assert.deepEqual(JSON.parse(st.getItem("threeStepV1")), old, "threeStepV1 はそのまま");
  // 2回目以降は引き継がない
  st.setItem("threeStepV1", JSON.stringify({ ...old, streak: 99 }));
  assert.equal(create({ storage: st, now: c.now }).check().streak, 8);
});

test("引き継ぐ記録が途切れかけ（pending）でも、そのまま引き継ぐ", () => {
  const c = clock();
  const st = memStorage({ threeStepV1: JSON.stringify({ streak: 0, shields: 1, last: "2026-11-20", pending: 4, pendingStudy: null }) });
  const s = create({ storage: st, now: c.now }).check();
  assert.equal(s.pending, 4); assert.equal(s.shields, 1);
});

test("壊れた保存データでも動く", () => {
  const c = clock();
  for (const bad of ["{not json", JSON.stringify({ streak: "abc", shields: -3, days: null, shieldDays: 99 }), JSON.stringify(null)]) {
    const S = create({ storage: memStorage({ thinkTraceStudyV1: bad }), now: c.now });
    const s = S.check(); assert.ok(s.streak >= 0); assert.ok(s.shields >= 0 && s.shields <= 3);
    assert.equal(S.record("threestep", "x").counted, true);
  }
});

test("保存できないブラウザ（storage なし）でも、その場では動く", () => {
  const c = clock(), S = create({ storage: null, now: c.now });
  S.record("threestep", "a"); S.record("threestep", "b");
  assert.equal(S.state().today.n, 2);
});

test("別のタブで記録しても、読み直すと反映される（同じ保存場所を共有）", () => {
  const c = clock(), st = memStorage();
  const A = create({ storage: st, now: c.now }), B = create({ storage: st, now: c.now });
  A.record("threestep", "a"); B.record("wordsphere", null); A.record("thinktrace", "q");
  assert.equal(A.state().today.n, 3); assert.equal(B.state().today.studied, true);
});

test("120日より前の日ごとの記録は消す（連続記録・シールドは残る）", () => {
  const c = clock(), st = memStorage(), S = create({ storage: st, now: c.now });
  for (let i = 0; i < 130; i++) { S.record("threestep", "a"); c.next(); }
  const saved = JSON.parse(st.getItem("thinkTraceStudyV1"));
  assert.ok(Object.keys(saved.days).length <= 121); assert.equal(S.state().streak, 130);
});

test("保存に失敗している間も、画面を開いている間の進み具合は消えない。保存できるようになったら最新を保存する", () => {
  const c = clock(), st = memStorage(), S = create({ storage: st, now: c.now });
  S.record("threestep", "a");
  const before = st.getItem("thinkTraceStudyV1");
  let full = true; const real = st.setItem;
  st.setItem = (k, v) => { if (full) throw new Error("QuotaExceededError"); real(k, v); };
  S.record("threestep", "b"); S.record("wordnexus", "c");
  assert.equal(S.state().today.n, 3); assert.equal(S.state().today.studied, true);
  assert.equal(S.record("threestep", "b").counted, false);
  assert.equal(st.getItem("thinkTraceStudyV1"), before);
  full = false;
  S.record("wordsphere", "d");
  const saved = JSON.parse(st.getItem("thinkTraceStudyV1"));
  assert.equal(saved.days[ymd(c.now())].n, 4);
  assert.equal(S.state().today.n, 4);
});

test("保存できたあとは、ほかのタブが保存した記録を読む（memory にしがみつかない）", () => {
  const c = clock(), st = memStorage(), S = create({ storage: st, now: c.now });
  S.record("threestep", "a");
  const other = create({ storage: st, now: c.now });
  other.record("wordnexus", "x"); other.record("wordnexus", "y");
  assert.equal(S.state().today.n, 3);
});

test("today()：今日の日付（端末の時計の日付）。today(-1) は昨日。夜12時で日付が変わる", () => {
  let t = new Date("2026-12-31T23:59:30");
  const S = create({ storage: memStorage(), now: () => new Date(t) });
  assert.equal(S.today(), "2026-12-31"); assert.equal(S.today(-1), "2026-12-30");
  t = new Date("2027-01-01T00:00:10");
  assert.equal(S.today(), "2027-01-01"); assert.equal(S.today(-1), "2026-12-31");
});

test("ページは「今日」の日付を自分で作らない（Study.today を使う）", () => {
  const own = [];
  for (const f of ["index.html", "reading/index.html", "sphere/index.html", "nexus/index.html", "bundle/index.html", "knot/index.html", "bridge/index.html", "trail/index.html", "trail/game.js", "trail/puzzles.js", "scout/index.html", "scout/game.js", "scout/questions.js"]) {
    const src = fs.readFileSync(path.join(root, f), "utf8");
    for (const pat of [/getFullYear\(/, /toISOString\(\)\.slice\(0, ?10\)/, /toLocaleDateString\(/, /Study\._dayStr/]) if (pat.test(src)) own.push(`${f}: ${pat}`);
  }
  assert.deepEqual(own, []);
});

console.log(process.exitCode ? "\n失敗したテストがあります" : `\n${passed}件のテストがすべて通りました ✓`);
