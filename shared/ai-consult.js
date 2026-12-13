// StudyDesk 共通の外部AI相談
// 学習画面の表示内容を相談文にまとめ、OS標準の共有機能へ渡す。
// 外部AIへの送信は利用者が共有先で行う。学習記録や localStorage は読み取らない。
(function (root) {
  "use strict";

  const script = document.currentScript;
  const appId = script && script.dataset.app;
  const APP_NAMES = {
    thinktrace: "ThinkTrace",
    threestep: "ThreeStep",
    wordsphere: "WordSphere",
    wordnexus: "WordNexus",
    groupbundle: "GroupBundle",
  };
  const appName = APP_NAMES[appId] || "StudyDesk";

  function isVisible(el) {
    return !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
  }

  function learningContext() {
    const rootEl = document.querySelector("main") || document.querySelector(".app") || document.body;
    const visibleText = rootEl.matches("main")
      ? rootEl.innerText
      : [...rootEl.children]
        .filter(el => !/^(HEADER|FOOTER|NAV|SCRIPT|STYLE)$/.test(el.tagName) && isVisible(el))
        .map(el => el.innerText)
        .join("\n");
    const lines = (visibleText || "")
      .split("\n")
      .map(line => line.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    const values = [];
    rootEl.querySelectorAll("input:not([type='hidden']), textarea, select").forEach(el => {
      if (!isVisible(el) || el.disabled) return;
      if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
      const value = el.value && el.value.trim();
      if (value) values.push(value);
    });
    const text = [...lines, ...values].join("\n").replace(/\n{3,}/g, "\n\n");
    return text.slice(0, 5000) || "学習画面から取得できる問題・回答情報はありません。";
  }

  function makePrompt() {
    return [
      "【StudyDeskの学習相談】",
      "あなたは英語学習者の相談相手です。場面に応じて、わかりやすく教える先生にも、一緒に考える同級生にもなってください。",
      "学習者は英検5級・4級・3級を学ぶ中学生を想定し、難しい言葉を避けて説明してください。",
      "学習者が自分で考えることを大切にしてください。すぐに正解だけを伝えるのではなく、必要なら小さなヒントや問いかけから始めてください。ただし、説明を求められたら、理由も含めてきちんと答えてください。",
      "間違いを責めず、できている点を認めてください。画面にない学習履歴や情報を知っているふりはせず、不明な点は質問してください。",
      "",
      "【学習アプリ】" + appName,
      "【今の学習画面】",
      learningContext(),
      "",
      "この学習内容を踏まえて、学習者の相談に乗ってください。まずは画面の内容を短く確認し、会話を始めてください。",
    ].join("\n");
  }

  function toast(message) {
    if (root.UI && typeof root.UI.toast === "function") root.UI.toast(message);
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch (_) {}
    area.remove();
    return copied;
  }

  async function consult() {
    const text = makePrompt();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "StudyDeskの学習相談", text });
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }
    try {
      if (await copyText(text)) {
        toast("相談文をコピーしました。AIを開いて貼り付けてください。");
      } else {
        toast("相談文をコピーできませんでした。もう一度お試しください。");
      }
    } catch (_) {
      toast("相談文をコピーできませんでした。もう一度お試しください。");
    }
  }

  function mount() {
    const headerRight = document.querySelector("header .header-right");
    if (!headerRight || headerRight.querySelector("#aiConsultBtn")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pill";
    button.id = "aiConsultBtn";
    button.textContent = "AIに相談";
    button.setAttribute("aria-label", "学習内容を使ってAIに相談する");
    button.addEventListener("click", consult);
    headerRight.appendChild(button);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
  root.StudyDeskAIConsult = { makePrompt };
})(window);
