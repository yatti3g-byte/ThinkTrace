// StudyDesk 共通の外部AI相談
// 現在の学習内容と、5アプリに保存された学習記録全体を相談文にまとめ、利用者が確認してから共有する。
// 保存データは Store 経由で読み取り、共有先への送信は利用者が選んだときだけ行う。
(function (root) {
  "use strict";
  const script = document.currentScript;
  const appId = script && script.dataset.app;
  const APP_NAMES = { thinktrace:"ThinkTrace", threestep:"ThreeStep", wordsphere:"WordSphere", wordnexus:"WordNexus", groupbundle:"GroupBundle" };
  const appName = APP_NAMES[appId] || "StudyDesk";
  const CONSENT_TEXT = "いまの問題に加えて、StudyDeskの5つのアプリに保存された学習記録全体を相談文に含めます。共有先に渡す前に、内容を確認できます。送るかどうかは自分で決めます。\nAIを使うときは、そのサービスの年齢のルールを守り、おうちの人と相談してから使おう。";
  const RECORD_KEYS = [
    "thinkTraceStudyV1", "thinkTraceV4", "threeStepV1", "wordSphereV1",
    "wordNexusV1", "groupBundleV1", "wordCardsV1",
    "thinkTraceV3", "thinkTraceV2", "thinkTraceProgress", "thinkEnglishProgress",
  ];
  let contextProvider = null, dialog = null;

  const CSS = `
  .ai-dialog{width:min(520px,calc(100% - 24px));max-width:520px;padding:0;border:0;border-radius:18px;overflow:hidden;color:var(--ink,#172238);background:#fff;box-shadow:0 18px 60px #101a2c40}
  .ai-dialog::backdrop{background:#101a2c80}
  .ai-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid var(--line,#e4e9f1)}
  .ai-head h2{margin:0;font-size:17px;line-height:1.4;font-weight:800}
  .ai-x{display:grid;place-items:center;flex:0 0 44px;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border:0;border-radius:50%;background:#eef2fa;color:#45536b;font-family:inherit;font-size:16px;font-weight:800;line-height:1;cursor:pointer}
  .ai-body{padding:16px 20px 18px}
  .ai-body p{margin:0;white-space:pre-line;font-size:14px;line-height:1.85;color:var(--ink,#172238)}
  .ai-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:18px}
  .ai-action{min-height:44px;padding:10px 18px;border:1px solid var(--line,#dce3ef);border-radius:12px;background:#fff;color:var(--ink,#172238);font-family:inherit;font-size:14px;font-weight:700;line-height:1.3;cursor:pointer}
  .ai-action-primary{border-color:var(--blue,#315fce);background:var(--blue,#315fce);color:#fff}
  @media(max-width:420px){.ai-head{padding:14px 16px}.ai-body{padding:14px 16px 16px}.ai-head h2{font-size:16px}}
  `;
  function installCss() {
    if (document.getElementById("aiConsultCss")) return;
    const style = document.createElement("style"); style.id = "aiConsultCss"; style.textContent = CSS;
    document.head.appendChild(style);
  }

  function fallbackContext() {
    const rootEl = document.querySelector("main") || document.querySelector(".app") || document.body;
    const clone = rootEl.cloneNode(true);
    clone.querySelectorAll(".about, footer, dialog, button, .btn, .pill, [role='button'], script, style, #intro, [id*='intro']").forEach(el => el.remove());
    const lines = (clone.innerText || "").split("\n").map(line => line.replace(/\s+/g, " ").trim())
      .filter(line => line && !line.includes("はじめての人へ"));
    const values = [];
    rootEl.querySelectorAll("input:not([type='hidden']), textarea, select").forEach(el => {
      if (el.disabled || el.closest("dialog, .about, footer, #intro")) return;
      if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
      const value = el.value && el.value.trim(); if (value) values.push(value);
    });
    return [...lines, ...values].join("\n").slice(0, 5000) || "学習画面から取得できる問題・回答情報はありません。";
  }
  function learningContext() {
    if (typeof contextProvider === "function") {
      try { const value = contextProvider(); if (typeof value === "string" && value.trim()) return value.trim().slice(0, 5000); }
      catch (_) { /* 取得できない場合だけ画面の文字を使う */ }
    }
    return fallbackContext();
  }
  function savedLearningRecords() {
    const records = {};
    if (!root.Store || typeof root.Store.readText !== "function") return records;
    for (const key of RECORD_KEYS) {
      const raw = root.Store.readText(key);
      if (raw == null) continue;
      try { records[key] = JSON.parse(raw); }
      catch (_) { records[key] = { 読み取り状態: "JSONとして読み取れないため、保存されていた文字列をそのまま記録", raw }; }
    }
    return records;
  }
  function makePrompt() {
    const records = savedLearningRecords();
    const recordText = Object.keys(records).length
      ? JSON.stringify(records, null, 2)
      : "保存済みの学習記録はありません。";
    return [
      "【StudyDeskの学習相談】",
      "あなたは英語学習者の相談相手です。場面に応じて、わかりやすく教える先生にも、一緒に考える同級生にもなってください。",
      "学習者は英検5級・4級・3級を学ぶ中学生を想定し、難しい言葉を避けて説明してください。",
      "学習者が自分で考えることを大切にしてください。すぐに正解だけを伝えるのではなく、必要なら小さなヒントや問いかけから始めてください。ただし、説明を求められたら、理由も含めてきちんと答えてください。",
      "間違いを責めず、できている点を認めてください。記録にない情報を知っているふりはせず、不明な点は質問してください。",
      "", "【相談を始めたアプリ】" + appName,
      "【今の学習内容】", learningContext(),
      "", "【StudyDesk全5アプリの保存済み学習記録】",
      "以下は端末内に保存されている学習記録です。全体を確認し、アプリをまたいだ得意・苦手、学習の変化、継続状況を踏まえて相談に乗ってください。記録にないことは推測で断定しないでください。",
      recordText,
      "", "この学習内容と過去の記録を踏まえて、学習者の相談に乗ってください。まず記録から分かることを短く整理し、会話を始めてください。",
    ].join("\n");
  }
  function toast(message) { if (root.UI && typeof root.UI.toast === "function") root.UI.toast(message); }
  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    const area = document.createElement("textarea"); area.value = text; area.setAttribute("readonly", "");
    area.style.position = "fixed"; area.style.opacity = "0"; document.body.appendChild(area); area.select();
    let copied = false; try { copied = document.execCommand("copy"); } catch (_) {} area.remove(); return copied;
  }
  async function share() {
    const text = makePrompt();
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title: "StudyDeskの学習相談", text }); return; }
      catch (error) { if (error && error.name === "AbortError") return; }
    }
    try {
      if (await copyText(text)) toast("相談文をコピーしました。AIを開いて貼り付けてください。");
      else toast("相談文をコピーできませんでした。もう一度お試しください。");
    } catch (_) { toast("相談文をコピーできませんでした。もう一度お試しください。"); }
  }
  function buildDialog() {
    if (dialog) return dialog;
    installCss();
    dialog = document.createElement("dialog"); dialog.id = "aiConsultDialog"; dialog.className = "sd-dialog ai-dialog";
    dialog.setAttribute("aria-labelledby", "aiConsultTitle");
    dialog.innerHTML = `<div class="ai-head"><h2 id="aiConsultTitle">AIに相談する前に</h2><button class="ai-x" type="button" data-close aria-label="閉じる">✕</button></div>
      <div class="ai-body"><p class="ai-consult-consent"></p>
      <div class="ai-actions">
      <button class="ai-action" type="button" id="aiConsultCancel" data-close>やめる</button>
      <button class="ai-action ai-action-primary" type="button" id="aiConsultShare">共有する</button></div></div>`;
    dialog.querySelector(".ai-consult-consent").textContent = CONSENT_TEXT; document.body.appendChild(dialog);
    dialog.querySelector("#aiConsultShare").addEventListener("click", () => { if (root.UI) root.UI.close(dialog); else dialog.close(); share(); });
    return dialog;
  }
  function consult() { const d = buildDialog(); if (root.UI && typeof root.UI.open === "function") root.UI.open(d); else d.showModal(); }
  function mount() {
    const headerRight = document.querySelector("header .header-right");
    if (!headerRight || headerRight.querySelector("#aiConsultBtn")) return;
    const button = document.createElement("button"); button.type = "button"; button.className = "pill";
    button.id = "aiConsultBtn"; button.textContent = "AIに相談"; button.setAttribute("aria-label", "学習内容を使ってAIに相談する");
    button.addEventListener("click", consult); headerRight.appendChild(button);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once:true }); else mount();
  root.StudyDeskAIConsult = { makePrompt, savedLearningRecords, setContext(fn) { contextProvider = typeof fn === "function" ? fn : null; } };
})(window);
