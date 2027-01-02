// StudyDesk 共通のSNS投稿用結果コピー
(function (root) {
  "use strict";
  const MAX_X_LENGTH = 280;
  // ぎりぎりにならないよう、通常は260ウェイト以内におさめる。
  const TARGET_X_LENGTH = 260;
  const APPS = {
    thinktrace: { name: "ThinkTrace", url: "https://yatti3g-byte.github.io/ThinkTrace/" },
    threestep: { name: "ThreeStep", url: "https://yatti3g-byte.github.io/ThinkTrace/reading/" },
    wordsphere: { name: "WordSphere", url: "https://yatti3g-byte.github.io/ThinkTrace/sphere/" },
    wordnexus: { name: "WordNexus", url: "https://yatti3g-byte.github.io/ThinkTrace/nexus/" },
    groupbundle: { name: "GroupBundle", url: "https://yatti3g-byte.github.io/ThinkTrace/bundle/" },
    squareknot: { name: "SquareKnot", url: "https://yatti3g-byte.github.io/ThinkTrace/knot/" },
    cluebridge: { name: "ClueBridge", url: "https://yatti3g-byte.github.io/ThinkTrace/bridge/" },
    lettertrail: { name: "LetterTrail", url: "https://yatti3g-byte.github.io/ThinkTrace/trail/" },
    grammarscout: { name: "GrammarScout", url: "https://yatti3g-byte.github.io/ThinkTrace/scout/" },
    kanjimend: { name: "KanjiMend", url: "https://yatti3g-byte.github.io/ThinkTrace/kanji/mend/", tags: "#StudyDesk #漢字学習" },
  };
  const URL_RE = /https?:\/\/[^\s<>"']+/giu;
  const URL_END_PUNCTUATION = /[.,!?;:。、「」『』（）)\]}]+$/u;
  const EMOJI_RE = /\p{Extended_Pictographic}|\p{Emoji_Presentation}|\p{Regional_Indicator}|\u20e3/u;
  function graphemes(text) {
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), item => item.segment);
    }
    // 古い環境では安全側に数える（絵文字の結合列は分けて数える）。
    return Array.from(text);
  }
  function plainLength(text) {
    let total = 0;
    for (const part of graphemes(text)) {
      if (EMOJI_RE.test(part)) { total += 2; continue; }
      for (const char of Array.from(part)) {
        const cp = char.codePointAt(0);
        const isOne = cp <= 0x10ff || (cp >= 0x2000 && cp <= 0x200d) ||
          (cp >= 0x2010 && cp <= 0x201f) || (cp >= 0x2032 && cp <= 0x2037);
        total += isOne ? 1 : 2;
      }
    }
    return total;
  }
  function countXLength(value) {
    const text = String(value || "").normalize("NFC");
    let total = 0, cursor = 0;
    for (const match of text.matchAll(URL_RE)) {
      const raw = match[0];
      const url = raw.replace(URL_END_PUNCTUATION, "");
      if (!url) continue;
      const start = match.index;
      total += plainLength(text.slice(cursor, start)) + 23;
      cursor = start + url.length;
    }
    return total + plainLength(text.slice(cursor));
  }
  function truncateWeighted(value, limit) {
    const parts = graphemes(String(value || "").normalize("NFC"));
    let result = "";
    for (const part of parts) {
      if (countXLength(result + part) > limit) return countXLength(result + "…") <= limit ? result + "…" : result;
      result += part;
    }
    return result;
  }
  function makePost({ app, result }) {
    const info = APPS[app];
    if (!info) throw new Error("StudyDeskのアプリ名が正しくありません。");
    const body = String(result || "").trim();
    if (!body) throw new Error("コピーする結果がありません。");
    const prefix = "【StudyDesk｜" + info.name + "】\n";
    const suffix = "\n\nあなたも挑戦してみよう！\n" + info.url + "\n" + (info.tags || "#StudyDesk #英語学習");
    const budget = Math.max(0, TARGET_X_LENGTH - countXLength(prefix + suffix));
    const shortened = truncateWeighted(body, budget);
    const text = prefix + shortened + suffix;
    return {
      text,
      weightedLength: countXLength(text),
      truncated: shortened !== body,
    };
  }
  function makeText(args) {
    return makePost(args).text;
  }
  async function copy({ app, result }) {
    const post = makePost({ app, result });
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(post.text); copied = true; }
    } catch (_) {}
    if (!copied) {
      const area = document.createElement("textarea");
      area.value = post.text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
      document.body.appendChild(area); area.select();
      try { copied = document.execCommand("copy"); } catch (_) {}
      area.remove();
    }
    if (root.UI && typeof root.UI.toast === "function") {
      root.UI.toast(copied ? "結果をコピーしました" : "コピーできませんでした。もう一度お試しください。");
    }
    return { copied, ...post };
  }
  root.StudyDeskResultShare = { makeText, makePost, countXLength, MAX_X_LENGTH, copy };
})(window);
