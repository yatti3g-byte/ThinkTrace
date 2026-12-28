#!/usr/bin/env node
// shared/rand.js（乱数とシャッフル）のテスト。
// 使い方（リポジトリのルートで）: node tools/test-rand.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ctx = {}; vm.runInNewContext(fs.readFileSync(path.join(root, "shared/rand.js"), "utf8"), ctx);
const Rand = ctx.Rand;

let passed = 0;
const test = (name, fn) => { try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); process.exitCode = 1; } };

console.log("shared/rand.js");

// WordSphere の「今日のチャレンジ」で使っていた計算（2026-12 まで sphere/index.html にあったもの）。
// これと同じ乱数が出ないと、同じ日のチャレンジの問題が変わってしまう
function oldSeeded(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += h << 13; h ^= h >>> 7; h += h << 3; h ^= h >>> 17; h += h << 5; return (h >>> 0) / 4294967296; };
}

test("seeded：同じ文字からは同じ乱数。WordSphere の今日のチャレンジと同じ計算", () => {
  for (const key of ["wordsphere-5-2026-12-09", "wordsphere-3-2027-01-01", "x"]) {
    const a = Rand.seeded(key), b = oldSeeded(key), c = Rand.seeded(key);
    for (let i = 0; i < 500; i++) { const v = a(); assert.equal(v, b()); assert.equal(v, c()); assert.ok(v >= 0 && v < 1); }
  }
  assert.notEqual(Rand.seeded("wordsphere-5-2026-12-09")(), Rand.seeded("wordsphere-5-2026-12-10")());
});

test("seeded の乱数で選ぶと、前と同じものを選ぶ（Math.floor(rnd() * 長さ)）", () => {
  const list = Array.from({ length: 37 }, (_, i) => i);
  const a = Rand.seeded("wordsphere-4-2026-12-09"), b = oldSeeded("wordsphere-4-2026-12-09");
  for (let i = 0; i < 26; i++) assert.equal(Rand.pick(list, a), list[Math.floor(b() * list.length)]);
});

test("shuffle：同じ要素の並べかえで、元の配列は変えない", () => {
  const src = [1, 2, 3, 4, 5, 6, 7, 8, 9]; const copy = [...src];
  const out = Rand.shuffle(src);
  assert.deepEqual([...src], copy);
  assert.deepEqual([...out].sort((x, y) => x - y), copy);
  assert.equal(Rand.shuffle([]).length, 0);
  assert.equal(Rand.shuffle("abc").length, 3);
});

test("shuffle：どの並びもほぼ同じ確率で出る（3つの並びかた6通りを6万回）", () => {
  const rnd = Rand.seeded("shuffle-test"), count = {};
  for (let i = 0; i < 60000; i++) { const k = Rand.shuffle(["a", "b", "c"], rnd).join(""); count[k] = (count[k] || 0) + 1; }
  assert.equal(Object.keys(count).length, 6);
  for (const k in count) assert.ok(Math.abs(count[k] - 10000) < 600, `${k}: ${count[k]}`);
});

test("pick・int：範囲の中から選ぶ。空の配列は undefined", () => {
  const rnd = Rand.seeded("pick");
  for (let i = 0; i < 1000; i++) { const n = Rand.int(7, rnd); assert.ok(Number.isInteger(n) && n >= 0 && n < 7); }
  const seen = new Set(); for (let i = 0; i < 2000; i++) seen.add(Rand.pick(["x", "y", "z"], rnd));
  assert.equal(seen.size, 3);
  assert.equal(Rand.pick([]), undefined);
});

test("ページは Math.random を直接使わない（Rand を使う）", () => {
  const direct = ["index.html", "reading/index.html", "sphere/index.html", "nexus/index.html", "bundle/index.html", "knot/index.html", "bridge/index.html", "trail/index.html", "trail/game.js", "trail/puzzles.js", "scout/index.html", "scout/game.js", "scout/questions.js"].filter(f => /Math\.random/.test(fs.readFileSync(path.join(root, f), "utf8")));
  assert.deepEqual(direct, []);
});

console.log(process.exitCode ? "\n失敗したテストがあります" : `\n${passed}件のテストがすべて通りました ✓`);
