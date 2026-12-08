// ThinkTrace シリーズ共通の英語の読み上げ（ブラウザの読み上げ機能を使う）
//
// lang を "en-US" にするだけだと、端末によっては日本語の声で英語を読んでしまう。
// そこで、端末にある声の中から英語の声を選んで使う。英語の声がない端末では、lang の指定だけで読む。
//
// 使い方：Speech.speak("Hello", { rate: 0.9, onstart, onend }) / Speech.cancel() / Speech.supported
(function (root) {
  "use strict";
  const synth = root.speechSynthesis;
  const supported = !!synth && typeof root.SpeechSynthesisUtterance === "function";
  const ORDER = ["en-US", "en-GB", "en-AU", "en-CA", "en-IE", "en-NZ", "en-IN"];
  let voice = null;

  // 英語の声に順位をつけて、いちばん良いものを選ぶ（アメリカ英語 → イギリス英語 → …、端末内の声を優先）
  function pickVoice() {
    if (!supported) return;
    const voices = synth.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang));
    const rank = v => {
      const lang = v.lang.replace("_", "-");
      const i = ORDER.findIndex(l => l.toLowerCase() === lang.toLowerCase());
      return (i < 0 ? ORDER.length : i) * 10 + (v.localService ? 0 : 5) + (v.default ? -1 : 0);
    };
    voice = voices.sort((a, b) => rank(a) - rank(b))[0] || null;
  }
  if (supported) {
    pickVoice();
    // 声の一覧は、あとから読み込まれるブラウザがある（Chrome など）
    if (typeof synth.addEventListener === "function") synth.addEventListener("voiceschanged", pickVoice);
    else synth.onvoiceschanged = pickVoice;
  }

  function speak(text, { rate = 1, onstart = null, onend = null } = {}) {
    if (!supported) { if (onend) onend(); return false; }
    const u = new root.SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : "en-US";
    // 声を指定できないブラウザでも、lang の指定だけで読めるようにする
    if (voice) { try { u.voice = voice; } catch (e) {} }
    u.rate = rate;
    u.onstart = onstart; u.onend = onend; u.onerror = onend;
    synth.speak(u);
    return true;
  }
  function cancel() { if (supported) { try { synth.cancel(); } catch (e) {} } }

  root.Speech = { supported, speak, cancel, voiceName: () => (voice ? `${voice.name} (${voice.lang})` : null) };
})(window);
