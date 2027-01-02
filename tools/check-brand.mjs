#!/usr/bin/env node
// StudyDesk の名前の書き方が、検索エンジン・SNS・ホーム画面向けの情報までそろっているかをチェックする（docs/BRAND.md の 7）。
// 使い方（リポジトリのルートで）: node tools/check-brand.mjs
import fs from "node:fs";

const SERIES = "StudyDesk";
const ROOT_URL = "https://yatti3g-byte.github.io/ThinkTrace/";
const APPS = [
  { id: "thinktrace", name: "ThinkTrace", dir: "" },
  { id: "threestep", name: "ThreeStep", dir: "reading/" },
  { id: "wordsphere", name: "WordSphere", dir: "sphere/" },
  { id: "wordnexus", name: "WordNexus", dir: "nexus/" },
  { id: "groupbundle", name: "GroupBundle", dir: "bundle/" },
  { id: "squareknot", name: "SquareKnot", dir: "knot/" },
  { id: "cluebridge", name: "ClueBridge", dir: "bridge/" },
  { id: "lettertrail", name: "LetterTrail", dir: "trail/" },
  { id: "grammarscout", name: "GrammarScout", dir: "scout/" },
  { id: "kanjimend", name: "KanjiMend", dir: "kanji/mend/", kanji: true },
];
// PNG の幅と高さ（ファイルの先頭の IHDR に書かれている）
const pngSize = file => { const b = fs.readFileSync(file); return b.toString("ascii", 1, 4) === "PNG" ? { w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null; };
// StudyDesk のアプリの「よくある質問」に同じ文で入れる4問（変えるときは全ページとも直す）。
// 4問目（公式かどうか）は、英語のアプリは英検、漢字のアプリは漢検の文にする（KANJI_FAQ）
const COMMON_FAQ = [
  "<summary>無料ですか？ 登録は必要ですか？</summary><p>無料で、会員登録もいりません。ページを開けばすぐに始められます。</p>",
  "<summary>スマートフォンでも使えますか？</summary><p>はい。スマートフォン・タブレット・パソコンのブラウザで使えます。ホーム画面に追加すると、アプリのように開けます。</p>",
  "<summary>学習の記録はどこに保存されますか？</summary><p>使っているブラウザの中だけに保存され、外には送られません。そのため、別の端末とは記録を共有できません。端末を変えるときは、🔥のボタンの画面にある「記録のバックアップ」を使ってください。</p>",
  "<summary>英検の公式アプリですか？</summary><p>いいえ。個人が作った学習アプリで、公益財団法人 日本英語検定協会とは関係ありません。</p>",
];
const KANJI_FAQ = [...COMMON_FAQ.slice(0, 3),
  "<summary>漢検の公式アプリですか？</summary><p>いいえ。個人が作った学習アプリで、公益財団法人 日本漢字能力検定協会とは関係ありません。問題は、このアプリのために作ったものです。</p>",
];
let errors = 0;
const fail = msg => { console.error(`✗ ${msg}`); errors++; };
const attr = (html, re) => { const m = html.match(re); return m ? m[1].replace(/&amp;/g, "&") : null; };

for (const app of APPS) {
  const file = `${app.dir}index.html`, html = fs.readFileSync(file, "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  const title = attr(head, /<title>([^<]*)<\/title>/);
  const ogTitle = attr(head, /<meta property="og:title" content="([^"]*)">/);
  const desc = attr(head, /<meta name="description" content="([^"]*)">/);
  const ogDesc = attr(head, /<meta property="og:description" content="([^"]*)">/);
  const site = attr(head, /<meta property="og:site_name" content="([^"]*)">/);
  const appleTitle = attr(head, /<meta name="apple-mobile-web-app-title" content="([^"]*)">/);
  const url = `${ROOT_URL}${app.dir}`;

  if (!title || !title.endsWith(`${app.name}（${SERIES}）`)) fail(`${file}：<title> は「…｜${app.name}（${SERIES}）」で終える（いま: ${title}）`);
  if (ogTitle !== title) fail(`${file}：og:title を <title> と同じ文にする（いま: ${ogTitle}）`);
  for (const [k, v] of [["description", desc], ["og:description", ogDesc]]) if (!v || !v.endsWith(`${SERIES}のアプリです。`)) fail(`${file}：${k} の最後に「${SERIES}のアプリです。」`);
  if (site !== SERIES) fail(`${file}：og:site_name は ${SERIES}（いま: ${site}）`);
  if (appleTitle !== app.name) fail(`${file}：apple-mobile-web-app-title は ${app.name}（いま: ${appleTitle}）`);

  // どのアプリも同じ形：ヘッダーの「使い方」ボタンとダイアログ、「〇〇について」の並び（説明 → こんな人におすすめ → よくある質問）
  if (!/<button class="pill" id="helpBtn">使い方<\/button>/.test(html)) fail(`${file}：ヘッダーに「使い方」ボタン（<button class="pill" id="helpBtn">使い方</button>）を置く`);
  if (!html.includes(`<h2 id="helpTitle">📖 ${app.name}の使い方</h2>`) || !/<dialog class="[^"]*\bsd-help\b[^"]*" id="helpDlg"/.test(html)) fail(`${file}：「📖 ${app.name}の使い方」のダイアログ（class に sd-help、id="helpDlg"）を置く`);
  if (/遊び方<\/button>|の遊び方<\/h2>/.test(html)) fail(`${file}：説明のボタンとダイアログは「遊び方」ではなく「使い方」と書く`);
  const about = (html.match(/<section class="about"[\s\S]*?<\/section>/) || [""])[0];
  const iRec = about.indexOf("<h3>こんな人におすすめ</h3>"), iFaq = about.indexOf("<h3>よくある質問</h3>");
  if (!about.includes(`<h2`) || iRec < 0 || iFaq < 0 || iRec > iFaq) fail(`${file}：「${app.name}について」は、説明 → こんな人におすすめ → よくある質問 の順にする`);
  for (const q of app.kanji ? KANJI_FAQ : COMMON_FAQ) if (!about.includes(q)) fail(`${file}：よくある質問に、全アプリ共通の「${q.replace(/<\/?d[td]>/g, " ").trim()}」を同じ文で入れる`);

  // SNS で共有したときの画像（OGP 画像）。tools/make-ogp.mjs で作る 1200×630 の PNG
  const ogImage = attr(head, /<meta property="og:image" content="([^"]*)">/);
  const ogImageFile = `icons/ogp-${app.id}.png`;
  if (ogImage !== `${ROOT_URL}${ogImageFile}`) fail(`${file}：og:image は ${ROOT_URL}${ogImageFile}（いま: ${ogImage}）`);
  if (!fs.existsSync(ogImageFile)) fail(`${file}：${ogImageFile} がありません（node tools/make-ogp.mjs で作る）`);
  else { const sz = pngSize(ogImageFile); if (!sz || sz.w !== 1200 || sz.h !== 630) fail(`${ogImageFile}：1200×630 の PNG にする（いま: ${sz ? `${sz.w}×${sz.h}` : "PNG ではない"}）`); }
  if (attr(head, /<meta property="og:image:width" content="([^"]*)">/) !== "1200" || attr(head, /<meta property="og:image:height" content="([^"]*)">/) !== "630") fail(`${file}：og:image:width は 1200、og:image:height は 630`);
  const ogAlt = attr(head, /<meta property="og:image:alt" content="([^"]*)">/);
  if (!ogAlt || !ogAlt.startsWith(`${app.name}（${SERIES}）`)) fail(`${file}：og:image:alt は「${app.name}（${SERIES}）：一言説明」の形（いま: ${ogAlt}）`);
  if (attr(head, /<meta name="twitter:card" content="([^"]*)">/) !== "summary_large_image") fail(`${file}：twitter:card は summary_large_image（大きい画像で出す）`);

  // 構造化データ
  let ld = null;
  try { ld = JSON.parse(attr(head, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/)); } catch (e) { fail(`${file}：構造化データ（JSON-LD）が読めません`); }
  if (ld) {
    const nodes = ld["@graph"] || [ld];
    const webApp = nodes.find(n => n["@type"] === "WebApplication");
    if (!webApp || webApp.name !== app.name) fail(`${file}：WebApplication の name は ${app.name}（いま: ${webApp && webApp.name}）`);
    else {
      if (webApp.url !== url) fail(`${file}：WebApplication の url は ${url}`);
      const p = webApp.isPartOf || {};
      if (p["@type"] !== "WebSite" || p.name !== SERIES || p.url !== ROOT_URL) fail(`${file}：WebApplication の isPartOf は WebSite「${SERIES}」（${ROOT_URL}）（いま: ${JSON.stringify(p)}）`);
    }
    if (!app.dir) {
      const ws = nodes.find(n => n["@type"] === "WebSite");
      if (!ws || ws.name !== SERIES || ws.url !== ROOT_URL) fail(`${file}：トップページには WebSite「${SERIES}」も書く`);
    }
    for (const n of nodes) if (n["@type"] === "WebSite" && n.name !== SERIES) fail(`${file}：WebSite の name は ${SERIES}（いま: ${n.name}）`);
  }

  // ホーム画面に追加したときの名前
  const mf = JSON.parse(fs.readFileSync(`${app.dir}manifest.webmanifest`, "utf8"));
  if (mf.short_name !== app.name || mf.name !== `${app.name}（${SERIES}）`) fail(`${app.dir}manifest.webmanifest：short_name は ${app.name}、name は ${app.name}（${SERIES}）（いま: ${mf.short_name}・${mf.name}）`);
}

// README の見出しと、「ThinkTrace シリーズ」と書いていないか
const readme = fs.readFileSync("README.md", "utf8");
if (readme.split("\n")[0].trim() !== `# ${SERIES}`) fail(`README.md：いちばん上の見出しは「# ${SERIES}」`);
const texts = ["README.md", "CLAUDE.md", "AGENTS.md", "docs/ROADMAP.md", "sw.js", ...APPS.map(a => `${a.dir}index.html`),
  ...fs.readdirSync("shared").filter(f => /\.(js|css)$/.test(f)).map(f => `shared/${f}`)]; // 画像（shared/mascot/）は文字のファイルではないので見ない
for (const f of texts) {
  const lines = fs.readFileSync(f, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (/ThinkTrace ?シリーズ/.test(line) && !/とは書かない/.test(line)) fail(`${f}:${i + 1}：「ThinkTrace シリーズ」ではなく「${SERIES}」と書く`);
  });
}

if (errors) process.exit(1);
console.log(`${APPS.length}のアプリの名前の書き方がそろっています ✓`);
