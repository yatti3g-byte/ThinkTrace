// StudyDesk 共通のSNS投稿用結果コピー
(function (root) {
  "use strict";
  const APPS = {
    thinktrace: { name: "ThinkTrace", url: "https://yatti3g-byte.github.io/ThinkTrace/" },
    threestep: { name: "ThreeStep", url: "https://yatti3g-byte.github.io/ThinkTrace/reading/" },
    wordsphere: { name: "WordSphere", url: "https://yatti3g-byte.github.io/ThinkTrace/sphere/" },
    wordnexus: { name: "WordNexus", url: "https://yatti3g-byte.github.io/ThinkTrace/nexus/" },
    groupbundle: { name: "GroupBundle", url: "https://yatti3g-byte.github.io/ThinkTrace/bundle/" },
  };
  function makeText({ app, result }) {
    const info = APPS[app];
    if (!info) throw new Error("StudyDeskのアプリ名が正しくありません。");
    const body = String(result || "").trim();
    if (!body) throw new Error("コピーする結果がありません。");
    return [`【StudyDesk｜${info.name}】`, body, "", "無料で使える英語学習Webアプリ", info.url, "#StudyDesk #英語学習"].join("\n");
  }
  async function copy({ app, result }) {
    const text = makeText({ app, result });
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); copied = true; }
    } catch (_) {}
    if (!copied) {
      const area = document.createElement("textarea");
      area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
      document.body.appendChild(area); area.select();
      try { copied = document.execCommand("copy"); } catch (_) {}
      area.remove();
    }
    if (root.UI && typeof root.UI.toast === "function") root.UI.toast(copied ? "結果をコピーしました" : "コピーできませんでした。もう一度お試しください。");
    return { copied, text };
  }
  root.StudyDeskResultShare = { makeText, copy };
})(window);
