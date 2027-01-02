#!/usr/bin/env node
// SNS で共有したときの画像（OGP 画像、1200×630）と、ホーム画面・ファビコン用のアイコン（192・512・apple-180）を、StudyDesk のアプリ分つくる。
// 使い方（リポジトリのルートで。開発のときだけ使う道具。browser-check.mjs と同じ Playwright を使う）:
//   node tools/make-ogp.mjs
//   CHROME=/usr/bin/google-chrome node tools/make-ogp.mjs   # 入っている Chrome を使うとき
//   node tools/make-ogp.mjs --only=kanjimend                # 1つのアプリの画像だけ作る（ほかのアプリの画像を作り直さない）
// 出力: icons/ogp-<アプリのid>.png（ページの og:image が指す。tools/check-brand.mjs が大きさを確かめる）
//       icons/<アプリのid>-192.png・-512.png（manifest.webmanifest とファビコン）・-apple-180.png（apple-touch-icon）
// アプリ名・一言説明・ロゴは shared/series-nav.js から読むので、名前や説明を変えたら、これを実行し直して画像も作り直す。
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
.url{position:absolute;left:64px;bottom:34px;font-size:22px;color:#68758a;margin:0}
</style></head><body><div class="card"><div class="logo">${SeriesNav.logo(app.mark, 260)}</div><div class="text">
<p class="series">StudyDesk</p><p class="name">${esc(app.name)}</p><p class="desc">${esc(app.desc)}</p>
<div class="chips"><span>${/^漢字/.test(app.group) ? "漢検®4級・3級・準2級" : "英検®5級・4級・3級"}</span><span>無料・登録不要</span></div></div>
<p class="url">yatti3g-byte.github.io/ThinkTrace/${esc(app.path)}</p></div>
</body></html>`;

const ONLY = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const APPS_ = SeriesNav.apps.filter(a => !ONLY || a.id === ONLY);
if (!APPS_.length) { console.error(`--only=${ONLY} のアプリがありません`); process.exit(1); }
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const app of APPS_) {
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
// ホーム画面・ファビコン用のアイコン：白い正方形の真ん中にロゴ。maskable（角を丸く切られる）でも欠けないよう、ロゴは一辺の6割にする
for (const app of APPS_) {
  for (const [suffix, n] of [["192", 192], ["512", 512], ["apple-180", 180]]) {
    await page.setViewportSize({ width: n, height: n });
    await page.setContent(`<!DOCTYPE html><html><body style="margin:0;width:${n}px;height:${n}px;background:#fff;display:flex;align-items:center;justify-content:center">${SeriesNav.logo(app.mark, Math.round(n * 0.6))}</body></html>`);
    await page.screenshot({ path: path.join(root, "icons", `${app.id}-${suffix}.png`), clip: { x: 0, y: 0, width: n, height: n } });
  }
  console.log(`icons/${app.id}-192.png・-512.png・-apple-180.png`);
}
await browser.close();
