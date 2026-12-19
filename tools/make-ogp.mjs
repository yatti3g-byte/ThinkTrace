#!/usr/bin/env node
// SNS で共有したときの画像（OGP 画像、1200×630）を5つのアプリ分つくる。
// 使い方（リポジトリのルートで。開発のときだけ使う道具。browser-check.mjs と同じ Playwright を使う）:
//   node tools/make-ogp.mjs
//   CHROME=/usr/bin/google-chrome node tools/make-ogp.mjs   # 入っている Chrome を使うとき
// 出力: icons/ogp-<アプリのid>.png（ページの og:image が指す。tools/check-brand.mjs が大きさを確かめる）
// アプリ名・一言説明・ロゴは shared/series-nav.js から読むので、名前や説明を変えたら、これを実行し直して画像も作り直す。
// 右下に結果画面と同じ子犬のキャラクター（shared/mascot/happy.webp）を入れる。名前は書かない。
// 文字は Noto Sans CJK JP（日本語のフォント）で書く。入っていないと別のフォントになるので、画像を目で確かめる。
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

let chromium;
try { ({ chromium } = await import("playwright")); } catch (e) { try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch (e2) {
  console.error("playwright が入っていません。次を実行してから、もう一度ためしてください。\n  npm install --no-save playwright@1.63.0\n  npx playwright install chromium");
  process.exit(1);
} }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nav = fs.readFileSync(path.join(root, "shared/series-nav.js"), "utf8");
const W = 1200, H = 630;
const mascot = `data:image/webp;base64,${fs.readFileSync(path.join(root, "shared/mascot/happy.webp")).toString("base64")}`;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// shared/series-nav.js をそのまま動かして、アプリ名・一言説明・ロゴを取り出す（画面の部品は作らない）
const stub = { getElementById: () => null, createElement: () => ({}), head: { appendChild() {} }, readyState: "complete", currentScript: null, addEventListener() {} };
const ctx = { document: stub, navigator: {}, location: { protocol: "file:" }, URL };
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.runInNewContext(nav, ctx);
const SeriesNav = ctx.SeriesNav;
if (!SeriesNav || !Array.isArray(SeriesNav.apps)) { console.error("shared/series-nav.js から SeriesNav を読み取れません"); process.exit(1); }

const page_ = (app) => `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><style>
*{box-sizing:border-box}
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden}
body{background:#f4f6fa;color:#172238;font-family:"Noto Sans CJK JP","Noto Sans JP",sans-serif;display:flex;align-items:center;justify-content:center}
.card{width:1100px;height:530px;background:#fff;border:1px solid #e4e9f1;border-radius:36px;display:flex;align-items:center;gap:52px;padding:0 64px;position:relative}
.logo{flex:none}
.text{min-width:0;flex:1}
.series{font-size:30px;font-weight:700;color:#68758a;letter-spacing:.02em;margin:0}
.name{font-size:104px;white-space:nowrap;font-weight:900;line-height:1.05;margin:6px 0 18px;letter-spacing:-.01em;color:#101a2c}
.desc{font-size:36px;font-weight:700;line-height:1.45;margin:0 0 30px;word-break:auto-phrase;text-wrap:balance}
.chips{display:flex;gap:14px;flex-wrap:wrap}
.chips span{font-size:28px;font-weight:700;color:#315fce;background:#eaf0ff;border-radius:999px;padding:8px 22px}
.url{position:absolute;left:56px;bottom:34px;font-size:22px;color:#68758a;margin:0}
.card{padding:0 280px 0 56px;gap:40px}
.chips{flex-wrap:nowrap}.chips span{font-size:24px;padding:6px 18px;white-space:nowrap}
.mascot{position:absolute;right:34px;bottom:26px;height:300px;width:auto}
</style></head><body><div class="card"><div class="logo">${SeriesNav.logo(app.tile, 200)}</div><div class="text">
<p class="series">StudyDesk</p><p class="name">${esc(app.name)}</p><p class="desc">${esc(app.desc)}</p>
<div class="chips"><span>英検®5級・4級・3級</span><span>無料・登録不要</span></div></div>
<p class="url">yatti3g-byte.github.io/ThinkTrace/${esc(app.path)}</p><img class="mascot" src="${mascot}" alt=""></div>
</body></html>`;

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const app of SeriesNav.apps) {
  const id = app.id;
  await page.setContent(page_(app), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  // アプリ名が長いときは、カードの中に収まるまで文字を小さくする
  await page.evaluate(() => {
    const name = document.querySelector(".name"), box = document.querySelector(".text");
    let size = 104;
    while (name.scrollWidth > box.clientWidth && size > 60) name.style.fontSize = (size -= 2) + "px";
  });
  const out = path.join(root, "icons", `ogp-${id}.png`);
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H } });
  console.log(`icons/ogp-${id}.png`);
}
await browser.close();
