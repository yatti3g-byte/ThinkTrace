#!/usr/bin/env node
// StudyDesk のアプリと入り口ページを、ブラウザで実際に開いて確かめる（Playwright）。
//
// 使い方（リポジトリのルートで）:
//   npm install --no-save playwright@1.63.0   # はじめての1回だけ（開発のときだけ使う道具。アプリには入らない）
//   npx playwright install chromium            # ブラウザを入れる（1回だけ）
//   node tools/browser-check.mjs
//   CHROME=/usr/bin/google-chrome node tools/browser-check.mjs   # 入っている Chrome を使うとき
//
// 確かめること（9つのページ × スマホ幅 390px・パソコン幅 1280px）：
// - JavaScript のエラー・コンソールのエラーが出ない。読み込めないファイル（404）がない
// - 外のサイトに通信しない（CDN などを使わない決まり）
// - ヘッダーにアプリのロゴと名前、🔥連続記録のボタン。フッターにアプリ一覧（9つ・今のアプリは「いまここ」）と商標の文
// - 横にはみ出さない
// それぞれのアプリで、いちばん基本の操作（1問答える・ゲームを始める）をしてもエラーが出ないこと、
// 記録を保存できないブラウザでもエラーにならず、お知らせが出ることも確かめる。
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

let chromium;
try { ({ chromium } = await import("playwright")); } catch (e) { try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch (e2) {
  console.error("playwright が入っていません。次を実行してから、もう一度ためしてください。\n  npm install --no-save playwright@1.63.0\n  npx playwright install chromium");
  process.exit(1);
} }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain" };

// リポジトリのルートをそのまま配る小さなサーバー（GitHub Pages と同じく /ThinkTrace/ の下に置く）
const BASE = "/ThinkTrace/";
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (!url.pathname.startsWith(BASE)) { res.writeHead(404); return res.end(); }
  let p = path.join(root, decodeURIComponent(url.pathname.slice(BASE.length)));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
  if (!fs.existsSync(p)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

const APPS = [
  { id: "thinktrace", name: "ThinkTrace", path: "" },
  { id: "threestep", name: "ThreeStep", path: "reading/" },
  { id: "wordsphere", name: "WordSphere", path: "sphere/" },
  { id: "wordnexus", name: "WordNexus", path: "nexus/" },
  { id: "groupbundle", name: "GroupBundle", path: "bundle/" },
  { id: "squareknot", name: "SquareKnot", path: "knot/" },
  { id: "cluebridge", name: "ClueBridge", path: "bridge/" },
  { id: "lettertrail", name: "LetterTrail", path: "trail/" },
  { id: "grammarscout", name: "GrammarScout", path: "scout/" },
  { id: "kanjimend", name: "KanjiMend", path: "kanji/mend/", kanji: true },
];
// フッターの一覧の順番とグループの見出し（docs/BRAND.md の3。Brief #129）
const FOOT_ORDER = "ThinkTrace ThreeStep GrammarScout ClueBridge GroupBundle WordSphere LetterTrail SquareKnot WordNexus KanjiMend";
const FOOT_GROUPS = "英語：読む・文法 / 英語：単語の意味とつながり / 英語：つづりのパズル / 漢字：字の使い分け";
const VIEWS = [{ name: "スマホ", width: 390, height: 844, isMobile: true, hasTouch: true }, { name: "パソコン", width: 1280, height: 800 }];

// 読み上げは、テストでは音を出さずに記録だけする
const QUIET = `(() => { try {
  const s = window.speechSynthesis; if (!s) return;
  s.getVoices = () => [{ name: "Test English", lang: "en-US", localService: true, default: true }];
  s.speak = u => setTimeout(() => u.onend && u.onend(), 5); s.cancel = () => {};
} catch (e) {} })();`;
// Android の Chrome のような読み上げ：止めた（cancel）直後に読む（speak）と、何も読まない。声の言語が "en_US" の形
const ANDROID_SPEECH = `(() => { try {
  const s = window.speechSynthesis; if (!s) return;
  let speaking = false, timers = [], dropUntil = 0; window.__spoken = [];
  Object.defineProperty(s, "speaking", { get: () => speaking, configurable: true });
  Object.defineProperty(s, "pending", { get: () => false, configurable: true });
  Object.defineProperty(s, "paused", { get: () => false, configurable: true });
  s.getVoices = () => [{ name: "Android English", lang: "en_US", localService: true, default: false }];
  s.resume = () => { window.__resumed = (window.__resumed || 0) + 1; };
  s.cancel = () => { speaking = false; timers.forEach(clearTimeout); timers = []; dropUntil = Date.now() + 50; };
  s.speak = u => {
    if (Date.now() < dropUntil) return; // 止めた直後は読まない
    window.__spoken.push(u.text + "|" + u.lang); speaking = true;
    if (u.onstart) u.onstart();
    const timer = setTimeout(() => {
      timers = timers.filter(t => t !== timer);
      speaking = timers.length > 0;
      if (u.onend) u.onend();
    }, 400);
    timers.push(timer);
  };
} catch (e) {} })();`;
const BLOCK_STORAGE = `Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });`;

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let failures = 0, checks = 0;
const ok = (cond, label) => { checks++; if (!cond) { failures++; console.error(`    ✗ ${label}`); } };

async function open(app, view, { blockStorage = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: view.width, height: view.height }, isMobile: !!view.isMobile, hasTouch: !!view.hasTouch, locale: "ja-JP" });
  await ctx.addInitScript(QUIET);
  if (blockStorage) await ctx.addInitScript(BLOCK_STORAGE);
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);
  const problems = [];
  page.on("pageerror", e => problems.push(`エラー: ${e.message}`));
  page.on("console", m => { if (m.type() === "error") problems.push(`コンソールのエラー: ${m.text()}`); });
  page.on("response", r => { if (r.status() >= 400 && r.url().startsWith(ORIGIN)) problems.push(`読み込めない（${r.status()}）: ${r.url().slice(ORIGIN.length)}`); });
  await page.route("**/*", route => {
    const u = route.request().url();
    if (u.startsWith(ORIGIN) || u.startsWith("data:") || u.startsWith("blob:")) return route.continue();
    problems.push(`外への通信: ${u}`); return route.abort();
  });
  await page.goto(`${ORIGIN}${BASE}${app.path}`, { waitUntil: "load" });
  await page.waitForTimeout(400);
  // はじめての人向けの案内や、途切れかけのお知らせが開いていたら閉じる
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  return { ctx, page, problems };
}

// 結果画面のキャラクター（shared/mascot.js）：画像が読みこめて、かざり扱い（alt=""）で、はみ出さない
async function checkMascot(page, sel, label, pose) {
  await page.waitForFunction(s => { const i = document.querySelector(s + " img.sd-mascot"); return !!i && i.complete; }, sel, { timeout: 3000 }).catch(() => {});
  const m = await page.evaluate(s => {
    const box = document.querySelector(s), img = box && box.querySelector("img.sd-mascot");
    if (!img) return null;
    const r = img.getBoundingClientRect();
    const head = box.closest(".sd-result-head"), text = head && head.querySelector(".sd-result-text");
    const t = text && text.getBoundingClientRect();
    const beside = !!t && t.left >= r.right - 1 && t.top < r.bottom && t.bottom > r.top;
    return { beside, visible: !box.hidden && r.height > 0, loaded: img.complete && img.naturalWidth > 0, alt: img.getAttribute("alt"), pose: img.dataset.pose, src: img.getAttribute("src"), left: r.left, right: r.right, vw: innerWidth };
  }, sel);
  ok(!!m && m.visible && m.loaded, `${label}：結果画面にキャラクターの画像が出る`);
  ok(!!m && m.alt === "" && /\/shared\/mascot\/(happy|sit|cheer)\.webp\?v=\d+$/.test(m.src), `${label}：キャラクターは版の番号つきで読みこみ、読み上げには出さない（alt=""）`);
  ok(!!m && m.left >= 0 && m.right <= m.vw, `${label}：キャラクターが画面からはみ出さない`);
  ok(!!m && m.beside, `${label}：キャラクターは結果の文の横にならぶ（上に大きく置かない）`);
  if (pose) ok(!!m && m.pose === pose, `${label}：結果に合ったポーズ（${pose}）になる（いま: ${m && m.pose}）`);
}

async function checkLayout(app, page, view) {
  const r = await page.evaluate(() => {
    const brand = document.getElementById("seriesBrand");
    const foot = document.getElementById("seriesFoot");
    const items = foot ? [...foot.querySelectorAll(".sd-apps li")] : [];
    const curItem = foot && foot.querySelector('[aria-current="page"]');
    const visible = el => !!el && el.checkVisibility() && el.getBoundingClientRect().width > 0;
    return {
      brandName: brand && brand.querySelector("b") ? brand.querySelector("b").textContent : null,
      logo: !!(brand && brand.querySelector("svg")),
      streak: visible(document.getElementById("streakBtn")),
      apps: items.length,
      links: foot ? foot.querySelectorAll(".sd-apps a[href]").length : 0,
      footLeft: !!foot && getComputedStyle(foot).textAlign === "left",
      descShown: !!foot && !!foot.querySelector(".sd-apps small") && getComputedStyle(foot.querySelector(".sd-apps small")).display !== "none",
      order: items.map(li => li.querySelector("b").firstChild.textContent).join(" "),
      groups: foot ? [...foot.querySelectorAll(".sd-group")].map(g => g.textContent).join(" / ") : "",
      current: curItem ? curItem.textContent : "",
      footVisible: visible(foot),
      legal: !!foot && foot.textContent.includes("日本英語検定協会の登録商標です"),
      legalKanji: !!foot && foot.textContent.includes("日本漢字能力検定協会の登録商標です"),
      homeLink: (() => { const a = foot && foot.querySelector(".sd-title a.sd-home"); return !!a && new URL(a.href).pathname.endsWith("/home/"); })(),
      support: !!(foot && foot.querySelector(".sd-support")),
      study: foot ? [...foot.querySelectorAll(".sd-study a.sd-study-link")].filter(a => !a.closest(".sd-apps") && !a.target).map(a => a.getAttribute("href")).join(" ") : "",
      portal: (() => { const a = foot && foot.querySelector("a.sd-portal"); return !!a && a.getAttribute("href") === "https://yatti3g-byte.github.io/DugoutTools/" && !a.closest(".sd-apps") && !a.target; })(),
      icon: !!document.querySelector('link[rel="icon"]'),
      warn: !!document.getElementById("sdWarn"),
      overflow: document.documentElement.scrollWidth - innerWidth,
      layoutWidth: innerWidth,
      baseCss: getComputedStyle(document.documentElement).getPropertyValue("--navy").trim(),
      heroTitleRatio: (() => { const hero = document.querySelector(".sd-hero"), title = hero && hero.querySelector("h1"); return hero && title ? title.getBoundingClientRect().width / hero.getBoundingClientRect().width : 0; })(),
      // body は横にはみ出した分を切って見せない（overflow-x:clip）ので、画面の右からはみ出して切れている部品をさがす
      cut: (() => {
        const out = [];
        const scrolls = el => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") return p !== document.body && p !== document.documentElement; } return false; };
        for (const el of document.querySelectorAll("body *")) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0 || !el.checkVisibility()) continue;
          if (r.right > innerWidth + 1 || r.left < -1) {
            if (scrolls(el) || getComputedStyle(el).position === "fixed") continue;
            out.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""}（${Math.round(r.left)}〜${Math.round(r.right)}px）`);
          }
        }
        return out.slice(0, 5);
      })(),
    };
  });
  if (!await page.evaluate(() => typeof WORDS !== "undefined")) {
    await page.addScriptTag({ url: ORIGIN + BASE + "shared/words.js?v=2026121310" });
  }
  await page.evaluate(() => {
    const days = {};
    for (let i = 0; i < 120; i++) {
      const date = Study.today(-i);
      days[date] = { n: 5, apps: { thinktrace: 1, threestep: 1, wordsphere: 1, wordnexus: 1, groupbundle: 1 }, keys: [] };
    }
    Store.write("thinkTraceStudyV1", { v: 1, streak: 120, best: 120, shields: 3, shieldDays: 0, last: Study.today(), days });
    const skillName = "文の中心を見つける";
    const skills = { ["3:" + skillName]: { status: "review", ok: ["sample-correct"] } };
    const qs = {
      "sample-correct": { n: 1, ok: true, g: "3", s: skillName, day: Study.today() },
      "sample-miss": { n: 1, ok: false, g: "3", s: skillName, day: Study.today() },
    };
    Store.write("thinkTraceV4", { skills, qs });
    const solved = ["g5-sample", "g4-sample", "g3-sample"];
    const readingQs = { "g5-missed": { n: 1, ok: false }, "g4-missed": { n: 1, ok: false } };
    Store.write("threeStepV1", { solved, qs: readingQs });
    Store.write("wordSphereV1", { best: { "5": 24, "4": 18, "3": 12 } });
    Store.write("wordNexusV1", { best: { standard: 42, practice: 18, endless: 76 } });
    Store.write("squareKnotV1", { played: { "5": 4 }, cleared: { "5": 3 }, par: { "5": 2 } });
    Store.write("clueBridgeV1", { played: 6, correct: 21, best: { "5": 5, "4": 3 }, wrong: ["p5-01"], daily: {} });
    Store.write("letterTrailV1", { played: 9, cleared: ["t5-01", "t5-02", "t4-01"], stars: ["t5-01"], seen: {}, daily: {} });
    Store.write("grammarScoutV1", { qs: { "s5-01": { n: 2, ok: 1, last: "ok" }, "s5-02": { n: 1, ok: 0, last: "fixed" }, "s4-01": { n: 1, ok: 0, last: "seen" } }, seen: {} });
    Store.write("groupBundleV1", {
      played: { "5": 10, "4": 5, mix: 3 },
      cleared: { "5": 8, "4": 4, mix: 2 },
      perfect: { "5": 3, "4": 2, mix: 1 },
    });
    const words = {};
    WORDS.forEach((word, i) => {
      words[word.word] = {
        okDays: i % 4 === 0 ? [Study.today()] : [],
        ok: i % 4 === 0 ? 1 : 0,
        miss: i % 3 === 0 ? 1 : 0,
        review: i % 3 === 0,
        seen: Study.today(-(i % 14)),
        apps: ["wordsphere"],
      };
    });
    Store.write("wordCardsV1", { v: 1, words });
    Store.write("thinkTraceV3", { legacyMarker: "旧形式の記録は含めない" });
    Store.write("thinkTraceBeforeRestore", { restoreMarker: "バックアップ前の記録は含めない" });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async data => { window.__sharedConsult = data; },
    });
  });
  const seededSizes = await page.evaluate(() => ({ days: Object.keys(Store.read("thinkTraceStudyV1", {}).days || {}).length, words: Object.keys(Store.read("wordCardsV1", {}).words || {}).length, all: WORDS.length }));
  ok(seededSizes.days === 120 && seededSizes.words === seededSizes.all, `AI相談テストに120日分・全${seededSizes.all}語の保存記録を入れる`);
  ok(await page.locator("#aiConsultBtn").isVisible(), "AIに相談ボタンが見える");
  await page.click("#aiConsultBtn");
  const consent = page.locator("#aiConsultDialog");
  const consentText = await consent.textContent();
  ok(await consent.isVisible() && consentText.includes("学習記録のまとめ") && consentText.includes("共有したあと、送る前に共有先で内容を確かめられます") && consentText.includes("送るかどうかは自分で決めます") && consentText.includes("年齢のルール") && consentText.includes("おうちの人"), `${app.name}：学習記録のまとめと共有先で確認できることを説明する`);
  const headerHeightBeforePersona = await page.locator("header").evaluate(el => el.getBoundingClientRect().height);
  ok(await page.locator("#aiPersonaBtn").count() === 0, app.name + "：ヘッダーにキャラ設定ボタンを置かない");
  await consent.locator("#aiPersonaChange").click();
  const personaDialog = page.locator("#aiPersonaDialog");
  ok(await personaDialog.isVisible() && await consent.isVisible(), app.name + "：AI相談画面からキャラ設定を開き、相談画面を残す");
  await personaDialog.locator("#aiPersonaRelation").selectOption("先輩");
  await personaDialog.locator("#aiPersonaPersonality").selectOption("熱血");
  await personaDialog.locator("#aiPersonaTone").selectOption("関西弁");
  await personaDialog.locator("#aiPersonaSave").click();
  ok(!await personaDialog.isVisible() && await consent.isVisible(), app.name + "：キャラ設定を閉じるとAI相談画面にもどる");
  const chosenPersona = await page.evaluate(() => ({ saved: Store.read("thinkTraceAIPersonaV1", {}), prompt: StudyDeskAIConsult.makePrompt() }));
  ok(chosenPersona.saved.relation === "先輩" && chosenPersona.saved.personality === "熱血" && chosenPersona.saved.tone === "関西弁", app.name + "：選んだ設定を thinkTraceAIPersonaV1 に保存する");
  ok(chosenPersona.prompt.includes("【AIパートナーのキャラクター設定】") && chosenPersona.prompt.includes("関係性：先輩。性格：熱血。話し方：関西弁。"), app.name + "：相談文に選んだ関係性・性格・話し方を含める");
  ok(!chosenPersona.prompt.includes("先生にも、一緒に考える同級生にも") && chosenPersona.prompt.includes("中学生を想定し") && chosenPersona.prompt.includes("自分で考えることを大切に"), app.name + "：共通プロンプトは役割を固定せず、学習方針だけを指定する");
  await page.evaluate(() => Store.write("thinkTraceAIPersonaV1", { relation: "知らない関係性", personality: "知らない性格", tone: "知らない話し方", name: "" }));
  const fallbackPrompt = await page.evaluate(() => StudyDeskAIConsult.makePrompt());
  ok(fallbackPrompt.includes("関係性：先生。性格：やさしい。話し方：標準語。"), app.name + "：知らない設定は先生・やさしい・標準語にもどす");
  await page.evaluate(() => Store.write("thinkTraceAIPersonaV1", { relation: "先輩", personality: "熱血", tone: "関西弁", name: "" }));
  if (view.width === 390) {
    const headerHeightAfterPersona = await page.locator("header").evaluate(el => el.getBoundingClientRect().height);
    ok(headerHeightAfterPersona === headerHeightBeforePersona, app.name + "：390pxで操作後もヘッダーの高さが変わらない");
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), app.name + "：キャラ設定の操作後も390pxで横にはみ出さない");
  }
  if (view.width === 390) {
    const dialogLayout = await page.evaluate(() => {
      const title = document.querySelector("#aiConsultTitle").getBoundingClientRect();
      const close = document.querySelector("#aiConsultDialog .ai-x").getBoundingClientRect();
      const body = document.querySelector("#aiConsultDialog .ai-body");
      const style = getComputedStyle(body);
      return { sameRow: Math.abs((title.top + title.bottom) / 2 - (close.top + close.bottom) / 2) < 12,
        paddingLeft: parseFloat(style.paddingLeft), paddingRight: parseFloat(style.paddingRight) };
    });
    ok(dialogLayout.sameRow, `${app.name}：相談ダイアログの見出しと✕が同じ行にある`);
    ok(dialogLayout.paddingLeft >= 12 && dialogLayout.paddingRight >= 12, `${app.name}：相談ダイアログ本文に左右の余白がある`);
  }
  await consent.locator("#aiConsultCancel").click();
  ok(!await consent.isVisible() && !await page.evaluate(() => window.__sharedConsult), `${app.name}：「やめる」では共有しない`);
  await page.click("#aiConsultBtn");
  await consent.locator("#aiConsultShare").click();
  const sharedConsult = await page.evaluate(() => window.__sharedConsult || null);
  ok(!!sharedConsult && sharedConsult.title === "StudyDeskの学習相談", "「共有する」でOS共有機能を呼び出す");
  ok(!!sharedConsult && sharedConsult.text.includes(app.name) && sharedConsult.text.includes("今の学習内容"), "AI相談文にアプリ名と学習内容が入る");
  ok(!!sharedConsult && sharedConsult.text.length <= 6000, `${app.name}：120日分・全単語を含めても相談文は6000文字以下（${sharedConsult ? sharedConsult.text.length : 0}文字）`);
  ok(!!sharedConsult && ["120日", "ThinkTrace", "ThreeStep", "WordSphere", "WordNexus", "GroupBundle", "SquareKnot", "ClueBridge", "LetterTrail", "GrammarScout"].every(x => sharedConsult.text.includes(x)), `${app.name}：連続記録の日数と9アプリ名を相談文に含める`);
  const reviewWord = await page.evaluate(() => {
    const cards = Store.read("wordCardsV1", {}).words || {};
    return WORDS.find(word => {
      const card = cards[word.word];
      return card && card.review && card.seen === Study.today() && !(card.okDays || []).includes(Study.today());
    })?.word || "";
  });
  ok(!!sharedConsult && !!reviewWord && sharedConsult.text.includes(reviewWord), `${app.name}：要復習の単語を相談文に含める（${reviewWord}）`);
  ok(!!sharedConsult && !sharedConsult.text.includes("{") && !sharedConsult.text.includes('"okDays"'), `${app.name}：保存データのJSONやキー名を相談文に含めない`);
  ok(!!sharedConsult && !sharedConsult.text.includes("thinkTraceV3") && !sharedConsult.text.includes("thinkTraceBeforeRestore") && !sharedConsult.text.includes("旧形式の記録は含めない"), `${app.name}：旧形式の記録とバックアップ前の記録を含めない`);
  const summaryChecks = await page.evaluate(() => {
    const summary = StudyDeskAIConsult.learningSummary();
    const raw = Store.readText("wordSphereV1");
    Store.writeText("wordSphereV1", "{broken-private-data");
    const broken = StudyDeskAIConsult.learningSummary();
    Store.writeText("wordSphereV1", raw);
    return { length: summary.length, broken: broken.includes("【WordSphere】\n読めませんでした") && !broken.includes("broken-private-data") };
  });
  ok(summaryChecks.length <= 3000, "AI相談：学習記録のまとめは3000文字以下");
  ok(summaryChecks.broken, "AI相談：こわれた記録は「読めませんでした」とだけ表示し、中身を含めない");
  ok(!!sharedConsult && !sharedConsult.text.includes(app.name + "について") && !sharedConsult.text.includes("日本英語検定協会") && !sharedConsult.text.includes("DugoutTools") && !sharedConsult.text.includes("はじめての人へ"), `${app.name}：紹介文・フッター・初回案内を相談文に含めない`);
  ok(r.brandName === app.name, `ヘッダーのアプリ名が「${app.name}」（いま: ${r.brandName}）`);
  ok(r.logo, "ヘッダーにロゴがある");
  ok(r.streak, "🔥連続記録のボタンが見える");
  await page.click("#streakBtn");
  const studyDialog = page.locator("dialog.sui-dlg");
  const studyDialogText = await studyDialog.textContent();
  ok(await studyDialog.isVisible() && studyDialogText.includes("今日の学習") && !studyDialogText.includes("今日の目標"), `${app.name}：今日の学習回数を共通の🔥ボタンから確認できる`);
  await checkMascot(page, "dialog.sui-dlg [data-sui-mascot]", `${app.name}（🔥連続記録の画面）`, await page.evaluate(() => Study.state().today.n ? "happy" : "cheer"));
  ok((await studyDialog.locator("[data-sui-cheer]").textContent()).length > 0, `${app.name}：🔥連続記録の画面に、キャラクターのひとことがある`);
  await studyDialog.locator("[data-sui-close]").click();
  ok(r.footVisible, "フッターが見える");
  ok(r.apps === APPS.length && r.links === APPS.length - 1, `フッターのアプリ一覧が${APPS.length}つ（リンクは今のアプリ以外の${APPS.length - 1}つ）（いま: ${r.apps}・${r.links}）`);
  ok(r.current.includes(app.name) && r.current.includes("いまここ"), "フッターで今のアプリに「いまここ」");
  ok(r.order === FOOT_ORDER && r.groups === FOOT_GROUPS, `フッターの一覧が、グループの見出しつきで決まった順にならぶ（docs/BRAND.md の3）（いま: ${r.groups}｜${r.order}）`);
  ok(app.kanji ? r.legalKanji && !r.legal : r.legal, `フッターに商標の文がある（${app.kanji ? "漢検の文だけ" : "英検の文"}）`);
  ok(r.homeLink, "フッターの見出し「StudyDeskのアプリ」が入り口ページ（home/）へのリンク");
  ok(r.support, "フッターに応援リンクがある");
  ok(r.study === "https://yatti3g-byte.github.io/LinkChain/ https://yatti3g-byte.github.io/GeoDrill/", "フッターに LinkChain・GeoDrill へのリンクがある（アプリの一覧の外・同じタブで開く）");
  ok(r.portal, "フッターに DugoutTools へのリンクがある（アプリの一覧の外・同じタブで開く）");
  ok(r.footLeft && r.descShown === (view.width > 600), `フッターは左そろえで、アプリの一言説明はパソコン幅だけに出す（いま: ${r.footLeft}・${r.descShown}）`);
  ok(r.icon, "ファビコンがある");
  ok(!r.warn, "保存できるブラウザでは、保存できないお知らせは出ない");
  ok(r.overflow <= 0, `横にはみ出さない（${r.overflow}px はみ出し）`);
  // スマホでは、はみ出した部品があると画面全体が縮んで表示される（文字が小さくなり、押しにくくなる）
  ok(r.layoutWidth <= view.width, `画面全体が縮んで表示されていない（画面の幅 ${view.width}px・ページの幅 ${r.layoutWidth}px）`);
  ok(r.cut.length === 0, `画面の右からはみ出して切れている部品がない${r.cut.length ? "：" + r.cut.join("、") : ""}`);
  ok(r.baseCss === "#101a2c", `共通の CSS（shared/base.css）が効いている（--navy: ${r.baseCss || "なし"}）`);
  ok(r.heroTitleRatio >= 0.5, `${app.name}：ヒーローの見出し幅がヒーロー全体の半分以上（${Math.round(r.heroTitleRatio * 100)}%・${view.width}px）`);
  // AI相談の大容量テストデータは、次の基本操作テストに持ちこさない。
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForTimeout(150);
}

// それぞれのアプリで、いちばん基本の操作をする
const PLAY = {
  async thinktrace(page) {
    const firstPlan = await page.locator("#todayPlanItems").innerText();
    ok(firstPlan.includes("ThinkTrace") && firstPlan.includes("ThreeStep"), "ThinkTrace：記録がないときはThinkTrace・ThreeStepをおすすめする");
    ok(!firstPlan.includes("要復習の単語が0語"), "ThinkTrace：記録がないときは単語の要復習数0語を表示しない");
    const nextSkill = await page.locator("#focusTitle").innerText();
    const focusButton = page.locator("#focusStartBtn");
    ok((await page.locator("#startBtn").innerText()).includes("おすすめ3問"), "ThinkTrace：メインの開始ボタンが3問練習だと分かる");
    if (await focusButton.isVisible()) {
      ok(await focusButton.getAttribute("data-skill") === nextSkill, "ThinkTrace：直接開始ボタンに次の考え方を設定する");
      await focusButton.click();
      ok(await page.locator("#lesson").evaluate(el => el.classList.contains("active")) && await page.locator("#modes .mode.active").innerText() === nextSkill, "ThinkTrace：次の考え方へのボタンから、その項目の練習を始められる");
      await page.locator('[data-tab="home"]').click();
    } else {
      ok((await page.locator("#focusDesc").innerText()).includes("問題は準備中"), "ThinkTrace：問題がない考え方には準備中と表示する");
    }
    const initialWordApp = await page.locator("#todayPlanItems .today-plan-item").evaluateAll(els => els.map(el => el.dataset.planApp).find(app => ["wordsphere", "wordnexus", "groupbundle", "squareknot", "cluebridge", "lettertrail", "grammarscout"].includes(app)));
    ok(["wordsphere", "wordnexus", "groupbundle", "squareknot", "cluebridge", "lettertrail", "grammarscout"].includes(initialWordApp), "ThinkTrace：日替わりの枠は、単語アプリ6つとGrammarScoutから1つ選ばれる");
    const expectedWordApp = await page.evaluate(() => Rand.pick(["wordsphere", "wordnexus", "groupbundle", "squareknot", "cluebridge", "lettertrail", "grammarscout"], Rand.seeded("today-plan-word-" + Study.today())));
    ok(initialWordApp === expectedWordApp, "ThinkTrace：日替わりの枠は今日の日付で固定される");
    await page.evaluate(() => {
      const words = {};
      for (const g of ["5", "4", "3"]) {
        const word = WORDS.find(w => w.grade === g);
        words[word.word] = { okDays: [], ok: 0, miss: 1, review: true, seen: Study.today(), apps: ["wordsphere"] };
      }
      Store.setGrade("5");
      Store.write("thinkTraceV4", { skills: { "5:主語に合うbe動詞を選ぶ": { status: "review" } }, qs: {} });
      Store.write("threeStepV1", { qs: { "g5-1": { n: 1, ok: false, day: Study.today() } } });
      Store.write("wordCardsV1", { v: 1, words });
      const miss = { n: 1, ok: 0, last: "fixed" };
      Store.write("grammarScoutV1", { qs: { "s5-01": miss, "s5-02": { n: 1, ok: 1, last: "ok" }, "s4-01": miss, "s4-02": miss, "s3-01": miss, "s3-02": miss, "s3-03": miss } });
    });
    // 日替わりの枠の理由：単語アプリの日は要復習の単語、GrammarScout の日はその級のまちがえた問題
    const daily = n => (expectedWordApp === "grammarscout" ? `まちがえた問題が${n}問` : `要復習の単語が${n}語`);
    await page.reload(); await page.waitForTimeout(180);
    const plan = await page.locator("#todayPlanItems").innerText();
    ok(plan.includes("要復習の考え方・問題が1件") && plan.includes("まちがえた問題が1問") && plan.includes(daily(1)), "ThinkTrace：5級の要復習記録をおすすめ理由に反映する");
    await page.evaluate(() => Store.setGrade("4"));
    await page.reload(); await page.waitForTimeout(120);
    ok((await page.locator("#todayPlanItems").innerText()).includes(daily(2)), "ThinkTrace：4級では5級・4級の要復習単語を数える");
    await page.evaluate(() => Store.setGrade("3"));
    await page.reload(); await page.waitForTimeout(120);
    ok((await page.locator("#todayPlanItems").innerText()).includes(daily(3)), "ThinkTrace：3級では5級・4級・3級の要復習単語を数える");
    await page.evaluate(() => Store.setGrade("5"));
    await page.reload(); await page.waitForTimeout(120);
    // 今日の日付に関係なく、GrammarScout の日と単語アプリの日の両方を確かめる
    for (const [i, text] of [[6, "まちがえた問題が1問"], [0, "要復習の単語が1語"]]) {
      const shown = await page.evaluate(i => { const was = Rand.pick; try { Rand.pick = list => list[i]; renderTodayPlan(); const li = [...document.querySelectorAll("#todayPlanItems li")].find(li => !["thinktrace", "threestep"].includes(li.dataset.planApp)); return { app: li.dataset.planApp, text: li.innerText, n: document.querySelectorAll("#todayPlanItems li").length }; } finally { Rand.pick = was; renderTodayPlan(); } }, i);
      ok(shown.app === (i ? "grammarscout" : "wordsphere") && shown.text.includes(text) && shown.n === 3, `ThinkTrace：日替わりの枠が${i ? "GrammarScout" : "単語アプリ"}の日の理由（${JSON.stringify(shown)}）`);
    }
    ok(await page.locator("#todayPlanItems .today-plan-item").count() === 3, "ThinkTrace：おすすめは最大3アプリ");
    // おすすめから、ほかのアプリをすぐ始められる。行き先はフッターの一覧と同じ
    const planLinks = await page.evaluate(() => [...document.querySelectorAll("#todayPlanItems a")].map(a => ({ app: a.closest("li").dataset.planApp, href: a.href, foot: [...document.querySelectorAll("#seriesFoot .sd-apps a")].some(f => f.href === a.href), h: a.getBoundingClientRect().height })));
    ok(planLinks.length === 2 && planLinks.every(l => l.foot && l.h >= 44), `ThinkTrace：おすすめのThreeStepと単語アプリに「始める」リンクがある（いま: ${planLinks.map(l => l.href).join("・")}）`);
    ok((await page.textContent("#todayCount")) === "0" && await page.locator("#todayPlanItems .done").count() === 0, "ThinkTrace：学習していない日は0回で、学習ずみの表示はない");
    await page.click('#todayPlanItems [data-plan-app="threestep"] a'); await page.waitForTimeout(250);
    ok(new URL(page.url()).pathname.endsWith("/ThinkTrace/reading/"), "ThinkTrace：おすすめからThreeStepを開ける");
    await page.evaluate(() => { Study.record("threestep", "plan-test"); });
    await page.goBack(); await page.waitForTimeout(250);
    const donePlan = await page.evaluate(() => ({ n: document.getElementById("todayCount").textContent, order: [...document.querySelectorAll("#todayPlanItems li")].map(li => li.dataset.planApp), text: document.querySelector('#todayPlanItems [data-plan-app="threestep"]').innerText }));
    ok(donePlan.n === "1" && donePlan.order.length === 3 && donePlan.order[2] === "threestep" && donePlan.text.includes("今日は学習ずみ") && donePlan.text.includes("もう一度"), `ThinkTrace：学習したアプリは消さずに「今日は学習ずみ」として最後に出す（いま: ${JSON.stringify(donePlan)}）`);
    await page.evaluate(w => { Study.record("thinktrace", "plan-test"); Study.record(w, "plan-test"); }, expectedWordApp);
    ok(await page.locator("#todayPlanItems .done").count() === 3 && (await page.locator("#todayPlanItems").innerText()).includes("今日のおすすめは終わりました"), "ThinkTrace：3つとも学習すると、終わったことを知らせる");
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "ThinkTrace：おすすめにボタンを足しても横にはみ出さない");
    await page.locator("#todayPlanItems [data-plan-start]").click();
    ok(await page.locator("#lesson").isVisible(), "ThinkTrace：おすすめからThinkTraceの学習を始められる");
    await page.locator('#lesson [data-go="home"]').click();
    // pickMethods は [0, ...] を返すため、正しい考え方が先頭になるよう固定する。
    await page.evaluate(() => { window.__shuffle = Rand.shuffle; Rand.shuffle = a => [...a]; });
    await page.click("#startBtn"); await page.waitForTimeout(200);
    const thinkPrompt = await page.evaluate(() => StudyDeskAIConsult.makePrompt());
    ok(!/^問題文：\s*$/m.test(thinkPrompt), "ThinkTrace：実際の相談文に空の「問題文：」の行を作らない");
    ok(await page.locator("#dots i").count() === 3, "ThinkTrace：1回の出題は3問");
    ok(await page.locator("#submitMethod").count() === 0, "ThinkTrace：決定ボタンが表示されない");
    ok(await page.locator("#methodChoices [role=\"radio\"]").count() === 0, "ThinkTrace：選択肢をラジオボタンとして扱わない");
    ok(await page.locator("#methodChoices[role=\"group\"]").count() === 1, "ThinkTrace：選択肢を通常のグループとしてまとめる");
    ok(await page.locator(".method-hint").isVisible(), "ThinkTrace：選択肢を押すと答えが決まる案内が見える");
    const before = await page.evaluate(() => Study.state().today.n);
    const wrongPos = 1;
    await page.locator(".method").nth(wrongPos).click(); await page.waitForTimeout(120);
    ok(await page.locator(".method.mine").count() === 1, "ThinkTrace：まちがえた考え方を選ぶと、自分の選択が表示される");
    ok(await page.evaluate(n => Study.state().today.n === n + 1, before), "ThinkTrace：まちがえた回答でも今日の学習が1回分ふえる");
    const savedSkill = await page.evaluate(() => {
      const qs = Store.read("thinkTraceV4", {}).qs, id = Object.keys(qs).at(-1), saved = qs[id];
      return { id, grade: saved.g, skill: saved.s };
    });
    ok(!!savedSkill.grade && !!savedSkill.skill, "ThinkTrace：回答記録に級・考え方を保存し、他アプリからも集計できる");
    ok(((await page.textContent("#feedback")) || "").trim().length > 0, "ThinkTrace：考え方を1回タップすると、すぐに説明が出る");
    ok(await page.evaluate(() => document.activeElement?.id === "feedback"), "ThinkTrace：回答後に解説へフォーカスが移る");
    ok(await page.locator(".method:disabled").count() === 3, "ThinkTrace：回答後は選択肢が無効になり、二重回答を防ぐ");
    const thinkContext = await page.evaluate(() => ({
      prompt: StudyDeskAIConsult.makePrompt(),
      selected: document.querySelector(".method.mine .mtext")?.textContent.trim(),
      best: document.querySelector(".method.best .mtext")?.textContent.trim(),
    }));
    ok(!!thinkContext.selected && !!thinkContext.best && thinkContext.prompt.includes("選んだ考え方：" + thinkContext.selected) &&
      thinkContext.prompt.includes("いちばん良い考え方：" + thinkContext.best) &&
      thinkContext.prompt.includes("その説明：") && thinkContext.prompt.split("その説明：")[1].trim().length > 10,
      "ThinkTrace：回答後の選んだ考え方・最良の考え方・説明が相談文に入る");
    // 2問目・3問目は正しい考え方を選び、3問目のあとに結果画面へ進む。
    for (let q = 1; q < 3; q++) {
      await page.click("#nextBtn"); await page.waitForTimeout(120);
      const correctPos = 0;
      await page.locator(".method").nth(correctPos).click(); await page.waitForTimeout(120);
    }
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    ok(await page.locator("#sumCard").isVisible(), "ThinkTrace：3問目のあとに結果画面が出る");
    await checkMascot(page, "#sumMascot", "ThinkTrace", await page.evaluate(() => { const [n, all] = document.querySelector("#sumCard .big").textContent.split("/").map(Number); return StudyDeskMascot.byRate(n / all); }));
    ok(await page.locator("#sumCard [data-share-result]").count() === 1, "ThinkTrace：3問セットの結果画面に共通の結果コピーがある");
    ok((await page.locator("#sumCard").textContent()).includes("おすすめの3問が終わりました"), "ThinkTrace：おすすめ3問のセット終了が明確に表示される");
    ok(await page.locator('#sumCard button[data-mode="rec"]').count() === 1 && await page.locator('#sumCard button[data-mode="rec"]').textContent() === "次のおすすめ3問へ", "ThinkTrace：おすすめ結果に同じ動きのボタンを重ねて出さない");
    ok(await page.locator('#sumCard button[data-mode="rand"]').count() === 0, "ThinkTrace：おすすめ結果に「同じ範囲」のボタンを出さない");
    ok(await page.locator('#sumCard [data-mode="rec"]').textContent() === "次のおすすめ3問へ", "ThinkTrace：続ける操作は次の3問だと分かる");
    ok(await page.locator('#sumCard [data-go="home"]').textContent() === "今日はここまで", "ThinkTrace：今日は終わる操作が表示される");
    await page.click('#sumCard [data-go="home"]'); await page.waitForTimeout(120);
    ok(await page.locator("#home").isVisible(), "ThinkTrace：「今日はここまで」でホームに戻れる");
    await page.evaluate(() => { Rand.shuffle = window.__shuffle; });
    // 既存データから g / s を外し、再読み込みで自動補完されることを確認する。
    await page.evaluate(id => {
      const state = Store.read("thinkTraceV4", {});
      delete state.qs[id].g; delete state.qs[id].s;
      Store.write("thinkTraceV4", state);
    }, savedSkill.id);
    await page.reload(); await page.waitForTimeout(150);
    const migrated = await page.evaluate(({ id, grade, skill }) => {
      const saved = Store.read("thinkTraceV4", {}).qs[id];
      return saved.g === grade && saved.s === skill && saved.n >= 1;
    }, savedSkill);
    ok(migrated, "ThinkTrace：古い回答記録に級・考え方を補い、元の回答記録を残す");
    // 続きから始める：いまある記録だけから、前回の考え方と、途中の3問の続きを出す
    const resumeCard = () => page.evaluate(() => { const c = document.getElementById("resumeCard"), b = document.getElementById("resumeBtn").getBoundingClientRect(); return { shown: !c.hidden, name: document.getElementById("resumeName").textContent, desc: document.getElementById("resumeDesc").textContent, second: document.getElementById("startBtn").classList.contains("secondary"), bottom: b.bottom + scrollY, h: b.height, cardH: c.getBoundingClientRect().height }; });
    // answers：[日のずれ, 問題の id] を答えた順に。status：考え方ごとの判定
    const setRecords = async (answers, status = {}) => {
      await page.evaluate(({ answers, status }) => {
        Store.setGrade("5");
        const days = {}, qs = {}, skills = {};
        for (const [off, id] of answers) {
          const d = Study.today(off), day = days[d] || (days[d] = { n: 0, apps: {}, keys: [] });
          day.n++; day.keys.push(id.includes(":") ? id : "thinktrace:" + id);
          if (!id.includes(":")) qs[id] = { n: 1, ok: true, day: d, okDays: [d] };
        }
        for (const [s, v] of Object.entries(status)) skills["5:" + s] = { ok: [], ...v };
        Store.write(Study.KEY, { v: 1, streak: 1, best: 1, last: Study.today(), shields: 1, days, migrated: ["threeStepV1"] });
        Store.write("thinkTraceV4", { skills, qs, traps: {} });
      }, { answers, status });
      await page.reload(); await page.waitForTimeout(180);
      return resumeCard();
    };
    const fresh = await setRecords([]);
    ok(!fresh.shown && !fresh.second, "ThinkTrace：記録がない人には「続きから始める」を出さず、おすすめ3問が目立つまま");
    const [skillA, skillB] = await page.evaluate(() => [...document.querySelectorAll("#fullMap .map-item:not(:disabled)")].slice(0, 2).map(b => b.dataset.skill));
    await page.evaluate(s => { [...document.querySelectorAll("#fullMap .map-item")].find(b => b.dataset.skill === s).click(); }, skillA);
    const idA = await page.textContent("#qId");
    await page.evaluate(s => { [...document.querySelectorAll("#fullMap .map-item")].find(b => b.dataset.skill === s).click(); }, skillB);
    const idB = await page.textContent("#qId");
    const two = [[-3, idA], [-1, idA], [-1, idB], [0, "threestep:g5-1"]], learning = { status: "learning" };
    const last = await setRecords(two, { [skillA]: learning, [skillB]: learning });
    ok(last.shown && last.second && last.name === skillB && last.desc.includes("昨日") && last.desc.includes("学習中"), `ThinkTrace：最後に答えた問題の考え方を「前回の続き」に出す（いま: ${JSON.stringify(last)}）`);
    ok(last.bottom <= page.viewportSize().height && last.h >= 44, `ThinkTrace：「続きから始める」はスクロールしなくても見える（下の端 ${Math.round(last.bottom)}px）`);
    ok(last.cardH < 260 && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `ThinkTrace：「続きから始める」の欄がたてに間のびせず、横にはみ出さない（高さ ${Math.round(last.cardH)}px）`);
    const phoneSize = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(80);
    const wide = await resumeCard();
    ok(wide.cardH < 160 && wide.bottom <= 800, `ThinkTrace：パソコン幅でも「続きから始める」の欄がたてに間のびしない（高さ ${Math.round(wide.cardH)}px）`);
    await page.setViewportSize(phoneSize); await page.waitForTimeout(80);
    const savedKeys = await page.evaluate(() => Object.keys(localStorage).sort().join());
    await page.click("#resumeBtn"); await page.waitForTimeout(120);
    ok(await page.locator("#lesson").isVisible() && await page.locator("#modes .mode.active").innerText() === skillB, "ThinkTrace：「続きから始める」で前回の考え方の練習が始まる");
    // 途中でホームにもどる：残りの数を出し、まだ答えていない問題から始める
    const total = await page.locator("#dots i").count(), firstId = await page.textContent("#qId");
    await page.locator(".method").first().click(); await page.waitForTimeout(100);
    await page.click('#lesson .side-card [data-go="home"]'); await page.waitForTimeout(120);
    const mid = await resumeCard();
    ok(total > 1 && mid.shown && mid.name === skillB && mid.desc.includes(`あと${total - 1}問`), `ThinkTrace：途中でホームにもどると、残りの問題の数を出す（いま: ${JSON.stringify(mid)}）`);
    await page.click("#resumeBtn"); await page.waitForTimeout(120);
    ok(await page.textContent("#qCounter") === `第2問 / ${total}問` && await page.textContent("#qId") !== firstId, "ThinkTrace：続きは、まだ答えていない問題から始まる");
    await page.click('[data-tab="home"]'); await page.click('[data-tab="lesson"]'); await page.waitForTimeout(100);
    for (let i = 1; i < total; i++) { await page.locator(".method").first().click(); await page.waitForTimeout(80); await page.click("#nextBtn"); await page.waitForTimeout(100); }
    ok(await page.locator("#sumCard").isVisible() && (await page.textContent("#sumCard .big")).endsWith(`/ ${total}`) && await page.locator("#dots i").count() === total, "ThinkTrace：途中でもどっても、同じ問題を2回数えない");
    ok(await page.evaluate(() => Object.keys(localStorage).sort().join()) === savedKeys, "ThinkTrace：「続きから始める」で保存のキーはふえない");
    await page.click('#sumCard [data-mode="rec"]'); await page.locator(".method").first().click(); await page.waitForTimeout(80); await page.click('[data-tab="home"]');
    ok((await resumeCard()).name === "おすすめ3問", "ThinkTrace：おすすめの途中だと分かる名前を出す");
    const wait = await setRecords(two, { [skillA]: learning, [skillB]: { status: "candidate", candDay: await page.evaluate(() => Study.today()) } });
    ok(wait.shown && wait.name === skillA && wait.desc.includes(skillB) && wait.desc.includes("定着候補"), `ThinkTrace：前回の考え方が確認の日の前なら、次の考え方をすすめる（いま: ${JSON.stringify(wait)}）`);
    const due = await setRecords(two, { [skillA]: learning, [skillB]: { status: "candidate", candDay: await page.evaluate(() => Study.today(-1)) } });
    ok(due.shown && due.name === skillB, "ThinkTrace：前回の考え方が確認の日なら、その考え方を出す");
    const allDone = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#fullMap .map-item")].map(b => [b.dataset.skill, { status: "mastered" }])));
    ok(!(await setRecords(two, allDone)).shown, "ThinkTrace：全部の考え方が定着していたら「続きから始める」を出さない");
    await setRecords(two, { [skillB]: learning });
    await page.locator('#grades [data-grade="4"]').click(); await page.waitForTimeout(100);
    ok(!(await resumeCard()).shown, "ThinkTrace：記録がない級では「続きから始める」を出さない");
    await page.locator('#grades [data-grade="5"]').click(); await page.waitForTimeout(100);
    ok((await resumeCard()).shown, "ThinkTrace：記録がある級にもどすと「続きから始める」が出る");
    await page.click("#resetBtn"); await page.click("#resetBtn"); await page.waitForTimeout(100);
    ok(!(await resumeCard()).shown, "ThinkTrace：学習の記録を消すと「続きから始める」も消える");
  },
  async threestep(page) {
    if (await page.isVisible("#introOk")) await page.click("#introOk");
    ok(await page.locator('[data-mode="recommended"][aria-pressed="true"]').count() === 1, "ThreeStep：おすすめ3問が初期選択される");
    ok(await page.evaluate(() => list.length === 3 && list.every(q => q.grade === st.grade)), "ThreeStep：おすすめは選択中の級から3問出る");
    ok(await page.evaluate(() => {
      const selector = document.querySelector(".selection-card"), layout = document.querySelector(".layout");
      return !!selector && !!layout && selector.compareDocumentPosition(layout) & Node.DOCUMENT_POSITION_FOLLOWING;
    }), "ThreeStep：出題モードが問題エリアより前にある");
    await page.click('[data-mode="random10"]');
    ok(await page.evaluate(() => list.length === 3), "ThreeStep：ランダム3問に切り替えられる");
    await page.click('[data-mode="recommended"]');
    // 5級をすべて正解済みにし、1問だけ最後の答えを不正解にする。
    // その問題は missed と solved の両方に当たるため、重複を検出できる。
    await page.evaluate(() => {
      const ids = QUESTIONS.filter(q => q.grade === "5").map(q => q.id);
      const missedId = ids[0];
      localStorage.setItem("threeStepV1", JSON.stringify({
        grade: "5", solved: ids, qs: { [missedId]: { n: 2, ok: false, at: 2 } },
        slash: true, transAlways: false, slow: false, introSeen: true
      }));
    });
    await page.reload(); await page.waitForTimeout(200);
    const uniqueRecommendations = await page.evaluate(() => {
      const sets = [];
      for (let i = 0; i < 8; i++) {
        buildList();
        sets.push({ ids: list.map(q => q.id), unique: new Set(list.map(q => q.id)).size === list.length });
      }
      return sets;
    });
    ok(uniqueRecommendations.every(s => s.unique), "ThreeStep：おすすめ3問に同じ問題が2回入らない（8回作り直して確認）");
    ok(uniqueRecommendations.every(s => s.ids.length === 3), "ThreeStep：全問正解済みで1問だけまちがえた状態でも3問になる");
    await page.click("#missTag");
    ok(await page.locator('[data-mode="missed"][aria-pressed="true"]').count() === 1, "ThreeStep：復習中に「復習をやめる」を押すと復習モードから抜ける");
    await page.click("#missTag");
    ok(await page.locator('[data-mode="recommended"][aria-pressed="true"]').count() === 1, "ThreeStep：復習をやめるとおすすめ3問に戻る");
    // 未クリアだけの問題がなくなった場合も、おすすめ3問へ戻す。
    await page.evaluate(() => {
      const ids = QUESTIONS.filter(q => q.grade === "5").map(q => q.id);
      localStorage.setItem("threeStepV1", JSON.stringify({
        grade: "5", solved: ids, qs: {}, slash: true, transAlways: false, slow: false, introSeen: true
      }));
    });
    await page.reload(); await page.waitForTimeout(200);
    await page.click('[data-mode="unsolved"]');
    ok(await page.locator('[data-mode="recommended"][aria-pressed="true"]').count() === 1, "ThreeStep：未クリアだけが0問ならおすすめ3問に戻る");
    ok((await page.locator("#sdToast").textContent()).includes("おすすめ3問に戻します"), "ThreeStep：未クリアが0問のときのお知らせも合っている");
    // 通常の初期状態にもどして、以降の学習操作テストを行う。
    await page.evaluate(() => localStorage.removeItem("threeStepV1"));
    await page.reload(); await page.waitForTimeout(200);
    if (await page.isVisible("#introOk")) await page.click("#introOk");
    const before = await page.evaluate(() => Study.state().today.n);
    const i = await page.evaluate(() => (cur().answerIndex + 1) % cur().choices.length);
    await page.click(`[data-choice="${i}"]`); await page.waitForTimeout(300);
    ok(await page.locator(".choice.wrong").count() === 1, "ThreeStep：選んだ答えがまちがいとして表示される");
    ok(await page.evaluate(() => Study.state().today.n) === before + 1, "ThreeStep：わざとまちがえた答えでも今日の学習が1回分ふえる");
    const readingContext = await page.evaluate(() => ({
      prompt: StudyDeskAIConsult.makePrompt(),
      selected: document.querySelector(".choice.wrong span")?.textContent.trim(),
      correct: document.querySelector(".choice.right span")?.textContent.trim(),
    }));
    const translations = readingContext.prompt.split("和訳：")[1] || "";
    ok(!!readingContext.selected && !!readingContext.correct &&
      readingContext.prompt.includes("選んだ答え：" + readingContext.selected) &&
      readingContext.prompt.includes("正解：" + readingContext.correct) && translations.trim().length > 0,
      "ThreeStep：回答後の選んだ答え・正解・和訳が相談文に入る");
    ok(await page.locator("#copyResultBtn").isHidden(), "ThreeStep：1問ごとの結果コピーは表示しない");
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    const secondCorrect = await page.evaluate(() => cur().answerIndex);
    await page.click(`[data-choice="${secondCorrect}"]`); await page.waitForTimeout(150);
    ok(await page.locator("#copyResultBtn").isHidden(), "ThreeStep：2問目にも結果コピーを表示しない");
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    const thirdCorrect = await page.evaluate(() => cur().answerIndex);
    await page.click(`[data-choice="${thirdCorrect}"]`); await page.waitForTimeout(200);
    ok(await page.locator("#copyResultBtn").isVisible(), "ThreeStep：おすすめ3問の最後にだけ結果コピーを表示する");
    ok((await page.textContent("#setEndText")).includes("3問中2問正解"), "ThreeStep：3問の最後に正解数を表示する");
    await checkMascot(page, "#setMascot", "ThreeStep", "sit");
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.__threeStepCopied = text; } } }));
    await page.click("#copyResultBtn"); await page.waitForTimeout(100);
    const copied = await page.evaluate(() => window.__threeStepCopied || "");
    ok(copied.includes("5級・おすすめ3問") && copied.includes("3問中2問正解") && !copied.includes("質問：") && !copied.includes("選んだ答え：") && !copied.includes("正解："), "ThreeStep：コピーは級・3問の正解数だけで、問題文や答えを含めない");
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    ok(await page.locator("#copyResultBtn").isHidden(), "ThreeStep：次のセットでは結果コピーを隠す");
    ok(await page.locator("#setEnd").isHidden(), "ThreeStep：次のセットではキャラクターと正解数を隠す");
    ok(await page.locator("[data-choice]").count() > 0, "ThreeStep：次の問題に進める");
    // ランダム3問の結果コピーは「ランダム3問」と表記する。
    await page.click('[data-mode="random10"]'); await page.waitForTimeout(150);
    for (let n = 0; n < 3; n++) {
      const correct = await page.evaluate(() => cur().answerIndex);
      await page.click(`[data-choice="${correct}"]`); await page.waitForTimeout(120);
      if (n < 2) { await page.click("#nextBtn"); await page.waitForTimeout(120); }
    }
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.__threeStepRandomCopied = text; } } }));
    await page.click("#copyResultBtn"); await page.waitForTimeout(100);
    const randomCopied = await page.evaluate(() => window.__threeStepRandomCopied || "");
    ok(randomCopied.includes("5級・ランダム3問") && !randomCopied.includes("おすすめ3問"), "ThreeStep：ランダム3問の結果コピーは「ランダム3問」とし、おすすめ表記を含めない");
  },
  async wordsphere(page) {
    ok(await page.evaluate(() => {
      const shortWords = ["am", "an", "as", "at", "be", "by", "do", "go", "he", "if", "in", "is", "it", "me", "my", "no", "of", "on", "or", "so", "to", "up", "us", "we"];
      return shortWords.every(word => {
        const entry = candidates("5", word[0]).find(w => w.word === word);
        if (!entry || !entry.ja.includes("___") || new RegExp(`\\b${word}\\b`, "i").test(entry.ja)) return false;
        game = { grade: "5", daily: false, deck: [{ ...entry, char: word[0], type: "starts", status: "new", passed: false, typed: "" }], idx: 0, lap: 1, time: 0, left: 0, timer: null, playing: true, studyAdded: 0, date: "" };
        renderQuestion();
        const clue = document.getElementById("clueText").textContent;
        return clue === entry.ja && clue.includes("___") && !new RegExp(`\\b${word}\\b`, "i").test(clue);
      });
    }), "WordSphere：2文字の24語は空らんつきの意味で出題され、答えの単語を含まない");
    ok(await page.evaluate(() => candidates("4", "b").some(w => w.word === "bicycle")), "WordSphere：共通辞書に追加した単語が出題候補に入る");
    ok(await page.evaluate(() => {
      Store.write("wordCardsV1", { v: 1, words: { apple: { okDays: [], ok: 0, miss: 2, review: true, seen: Study.today(), apps: ["wordsphere"] } } });
      const review = WordCards.reviewWords({ grade: "5", limit: 26 });
      const deck = buildDeck("5", false), daily = buildDeck("5", true);
      return deck.some(d => d.reviewPriority) &&
        deck.filter(d => d.reviewPriority).every(d => review.some(w => w.word === d.word)) &&
        daily.every(d => !d.reviewPriority);
    }), "WordSphere：通常問題は級に合う要復習語を優先し、今日のチャレンジは固定のまま");
    await page.click("#dailyBtn"); await page.waitForTimeout(200);
    const gameType = await page.evaluate(() => {
      const get = selector => {
        const el = document.querySelector(selector);
        return el ? Number.parseFloat(getComputedStyle(el).fontSize) : 0;
      };
      const ring = document.querySelector(".ring").getBoundingClientRect();
      const core = document.querySelector(".core").getBoundingClientRect();
      return {
        statusLabel: get(".status>div>span"),
        node: get(".node"),
        rule: get(".core .rule"),
        pos: get(".core .pos"),
        slots: get(".slots span"),
        controlsHint: get(".controls .subtle"),
        ringWidth: ring.width,
        ringHeight: ring.height,
        coreHeight: core.height,
      };
    });
    ok(gameType.statusLabel >= 12 && gameType.node >= 12 && gameType.rule >= 13 &&
      gameType.pos >= 12 && gameType.slots >= 13 && gameType.controlsHint >= 13,
      "WordSphere：ゲーム中の小さい文字（状況・円の文字・ヒント・入力案内）が読みやすい大きさ");
    ok(Math.abs(gameType.ringWidth - gameType.ringHeight) < 1 &&
      gameType.coreHeight < gameType.ringHeight,
      "WordSphere：文字を大きくしても円環の縦横比と中央エリアの配置を保つ");
    const beforePrompt = await page.evaluate(() => StudyDeskAIConsult.makePrompt());
    ok(!beforePrompt.includes("文字目"), "WordSphere：答える前の相談文に位置のヒント（文字目）を含めない");
    const before = await page.evaluate(() => Study.state().today.n);
    await page.evaluate(() => { document.getElementById("answer").value = "wronganswer"; });
    await page.click("#answerBtn"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => game.deck.some(d => d.typed === "wronganswer" && d.status === "wrong")), "WordSphere：わざとまちがえた答えが不正解として扱われる");
    const afterPrompt = await page.evaluate(() => StudyDeskAIConsult.makePrompt());
    ok(afterPrompt.includes("さっき答えた問題") && afterPrompt.includes("文字目") && afterPrompt.includes("自分の答え：wronganswer"),
      "WordSphere：回答後は見出し・文字の位置・自分の答えが相談文に入る");
    ok(await page.evaluate(() => Study.state().today.n) === before + 1, "WordSphere：まちがえても答えを確定した1文字が今日の学習1回分になる");
    await page.evaluate(() => endGame("quit")); await page.waitForTimeout(200);
    ok(await page.locator("#result").isVisible(), "WordSphere：おわると結果画面が出る");
    await checkMascot(page, "#resMascot", "WordSphere", await page.evaluate(() => StudyDeskMascot.byRate(game.deck.filter(d => d.status === "correct").length / 26)));
  },
  async groupbundle(page) {
    const antonymSamples = await page.evaluate(() => {
      const samples = {};
      for (const level of ["5", "4", "3"]) {
        samples[level] = [];
        for (let i = 0; i < 2000 && samples[level].length < 3; i++) {
          const puzzle = BUNDLE.make(level, Rand.seeded("antonym-" + level + "-" + i), WORDS, Rand.shuffle);
          const group = puzzle && puzzle.groups.find(g => g.id === "opposites");
          if (!group) continue;
          const chosen = new Set(group.words.map(w => w.word));
          const theme = BUNDLE.THEMES.find(t => t.id === "opposites");
          const pairs = theme.pairs.filter(pair => pair.every(word => chosen.has(word)));
          const otherWords = puzzle.groups.filter(g => g.id !== "opposites").flatMap(g => g.words.map(w => w.word));
          const blocked = new Set([...theme.pairs.flat(), ...theme.maybe]);
          samples[level].push({ groups: puzzle.groups.map(g => ({ name: g.name, words: g.words.map(w => w.word) })), valid: group.words.length === 4 && pairs.length === 2 && chosen.size === 4 && otherWords.every(w => !blocked.has(w)) });
        }
      }
      return samples;
    });
    for (const level of ["5", "4", "3"]) {
      console.log("[反対語サンプル " + level + "級] " + JSON.stringify(antonymSamples[level]));
      ok(antonymSamples[level].length === 3 && antonymSamples[level].every(s => s.valid), "GroupBundle：" + level + "級の反対語問題を3問確認し、答えが1つに決まる");
    }
    const synonymSamples = await page.evaluate(() => {
      const samples = {};
      for (const level of ["4", "3"]) {
        samples[level] = [];
        const seen = new Set();
        for (let i = 0; i < 5000 && samples[level].length < 3; i++) {
          const puzzle = BUNDLE.make(level, Rand.seeded("synonym-" + level + "-" + i), WORDS, Rand.shuffle);
          const group = puzzle && puzzle.groups.find(g => g.id === "synonyms");
          if (!group) continue;
          const chosen = new Set(group.words.map(w => w.word));
          const key = [...chosen].sort().join(",");
          if (seen.has(key)) continue;
          seen.add(key);
          const theme = BUNDLE.THEMES.find(t => t.id === "synonyms");
          const pairs = theme.pairs.filter(pair => pair.every(word => chosen.has(word)));
          const otherWords = puzzle.groups.filter(g => g.id !== "synonyms").flatMap(g => g.words.map(w => w.word));
          const blocked = new Set([...theme.pairs.flat(), ...theme.maybe]);
          samples[level].push({
            groups: puzzle.groups.map(g => ({ name: g.name, words: g.words.map(w => w.word) })),
            valid: group.words.length === 4 && pairs.length === 2 && chosen.size === 4 && otherWords.every(w => !blocked.has(w))
          });
        }
      }
      return samples;
    });
    for (const level of ["4", "3"]) {
      console.log("[似た意味の名詞サンプル " + level + "級] " + JSON.stringify(synonymSamples[level]));
      ok(synonymSamples[level].length === 3 && new Set(synonymSamples[level].map(s => s.groups.find(g => g.name === "似た意味の名詞（2組）").words.sort().join(","))).size === 3 && synonymSamples[level].every(s => s.valid), "GroupBundle：" + level + "級で異なる3組の似た意味の名詞を確認し、答えが1つに決まる");
    }
    ok(await page.evaluate(() => { const a = BUNDLE.make("5", Rand.seeded("same"), WORDS, Rand.shuffle), b = BUNDLE.make("5", Rand.seeded("same"), WORDS, Rand.shuffle); return JSON.stringify(a) === JSON.stringify(b); }), "GroupBundle：同じ乱数の種からは同じパズルができる（今日のパズル）");
    ok(await page.evaluate(() => {
      for (let i = 0; i < 20; i++) {
        const p = BUNDLE.make("5", Rand.seeded("review-fruit-" + i), WORDS, Rand.shuffle, "standard", ["apple"]);
        if (p && p.groups.some(g => g.words.some(w => w.word === "apple"))) return true;
      }
      return false;
    }), "GroupBundle：出題できる要復習語は、答えが1つに決まる4語グループに入る");
    await page.click("#dailyBtn"); await page.waitForTimeout(200);
    ok(await page.locator("#grid .tile").count() === 16, "GroupBundle：今日のパズルで16個の単語が出る");
    ok((await page.textContent("#playLabel")).includes("今日のパズル"), "GroupBundle：今日のパズルと表示される");
    ok(await page.evaluate(() => { const themes = game.groups.map(g => BUNDLE.THEMES.find(t => t.id === g.id)); return game.tiles.every(t => themes.filter(th => BUNDLE.fits(th, t.w.word)).length === 1); }), "GroupBundle：16語のどれも、4つのなかまのうち1つだけに当てはまる");
    const tap = async idx => { for (const i of idx) await page.click(`#grid [data-tile="${i}"]`); };
    const groupIdx = g => page.evaluate(g => game.tiles.map((t, i) => (t.g === g ? i : -1)).filter(i => i >= 0), g);
    ok(await page.isDisabled("#submitBtn"), "GroupBundle：4つ選ぶまでは決定できない");
    // 3つ合っている（あと1つ）
    const g0 = await groupIdx(0), other = (await groupIdx(1))[0];
    await tap([...g0.slice(0, 3), other]);
    await page.click("#submitBtn"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => game.mistakes) === 1 && ((await page.textContent("#sdToast")) || "").includes("おしい"), "GroupBundle：3つ合っているときは「おしい」と出て、まちがいが1回ふえる");
    ok(await page.evaluate(() => Study.state().today.n) === 1, "GroupBundle：最初の「これで決定」ですぐに今日の学習1回分になる");
    await page.click("#submitBtn"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => game.mistakes) === 1 && ((await page.textContent("#sdToast")) || "").includes("もうためした"), "GroupBundle：同じ組み合わせは、まちがいに数えない");
    ok(await page.evaluate(() => Study.state().today.n) === 1, "GroupBundle：同じパズルの再回答では学習回数が増えない");
    await page.click("#deselectBtn");
    ok(await page.locator('#grid .tile[aria-pressed="true"]').count() === 0, "GroupBundle：「全部はずす」で選んだ単語がもどる");
    // 4つのなかまを全部見つける
    for (let g = 0; g < 4; g++) { await tap(await groupIdx(g)); await page.click("#submitBtn"); await page.waitForTimeout(150); }
    ok(await page.locator("#solved .group").count() === 4 && await page.locator("#result").isVisible(), "GroupBundle：4つのなかまを見つけるとクリアになる");
    await checkMascot(page, "#resMascot", "GroupBundle（クリア）", "happy");
    ok(await page.evaluate(() => Study.state().today.n) === 1, "GroupBundle：パズルをクリアしても最初の回答分だけを数える");
    ok(await page.evaluate(() => { const v = Store.read("groupBundleV1", {}); return v.cleared["5"] === 1 && v.played["5"] === 1 && v.daily["5"] === Study.today(); }), "GroupBundle：クリアした数を記録する");
    // 新しいパズルで4回まちがえる → 答えが出ておわる
    await page.evaluate(() => Store.write("wordCardsV1", { v: 1, words: { apple: { okDays: [], ok: 0, miss: 2, review: true, seen: Study.today(), apps: ["wordsphere"] } } }));
    await page.click("#againBtn"); await page.waitForTimeout(200);
    ok(await page.locator("#grid .tile").count() === 16 && (await page.textContent("#playLabel")).includes("新しいパズル"), "GroupBundle：新しいパズルを始められる");
    ok((await page.textContent("#playLabel")).includes("苦手な単語入り") && await page.evaluate(() => game.groups.some(g => g.words.some(w => w.word === "apple"))), "GroupBundle：出題できる要復習語を新しいパズルに含める");
    for (let k = 0; k < 4; k++) {
      const pick = await page.evaluate(k => { const by = g => game.tiles.map((t, i) => (t.g === g ? i : -1)).filter(i => i >= 0); return [by(0)[0], by(1)[0], by(2)[0], by(3)[k]]; }, k);
      await tap(pick); await page.click("#submitBtn"); await page.waitForTimeout(150);
      if (k < 3) await page.click("#deselectBtn").catch(() => {});
    }
    await page.waitForTimeout(600);
    ok(await page.locator("#result").isVisible() && await page.locator("#solved .group").count() === 4, "GroupBundle：4回まちがえると、答えが全部出ておわる");
    await checkMascot(page, "#resMascot", "GroupBundle（1組も見つけずにおわる）", "cheer");
    ok(await page.evaluate(() => Study.state().today.n) === 2, "GroupBundle：クリアできなくても、最初の回答で学習1回分だけを数える");
    await page.click("#backBtn");
    ok((await page.textContent("#stats")).includes("クリア 1回") && (await page.textContent("#stats")).includes("遊んだ 2回"), "GroupBundle：はじめの画面に級ごとの記録が出る");
    // 出題モード：全級ミックスとチャレンジ
    await page.reload(); await page.waitForTimeout(250);
    await page.click('#modeOpts [data-mode="mix"]');
    ok(await page.locator('#modeOpts [data-mode="mix"]').getAttribute("aria-pressed") === "true", "GroupBundle：全級ミックスを選べる");
    await page.click("#dailyBtn"); await page.waitForTimeout(200);
    ok((await page.textContent("#playLabel")).includes("全級ミックス") && await page.locator("#grid .tile").count() === 16, "GroupBundle：全級ミックスで16語が出る");
    ok(await page.evaluate(() => game.tiles.every(t => ["5","4","3"].includes(t.w.grade))), "GroupBundle：全級ミックスは5級・4級・3級の単語だけを使う");
    await page.reload(); await page.waitForTimeout(250);
    await page.click('#modeOpts [data-mode="challenge"]');
    await page.click("#dailyBtn"); await page.waitForTimeout(200);
    ok(await page.evaluate(() => game.lives === 3) && (await page.textContent("#lives")).includes("あと3回"), "GroupBundle：チャレンジはまちがえられる回数が3回");
    await page.evaluate(() => finish(false));
    for (const mode of ["challenge", "mix", "standard"]) {
      await page.click("#backBtn"); await page.waitForTimeout(120);
      await page.click(`#modeOpts [data-mode="${mode}"]`);
      await page.click("#dailyBtn"); await page.waitForTimeout(150);
      await page.evaluate(() => { game.solved = [0, 1]; game.mistakes = 2; finish(false); });
      await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.__groupCopied = text; } } }));
      await page.click("#copyResultBtn"); await page.waitForTimeout(100);
      const copied = await page.evaluate(() => window.__groupCopied || "");
      const details = await page.evaluate(() => ({ names: game.groups.map(g => g.name), date: game.date.slice(5).replace("-", "/") }));
      const expected = mode === "mix" ? "全級ミックス" : mode === "challenge" ? "5級・チャレンジ" : "5級・選んだ級中心";
      ok(copied.includes(expected) && copied.includes("今日のパズル " + details.date) && !copied.includes("undefined"), `GroupBundle：${mode}の結果コピーに正しい級・モード・日付が入り、undefinedがない`);
      ok(copied.includes("見つけたなかま：2組／4組") && copied.includes("まちがえた回数：2回") && (copied.includes("最後までチャレンジ") || copied.includes("クリア")) && details.names.every(name => !name || !copied.includes(name)), `GroupBundle：${mode}の結果コピーに組数・まちがい回数・結果だけを含め、なかまの名前は含めない`);
    }
  },
  async squareknot(page) {
    await page.click('#gradeOpts [data-grade="5"]').catch(() => {});
    await page.click("#dailyBtn"); await page.waitForTimeout(200);
    ok(await page.locator("#nodes .node").count() === 12, "SquareKnot：今日のパズルで12個の文字が出る");
    ok((await page.textContent("#playLabel")).includes("今日のパズル"), "SquareKnot：今日のパズルと表示される");
    ok(await page.evaluate(() => { const a = KNOT.make("5", Rand.seeded("same"), WORDS, Rand.shuffle), b = KNOT.make("5", Rand.seeded("same"), WORDS, Rand.shuffle); return JSON.stringify(a.sides) === JSON.stringify(b.sides); }), "SquareKnot：同じ日・同じ級なら同じ盤面になる");
    ok(await page.evaluate(() => {
      const base = KNOT.make("5", Rand.seeded("review-square-knot"), WORDS, Rand.shuffle);
      if (!base || !base.solution.length) return false;
      const target = base.solution[0].word;
      const focused = KNOT.make("5", Rand.seeded("review-square-knot"), WORDS, Rand.shuffle, [target]);
      return !!focused && focused.solution.some(w => w.word === target);
    }), "SquareKnot：盤面の解答例にできる要復習語を優先して含める");
    const nodeOf = c => page.evaluate(c => game.nodes.findIndex(n => n.c === c), c);
    const sol = await page.evaluate(() => game.puzzle.solution.map(w => w.word));
    // 同じ辺の文字は続けて選べない
    const sameSide = await page.evaluate(() => { const n = game.nodes; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (i !== j && n[i].side === n[j].side) return [i, j]; });
    await page.click(`#nodes [data-node="${sameSide[0]}"]`); await page.click(`#nodes [data-node="${sameSide[1]}"]`);
    ok(await page.evaluate(() => game.path.length) === 1, "SquareKnot：同じ辺の文字は続けて選べない");
    await page.click("#delBtn");
    // 単語リストにない並びでも、2文字以上で決定すれば今日の学習1回分。単語にはならない
    const before = await page.evaluate(() => Study.state().today.n);
    const junk = await page.evaluate(() => { const n = game.nodes; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (n[i].side !== n[j].side && !game.puzzle.dict[n[i].c + n[j].c]) return [i, j]; });
    await page.click(`#nodes [data-node="${junk[0]}"]`); await page.click(`#nodes [data-node="${junk[1]}"]`); await page.click("#submitBtn");
    ok(await page.evaluate(() => game.words.length) === 0 && await page.evaluate(() => Study.state().today.n) === before + 1, "SquareKnot：単語リストにない並びは単語にならないが、決定すると今日の学習1回分になる");
    await page.click("#resetBtn");
    // キーボードで解答例を入力してクリアする（ボタンにフォーカスがあると Enter がそのボタンを押すので、外しておく）
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    for (let k = 0; k < sol.length; k++) {
      const w = sol[k];
      for (const c of (k ? w.slice(1) : w)) await page.keyboard.press(c);
      await page.keyboard.press("Enter"); await page.waitForTimeout(80);
      if (k < sol.length - 1) ok((await page.evaluate(() => game.path.length)) === 1 && (await page.evaluate(() => game.nodes[game.path[0]].c)) === w.slice(-1), `SquareKnot：「${w}」のあと、最後の文字から次の単語が始まる`);
    }
    ok(await page.locator("#result").isVisible() && (await page.textContent("#resTitle")).includes("目標"), "SquareKnot：解答例の語数で12文字を使い切ると、目標の語数以内でクリアになる");
    await checkMascot(page, "#resMascot", "SquareKnot（目標の語数以内でクリア）", "happy");
    ok(await page.evaluate(() => { const v = Store.read("squareKnotV1", {}); return v.cleared["5"] === 1 && v.par["5"] === 1 && v.played["5"] === 1 && v.daily["5"] === Study.today(); }), "SquareKnot：クリアの記録が残る");
    ok(await page.evaluate(w => { const c = Store.read("wordCardsV1", {}).words || {}; return w.every(x => c[x] && c[x].ok >= 1); }, sol), "SquareKnot：作った単語が単語カードになる");
    await page.evaluate(() => {
      const target = game.puzzle.solution[0].word;
      Store.write("wordCardsV1", { v: 1, words: { [target]: { okDays: [], ok: 0, miss: 2, review: true, seen: Study.today(), apps: ["squareknot"] } } });
    });
    await page.click("#againBtn"); await page.waitForTimeout(150);
    ok((await page.textContent("#playLabel")).includes("新しいパズル") && await page.locator("#nodes .node").count() === 12, "SquareKnot：新しいパズルを始められる");
    ok((await page.textContent("#playLabel")).includes("苦手な単語入り") && await page.evaluate(() => {
      const target = Object.keys(Store.read("wordCardsV1", {}).words || {})[0];
      return !!target && game.puzzle.solution.some(w => w.word === target);
    }), "SquareKnot：要復習語を含む盤面を優先する");
    // ヒントと「答えを見る」（2回押す）
    await page.click("#hintBtn"); await page.waitForTimeout(80);
    ok(((await page.textContent("#sdToast")) || "").includes("💡"), "SquareKnot：ヒントで単語の意味と文字数が出る");
    await page.click("#giveupBtn"); await page.waitForTimeout(80);
    ok(await page.locator("#result").isHidden(), "SquareKnot：「答えを見る」は1回押しただけではおわらない");
    await page.click("#giveupBtn"); await page.waitForTimeout(150);
    ok(await page.locator("#result").isVisible() && await page.locator("#resWords .wrow").count() >= 2, "SquareKnot：2回押すと解答例が出ておわる");
    await checkMascot(page, "#resMascot", "SquareKnot（答えを見ておわる）", "cheer");
    ok(await page.evaluate(() => { const v = Store.read("squareKnotV1", {}); return v.played["5"] === 2 && v.cleared["5"] === 1; }), "SquareKnot：答えを見ておわっても、遊んだ回数だけ数える");
  },
  async cluebridge(page) {
    // いまの問題（画面の左右のヒントから探す）
    const cur = () => page.evaluate(() => {
      const t = id => document.getElementById(id).textContent.toLowerCase(), label = document.getElementById("playLabel").textContent;
      const q = BRIDGE_QUESTIONS.find(q => q[3] === t("left") && q[4] === t("right") && label.startsWith(q[1] + "級") && label.includes(q[2] === "phrase" ? "連語" : "意味連想"));
      return { id: q[0], word: q[5], wrong: q[6][0], order: [...document.querySelectorAll("#options .option")].map(b => b.dataset.word).join() };
    });
    const pick = word => page.click(`#options [data-word="${word}"]`);
    const playAll = async () => { const seen = []; for (let i = 0; i < 5; i++) { const q = await cur(); seen.push(`${q.id}:${q.order}`); await pick(q.word); await page.click("#nextBtn"); } return seen.join("|"); };
    await page.click('#gradeOpts [data-grade="5"]');
    // 今日のパズル：5問全部に正解する
    await page.click("#dailyBtn");
    ok((await page.textContent("#playLabel")).includes("今日のパズル") && await page.locator("#options .option").count() === 4, "ClueBridge：今日のパズルで4つの選択肢が出る");
    const daily = await playAll();
    ok(await page.locator("#result").isVisible() && (await page.textContent("#resTitle")).includes("全問正解"), "ClueBridge：5問に正解すると全問正解と出る");
    await checkMascot(page, "#resMascot", "ClueBridge（全問正解）", "happy");
    ok(await page.evaluate(() => { const v = Store.read("clueBridgeV1", {}); return v.played === 1 && v.correct === 5 && v.best["5"] === 5 && v.daily["5-phrase"] === Study.today(); }), "ClueBridge：正解数・自己ベスト・今日のパズルの記録が残る");
    ok(await page.evaluate(() => Study.state().today.apps.cluebridge) === 5, "ClueBridge：答えた1問が今日の学習1回分になる");
    await page.reload(); await page.waitForTimeout(250);
    await page.click("#dailyBtn");
    ok(await playAll() === daily, "ClueBridge：今日のパズルは、開き直しても同じ問題・同じならび");
    ok(await page.evaluate(() => Study.state().today.apps.cluebridge) === 5, "ClueBridge：同じ問題は1日1回分まで");
    // まちがえる → 途中で「答えを見て終わる」（2回押す）
    await page.click("#againBtn");
    const missed = await cur(); await pick(missed.wrong);
    ok(await page.evaluate(w => WordCards.read().words[w].review, missed.word), "ClueBridge：まちがえた単語は要復習になる");
    await page.click("#giveupBtn");
    ok(await page.locator("#result").isHidden(), "ClueBridge：「答えを見て終わる」は1回押しただけでは終わらない");
    await page.click("#giveupBtn");
    ok(await page.locator("#review .rrow").count() === 5 && (await page.textContent("#review")).includes(missed.word), "ClueBridge：途中で終わっても、5問全部の答えが出る");
    await checkMascot(page, "#resMascot", "ClueBridge（途中で終わる）", "cheer");
    // まちがえた問題は、次に開いたときの新しいパズルに出る
    await page.reload(); await page.waitForTimeout(250); await page.click("#newBtn");
    ok((await playAll()).includes(missed.id + ":"), "ClueBridge：まちがえた問題を先に選ぶ");
    ok(await page.evaluate(() => Store.read("clueBridgeV1", {}).wrong.length) === 0, "ClueBridge：正解すると、まちがえた問題から外れる");
    // 「あとで」は最後にもう一度出る。2回目もとばすと答えが出る
    const played = await page.evaluate(() => Store.read("clueBridgeV1", {}).played);
    await page.click("#againBtn"); const skipped = await cur();
    for (let i = 0; i < 5; i++) await page.click("#skipBtn");
    ok((await cur()).id === skipped.id && (await page.textContent("#progress")).includes("あとで"), "ClueBridge：「あとで」の問題が、もう一度出る");
    for (let i = 0; i < 5; i++) await page.click("#skipBtn");
    ok((await page.textContent("#resSub")).includes("答えた問題はありません") && await page.evaluate(() => Store.read("clueBridgeV1", {}).played) === played, "ClueBridge：1問も答えていないセットは、遊んだ数に入れない");
    // 意味連想・ほかの級。問題の数÷5 セットでひと回りし、横にはみ出さない（問題の数は questions.js から読む）
    await page.click("#backBtn"); await page.click('#gradeOpts [data-grade="3"]'); await page.click('#modeOpts [data-mode="semantic"]'); await page.click("#newBtn");
    const pool = await page.evaluate(() => BRIDGE_QUESTIONS.filter(q => q[1] === "3" && q[2] === "semantic").length), sets = pool / 5;
    const ids = new Set(); let fits = true;
    for (let s = 0; s < sets; s++) { for (const x of (await playAll()).split("|")) ids.add(x.split(":")[0]); fits = fits && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth); if (s < sets - 1) await page.click("#againBtn"); }
    ok(pool >= 20 && ids.size === pool && fits, `ClueBridge：意味連想は${sets}セットで${pool}問がひと回りし、横にはみ出さない（いま ${ids.size}問）`);
    // キーボード：1〜4 で選ぶと「次の問題へ」にうつる
    await page.click("#againBtn"); await page.keyboard.press("1");
    ok(await page.evaluate(() => document.activeElement.id) === "nextBtn", "ClueBridge：数字キーで答えられ、「次の問題へ」にうつる");
  },
  async lettertrail(page) {
    const stats = () => page.evaluate(() => Store.read("letterTrailV1", {}));
    const text = id => page.textContent(`#${id}`);
    // いまの問題と、画面に出ている単語
    const cur = () => page.evaluate(() => {
      const start = document.getElementById("startWord").textContent, goal = document.getElementById("goalWord").textContent;
      // 手で書いた問題と、単語リストから作った問題（trailGenerated）の両方から探す
      const all = (window.__trailAll ||= [...TRAIL_PUZZLES, ...trailGenerated(WORDS, TRAIL_PUZZLES)]), p = all.find(p => p[2] === start && p[3] === goal), word = [...document.querySelectorAll("#tiles .tile")].map(b => b.textContent).join("");
      return { id: p[0], level: p[1], start, goal, word, best: trailRules(WORDS).shortest(word, goal, p[1]) };
    });
    // 1文字を変えて to にする（文字を押す → キーを押す）
    const move = async to => { const { word } = await cur(), i = [...word].findIndex((c, k) => c !== to[k]); await page.click(`#tiles [data-pos="${i}"]`); await page.click(`#keys [data-key="${to[i]}"]`); };
    const solve = async () => { for (const w of (await cur()).best.slice(1)) await move(w); };
    await page.click('#gradeOpts [data-grade="5"]');
    // 最短でゴール：★
    await page.click("#newBtn");
    const first = await cur();
    ok(first.level === "5" && first.word === first.start && (await text("progress")) === "0手", "LetterTrail：選んだ級の問題が、スタートの単語・0手から始まる");
    await page.click('#keys [data-key="a"]');
    ok((await text("msg")).includes("先に、変える文字を押してください") && (await cur()).word === first.start, "LetterTrail：変える文字を選ぶ前にキーを押しても、進まない");
    await page.click('#tiles [data-pos="0"]'); await page.click('#keys [data-key="q"]');
    ok((await text("msg")).includes("このアプリの単語リストにない語です") && !(await text("msg")).includes("まちがい") && (await text("progress")) === "0手", "LetterTrail：リストにない語は、決まった文を出し、手数に入れない");
    ok(await page.evaluate(() => !Study.state().today.apps.lettertrail), "LetterTrail：リストにない語を入れただけでは、今日の学習に数えない");
    await page.click('#tiles [data-pos="0"]');
    await solve();
    ok(await page.locator("#result").isVisible() && (await text("resTitle")).includes("★") && (await text("resSub")).includes("いちばん少ない手数"), "LetterTrail：最短でゴールすると★がつく");
    await checkMascot(page, "#resMascot", "LetterTrail（★）", "happy");
    { const s = await stats(); ok(s.played === 1 && s.cleared.join() === first.id && s.stars.join() === first.id && s.seen["5"].join() === first.id, "LetterTrail：クリア・★の記録が残る"); }
    ok(await page.evaluate(() => Study.state().today.apps.lettertrail) === 1, "LetterTrail：1つのパズルが今日の学習1回分になる");
    ok(await page.evaluate(ws => ws.every(w => WordCards.read().words[w].okDays.length === 1), first.best.slice(1, -1)), "LetterTrail：自分で作れた単語がカードになる");
    ok(await page.evaluate(ws => ws.every(w => !(WordCards.read().words[w].okDays || []).length), [first.start, first.goal]), "LetterTrail：はじめから見えているスタートとゴールは、正解に数えない");
    // 遠回り：1手よけいに進んでもクリア。★はつかない。もどした手は数えない
    await page.click("#retryBtn");
    const detour = await page.evaluate(() => {
      const start = document.getElementById("startWord").textContent, goal = document.getElementById("goalWord").textContent, r = trailRules(WORDS), best = r.shortest(start, goal).length - 1;
      // スタートから、最短より長い道を1つさがす
      let paths = [[start]];
      for (let n = 0; n < 8; n++) { const next = []; for (const p of paths) for (const w of r.next(p[p.length - 1])) { if (p.includes(w)) continue; const q = [...p, w]; if (w === goal) { if (q.length - 1 > best) return q; } else next.push(q); } paths = next.slice(0, 4000); }
      return null;
    });
    if (detour) {
      for (const w of detour.slice(1)) await move(w);
      ok((await text("resTitle")).includes("クリア") && !(await text("resTitle")).includes("★") && (await text("resSub")).includes(`${detour.length - 1}手でクリア`), "LetterTrail：遠回りでもクリアになり、★はつかない");
      await checkMascot(page, "#resMascot", "LetterTrail（遠回り）", "sit");
      ok(await page.locator("#route details").count() === 1 && !(await page.locator("#route details").evaluate(d => d.open)), "LetterTrail：遠回りのときは、最短の道の例をたたんで出す（すぐには見せない）");
      ok((await stats()).stars.join() === first.id, "LetterTrail：あとから遠回りしても、前にとった★は消えない");
      await page.click("#retryBtn");
    }
    // 1手もどる・最初から・前に通った単語
    await move(first.best[1]);
    ok((await text("progress")) === "1手", "LetterTrail：1文字変えると1手進む");
    await page.click("#undoBtn");
    ok((await text("progress")) === "0手" && (await cur()).word === first.start, "LetterTrail：「1手もどる」で、手数ももどる");
    await move(first.best[1]); await move(first.start);
    ok((await text("progress")) === "0手", "LetterTrail：前に通った単語にすると、そこまでもどる");
    await move(first.best[1]); await page.click("#resetBtn");
    ok((await text("progress")) === "0手" && await page.locator("#undoBtn").isDisabled(), "LetterTrail：「最初から」でスタートにもどる");
    // ヒント：1回目は変える文字、2回目は次の単語の意味
    await page.click("#hintBtn"); const h1 = await text("msg"); await page.click("#hintBtn"); const h2 = await text("msg");
    ok(/^\d文字目を変えてみよう$/.test(h1) && h2.includes("という意味の単語にしよう") && !h2.includes(first.best[1]), "LetterTrail：ヒントは、変える文字 → 次の単語の意味の順に出る（つづりは出さない）");
    const consult = await page.evaluate(() => StudyDeskAIConsult.makePrompt());
    ok(consult.includes(`スタート：${first.start}`) && !consult.includes("最短の道の例"), "LetterTrail：とちゅうの相談文に、答えの道を入れない");
    // 答えを見て終わる（2回押す）
    await page.click("#giveupBtn");
    ok(await page.locator("#result").isHidden(), "LetterTrail：「答えを見て終わる」は1回押しただけでは終わらない");
    await page.click("#giveupBtn");
    ok((await text("resTitle")).includes("答えを確かめました") && await page.locator("#route .rrow").count() === first.best.length && await page.locator("#copyResultBtn").isHidden(), "LetterTrail：答えを見ると、最短の道の例が出る");
    await checkMascot(page, "#resMascot", "LetterTrail（答えを見て終わる）", "cheer");
    // 今日のパズル：開き直しても同じ問題。級ごとの進み具合には入れない
    await page.click("#backBtn"); const before = await stats();
    await page.click("#dailyBtn"); const daily = await cur();
    ok((await text("playLabel")).includes("今日のパズル"), "LetterTrail：今日のパズルが始まる");
    await page.reload(); await page.waitForTimeout(250); await page.click("#dailyBtn");
    ok((await cur()).id === daily.id, "LetterTrail：今日のパズルは、開き直しても同じ問題");
    await solve();
    { const s = await stats(), today = await page.evaluate(() => Study.today()); ok(s.daily.date === today && s.daily.result === "star" && s.cleared.join() === before.cleared.join() && JSON.stringify(s.seen) === JSON.stringify(before.seen), "LetterTrail：今日のパズルの結果は別に残り、級ごとの進み具合は変わらない"); }
    await page.click("#backBtn");
    ok((await text("dailyNote")).includes("★"), "LetterTrail：はじめる画面に、今日のパズルの結果が出る");
    // 3級：手で書いた問題と、単語リストから作った問題の両方が出る。同じ問題は続けて出ない（とちゅうで開き直しても続きから）。はみ出さない
    await page.click('#gradeOpts [data-grade="3"]');
    const pool3 = await page.evaluate(() => [...TRAIL_PUZZLES, ...trailGenerated(WORDS, TRAIL_PUZZLES)].filter(r => r[1] === "3").map(r => r[0]));
    ok(pool3.length > 300 && (await text("stats")).includes(`/ ${pool3.length}問`), `LetterTrail：3級は、自動の問題もふくめた ${pool3.length}問から出す`);
    const ids = []; let fits = true;
    for (let i = 0; i < 21; i++) {
      if (i === 7) { await page.reload(); await page.waitForTimeout(250); }
      await page.click("#newBtn"); const q = await cur(); ids.push(q.id);
      if (i < 3) { await solve(); fits = fits && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth); await page.click("#backBtn"); }
      else { fits = fits && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth); await page.click("#quitBtn"); }
    }
    ok(new Set(ids).size === 21 && ids.every(id => pool3.includes(id)), `LetterTrail：3級で、同じ問題をくり返さずに出す（21問中 ${new Set(ids).size}問がちがう）`);
    // ひと通り出たら、最後の問題をさけて、もう一度はじめから出す（残り1問にしてから2回出す）
    const left = pool3[pool3.length - 1];
    await page.evaluate(([all, left]) => { const s = Store.read("letterTrailV1", {}); s.seen = { ...(s.seen || {}), 3: all.filter(id => id !== left) }; Store.write("letterTrailV1", s); }, [pool3, left]);
    await page.click("#newBtn"); const lastOne = (await cur()).id; await page.click("#quitBtn");
    await page.click("#newBtn"); const nextRound = (await cur()).id; await page.click("#quitBtn");
    ok(lastOne === left && nextRound !== left && pool3.includes(nextRound), "LetterTrail：ひと通り出たら、もう一度はじめから出す（さっきの問題は続けて出さない）");
    ok(fits, "LetterTrail：3級の問題・結果の画面が、横にはみ出さない");
    // 押しやすい大きさと、始めてすぐにキーまで見えること（390×664 は iPhone の Safari で見える範囲のめやす）
    await page.click("#newBtn");
    const small = await page.evaluate(() => [...document.querySelectorAll("#play button")].filter(b => b.getBoundingClientRect().height < 44).map(b => b.textContent));
    ok(small.length === 0, `LetterTrail：ボタンの高さが44px以上${small.length ? "：" + small.join("、") : ""}`);
    const keysBottom = await page.evaluate(() => document.getElementById("keys").getBoundingClientRect().bottom + scrollY);
    ok(keysBottom <= 664, `LetterTrail：始めてすぐに、文字のキーまで見える（下の端 ${Math.round(keysBottom)}px）`);
    // キーボード：矢印で文字を選び、文字キーで変え、Backspace でもどる
    const k = await cur(), to = k.best[1], at = [...k.word].findIndex((c, i) => c !== to[i]);
    for (let i = 0; i <= at; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.press(to[at]);
    ok((await cur()).word === to, "LetterTrail：矢印キーと文字キーで進める");
    await page.keyboard.press("Backspace");
    ok((await cur()).word === k.word, "LetterTrail：Backspace で1手もどる");
  },
  async kanjimend(page) {
    const stats = () => page.evaluate(() => Store.read("kanjiMendV1", { qs: {}, seen: {} }));
    const text = id => page.textContent(`#${id}`);
    // いま画面に出ている問題（文でさがす）
    const cur = () => page.evaluate(() => { const s = [...document.querySelectorAll("#sent > *")].map(e => e.textContent).join(""), q = MEND_QUESTIONS.map(x => ({ id: x[0], word: x[3], hint: x[4], ...mendRules.parse(x[2]) })).find(q => q.shown === s); return q; });
    const answer = async q => { await page.click(`#sent [data-pos="${q.index}"]`); await page.click(`#tiles [data-tile="${q.right}"]`); };
    ok(await page.evaluate(() => !Store.grade()) && await page.getAttribute('#gradeOpts [data-grade="4"]', "aria-pressed") === "true", "KanjiMend：はじめは漢検4級で、英検の級は読まない");
    await page.click('#gradeOpts [data-grade="3"]');
    ok(await page.evaluate(() => Store.kanjiGrade().grade === "3" && !Store.grade()), "KanjiMend：級のボタンで漢検の級（kanjiGradeV1）だけを書く。英検の級は書かない");
    ok(await page.locator("#reviewBtn").isDisabled() && await page.locator("#cardsBtn").count() === 1, "KanjiMend：記録がないときは復習を出さない。漢字カードのボタンがある");
    await page.click("#newBtn");
    let q = await cur();
    ok(!!q && (await text("progress")) === "1 / 5問" && await page.locator("#tilesBox").isHidden() && await page.locator("#hint").isHidden(), "KanjiMend：1回5問で、最初はタイルもヒントも出さない");
    ok(await page.evaluate(() => [...document.querySelectorAll("#sent .ch")].every(b => /[\u4e00-\u9fff々]/.test(b.textContent))), "KanjiMend：押せるのは漢字だけ");
    // 1問目：場所ちがい → 字ちがい → 直せた
    const other = await page.evaluate(i => [...document.querySelectorAll("#sent .ch")].map(b => +b.dataset.pos).find(p => p !== i), q.index);
    await page.click(`#sent [data-pos="${other}"]`);
    ok(await page.locator("#tilesBox").isVisible() && await page.locator("#tiles .tile").count() >= 6, "KanjiMend：字を押すと、6〜8枚のタイルが出る");
    await page.click("#tiles .tile");
    ok((await text("msg")).includes("ほかの字をさがしてみよう") && (await text("hint")).includes(q.hint) && await page.locator("#tilesBox").isHidden(), "KanjiMend：場所がちがうときは、もう一度さがすように伝え、ヒントを出す");
    ok(await page.evaluate(() => Study.state().today.apps.kanjimend) === 1, "KanjiMend：答え合わせをすると、今日の学習1回分になる");
    await page.click(`#sent [data-pos="${q.index}"]`);
    const tiles = await page.$$eval("#tiles .tile", ts => ts.map(t => t.textContent));
    ok(tiles.includes(q.right) && !tiles.includes(q.wrong) && new Set(tiles).size === tiles.length, `KanjiMend：まちがいの場所では、タイルに正しい字が入り、まちがった字と重なりは入らない（${tiles.join("")}）`);
    const bad = tiles.find(k => k !== q.right);
    await page.click(`#tiles [data-tile="${bad}"]`);
    ok((await text("msg")).includes("場所は合っています") && await page.locator(`#tiles [data-tile="${bad}"]`).count() === 0, "KanjiMend：場所が合っているときは、選んだ字をタイルから外して、やり直せる");
    const asking = await page.evaluate(() => StudyDeskAIConsult.makePrompt());
    ok(asking.includes("まちがいのある文") && !asking.includes("正しい字："), "KanjiMend：とちゅうの相談文に、答えを入れない");
    await page.click(`#tiles [data-tile="${q.right}"]`);
    ok((await text("verdict")).includes("直せた") && (await text("sentences")).includes(q.right) && (await text("wordInfo")).includes(q.word), "KanjiMend：直せたら、正しい文と熟語の読み・意味が出る");
    { const r = (await stats()).qs[q.id]; ok(r.n === 1 && r.ok === 0 && r.last === "fixed", "KanjiMend：あとから直せた問題は、正解に数えず復習に残す"); }
    ok(await page.evaluate(w => { const e = Store.read("kanjiCardsV1", {}).items[w]; return !!e && e.review === true; }, q.word) && await page.evaluate(() => !Store.read("wordCardsV1", null)), "KanjiMend：あとから直せた熟語は漢字カードの要復習になり、単語カードには入らない");
    const first = q.id, ids = [q.id];
    for (let i = 0; i < 3; i++) { await page.click("#nextBtn"); q = await cur(); ids.push(q.id); await answer(q); ok((await text("verdict")).includes("正解"), `KanjiMend：1回目で直せたら正解（${q.id}）`); }
    ok(await page.evaluate(w => { const e = Store.read("kanjiCardsV1", {}).items[w]; return !!e && e.okDays.length === 1 && !e.review; }, q.word), "KanjiMend：1回目で直せた熟語は、漢字カード（★1）になる");
    await page.click("#nextBtn"); q = await cur(); ids.push(q.id);
    await page.click("#giveupBtn");
    ok(await page.locator("#done").isHidden(), "KanjiMend：「答えを見る」は1回押しただけでは出ない");
    await page.click("#giveupBtn");
    ok((await text("verdict")).includes("答えを確かめよう") && await page.evaluate(() => Study.state().today.apps.kanjimend) === 4, "KanjiMend：答えを見ただけの問題は、今日の学習に数えない");
    await page.click("#nextBtn");
    ok((await text("resTitle")).includes("3 / 5問") && await page.locator("#rows .rrow").count() === 5, "KanjiMend：結果に、1回目で正解した数と5問の正しい文が出る");
    await checkMascot(page, "#resMascot", "KanjiMend（5問中3問）", "sit");
    await page.click("#resReviewBtn");
    ok((await text("progress")).endsWith("/ 2問"), "KanjiMend：まちがえた問題の復習に、2問が出る");
    const review = []; for (let i = 0; i < 2; i++) { q = await cur(); review.push(q.id); await answer(q); await page.click("#nextBtn"); }
    ok(review.sort().join() === [first, ids[4]].sort().join() && await page.locator("#resReviewBtn").isDisabled(), "KanjiMend：復習に出るのはまちがえた問題だけで、1回目で正解すると外れる");
    ok(ids.every(id => id.startsWith("km3-")), "KanjiMend：選んだ級（3級）の問題が出る");
    // 漢字カードの画面
    await page.click("#cardsBtn");
    ok(await page.locator("#kcDlg").evaluate(d => d.open) && await page.locator("#kcList .kc-item").count() >= 4 && (await page.textContent("#kcDlg")).includes("漢字カード"), "KanjiMend：📖 で漢字カードの一覧が開き、正解した熟語が出る");
    await page.click('#kcDlg [data-kc-tab="review"]');
    ok(await page.locator("#kcList .kc-item .kc-rev").count() === 0, "KanjiMend：復習で正解した熟語は、要復習から外れる");
    await page.keyboard.press("Escape");
  },
  async grammarscout(page) {
    const stats = () => page.evaluate(() => Store.read("grammarScoutV1", { qs: {}, seen: {} }));
    const text = id => page.textContent(`#${id}`);
    // いま画面に出ている問題（意味の文でさがす）
    const cur = () => page.evaluate(() => { const ja = document.getElementById("ja").textContent, q = SCOUT_QUESTIONS.map(scoutRules.parse).find(q => q.ja === ja); return { id: q.id, tag: q.tag, from: q.from, to: q.to, fix: q.fix, hint: q.hint, answer: q.answer, n: q.words.length }; });
    const pick = async (from, to = from) => { await page.click(`#words [data-word="${from}"]`); for (let i = from; i < to; i++) await page.click("#rightBtn"); };
    const answer = async (q, fix = q.fix) => { await pick(q.from, q.to); await page.fill("#fixInput", fix); await page.click("#checkBtn"); };
    await page.click('#gradeOpts [data-grade="5"]');
    ok(await page.locator("#reviewBtn").isDisabled() && await page.locator("#weak").isHidden(), "GrammarScout：記録がないときは、復習と苦手な文法のすすめを出さない");
    ok(await page.locator("#cardsBtn").count() === 0, "GrammarScout：単語カードのボタンはない");
    await page.click("#newBtn");
    let q = await cur();
    ok((await text("progress")) === "1 / 5問" && await page.locator("#fix").isHidden() && await page.locator("#hint").isHidden(), "GrammarScout：1回5問で、最初は入力らんもヒントも出さない");
    // 1問目：場所ちがい → 直し方ちがい → 直せた
    const wrongAt = q.from > 0 ? 0 : q.n - 1;
    await pick(wrongAt);
    ok(await page.evaluate(() => document.activeElement.id === "fixInput" && document.getElementById("fixInput").value === document.getElementById("fixTarget").textContent), "GrammarScout：語を押すと、その語が入った入力らんにカーソルが入る");
    await page.click("#checkBtn");
    ok((await text("msg")).includes("もとのまま") && await page.locator("#hint").isHidden(), "GrammarScout：何も変えずに押しても、まちがいに数えない");
    await page.fill("#fixInput", " "); await page.click("#checkBtn");
    ok((await text("msg")).includes("何も書かれていません") && await page.evaluate(() => !Study.state().today.apps.grammarscout), "GrammarScout：空のままでは答え合わせをせず、今日の学習にも数えない");
    await page.fill("#fixInput", "zzz"); await page.click("#checkBtn");
    ok((await text("msg")).includes("ほかの場所をさがしてみよう") && await page.locator("#fix").isHidden() && (await text("hint")).includes(q.hint), "GrammarScout：場所がちがうときは、もう一度さがすように伝え、ヒントを出す");
    ok(await page.evaluate(() => Study.state().today.apps.grammarscout) === 1, "GrammarScout：答え合わせをすると、今日の学習1回分になる");
    await answer(q, "zzz");
    ok((await text("msg")).includes("場所は合っています") && await page.locator("#fix").isVisible(), "GrammarScout：場所が合っているときは、直し方だけをやり直せる");
    const asking = await page.evaluate(() => StudyDeskAIConsult.makePrompt());
    ok(asking.includes("まちがいのある英文") && !asking.includes(q.answer), "GrammarScout：とちゅうの相談文に、答えを入れない");
    await page.fill("#fixInput", `  ${q.fix.toUpperCase()} `); await page.press("#fixInput", "Enter");
    ok((await text("verdict")).includes("直せた") && (await text("sentences")).includes(q.answer) && (await text("point")).includes(q.tag), "GrammarScout：大文字や空白のちがいは正解になり、正しい文と解説が出る（Enter でも答え合わせできる）");
    { const r = (await stats()).qs[q.id]; ok(r.n === 1 && r.ok === 0 && r.last === "fixed", "GrammarScout：あとから直せた問題は、正解に数えず復習に残す"); }
    const first = q.id;
    // 2〜4問目：1回目で正解。5問目：答えを見る（2回押す）
    const tags = [q.tag], ids = [q.id];
    for (let i = 0; i < 3; i++) { await page.click("#nextBtn"); q = await cur(); tags.push(q.tag); ids.push(q.id); await answer(q); ok((await text("verdict")).includes("正解"), `GrammarScout：1回目で直せたら正解（${q.id}）`); }
    await page.click("#nextBtn"); q = await cur(); ids.push(q.id);
    await page.click("#giveupBtn");
    ok(await page.locator("#done").isHidden(), "GrammarScout：「答えを見る」は1回押しただけでは出ない");
    await page.click("#giveupBtn");
    ok((await text("verdict")).includes("答えを確かめよう") && await page.evaluate(() => Study.state().today.apps.grammarscout) === 4, "GrammarScout：答えを見ただけの問題は、今日の学習に数えない");
    await page.click("#nextBtn");
    ok((await text("resTitle")).includes("3 / 5問") && await page.locator("#rows .rrow").count() === 5, "GrammarScout：結果に、1回目で正解した数と5問の正しい文が出る");
    await checkMascot(page, "#resMascot", "GrammarScout（5問中3問）", "sit");
    // まちがえた問題：直せた問題と答えを見た問題だけが出る。1回目で正解すると外れる
    await page.click("#resReviewBtn");
    ok((await text("progress")).endsWith("/ 2問"), "GrammarScout：まちがえた問題の復習に、2問が出る");
    const review = []; for (let i = 0; i < 2; i++) { q = await cur(); review.push(q.id); await answer(q); await page.click("#nextBtn"); }
    ok(review.sort().join() === [first, ids[4]].sort().join(), "GrammarScout：復習に出るのは、まちがえた問題だけ");
    await checkMascot(page, "#resMascot", "GrammarScout（全問正解）", "happy");
    ok(await page.locator("#resReviewBtn").isDisabled(), "GrammarScout：1回目で正解すると、復習から外れる");
    ok(await page.evaluate(() => Study.state().today.apps.grammarscout) === 5, "GrammarScout：同じ問題を同じ日にもう一度解いても、今日の学習は増えない");
    // 苦手な文法
    await page.evaluate(() => { const s = Store.read("grammarScoutV1", {}); s.qs = { "s5-14": { n: 3, ok: 0, last: "fixed" }, "s5-04": { n: 2, ok: 1, last: "ok" }, "s5-01": { n: 1, ok: 1, last: "ok" } }; Store.write("grammarScoutV1", s); });
    await page.reload(); await page.waitForTimeout(250);
    ok((await text("weakText")).includes("代名詞") && (await text("weakText")).includes("0/3"), "GrammarScout：いちばん苦手な文法をすすめる");
    await page.click(".tags summary");
    ok(await page.locator("#tagList li").count() === 7 && (await text("tagList")).includes("三人称単数1回目で正解 1/2"), "GrammarScout：文法ごとの正解が見られる");
    await page.click("#weakBtn");
    // 苦手な文法の練習は、その文法の問題から5問まで（問題をふやしても、数はデータから決める）
    const weakCount = await page.evaluate(() => Math.min(5, SCOUT_QUESTIONS.filter(r => r[1] === "5" && r[2] === "代名詞").length));
    ok((await cur()).tag === "代名詞" && (await text("progress")).endsWith(`/ ${weakCount}問`), "GrammarScout：苦手な文法の問題だけを練習できる");
    await page.click("#quitBtn");
    // 3級：その級の問題がひと通り出るまで、同じ問題は出ない（とちゅうで開き直しても続きから）。全問がスマホ幅に収まり、画面の操作だけで正解できる
    await page.click('#gradeOpts [data-grade="3"]');
    const n3 = await page.evaluate(() => SCOUT_QUESTIONS.filter(r => r[1] === "3").length), sets = n3 / 5 + 1;
    const all = []; let fits = true, right = 0;
    for (let set = 0; set < sets; set++) {
      if (set === 2) { await page.reload(); await page.waitForTimeout(250); }
      await page.click("#newBtn");
      for (let i = 0; i < 5; i++) {
        q = await cur(); all.push(q.id);
        await answer(q); right += (await text("verdict")).includes("正解") ? 1 : 0;
        fits = fits && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
        await page.click("#nextBtn");
      }
      await page.click("#backBtn");
    }
    ok(new Set(all.slice(0, n3)).size === n3 && !all.slice(n3).some(id => all.slice(n3 - 5, n3).includes(id)), `GrammarScout：3級の${n3}問がひと通り出るまで、同じ問題を出さない（いま ${new Set(all.slice(0, n3)).size}問）`);
    ok(right === all.length && fits, `GrammarScout：3級の全問が、語を選んで直す操作だけで正解でき、横にはみ出さない（${right}/${all.length}）`);
    // 押しやすい大きさ・文字の大きさ・始めてすぐに英文と入力らんが見えること（390×664 は iPhone の Safari で見える範囲のめやす）
    await page.click("#newBtn"); await pick(0);
    const size = await page.evaluate(() => ({ small: [...document.querySelectorAll("#play button")].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.textContent), font: parseFloat(getComputedStyle(document.getElementById("fixInput")).fontSize), bottom: document.getElementById("checkBtn").getBoundingClientRect().bottom + scrollY }));
    ok(size.small.length === 0 && size.font >= 16, `GrammarScout：ボタンの高さが44px以上、入力らんの文字が16px以上（${JSON.stringify(size)}）`);
    ok(size.bottom <= 664, `GrammarScout：語を選ぶと、答え合わせのボタンまで見える（下の端 ${Math.round(size.bottom)}px）`);
  },
  async wordnexus(page) {
    ok(await page.evaluate(() => solve("APPLEXXXX".split("")).some(w => w.word === "apple")), "WordNexus：共通辞書の単語が正解候補になる");
    ok(await page.evaluate(() => solve("ABILITYX".split("")).some(w => w.word === "ability")), "WordNexus：共通辞書の追加語も候補になる");
    ok(await page.evaluate(() => ["am", "an", "as", "at", "be", "by", "do", "go", "he", "if", "in", "is", "it", "me", "my", "no", "of", "on", "or", "so", "to", "up", "us", "we"].every(w => solve(w.toUpperCase().split("")).some(entry => entry.word === w))), "WordNexus：共通辞書の2文字単語24語を正解として判定する");
    ok(await page.evaluate(() => ["am", "an", "as", "at", "be", "by", "do", "go", "he", "if", "in", "is", "it", "me", "my", "no", "of", "on", "or", "so", "to", "up", "us", "we"].every(w => score(w, "strict").valid)), "WordNexus：共通辞書の基本的な2文字単語を正解として判定する");
    ok(await page.evaluate(() => solve("ATXXXXXXX".split("")).some(w => w.word === "at")), "WordNexus：2文字単語も9枚から作れる候補に表示する");
    ok((await page.textContent("#wordCount")) === `${await page.evaluate(() => WORDS.filter(w => w.word.length >= 2 && w.word.length <= 9).length)}語`, "WordNexus：画面の2〜9文字の単語数が辞書と一致する");
    ok(await page.locator("[data-level]").count() === 0, "WordNexus：級のボタンがない");
    ok(await page.locator("[data-dict]").count() === 0, "WordNexus：自分で判定するモードがない");
    const help = await page.locator("#helpDlg").textContent();
    ok(!help.includes("WordNexus専用") && !help.includes("級を問わず") && !help.includes("自分で判定"), "WordNexus：ヘルプに廃止した判定モードの説明がない");
    await page.evaluate(() => {
      const eligible = [WORDS.find(w => w.word === "ability"), ...WORDS.filter(w => w.word !== "ability" && w.word.length >= 6 && w.word.length <= 9).slice(0, 5)];
      const words = {};
      window.__reviewJa = {};
      eligible.forEach((w, i) => {
        window.__reviewJa[w.word] = w.ja;
        w.ja = `${String(w.ja || "").split("：")[0]}：テスト例文`;
        words[w.word] = { okDays: [], ok: 0, miss: 100 - i, review: true, seen: Study.today(), apps: ["wordnexus"] };
      });
      Store.write("wordCardsV1", { v: 1, words });
      window.__expectedReviewCandidates = WordCards.reviewWords()
        .filter(w => w.word.length >= 6 && w.word.length <= 9).slice(0, 5).map(w => w.word);
      window.__originalPick = Rand.pick;
      Rand.pick = (arr, rnd) => {
        if (arr.length === 5 && arr.every(w => w.review && w.word)) {
          window.__reviewCandidates = arr.map(w => w.word);
          return arr[4];
        }
        return window.__originalPick(arr, rnd);
      };
    });
    await page.click('[data-mode="endless"]');
    await page.click("#startBtn"); await page.click("#autoBtn"); await page.waitForTimeout(200);
    await page.evaluate(() => {
      Rand.pick = window.__originalPick || Rand.pick;
      for (const [word, ja] of Object.entries(window.__reviewJa || {})) {
        const entry = WORDS.find(w => w.word === word); if (entry) entry.ja = ja;
      }
    });
    ok(await page.evaluate(() => r.hand.length === 9), "WordNexus：おまかせで必ず9枚配られる");
    ok(await page.evaluate(() => {
      const target = r.reviewWord;
      const entry = WORDS.find(w => w.word === target);
      if (!target || target.length < 6 || target.length > 9 || !entry) return false;
      const have = r.hand.map(t => t.ch.toLowerCase());
      const need = [...target];
      for (const ch of need) { const at = have.indexOf(ch); if (at < 0) return false; have.splice(at, 1); }
      const status = $("liveStatus").textContent;
      const meaning = String(entry.ja || "").split("：")[0].trim();
      return window.__reviewCandidates && window.__reviewCandidates.length === 5 &&
        JSON.stringify(window.__reviewCandidates) === JSON.stringify(window.__expectedReviewCandidates) &&
        target === window.__reviewCandidates[4] &&
        status.includes("要復習の単語") && status.includes(meaning) &&
        status.includes(`${target.length}文字`) && !status.includes(target) &&
        !status.includes("テスト例文") && !document.body.innerText.includes(target);
    }), "WordNexus：上位5語から選んだ要復習語を9枚で作れ、画面には意味と文字数だけを表示する");
    await page.click("#submitBtn"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => Study.state().today.n) === 0, "WordNexus：文字を選ばずに終えたラウンドは学習回数に入らない");
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    await page.click("#autoBtn"); await page.waitForTimeout(200);
    await page.locator("#hand .tile").first().click();
    await page.click("#clearBtn");
    await page.click("#submitBtn"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => Study.state().today.n) === 0, "WordNexus：1文字選んで「すべてもどす」で消したラウンドは学習回数に入らない");
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    await page.click("#autoBtn"); await page.waitForTimeout(200);
    await page.locator("#hand .tile").first().click();
    await page.click("#submitBtn"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => Study.state().today.n) === 0, "WordNexus：1文字だけ置いて答えたラウンドは学習回数に入らない");
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    await page.click("#autoBtn"); await page.waitForTimeout(200);
    const invalid = await page.evaluate(() => {
      const tiles = r.hand.map((t, i) => ({ ch: t.ch, i }));
      for (const a of tiles) for (const b of tiles) {
        const candidate = (a.ch + b.ch).toLowerCase();
        if (a.i !== b.i && !solve(candidate.toUpperCase().split("")).some(entry => entry.word === candidate)) { pickTile(a.i); pickTile(b.i); return candidate; }
      }
      return null;
    });
    ok(!!invalid, "WordNexus：配られた9枚からリスト外の文字の並びを作れるテスト状態になった");
    ok(await page.locator("#hintBtn, [data-suggest]").count() === 0, "WordNexus：リスト外の単語を作っても候補ボタンは出ない");
    ok((await page.locator("#liveStatus").textContent()).includes("ほかの並べ方もためしてみよう"), "WordNexus：リスト外の単語には、やさしい案内を表示する");
    await page.click("#submitBtn"); await page.waitForTimeout(200);
    ok(await page.evaluate(() => Study.state().today.n) === 1, "WordNexus：リストにない単語でもラウンドの回答確定で今日の学習1回分になる");
    await page.click("#nextBtn"); await page.waitForTimeout(150);
    await page.click("#autoBtn"); await page.waitForTimeout(200);
    const word = await page.evaluate(() => { const best = solve(r.hand.map(t => t.ch))[0]; return best && best.word; });
    ok(!!word, "WordNexus：次のラウンドでも配られた9枚から作れる単語がある");
    if (word) {
      await page.evaluate(w => { clearWord(); for (const c of w.toUpperCase()) { const t = r.hand.find(x => !x.used && x.ch === c); pickTile(t.id); } }, word);
      await page.click("#submitBtn"); await page.waitForTimeout(200);
      ok(await page.evaluate(() => Study.state().today.n) === 2, "WordNexus：正解のラウンドも今日の学習1回分になる");
    }
    await page.evaluate(() => showFinal()); await page.waitForTimeout(200);
    ok(await page.locator("#final").isVisible(), "WordNexus：さいごの結果画面が出る");
    await checkMascot(page, "#finalMascot", "WordNexus", await page.evaluate(() => { const a = s.history.length ? s.total / s.history.length : 0; return a >= 8 ? "happy" : a >= 4 ? "sit" : "cheer"; }));
  },
};

async function checkFAQ(page, app) {
  const faq = page.locator(".about .faq");
  const first = faq.locator("details").first();
  const summary = first.locator("summary");
  const answer = first.locator("p");
  ok(await faq.count() === 1 && await first.count() > 0, `${app.name}：よくある質問が1問ずつ details で並ぶ`);
  ok(!(await first.evaluate(el => el.open)) && !(await answer.isVisible()), `${app.name}：よくある質問は最初は閉じている`);
  await summary.click();
  ok(await first.evaluate(el => el.open) && await answer.isVisible(), `${app.name}：質問を押すと答えが開いて見える`);
  const overflow = await page.evaluate(() => {
    const faq = document.querySelector(".about .faq");
    const elements = faq ? [faq, ...faq.querySelectorAll("*")].filter(el => el.checkVisibility()) : [];
    return Math.max(0, ...elements.flatMap(el => { const r = el.getBoundingClientRect(); return [r.right - innerWidth, -r.left]; }));
  });
  ok(overflow <= 1, `${app.name}：FAQを開いても390pxで横にはみ出さない（${overflow}px）`);
  await first.evaluate(el => { el.open = false; });
}

for (const app of APPS) {
  console.log(`${app.name}（/${app.path}）`);
  for (const view of VIEWS) {
    const f0 = failures;
    const { ctx, page, problems } = await open(app, view);
    await checkLayout(app, page, view);
    if (view.isMobile) {
      await checkFAQ(page, app);
      try { await PLAY[app.id](page); } catch (e) { ok(false, `${app.name}：基本の操作ができる（${e.message.split("\n")[0]}）`); }
      ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "操作のあとも横にはみ出さない");
    }
    ok(problems.length === 0, `エラーや外への通信がない${problems.length ? "\n      " + problems.join("\n      ") : ""}`);
    console.log(`  ${view.name}（${view.width}px）${failures > f0 ? "" : " ✓"}`);
    await ctx.close();
  }
  const f1 = failures;
  const { ctx, page, problems } = await open(app, VIEWS[0], { blockStorage: true });
  ok(problems.length === 0, `記録を保存できないブラウザでも、エラーが出ない${problems.length ? "\n      " + problems.join("\n      ") : ""}`);
  ok(await page.evaluate(() => { const e = document.getElementById("sdWarn"); return !!e && e.checkVisibility(); }), "記録を保存できないブラウザでは、お知らせが出る");
  ok(await page.evaluate(() => !!document.querySelector("#seriesFoot .sd-apps")), "記録を保存できないブラウザでも、フッターが出る");
  console.log(`  記録を保存できないブラウザ${failures > f1 ? "" : " ✓"}`);
  await ctx.close();
}

// 入り口ページ（home/）：英語と漢字のアプリを、フッターと同じ一覧（SeriesNav.apps）から教科ごとにならべる（Brief #139）
{
  console.log("入り口ページ（/home/）");
  const f0 = failures;
  for (const view of VIEWS) {
    const { ctx, page, problems } = await open({ path: "home/" }, view);
    const r = await page.evaluate(() => ({
      en: [...document.querySelectorAll('[data-subject="英語"] a')].map(a => a.querySelector("b").textContent),
      kanji: [...document.querySelectorAll('[data-subject="漢字"] a')].map(a => a.querySelector("b").textContent),
      hrefs: [...document.querySelectorAll("[data-subject] a")].map(a => new URL(a.href).pathname),
      legal: document.getElementById("seriesFoot").textContent,
      foot: document.querySelectorAll("#seriesFoot .sd-apps li").length,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }));
    const order = FOOT_ORDER.split(" ");
    ok(r.en.join(" ") === order.filter(n => !n.startsWith("Kanji")).join(" ") && r.kanji.join(" ") === order.filter(n => n.startsWith("Kanji")).join(" "), `入り口ページ：英語と漢字のアプリが、フッターと同じ順でならぶ（${view.name}）`);
    ok(r.hrefs.length === APPS.length && APPS.every(a => r.hrefs.includes(`${BASE}${a.path}`)), `入り口ページ：すべてのアプリへのリンクがある（${view.name}）`);
    ok(r.legal.includes("日本英語検定協会の登録商標です") && r.legal.includes("日本漢字能力検定協会の登録商標です") && r.foot === APPS.length, `入り口ページ：フッターに両方の協会の商標の文とアプリの一覧がある（${view.name}）`);
    ok(r.overflow <= 0, `入り口ページ：横にはみ出さない（${view.name}・${r.overflow}px）`);
    ok(problems.length === 0, `入り口ページ：エラーや外への通信がない${problems.length ? "\n      " + problems.join("\n      ") : ""}`);
    await ctx.close();
  }
  console.log(`  スマホ・パソコン${failures > f0 ? "" : " ✓"}`);
}

// ThinkTrace：問題カード。いちばん良い考え方を選べた問題がカードになり、★・要復習・解き直しができる。
{
  console.log("ThinkTraceの問題カード");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem("qcInit")) { sessionStorage.setItem("qcInit", "1"); localStorage.setItem("thinkTraceSharedGrade", JSON.stringify({ grade: "5" })); } } catch (e) {} });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const go = async () => { await page.goto(`${ORIGIN}${BASE}`); await page.waitForTimeout(250); await page.evaluate(() => { Rand.shuffle = a => a.slice(); }); }; // いちばん良い考え方を1番目にする
  await go();
  ok(await page.textContent("#cardNum") === "0", "ThinkTrace：はじめはカードが0枚");
  await page.click("#startBtn"); await page.waitForTimeout(150);
  const first = await page.textContent("#qId");
  await page.click('#methodChoices [data-pos="0"]'); await page.waitForTimeout(150);
  const rec1 = await page.evaluate(id => Store.read("thinkTraceV4").qs[id], first);
  ok(await page.textContent("#cardNum") === "1" && Array.isArray(rec1.okDays) && rec1.okDays.length === 1 && rec1.okDays[0] === await page.evaluate(() => Study.today()),
    "ThinkTrace：いちばん良い考え方を選ぶとカードが1枚ふえ、選べた日が okDays に残る");
  await page.click("#nextBtn"); await page.waitForTimeout(150);
  const second = await page.textContent("#qId");
  await page.click('#methodChoices [data-pos="1"]'); await page.waitForTimeout(150);
  ok(await page.textContent("#cardNum") === "1", "ThinkTrace：まちがえた問題はカードにならない");
  await page.click("#cardBtn"); await page.waitForTimeout(150);
  ok(await page.locator("#qcDlg").evaluate(d => d.open), "ThinkTrace：🏆 のボタンで問題カードの一覧が開く");
  ok(await page.getAttribute('#qcFilters [data-qc-filter="5"]', "aria-pressed") === "true", "ThinkTrace：カードの一覧は、いまの級ではじまる");
  ok(await page.locator(`#qcList [data-qc-card="${first}"]`).count() === 1 && await page.locator(`#qcList [data-qc-card="${second}"] .qc-miss`).count() === 1,
    "ThinkTrace：選べた問題はカード、まちがえた問題は要復習として一覧に出る");
  ok(await page.locator("#qcList .qc-item:disabled").count() > 0, "ThinkTrace：まだ解いていない問題のカードは開けない");
  await page.click(`#qcList [data-qc-card="${first}"]`); await page.waitForTimeout(150);
  const cardText = await page.textContent("#qcCardMain");
  ok(await page.locator("#qcCardStars .qc-stars").getAttribute("aria-label") === "★1" && cardText.includes("いちばん良い考え方") && await page.locator("#qcCardMain .option.correct").count() === 1,
    "ThinkTrace：カードに★1・答え・いちばん良い考え方・解説が出る");
  ok((await page.textContent("#qcCardHint")).includes("明日以降"), "ThinkTrace：同じ日にもう一度選んでも★はふえないと分かる");
  await page.keyboard.press("Escape"); await page.waitForTimeout(100);
  await page.click('#qcFilters [data-qc-filter="missed"]'); await page.waitForTimeout(100);
  ok(await page.locator("#qcList .qc-item").count() === 1, "ThinkTrace：要復習でしぼりこむと、まちがえた問題だけが出る");
  await page.click(`#qcList [data-qc-card="${second}"]`); await page.waitForTimeout(150);
  ok(await page.locator("#qcCardMain .option.correct").count() === 0 && await page.locator("#qcCardMain .qc-best").count() === 0,
    "ThinkTrace：カードを持っていない要復習の問題は、答えと解説を見せない");
  await page.click("#qcRetry"); await page.waitForTimeout(250);
  ok(await page.textContent("#qId") === second && await page.textContent("#qCounter") === "第1問 / 1問" && await page.evaluate(() => !document.querySelector("dialog[open]")),
    "ThinkTrace：「この問題をもう一度解く」で、その1問だけを解き直せる");
  await page.click('#methodChoices [data-pos="0"]'); await page.waitForTimeout(150);
  ok(await page.textContent("#cardNum") === "2", "ThinkTrace：解き直して選べると、要復習の問題もカードになる");
  // 2日目にもう一度選ぶと★2。古い形の記録（okDays なし）は、最後が正解なら★1として引きつぐ。
  await page.evaluate(id => { const s = Store.read("thinkTraceV4"); s.qs[id].okDays = ["2026-01-01"]; s.qs.Q001 = { n: 1, ok: true, day: "2026-01-02" }; Store.write("thinkTraceV4", s); }, first);
  await go();
  ok(await page.textContent("#cardNum") === "3", "ThinkTrace：okDays のない古い記録も、最後が正解ならカードとして数える");
  await page.click("#cardBtn"); await page.waitForTimeout(100);
  await page.click(`#qcList [data-qc-card="${first}"]`); await page.waitForTimeout(100);
  await page.click("#qcRetry"); await page.waitForTimeout(250);
  await page.click('#methodChoices [data-pos="0"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(id => Store.read("thinkTraceV4").qs[id].okDays.length, first) === 2, "ThinkTrace：別の日にもう一度選ぶと★がふえる");
  // 別の級のカードを解き直しても、共通の級は書きかえない。
  await page.click("#cardBtn"); await page.waitForTimeout(100);
  await page.click('#qcFilters [data-qc-filter="3"]'); await page.waitForTimeout(100);
  await page.click('#qcList [data-qc-card="Q001"]'); await page.waitForTimeout(100);
  ok(await page.locator("#qcCardStars .qc-stars").getAttribute("aria-label") === "★1", "ThinkTrace：古い記録のカードは★1");
  await page.click("#qcRetry"); await page.waitForTimeout(250);
  ok(await page.textContent("#qId") === "Q001" && await page.getAttribute('#grades [data-grade="3"]', "aria-pressed") === "true", "ThinkTrace：別の級のカードからその級の問題を解き直せる");
  ok(await page.evaluate(() => Store.grade().grade) === "5" && await page.evaluate(() => Store.readText("thinkTraceGrade")) !== "3", "ThinkTrace：カードから別の級の問題を開いただけでは、選んだ級を保存しない");
  await page.click('#methodChoices [data-pos="0"]'); await page.waitForTimeout(150);
  const q001 = await page.evaluate(() => Store.read("thinkTraceV4").qs.Q001);
  ok(q001.n === 2 && q001.okDays.length === 2 && q001.okDays[0] === "2026-01-02", "ThinkTrace：古い記録の回答数を残したまま okDays を足す");
  await page.click("#nextBtn"); await page.waitForTimeout(150);
  ok((await page.textContent("#sumCard")).includes("この問題をもう一度"), "ThinkTrace：カードの問題の結果画面から、同じ問題をもう一度解ける");
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "ThinkTrace：問題カードを足しても横にはみ出さない");
  ok(await page.evaluate(() => Store.checkBackup({ format: "studydesk-backup", version: 1, data: { thinkTraceV4: localStorage.getItem("thinkTraceV4") } }).ok), "ThinkTrace：okDays を含む記録もバックアップの形チェックを通る");
  ok(errors.length === 0, `ThinkTrace 問題カード：エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  問題カード・★・要復習・解き直し${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}

// GroupBundle：選んだモードを保存し、別タブと同期する。記録・バックアップの形も確認する。
{
  console.log("GroupBundleの選択モード保存・タブ同期");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const go = async () => { await page.goto(`${ORIGIN}${BASE}bundle/`); await page.waitForTimeout(250); };
  const pressed = mode => page.locator(`#modeOpts [data-mode="${mode}"]`).getAttribute("aria-pressed");
  await go();
  ok(await page.evaluate(() => !Object.prototype.hasOwnProperty.call(Store.read("groupBundleV1", {}), "mode")), "GroupBundle：ページを開いただけでは初期記録にmodeを書かない");
  ok(await page.evaluate(() => Store.checkBackup({ format: "studydesk-backup", version: 1, data: { groupBundleV1: JSON.stringify({ mode: "challenge", played: {}, cleared: {}, perfect: {}, daily: {} }) } }).ok), "GroupBundle：modeを含むgroupBundleV1もバックアップの形チェックを通る");
  await page.click('#modeOpts [data-mode="mix"]');
  await page.reload(); await page.waitForTimeout(250);
  ok(await pressed("mix") === "true", "GroupBundle：全級ミックスを選んで開き直すと選択状態が戻る");
  await page.click('#modeOpts [data-mode="challenge"]');
  await page.reload(); await page.waitForTimeout(250);
  ok(await pressed("challenge") === "true", "GroupBundle：チャレンジを選んで開き直すと選択状態が戻る");
  await page.click("#newBtn"); await page.waitForTimeout(180);
  for (let k = 0; k < 3; k++) {
    const pick = await page.evaluate(k => {
      const by = g => game.tiles.map((t, i) => t.g === g ? i : -1).filter(i => i >= 0);
      return [by(0)[0], by(1)[0], by(2)[0], by(3)[k]];
    }, k);
    for (const i of pick) await page.click(`#grid [data-tile="${i}"]`);
    await page.click("#submitBtn"); await page.waitForTimeout(150);
    if (k < 2) await page.click("#deselectBtn");
  }
  await page.waitForTimeout(600);
  const afterFinish = await page.evaluate(() => {
    const v = Store.read("groupBundleV1", {});
    return { mode: v.mode, played: v.played && v.played["challenge-5"], gameMode: game.mode, over: game.over };
  });
  ok(afterFinish.mode === "challenge" && afterFinish.played === 1 && afterFinish.gameMode === "challenge" && afterFinish.over, "GroupBundle：パズル終了後もchallengeとplayedの記録が両方残る");
  await page.evaluate(() => Store.write("groupBundleV1", { ...Store.read("groupBundleV1", {}), mode: "xyz" }));
  await page.reload(); await page.waitForTimeout(250);
  ok(await pressed("standard") === "true", "GroupBundle：知らないmode値でもエラーにならず選んだ級中心ではじまる");
  // 2つのタブで、片方のモード変更がもう片方の級選択画面に反映される。
  await page.evaluate(() => localStorage.removeItem("groupBundleV1"));
  await go();
  const other = await ctx.newPage(); other.setDefaultTimeout(8000);
  const tabErrors = []; other.on("pageerror", e => tabErrors.push(e.message));
  await other.goto(`${ORIGIN}${BASE}bundle/`); await other.waitForTimeout(250);
  await page.click('#modeOpts [data-mode="mix"]'); await other.waitForTimeout(250);
  const sync = await other.evaluate(() => ({
    pressed: document.querySelector('#modeOpts [data-mode="mix"]')?.getAttribute("aria-pressed"),
    note: document.querySelector("#gradeNote")?.textContent || ""
  }));
  ok(sync.pressed === "true" && sync.note.includes("5級・4級・3級"), "GroupBundle：別タブでモードを変えると級選択画面のボタンと説明文が更新される");
  // パズル中のgame.modeは、別タブからの変更で書きかえない。
  await other.click("#dailyBtn"); await other.waitForTimeout(150);
  await page.click('#modeOpts [data-mode="challenge"]'); await other.waitForTimeout(180);
  ok(await other.evaluate(() => game.mode) === "mix", "GroupBundle：パズル中は別タブの変更でgame.modeを変えない");
  // 保存できないブラウザのように、選んだモードが記録に残っていないときは、いま選んでいるモードのままにする。
  await page.evaluate(() => { Store.write = () => false; });
  await page.click('#modeOpts [data-mode="mix"]');
  await other.evaluate(() => Store.write("groupBundleV1", { played: { "5": 3 }, cleared: {}, perfect: {}, daily: {} })); await page.waitForTimeout(250);
  ok(await pressed("mix") === "true", "GroupBundle：記録にモードがないときに読み直しても、選んでいるモードを「選んだ級中心」にもどさない");
  ok(errors.length === 0 && tabErrors.length === 0, `GroupBundle：エラーが出ない${errors.length + tabErrors.length ? "\\n      " + errors.concat(tabErrors).join("\\n      ") : ""}`);
  console.log(`  モード保存・バックアップ・別タブ同期${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}

// 選んだ級は全アプリ共通：ThreeStep で4級を選ぶ → ほかのアプリも4級ではじまる
{
  console.log("選んだ級（全アプリ共通）");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const go = async p => { await page.goto(`${ORIGIN}${BASE}${p}`); await page.waitForTimeout(300); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); };
  const pressed = sel => page.evaluate(sel => { const b = document.querySelector(sel); return b ? b.getAttribute("aria-pressed") : null; }, sel);
  await go("reading/"); if (await page.isVisible("#introOk")) await page.click("#introOk");
  await page.click('#grades [data-grade="4"]'); await page.waitForTimeout(150);
  ok(((await page.textContent("#sdToast")) || "").includes("ほかのアプリも4級"), "ThreeStep で4級を選ぶと「ほかのアプリも4級ではじまります」");
  await go(""); ok(await pressed('#grades [data-grade="4"]') === "true", "ThinkTrace も4級ではじまる");
  await go("sphere/"); ok(await pressed('[data-grade="4"]') === "true", "WordSphere も4級ではじまる");
  await go("sphere/"); await page.click('[data-grade="3"]'); await page.waitForTimeout(100);
  await go("bundle/"); ok(await pressed('#gradeOpts [data-grade="3"]') === "true", "GroupBundle も3級ではじまる");
  await go("nexus/"); ok(await page.locator("[data-level]").count() === 0, "WordNexus は共通の級に影響されない");
  await go("reading/"); ok(await page.evaluate(() => document.querySelector('#grades [data-grade="3"]').getAttribute("aria-pressed")) === "true", "ThreeStep も3級になる");
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  ThreeStep → ThinkTrace・WordSphere${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
// WordNexus：保存データがない場合と、level / gradeAt を含む旧データの起動確認。
{
  console.log("WordNexus の初回起動・旧保存データ");
  const f0 = failures;
  for (const legacy of [null, { level: "4", gradeAt: 123, mode: "standard", time: 60, dict: "strict", best: {} }, { mode: "standard", time: 60, dict: "strict", best: { "standard-all": 40, "standard-4": 55 } }]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(QUIET);
    if (legacy) await ctx.addInitScript(value => localStorage.setItem("wordNexusV1", JSON.stringify(value)), legacy);
    const page = await ctx.newPage(); page.setDefaultTimeout(5000);
    const errors = []; page.on("pageerror", e => errors.push(e.message));
    await page.goto(`${ORIGIN}${BASE}nexus/`); await page.waitForTimeout(300);
    ok(await page.locator("#setup").isVisible(), legacy ? "WordNexus：旧保存データでも起動する" : "WordNexus：保存データなしで起動する");
    ok(await page.locator("[data-level]").count() === 0, "WordNexus：初回・旧保存データでも級ボタンがない");
    if (legacy && legacy.best && legacy.best["standard-4"]) ok((await page.locator("#bestText").textContent()).includes("55点"), "WordNexus：旧形式の自己ベストの最高点55点を引き継ぐ");
    if (legacy && legacy.best && legacy.best["standard-4"]) ok(await page.evaluate(() => { const best = Store.read("wordNexusV1", {}).best; return best.standard === 55 && best["standard-all"] === 40 && best["standard-4"] === 55; }), "WordNexus：新しい自己ベストを保存し、旧キーも残す");
    ok(errors.length === 0, `WordNexus：起動時にエラーが出ない${errors.length ? "\\n      " + errors.join("\\n      ") : ""}`);
    await ctx.close();
  }
  console.log(`  初回起動・旧保存データ${failures > f0 ? "" : " ✓"}`);
}
// ダイアログ（shared/ui.js）：外側・Esc・閉じるボタンで閉じ、開く前のボタンにもどる
{
  console.log("ダイアログ（ヘルプ・カード）");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const go = async p => { await page.goto(`${ORIGIN}${BASE}${p}`); await page.waitForTimeout(300); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); };
  const isOpen = id => page.evaluate(id => document.getElementById(id).open, id);
  const focused = () => page.evaluate(() => document.activeElement && document.activeElement.id);
  for (const [name, p, btn, dlg] of [["ThinkTrace", "", "helpBtn", "helpDlg"], ["ThreeStep（使い方）", "reading/", "helpBtn", "helpDlg"], ["WordSphere", "sphere/", "helpBtn", "helpDlg"], ["WordNexus", "nexus/", "helpBtn", "helpDlg"], ["GroupBundle", "bundle/", "helpBtn", "helpDlg"], ["SquareKnot", "knot/", "helpBtn", "helpDlg"], ["ClueBridge", "bridge/", "helpBtn", "helpDlg"], ["LetterTrail", "trail/", "helpBtn", "helpDlg"], ["GrammarScout", "scout/", "helpBtn", "helpDlg"], ["KanjiMend", "kanji/mend/", "helpBtn", "helpDlg"], ["ThreeStep", "reading/", "colBtn", "colDlg"]]) {
    await go(p); if (await page.isVisible("#introOk")) await page.click("#introOk");
    await page.focus(`#${btn}`); await page.keyboard.press("Enter"); await page.waitForTimeout(100);
    ok(await isOpen(dlg), `${name}：ボタンでダイアログが開く`);
    await page.keyboard.press("Escape"); await page.waitForTimeout(100);
    ok(!(await isOpen(dlg)) && (await focused()) === btn, `${name}：Esc で閉じ、開いたボタンにもどる（いま: ${await focused()}）`);
    await page.click(`#${btn}`); await page.waitForTimeout(100);
    await page.mouse.click(5, 5); await page.waitForTimeout(100);
    ok(!(await isOpen(dlg)), `${name}：外側（暗いところ）を押すと閉じる`);
    await page.click(`#${btn}`); await page.waitForTimeout(100);
    const closeBtn = page.locator(`#${dlg} [data-close]`).first();
    if (await closeBtn.count()) { await closeBtn.click(); await page.waitForTimeout(100); ok(!(await isOpen(dlg)), `${name}：閉じるボタンで閉じる`); }
  }
  await go("reading/"); if (await page.isVisible("#introOk")) await page.click("#introOk");
  await page.click("#introShow"); await page.waitForTimeout(100);
  ok(await isOpen("helpDlg"), "ThreeStep：英文の下の「使い方を見る」でも、使い方のダイアログが開く");
  await page.keyboard.press("Escape"); await page.waitForTimeout(100);
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  WordSphere・WordNexus・GroupBundle のヘルプ、ThreeStep のカード${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
// 単語カード（shared/word-cards.js）：★は正解した日の数（最大3）、まちがえると要復習。6つの単語アプリで共通
{
  console.log("単語カード（WordSphere・WordNexus・GroupBundle・SquareKnot・ClueBridge・LetterTrail）");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const go = async p => { await page.goto(`${ORIGIN}${BASE}${p}`); await page.waitForTimeout(300); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); };
  await go("sphere/");
  // ★と要復習の決まり（保存先と日付をさしかえて確かめる）
  const rules = await page.evaluate(() => {
    let saved = null, day = "2026-01-01";
    const W = WordCards.create({ store: { read: () => saved && JSON.parse(saved), write: (k, v) => { saved = JSON.stringify(v); return true; } }, today: () => day });
    const st = w => W.stars(W.read().words[w]);
    const out = {};
    W.record({ word: "apple", result: "ok" }); out.first = st("apple");
    W.record({ word: "apple", result: "ok" }); out.sameDay = st("apple");
    day = "2026-01-02"; W.record({ word: "apple", result: "ok" }); out.nextDay = st("apple");
    day = "2026-01-03"; W.record({ word: "apple", result: "ok" }); day = "2026-01-04"; W.record({ word: "apple", result: "ok" }); out.max = st("apple");
    W.record({ word: "book", result: "miss" }); out.review = W.read().words.book.review === true && st("book") === 0;
    W.record({ word: "book", result: "ok" }); out.reviewOff = W.read().words.book.review === false && st("book") === 1;
    W.record({ word: "cat", result: "seen" }); out.seen = !!W.read().words.cat && st("cat") === 0;
    saved = JSON.stringify({ words: "broken" }); out.broken = Object.keys(W.read().words).length === 0;
    saved = JSON.stringify({ words: { dog: { okDays: ["2026-01-01", "x"], ok: "2", apps: ["wordsphere", "other"] } } });
    const d = W.read().words.dog; out.clean = d.okDays.length === 1 && d.ok === 2 && d.apps.join() === "wordsphere";
    return out;
  });
  ok(rules.first === 1 && rules.sameDay === 1 && rules.nextDay === 2 && rules.max === 3, `単語カード：はじめての正解で★1、同じ日は増えず、別の日に増える（最大3）（${JSON.stringify(rules)}）`);
  ok(rules.review && rules.reviewOff, "単語カード：まちがえると要復習、次に正解すると要復習が外れて★1");
  ok(rules.seen, "単語カード：見ただけの単語は★0で残る");
  ok(rules.broken && rules.clean, "単語カード：こわれた記録・知らない値があっても読める");
  // WordSphere：1問まちがえ、1問正解 → カード1枚・要復習1語
  await page.click("#dailyBtn"); await page.waitForTimeout(200);
  const w1 = await page.evaluate(() => cur().word);
  await page.evaluate(() => { document.getElementById("answer").value = "zzzz"; }); await page.click("#answerBtn"); await page.waitForTimeout(150);
  const w2 = await page.evaluate(() => cur().word);
  await page.evaluate(w => { document.getElementById("answer").value = w; }, w2); await page.click("#answerBtn"); await page.waitForTimeout(150);
  const saved = await page.evaluate(() => Store.read("wordCardsV1", {}).words || {});
  ok(saved[w1] && saved[w1].review && saved[w2] && saved[w2].okDays.length === 1, `WordSphere：まちがえた単語は要復習、正解した単語は★1（${w1}・${w2}）`);
  ok((await page.textContent("#cardsBtn [data-cards]")).trim() === "1", "WordSphere：ヘッダーの 📖 にカードの枚数が出る");
  // 3問目は「あとで」、そこで終える → 「あとで」の単語は要復習、まだ出題されていない単語は記録しない
  const w3 = await page.evaluate(() => cur().word);
  await page.click("#passBtn"); await page.waitForTimeout(150);
  const notYet = await page.evaluate(() => game.deck.filter(d => d.status === "new").map(d => d.word));
  await page.evaluate(() => endGame("quit")); await page.waitForTimeout(200);
  const after = await page.evaluate(() => Store.read("wordCardsV1", {}).words || {});
  ok(after[w3] && after[w3].review === true, `WordSphere：「あとで」のまま終えた単語は要復習（${w3}）`);
  ok(notYet.length > 0 && notYet.every(w => !after[w]), `WordSphere：まだ出題されていない単語は単語カードに記録しない（${notYet.length}語）`);
  // ほかのアプリでも同じカード
  await go("bundle/");
  ok((await page.textContent("#cardsBtn [data-cards]")).trim() === "1", "GroupBundle：WordSphere で手に入れたカードが数に入っている");
  await page.click("#cardsBtn"); await page.waitForTimeout(150);
  ok(await page.locator("#wcDlg").isVisible() && await page.locator(`#wcDlg .wc-item[data-wc-say="${w2}"]`).count() === 1, "GroupBundle：📖 で単語カードが開き、正解した単語が出る");
  ok(await page.locator(`#wcDlg .wc-item[data-wc-say="${w2}"]`).count() === 1 &&
    await page.locator(`#wcDlg .wc-item[data-wc-say="${w1}"]`).count() === 0,
    "単語カード：「すべて」には★1以上だけを表示する");
  await page.evaluate(w => {
    WordCards.record({ word: w, result: "miss", app: "wordsphere" });
    WordCards.record({ word: w, result: "miss", app: "wordsphere" });
  }, w2);
  await page.evaluate(() => {
    WordCards.record({ word: "sea", result: "miss", app: "wordsphere" });
    WordCards.record({ word: "sea", result: "miss", app: "wordsphere" });
    WordCards.record({ word: "sea", result: "miss", app: "wordsphere" });
  }, w2);
  await page.click('#wcDlg [data-wc-tab="review"]');
  ok(await page.locator("#wcDlg .wc-item").count() === 4 &&
    await page.locator(`#wcDlg .wc-item[data-wc-say="${w2}"]`).count() === 1 &&
    await page.locator(`#wcDlg .wc-item[data-wc-say="${w1}"]`).count() === 1 &&
    await page.locator(`#wcDlg .wc-item[data-wc-say="${w3}"]`).count() === 1 &&
    await page.locator('#wcDlg .wc-item[data-wc-say="sea"]').count() === 1 &&
    (await page.locator('#wcDlg [data-wc-tab="review"]').textContent()).includes("（4）"),
    "単語カード：「要復習」には★0も含め、一覧の数にも加える");
  const reviewData = await page.evaluate(() => ({
    words: WordCards.reviewWords().map(x => x.word),
    gradeLimit: WordCards.reviewWords({ grade: "4", limit: 1 }).length
  }));
  const reviewOrder = reviewData.words;
  ok(reviewOrder.length === 4 && reviewData.gradeLimit === 1 && reviewOrder[0] === "sea" && reviewOrder[1] === w2,
    "単語カード：復習用の単語を級・件数でしぼり、まちがいが多い語を先に取得できる");
  await page.click("#wcDlg [data-wc-start]"); await page.waitForTimeout(100);
  ok(await page.locator("#wcReviewAnswer").isVisible() &&
    (await page.textContent("#wcPractice")).includes("復習 1 / 4") &&
    (await page.textContent("#wcPractice")).includes("s _ _（3文字）"),
    "単語カード：意味の下に最初の文字と文字数のヒントを出す");
  const seaMissBefore = await page.evaluate(() => Store.read("wordCardsV1", {}).words.sea.miss);
  await page.fill("#wcReviewAnswer", "ocean");
  await page.click("#wcDlg [data-wc-check]"); await page.waitForTimeout(100);
  ok((await page.textContent("#wcPractice")).includes("その単語も合っているけど、ここでは s で始まる単語だよ") &&
    await page.locator("#wcReviewAnswer").isVisible() &&
    await page.evaluate(before => {
      const e = Store.read("wordCardsV1", {}).words.sea;
      return e.miss === before && e.review === true;
    }, seaMissBefore),
    "単語カード：同じ意味の別の正しい単語は不正解にせず、再入力できる");
  await page.fill("#wcReviewAnswer", "sea");
  await page.keyboard.press("Enter"); await page.waitForTimeout(100);
  ok((await page.textContent("#wcPractice")).includes("正解！") &&
    await page.evaluate(() => Store.read("wordCardsV1", {}).words.sea.review === false) &&
    await page.evaluate(() => document.activeElement && document.activeElement.id) === "wcNext",
    "単語カード：正解後は次の単語ボタンにフォーカスを移す");
  await page.keyboard.press("Enter"); await page.waitForTimeout(100);
  ok((await page.textContent("#wcPractice")).includes("復習 2 / 4") &&
    await page.locator("#wcReviewAnswer").isVisible(),
    "単語カード：次の単語ボタンにフォーカス中、Enter で次へ進める");
  await page.fill("#wcReviewAnswer", "wronganswer");
  await page.keyboard.press("Enter"); await page.waitForTimeout(100);
  ok((await page.textContent("#wcPractice")).includes("正解は") &&
    await page.evaluate(w => Store.read("wordCardsV1", {}).words[w].review === true, reviewOrder[1]) &&
    await page.evaluate(() => document.activeElement && document.activeElement.id) === "wcNext",
    "単語カード：まちがえたときも要復習が続き、次の単語ボタンにフォーカスする");
  await page.click("#wcDlg [data-wc-stop]"); await page.waitForTimeout(100);
  ok(await page.locator("#wcDlg .wc-item").count() === 3, "単語カード：復習をやめても要復習一覧にもどれる");
  await page.evaluate(() => WordCards.record({ word: "teacher", result: "ok", app: "groupbundle" }));
  await page.click('#wcDlg [data-wc-tab="all"]'); await page.waitForTimeout(100);
  ok((await page.locator('#wcDlg .wc-item[data-wc-say="teacher"] p').textContent()).includes("（teach から・-er：人）"),
    "単語カード：from がある単語は、意味のあとにもとの単語を表示する");
  await page.evaluate(() => ["careful", "unlucky", "safety"].forEach(word => WordCards.record({ word, result: "ok", app: "groupbundle" })));
  await page.waitForTimeout(100);
  ok((await page.locator('#wcDlg .wc-item[data-wc-say="careful"] p').textContent()).includes("-ful：〜に満ちた") &&
    (await page.locator('#wcDlg .wc-item[data-wc-say="unlucky"] p').textContent()).includes("un-：反対の意味"),
    "単語カード：careful は -ful、unlucky は un- の法則の意味を表示する");
  ok((await page.locator('#wcDlg .wc-item[data-wc-say="safety"] p').textContent()).includes("（safe から）") &&
    !(await page.locator('#wcDlg .wc-item[data-wc-say="safety"] p').textContent()).includes("-y："),
    "単語カード：safety は -y の法則を表示しない");
  await page.click('#wcDlg [data-wc-tab="review"]'); await page.waitForTimeout(100);
  const extraReview = await page.evaluate(exclude => WORDS.map(x => x.word).filter(w => !exclude.includes(w)).slice(0, 8), [w1, w2, w3, "sea"]);
  await page.evaluate(words => words.forEach(word => WordCards.record({ word, result: "miss", app: "wordsphere" })), extraReview);
  await page.waitForTimeout(100);
  ok(extraReview.length === 8 && (await page.locator("#wcDlg [data-wc-start]").textContent()).includes("（10語）"),
    "単語カード：要復習が10語をこえると、開始ボタンには復習する10語と表示する");
  await page.click("#wcDlg [data-wc-start]"); await page.waitForTimeout(100);
  ok((await page.textContent("#wcPractice")).includes("復習 1 / 10"),
    "単語カード：1回の復習は最大10語にする");
  await page.click("#wcDlg [data-wc-stop]"); await page.waitForTimeout(100);
  await page.evaluate(() => {
    for (let i = 0; i < 6; i++) WordCards.record({ word: "am", result: "miss", app: "wordsphere" });
  });
  await page.click("#wcDlg [data-wc-start]"); await page.waitForTimeout(100);
  ok((await page.textContent("#wcPractice")).includes("例文：I ___ Ken."),
    "単語カード：意味に例文がある単語は、___をそのまま残してヒントに出す");
  await page.click("#wcDlg [data-wc-stop]"); await page.waitForTimeout(100);
  await page.keyboard.press("Escape"); await page.waitForTimeout(100);
  ok(!(await page.locator("#wcDlg").isVisible()) && await page.evaluate(() => document.activeElement && document.activeElement.id) === "cardsBtn", "単語カード：Esc で閉じ、📖 ボタンにもどる");
  // GroupBundle：なかまを1つ見つけると4枚ふえる
  await page.click("#newBtn"); await page.waitForTimeout(200);
  const idx = await page.evaluate(() => game.tiles.map((t, i) => (t.g === 0 ? i : -1)).filter(i => i >= 0));
  for (const i of idx) await page.click(`#grid [data-tile="${i}"]`);
  await page.click("#submitBtn"); await page.waitForTimeout(200);
  const n = +(await page.textContent("#cardsBtn [data-cards]"));
  ok(n >= 4, `GroupBundle：見つけたなかまの単語がカードになる（いま ${n}枚）`);
  // WordNexus・SquareKnot：6つの単語アプリで同じカードを使う
  await go("nexus/");
  ok(+(await page.textContent("#cardsBtn [data-cards]")) === n, "WordNexus：ほかのアプリで手に入れたカードの数が出る");
  await go("knot/");
  ok(+(await page.textContent("#cardsBtn [data-cards]")) === n, "SquareKnot：ほかのアプリで手に入れたカードの数が出る");
  await go("bridge/");
  ok(+(await page.textContent("#cardsBtn [data-cards]")) === n, "ClueBridge：ほかのアプリで手に入れたカードの数が出る");
  await go("trail/");
  ok(+(await page.textContent("#cardsBtn [data-cards]")) === n, "LetterTrail：ほかのアプリで手に入れたカードの数が出る");
  await go("knot/");
  await page.click("#cardsBtn"); await page.waitForTimeout(150);
  ok(await page.locator("#wcDlg").isVisible() && await page.locator(`#wcDlg .wc-item[data-wc-say="${w2}"]`).count() === 1, "SquareKnot：📖 で共通の単語カードを開ける");
  ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "単語カードのボタンを足しても横にはみ出さない");
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  ★・要復習・復習クイズ・6つの単語アプリで共通${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
// 同じアプリを2つのタブで開いても、片方の進み具合を消さない（shared/store.js の Store.watch）
{
  console.log("2つのタブで同時に使う");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const errors = [];
  const tab = async p => { const pg = await ctx.newPage(); pg.setDefaultTimeout(5000); pg.on("pageerror", e => errors.push(e.message)); await pg.goto(`${ORIGIN}${BASE}${p}`); await pg.waitForTimeout(300); await pg.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); return pg; };
  // ThreeStep：タブ A で1問、タブ B で別の1問に正解 → 両方とも正解済みに残る
  const a = await tab("reading/"), b = await tab("reading/");
  for (const pg of [a, b]) if (await pg.isVisible("#introOk")) await pg.click("#introOk");
  // B は、A とちがう問題へ（おすすめ3問は乱数で選ぶので、B の2問目が A の1問目と同じになることがある）
  const aId = await a.evaluate(() => cur().id);
  await b.evaluate(aId => { idx = list.findIndex(q => q.id !== aId); renderQuestion(); }, aId);
  const answer = async pg => { const q = await pg.evaluate(() => ({ id: cur().id, i: cur().answerIndex })); await pg.click(`[data-choice="${q.i}"]`); await pg.waitForTimeout(250); return q.id; };
  const idA = await answer(a), idB = await answer(b);
  const solved = await a.evaluate(() => Store.read("threeStepV1", {}).solved || []);
  ok(idA !== idB && solved.includes(idA) && solved.includes(idB), `ThreeStep：2つのタブで正解した問題が両方残る（${idA}・${idB} → ${solved.join(",")}）`);
  await a.close(); await b.close();
  // WordSphere：別のタブで出した自己ベストを、古いタブの保存で消さない
  const s1 = await tab("sphere/"), s2 = await tab("sphere/");
  await s1.evaluate(() => { pref.best["5"] = 20; savePref(); });
  await s2.waitForTimeout(150);
  await s2.click('[data-time="0"]').catch(() => {}); // 設定を変えて保存する
  await s2.evaluate(() => savePref());
  ok(await s2.evaluate(() => Store.read("wordSphereV1", {}).best["5"]) === 20, "WordSphere：古いタブで保存しても、ほかのタブの自己ベストが残る");
  await s1.close(); await s2.close();
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  ThreeStep の正解・WordSphere の自己ベスト${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
// オフライン（PWA）：一度開けば、つながっていなくても全部のアプリを開ける。ホーム画面に追加するための情報がある
{
  console.log("オフライン・ホーム画面に追加（PWA）");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  for (const app of APPS) {
    await page.goto(`${ORIGIN}${BASE}${app.path}`);
    const m = await page.evaluate(async () => {
      const link = document.querySelector('link[rel="manifest"]'); if (!link) return null;
      const res = await fetch(link.href); const j = await res.json();
      const icons = await Promise.all((j.icons || []).map(async i => (await fetch(new URL(i.src, link.href))).ok));
      const apple = document.querySelector('link[rel="apple-touch-icon"]');
      return { name: j.short_name, start: new URL(j.start_url, link.href).href, scope: new URL(j.scope, link.href).pathname, display: j.display, icons, apple: apple ? (await fetch(apple.href)).ok : false };
    });
    ok(m && m.name === app.name && m.display === "standalone" && m.start === `${ORIGIN}${BASE}${app.path}` && m.scope === BASE,
      `${app.name}：ホーム画面に追加するための情報（名前・最初のページ・範囲）（いま: ${JSON.stringify(m && { name: m.name, start: m.start, scope: m.scope })}）`);
    ok(m && m.icons.length >= 2 && m.icons.every(Boolean) && m.apple, `${app.name}：アイコンが読み込める`);
  }
  await page.goto(`${ORIGIN}${BASE}`);
  const ready = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(() => r(false), 5000))]));
  ok(ready, "サービスワーカーが動いている");
  await page.waitForTimeout(800); // はじめに保存する分を待つ
  await ctx.setOffline(true);
  for (const app of APPS) {
    let loaded = true;
    try { await page.goto(`${ORIGIN}${BASE}${app.path}`, { waitUntil: "load" }); await page.waitForTimeout(300); } catch (e) { loaded = false; }
    const name = loaded ? await page.evaluate(() => { const b = document.querySelector("#seriesBrand b"); return b && b.textContent; }) : null;
    const foot = loaded ? await page.evaluate(() => !!document.querySelector("#seriesFoot .sd-apps")) : false;
    ok(name === app.name && foot, `${app.name}：つながっていなくても開ける（ヘッダー・フッターも出る）`);
  }
  await ctx.setOffline(false);
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  ${APPS.length}つのアプリ${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
// 読み上げ（Android の Chrome のような端末）：止めた直後でも読み上げが消えない。言語は選んだ声の lang のまま（en_US）
{
  console.log("読み上げ（Android の Chrome のような端末）");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(ANDROID_SPEECH);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(`${ORIGIN}${BASE}reading/`); await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  if (await page.isVisible("#introOk")) await page.click("#introOk");
  const sents = await page.evaluate(() => cur().sentences);
  await page.click("#playBtn"); await page.waitForTimeout(100);
  const first = await page.evaluate(() => window.__spoken.slice());
  ok(first.length >= 1 && first[0] === `${sents[0]}|en_US`, `ThreeStep：「まとめて聞く」で読み始める（言語は選んだ声の lang のまま）（いま: ${first.join(" / ") || "なし"}）`);
  // 読んでいる途中で1文をタップ → いったん止めてから、その文を読む
  await page.evaluate(() => { window.__spoken.length = 0; });
  await page.locator(".sent").nth(1).click(); await page.waitForTimeout(400);
  const second = await page.evaluate(() => window.__spoken.slice());
  ok(second.some(t => t.startsWith(sents[1] + "|")), `ThreeStep：読んでいる途中で1文をタップすると、その文を読む（止めた直後でも消えない）（いま: ${second.join(" / ") || "なし"}）`);
  // 読み終わってから、もう一度「まとめて聞く」
  await page.waitForTimeout(600); await page.evaluate(() => { window.__spoken.length = 0; });
  await page.click("#playBtn"); await page.waitForTimeout(100);
  ok((await page.evaluate(() => window.__spoken.length)) >= 1, "ThreeStep：読み終わったあと、もう一度「まとめて聞く」で読む");

  // 停止直後に複数の文を予約したとき、予約した順に読む
  await page.evaluate(() => { window.__spoken.length = 0; Speech.cancel(); Speech.speak("予約1"); Speech.speak("予約2"); });
  await page.waitForTimeout(180);
  const ordered = await page.evaluate(() => window.__spoken.slice());
  ok(ordered.join(",") === "予約1|en_US,予約2|en_US", `ThreeStep：待機中の読み上げは予約順に読む（いま: ${ordered.join(" / ") || "なし"}）`);

  // 待機中にもう一度止めたら、古い予約は読まず、最後の予約だけ読む
  await page.evaluate(() => { window.__spoken.length = 0; Speech.cancel(); Speech.speak("破棄する"); Speech.cancel(); Speech.speak("最後に読む"); });
  await page.waitForTimeout(180);
  const latest = await page.evaluate(() => window.__spoken.slice());
  ok(latest.join(",") === "最後に読む|en_US", `ThreeStep：再停止したら古い予約を取り消す（いま: ${latest.join(" / ") || "なし"}）`);
  ok(!(await page.evaluate(() => window.__resumed)), "読む前に resume() を呼ばない（Android の Chrome で音が出なくなったため）");
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  ThreeStep${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
// 共通の結果コピー：9アプリの名前・直接リンク、コピー方法、お知らせ文を確認する。
{
  console.log("共通の結果コピー");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const apps = [
    ["thinktrace", "", "https://yatti3g-byte.github.io/ThinkTrace/"],
    ["threestep", "reading/", "https://yatti3g-byte.github.io/ThinkTrace/reading/"],
    ["wordsphere", "sphere/", "https://yatti3g-byte.github.io/ThinkTrace/sphere/"],
    ["wordnexus", "nexus/", "https://yatti3g-byte.github.io/ThinkTrace/nexus/"],
    ["groupbundle", "bundle/", "https://yatti3g-byte.github.io/ThinkTrace/bundle/"],
    ["squareknot", "knot/", "https://yatti3g-byte.github.io/ThinkTrace/knot/"],
    ["cluebridge", "bridge/", "https://yatti3g-byte.github.io/ThinkTrace/bridge/"],
    ["lettertrail", "trail/", "https://yatti3g-byte.github.io/ThinkTrace/trail/"],
    ["grammarscout", "scout/", "https://yatti3g-byte.github.io/ThinkTrace/scout/"],
    ["kanjimend", "kanji/mend/", "https://yatti3g-byte.github.io/ThinkTrace/kanji/mend/"],
  ];
  for (const [app, pathName, url] of apps) {
    await page.goto(`${ORIGIN}${BASE}${pathName}`); await page.waitForTimeout(180);
    const text = await page.evaluate(app => StudyDeskResultShare.makeText({ app, result: "テスト結果" }), app);
    ok(text.includes("テスト結果") && text.includes(url) && text.includes(app === "kanjimend" ? "#StudyDesk #漢字学習" : "#StudyDesk #英語学習"), `${app}：共通コピーに結果・直接リンク・ハッシュタグが入る`);
  }
  const countChecks = await page.evaluate(() => ({
    latinAndJapanese: StudyDeskResultShare.countXLength("abcあ"),
    url: StudyDeskResultShare.countXLength("https://example.com/long/path"),
    emoji: StudyDeskResultShare.countXLength("👨‍👩‍👧‍👦"),
  }));
  ok(countChecks.latinAndJapanese === 5, "X文字数：半角英字は1・日本語は2として数える");
  ok(countChecks.url === 23, "X文字数：URLは長さに関係なく23として数える");
  ok(countChecks.emoji === 2, "X文字数：結合した絵文字も2として数える");
  const longPost = await page.evaluate(() => StudyDeskResultShare.makePost({
    app: "groupbundle", result: "とても長い学習結果です。".repeat(100),
  }));
  ok(longPost.truncated && longPost.weightedLength <= 260, "共通コピー：長い結果は260ウェイト以内に短縮する");
  ok(longPost.text.includes("https://yatti3g-byte.github.io/ThinkTrace/bundle/") &&
    longPost.text.includes("#StudyDesk #英語学習") && longPost.text.includes("あなたも挑戦してみよう！"),
    "共通コピー：短縮後も直接リンク・ハッシュタグ・挑戦の呼びかけを残す");
  await page.evaluate(async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.__resultCopied = text; } } });
    window.__copyResult = await StudyDeskResultShare.copy({ app: "threestep", result: "5級・おすすめ3問\\n3問中2問正解" });
  });
  ok(await page.evaluate(() => !!window.__copyResult.copied && window.__resultCopied === window.__copyResult.text), "共通コピー：Clipboard APIで結果をコピーする");
  ok((await page.locator("#sdToast").textContent()) === "結果をコピーしました", "共通コピー：短い結果でも「結果をコピーしました」とお知らせする");
  await page.evaluate(async () => {
    window.__copyResult = await StudyDeskResultShare.copy({ app: "threestep", result: "とても長い学習結果です。".repeat(100) });
  });
  ok(!!(await page.evaluate(() => window.__copyResult.truncated)) &&
    (await page.locator("#sdToast").textContent()) === "結果をコピーしました",
    "共通コピー：短くした場合も「結果をコピーしました」とお知らせする");
  const fallback = await page.evaluate(async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("not available"); } } });
    document.execCommand = () => true;
    return await StudyDeskResultShare.copy({ app: "thinktrace", result: "テスト結果" });
  });
  ok(fallback.copied && fallback.text.includes("https://yatti3g-byte.github.io/ThinkTrace/"), "共通コピー：Clipboard APIが使えないときは代替コピーを使う");
  ok((await page.locator("#sdToast").textContent()) === "結果をコピーしました", "共通コピー：代替コピーでも「結果をコピーしました」とお知らせする");
  await ctx.close();
}

// その日の最初の学習だけ連続記録のお知らせを出す（2回目は出さない）。
{
  console.log("連続記録の最初のお知らせ");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  await ctx.addInitScript(() => localStorage.clear());
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(`${ORIGIN}${BASE}reading/`); await page.waitForTimeout(300);
  await page.evaluate(() => {
    const first = Study.record("threestep", "toast-first");
    StudyUI.notify(first, UI.toast);
  });
  await page.waitForTimeout(2100);
  const firstToast = await page.locator("#sdToast").textContent();
  ok(firstToast === "🔥 連続1日目！" && await page.locator("#sdToast").isVisible(), `その日の最初の学習で連続記録のお知らせが出る（${firstToast}）`);
  await page.evaluate(() => {
    document.getElementById("sdToast").hidden = true;
    const second = Study.record("threestep", "toast-second");
    StudyUI.notify(second, UI.toast);
  });
  await page.waitForTimeout(2100);
  ok(await page.locator("#sdToast").isHidden(), "同じ日の2回目の学習では連続記録のお知らせを出さない");
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\\n      " + errors.join("\\n      ") : ""}`);
  console.log(`  その日の最初の1回だけ通知${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}

// 記録のバックアップ（🔥のボタンの画面）：書き出したファイルを読み込むと、同じ記録にもどる。読み込む前にももどせる
{
  console.log("記録のバックアップ");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const go = async p => { await page.goto(`${ORIGIN}${BASE}${p}`); await page.waitForTimeout(300); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); };
  const openStreak = async () => { await page.click("#streakBtn"); await page.waitForTimeout(150); };
  // ThreeStep で1問正解してから書き出す
  await go("reading/"); if (await page.isVisible("#introOk")) await page.click("#introOk");
  const q = await page.evaluate(() => ({ id: cur().id, i: cur().answerIndex }));
  await page.click(`[data-choice="${q.i}"]`); await page.waitForTimeout(300);
  await openStreak();
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("[data-sui-export]")]);
  ok(/^studydesk-kiroku-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), `書き出したファイルの名前（${download.suggestedFilename()}）`);
  const file = await download.path();
  const backup = JSON.parse(fs.readFileSync(file, "utf8"));
  ok(backup.format === "studydesk-backup" && JSON.parse(backup.data.threeStepV1).solved.includes(q.id) && !!backup.data.thinkTraceStudyV1, "書き出したファイルに、ThreeStep の正解と連続記録が入っている");
  // 記録を消してから読み込む（機種を変えたときと同じ）
  await page.evaluate(() => localStorage.clear()); await go("sphere/"); await openStreak();
  await page.setInputFiles("[data-sui-file]", file); await page.waitForTimeout(200);
  ok(await page.isVisible("[data-sui-confirm]"), "読み込む前に「置きかえます」と確かめる");
  await Promise.all([page.waitForNavigation(), page.click("[data-sui-go]")]); await page.waitForTimeout(300);
  ok(await page.evaluate(id => (Store.read("threeStepV1", {}).solved || []).includes(id) && Study.state().today.n >= 1, q.id), "読み込むと、ThreeStep の正解と今日の学習がもどる（ほかのアプリの画面からでも）");
  // まちがったファイルは読まない
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await openStreak();
  const badFile = path.join(path.dirname(file), "not-studydesk.json"); fs.writeFileSync(badFile, '{"hello":1}');
  await page.setInputFiles("[data-sui-file]", badFile); await page.waitForTimeout(200);
  ok(((await page.textContent("[data-sui-msg]")) || "").includes("StudyDesk の記録のファイルではありません") && !(await page.isVisible("[data-sui-confirm]")), "StudyDesk の記録でないファイルは読まない");
  // 読み込む前の記録（からっぽ）にもどす
  ok(await page.isVisible("[data-sui-undo]"), "「読み込む前の記録にもどす」が出る");
  await Promise.all([page.waitForNavigation(), page.click("[data-sui-undo]")]); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !(Store.read("threeStepV1", {}).solved || []).length && !Store.canUndoImport()), "読み込む前の記録にもどせる");
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  書き出し・読み込み・もどす${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
// 保存できないときは、「ほかのアプリも」と言わない（共通の級を保存できていないため）
{
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET); await ctx.addInitScript(BLOCK_STORAGE);
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const go = async p => { await page.goto(`${ORIGIN}${BASE}${p}`); await page.waitForTimeout(300); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); };
  const cases = [
    ["ThinkTrace", "", '#grades [data-grade="5"]', "#sdToast"],
    ["ThreeStep", "reading/", '#grades [data-grade="4"]', "#sdToast"],
    ["WordSphere", "sphere/", '[data-grade="3"]', "#sdToast"],  ];
  for (const [name, p, sel, toastSel] of cases) {
    await go(p); if (await page.isVisible("#introOk")) await page.click("#introOk");
    await page.click(sel); await page.waitForTimeout(150);
    const t = ((await page.textContent(toastSel)) || "").trim();
    ok(/級にしました$/.test(t) && !t.includes("ほかのアプリ"), `${name}：保存できないときは「ほかのアプリも」と言わない（いま: ${t}）`);
  }
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  記録を保存できないときの知らせ${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}


// ThreeStep から ThinkTrace へ文法の考え方を引き継ぐ（記録は変更しない）。
{
  console.log("ThreeStep から ThinkTrace への文法リンク");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  await page.goto(`${ORIGIN}${BASE}reading/`); await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  if (await page.isVisible("#introOk")) await page.click("#introOk");
  const miss = await page.evaluate(() => {
    const q = QUESTIONS.find(q => new Set(q.grammar.map(t => THINKTRACE_LINKS[t] && THINKTRACE_LINKS[t][q.grade]).filter(Boolean).map(JSON.stringify)).size >= 2);
    list = [q]; idx = 0; renderQuestion();
    return { id:q.id, grade:q.grade, tags:q.grammar, wrong:q.choices.findIndex((_,i)=>i!==q.answerIndex), expected:[...new Map(q.grammar.map(t=>THINKTRACE_LINKS[t]&&THINKTRACE_LINKS[t][q.grade]).filter(Boolean).map(d=>[JSON.stringify(d),d])).values()].slice(0,2) };
  });
  await page.click(`[data-choice="${miss.wrong}"]`); await page.waitForTimeout(150);
  const resultLinks = await page.locator("#grammarLinks a").evaluateAll(as => as.map(a => ({ text:a.textContent, href:a.getAttribute("href") })));
  ok(resultLinks.length === miss.expected.length && resultLinks.every((a,i)=>{const u=new URL(a.href, `${ORIGIN}${BASE}reading/`);return u.searchParams.get("g")===miss.expected[i][0]&&u.searchParams.get("skill")===miss.expected[i][1]}), "ThreeStep：不正解の結果に、対応表どおりの案内リンクが出る");
  const before = await page.evaluate(() => ({ three:localStorage.getItem("threeStepV1"), grade:localStorage.getItem("thinkTraceSharedGrade") }));
  if(resultLinks.length){await page.locator("#grammarLinks a").first().click();await page.waitForTimeout(300);}
  const after = await page.evaluate(() => ({ three:localStorage.getItem("threeStepV1"), grade:localStorage.getItem("thinkTraceSharedGrade") }));
  ok(before.three===after.three && before.grade===after.grade, "ThreeStep：案内リンクを押しても学習記録と共通の級を変更しない");
  await page.goto(`${ORIGIN}${BASE}reading/`); await page.waitForTimeout(250);
  await page.evaluate(id => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); cardId=id; renderCard(); UI.open("cardDlg"); }, miss.id);
  ok(await page.locator("#cardGrLinks a").count()>0, "ThreeStep：要復習の英文カードにも案内リンクが出る");
  await page.goto(`${ORIGIN}${BASE}reading/`); await page.waitForTimeout(250);
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
  if (await page.isVisible("#introOk")) await page.click("#introOk");
  const right = await page.evaluate(() => cur().answerIndex); await page.click(`[data-choice="${right}"]`); await page.waitForTimeout(100);
  ok(await page.locator("#grammarLinks a").count()===0, "ThreeStep：正解した結果には案内リンクを出さない");
  await page.setViewportSize({width:390,height:844});
  ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), "ThreeStep：390pxで案内リンクが横にはみ出さない");
  await page.goto(`${ORIGIN}${BASE}?g=3&skill=${encodeURIComponent("比較表現を見分ける")}`); await page.waitForTimeout(250);
  const incoming = await page.evaluate(() => ({grade:document.querySelector('#grades [data-grade="3"]')?.classList.contains("active"),q:document.querySelector("#sessTitle")?.textContent||"",counter:document.querySelector("#qCounter")?.textContent||"",url:location.search,shared:localStorage.getItem("thinkTraceSharedGrade"),saved:localStorage.getItem("thinkTraceGrade")}));
  ok(incoming.grade && incoming.q.includes("比較表現を見分ける") && incoming.counter.includes("第1問") && await page.locator("#qCard").isVisible() && !incoming.url.includes("skill") && !incoming.url.includes("g="), "ThinkTrace：指定した3級の考え方の練習を始め、URLから指定を消す");
  ok(incoming.shared===null && incoming.saved===null, "ThinkTrace：案内から開いても級の保存キーを書かない");
  await page.goto(`${ORIGIN}${BASE}?g=99&skill=${encodeURIComponent("知らない考え方")}`); await page.waitForTimeout(150);
  ok(await page.evaluate(()=>document.querySelector(".view.active")?.id==="home"), "ThinkTrace：知らない級・考え方では通常どおり開く");
  await page.goto(`${ORIGIN}${BASE}?g=3&skill=${encodeURIComponent("存在しない考え方")}`); await page.waitForTimeout(120);
  ok(await page.evaluate(()=>document.querySelector(".view.active")?.id==="home"), "ThinkTrace：知らない考え方では通常どおり開く");
  await page.goto(`${ORIGIN}${BASE}?g=99&skill=${encodeURIComponent("時制を判断する")}`); await page.waitForTimeout(120);
  ok(await page.evaluate(()=>document.querySelector(".view.active")?.id==="home"), "ThinkTrace：知らない級では通常どおり開く");
  await page.goto(`${ORIGIN}${BASE}reading/`); await page.waitForTimeout(200);
  const table = await page.evaluate(() => [...new Map(Object.entries(THINKTRACE_LINKS).flatMap(([tag,by])=>by?Object.entries(by).map(([sourceGrade,d])=>[d[0]+":"+d[1],{g:d[0],skill:d[1]}]):[])).values()]);
  for(const item of table){
    await page.goto(`${ORIGIN}${BASE}?g=${item.g}&skill=${encodeURIComponent(item.skill)}`); await page.waitForTimeout(80);
    const visible=await page.locator("#qCard").isVisible().catch(()=>false);
    const counter=await page.locator("#qCounter").textContent().catch(()=>"");
    ok(visible && counter.includes("第1問"),`ThinkTrace：対応表の${item.g}級「${item.skill}」で第1問が出る`);
  }
  ok(errors.length===0,`エラーが出ない${errors.length?"\n      "+errors.join("\n      "):""}`);
  console.log(`  文法リンク・記録保持・対応表の全案内先${failures>f0?"":" ✓"}`);
  await ctx.close();
}

// ダイアログの閉じ方（shared/ui.js）：✕・戻る・外側。戻るはダイアログだけを閉じ、足した履歴は残らない
{
  console.log("ダイアログの閉じ方（戻る・✕・外側）");
  const f0 = failures;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(QUIET);
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on("pageerror", e => errors.push(e.message));
  const opened = () => page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map(d => d.id || d.className));
  const back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(150); };
  const outside = async () => { await page.evaluate(() => { const o = [...document.querySelectorAll("dialog[open]")].pop(); o.dispatchEvent(new MouseEvent("click", { bubbles: true })); }); await page.waitForTimeout(100); };
  const depth = () => page.evaluate(() => (history.state && history.state.sdDialog) || 0);
  const FROM = `${ORIGIN}${BASE}icons/ogp-thinktrace.png`;
  const start = async p => { await page.goto(FROM); await page.goto(`${ORIGIN}${BASE}${p}`); await page.waitForTimeout(700); if (p === "reading/" && await page.isVisible("#introOk")) await page.click("#introOk"); };
  const APPS_ = ["", "reading/", "sphere/", "nexus/", "bundle/", "knot/", "bridge/", "trail/", "scout/", "kanji/mend/"];
  for (const p of APPS_) {
    await start(p);
    const url = page.url();
    const list = [["使い方", () => page.click("#helpBtn"), "view"], ["連続記録", () => page.evaluate(() => document.querySelector("[data-streak]").closest("button").click()), "view"], ["AI相談", () => page.click("#aiConsultBtn"), "form"]];
    if (await page.locator("#cardsBtn [data-cards]").count()) list.push(["カード", () => page.click("#cardsBtn"), "view"]);
    for (const [name, open, kind] of list) {
      await open(); await page.waitForTimeout(100);
      ok((await opened()).length === 1 && await depth() === 1, `${p || "ThinkTrace"}：${name}が開く`);
      const x = await page.evaluate(() => { const b = document.querySelector("dialog[open] [aria-label='閉じる']"), r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
      ok(x[0] >= 44 && x[1] >= 44, `${p || "ThinkTrace"}：${name}の✕は44px以上（いま: ${x}）`);
      await back(); ok((await opened()).length === 0 && page.url() === url, `${p || "ThinkTrace"}：${name}は、戻るでダイアログだけが閉じる`);
      await open(); await page.waitForTimeout(100); await page.click("dialog[open] [aria-label='閉じる']"); await page.waitForTimeout(150);
      ok((await opened()).length === 0 && await depth() === 0, `${p || "ThinkTrace"}：${name}は✕で閉じ、足した履歴も戻る`);
      await open(); await page.waitForTimeout(100); await outside();
      ok((await opened()).length === (kind === "form" ? 1 : 0), `${p || "ThinkTrace"}：${name}は、外側を押すと${kind === "form" ? "閉じない" : "閉じる"}`);
      if (kind === "form") { await page.keyboard.press("Escape"); } await page.waitForTimeout(150);
    }
    ok(await depth() === 0, `${p || "ThinkTrace"}：閉じたあとに履歴が残らない`);
    ok(await page.evaluate(() => { const t = document.querySelector("#seriesFoot .sd-updated time"); return !!t && t.textContent === document.getElementById("seriesFoot").dataset.updated; }), `${p || "ThinkTrace"}：フッターに更新日が出る`);
    await page.goBack(); ok(page.url() === FROM, `${p || "ThinkTrace"}：もう一度戻ると、前のページへ行く（いま: ${page.url()}）`);
  }
  // 重ねて開いたとき：上から1つずつ閉じる。書きかけは、外側では消えない
  await start("");
  await page.click("#aiConsultBtn"); await page.waitForTimeout(100); await page.click("#aiPersonaChange"); await page.waitForTimeout(100);
  await page.fill("#aiPersonaName", "テスト"); await outside();
  ok((await opened()).length === 2 && await page.inputValue("#aiPersonaName") === "テスト", "AIパートナーの設定：外側を押しても書きかけが消えない");
  await back(); ok((await opened()).join() === "aiConsultDialog", `重ねたダイアログ：戻ると上だけが閉じる（いま: ${await opened()}）`);
  await back(); ok((await opened()).length === 0, "重ねたダイアログ：もう一度戻ると下も閉じる");
  // 記録の置きかえの確認・復習クイズの間は、外側では閉じない
  await page.evaluate(() => document.querySelector("[data-streak]").closest("button").click()); await page.waitForTimeout(100);
  await page.evaluate(() => { document.querySelector("[data-sui-confirm]").hidden = false; }); await outside();
  ok((await opened()).length === 1, "記録の置きかえの確認：外側を押しても閉じない");
  // 開いたまま読み込み直しても、戻るが空ぶりしない
  await page.reload(); await page.waitForTimeout(700); ok(await depth() === 0, "開いたまま読み込み直すと、足した履歴を戻す");
  await page.goBack(); ok(page.url() === FROM, "読み込み直したあとの戻るで、前のページへ行く");
  // 閉じるのと同時に読み込み直しても、取り消さない
  await start(""); await page.click("#helpBtn"); await page.waitForTimeout(100);
  await page.evaluate(() => { window.mark = 1; UI.close("helpDlg"); location.reload(); }); await page.waitForTimeout(700);
  ok(await page.evaluate(() => window.mark === undefined), "閉じてすぐ読み込み直せる");
  await start("sphere/"); await page.evaluate(() => WordCards.record({ word: "am", result: "miss", app: "wordsphere" }));
  await page.click("#cardsBtn"); await page.click('#wcDlg [data-wc-tab="review"]'); await page.click("#wcDlg [data-wc-start]"); await outside();
  ok((await opened()).length === 1, "単語カードの復習クイズ：入力欄が出ている間は、外側では閉じない");
  await page.click("#wcDlg [data-wc-stop]"); await outside(); ok((await opened()).length === 0, "単語カード：一覧にもどれば、外側で閉じる");
  ok(errors.length === 0, `エラーが出ない${errors.length ? "\n      " + errors.join("\n      ") : ""}`);
  console.log(`  全アプリの使い方・連続記録・AI相談・カード${failures > f0 ? "" : " ✓"}`);
  await ctx.close();
}
await browser.close();
server.close();
if (failures) { console.error(`\n${checks}件のうち ${failures}件が失敗しました`); process.exit(1); }
console.log(`\n${checks}件のチェックがすべて通りました ✓`);
