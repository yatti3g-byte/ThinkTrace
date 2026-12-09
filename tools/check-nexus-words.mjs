#!/usr/bin/env node
// WordNexus 専用の追加辞書を検査する。
// shared/words.js は WordSphere と共有するため、ここでは読み取りだけにする。
import fs from "node:fs";
import vm from "node:vm";

const shared = vm.runInNewContext(fs.readFileSync("shared/words.js", "utf8") + "\n;WORDS");
const extra = vm.runInNewContext(fs.readFileSync("nexus/words-extra.js", "utf8") + "\n;NEXUS_EXTRA_WORDS");
const errors = [];
const seen = new Set(shared.map(w => w.word));
if (!Array.isArray(extra) || extra.length < 300) errors.push("追加辞書は300語以上にしてください");
for (const [i, word] of (Array.isArray(extra) ? extra : []).entries()) {
  if (typeof word !== "string" || !/^[a-z]{2,9}$/.test(word)) {
    errors.push(`追加辞書の ${i + 1} 番目「${word}」は2〜9文字の小文字 a〜z にしてください`);
    continue;
  }
  if (seen.has(word)) errors.push(`「${word}」は共通辞書と重複しています`);
  seen.add(word);
}
if (errors.length) {
  console.error(errors.map(e => "✗ " + e).join("\n"));
  process.exit(1);
}
console.log(`WordNexus 専用の追加辞書 ${extra.length}語・共通辞書との重複なし ✓`);
