#!/usr/bin/env node
// shared/ を変えたのに、版の番号（ページの ?v=）を上げ忘れていないかをチェックする。
// 使い方（リポジトリのルートで）:
//   node tools/check-version.mjs              # origin/main とくらべる（PR を出す前に）
//   node tools/check-version.mjs <くらべる先>  # 例：HEAD~1、コミットの id
//
// 決まり（CLAUDE.md）：shared/ のどれかを変えたら、すべてのページの ?v= を同じ新しい番号に上げる。
// 番号は YYYYMMDD（変えた日付）。同じ日の2回目からは YYYYMMDD02 のように2けたを足す。
// 古いキャッシュの shared/ と新しいページが組み合わさると、ロゴやフッターが出なくなるため。
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const PAGES = ["index.html", "reading/index.html", "sphere/index.html", "nexus/index.html", "bundle/index.html", "knot/index.html", "bridge/index.html", "trail/index.html", "scout/index.html", "kanji/mend/index.html", "home/index.html"];
// sw.js（サービスワーカー）の VERSION も、ページの版の番号と同じにする
const SW = "sw.js";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const versionsIn = text => [...text.matchAll(/shared\/[a-z-]+\.(?:js|css)\?v=([0-9]+)/g)].map(m => m[1]);
// 20261209 と 2026120901 は同じ「その日の1回目」として、10けたにそろえてくらべる
const norm = v => (v.length === 8 ? `${v}01` : v);

let base = process.argv[2];
if (!base) {
  try { git("rev-parse", "--verify", "-q", "origin/main"); base = "origin/main"; } catch (e) { base = "HEAD~1"; }
}
try { git("rev-parse", "--verify", "-q", `${base}^{commit}`); } catch (e) {
  console.error(`くらべる先「${base}」が見つかりません。git fetch origin main をしてから、もう一度実行してください。`);
  process.exit(1);
}

let errors = 0;
const fail = msg => { console.error(`✗ ${msg}`); errors++; };

// 今のページの番号：形が正しく、4ページでそろっているか
const now = new Set();
for (const p of PAGES) {
  const text = fs.readFileSync(p, "utf8");
  const vs = versionsIn(text);
  if (!vs.length) fail(`${p}：shared/ を ?v= つきで読み込んでいません`);
  // ?v= のない読み込みや、?v= のあとが数字でないもの（VV のような仮置き）も止める（../../shared/ も）
  for (const m of text.matchAll(/(?:src|href)="((?:\.\.\/)*shared\/[a-z-]+\.(?:js|css))(\?v=[^"]*)?"/g))
    if (!m[2] || !/^\?v=[0-9]+$/.test(m[2])) fail(`${p}：${m[1]} の版の番号が「${m[2] || "なし"}」です（?v= のあとは数字だけにします）`);
  vs.forEach(v => now.add(v));
}
if (fs.existsSync(SW)) {
  const m = fs.readFileSync(SW, "utf8").match(/const VERSION = "([0-9]+)"/);
  if (!m) fail(`${SW}：const VERSION = "版の番号" が見つかりません`);
  else now.add(m[1]);
}
for (const v of now) if (!/^20\d{6}(\d{2})?$/.test(v)) fail(`版の番号「${v}」の形がちがいます（YYYYMMDD か YYYYMMDD02 のように）`);
if (now.size > 1) fail(`版の番号が4ページでそろっていません：${[...now].join("・")}`);

// shared/ が変わっていたら、番号が上がっているか
const changed = [...new Set([
  ...git("diff", "--name-only", base, "--", "shared/").split("\n"),
  ...git("ls-files", "--others", "--exclude-standard", "--", "shared/").split("\n"), // まだ git add していない新しいファイル
].filter(Boolean))];
let before = new Set();
try { before = new Set(versionsIn(git("show", `${base}:index.html`))); } catch (e) {}
const cur = [...now][0], old = [...before].sort().pop();

if (changed.length) {
  if (!old) console.log(`（くらべる先に版の番号がないので、上がっているかはチェックしません）`);
  else if (!(cur && norm(cur) > norm(old))) {
    fail(`shared/ が変わっています（${changed.join("、")}）が、版の番号が上がっていません：${old} → ${cur || "なし"}\n  すべてのページの ?v= を、新しい番号（今日の日付 YYYYMMDD。同じ日の2回目からは YYYYMMDD02 など）にしてください。`);
  }
}

if (errors) process.exit(1);
console.log(changed.length
  ? `shared/ の変更 ${changed.length} 件・版の番号 ${old || "なし"} → ${cur} ✓`
  : `shared/ の変更はありません（版の番号 ${cur}）✓`);
