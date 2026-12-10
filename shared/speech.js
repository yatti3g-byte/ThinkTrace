// StudyDesk 共通の英語の読み上げ（ブラウザの読み上げ機能を使う）
//
// lang を "en-US" にするだけだと、端末によっては日本語の声で英語を読んでしまう。
// そこで、端末にある声の中から英語の声を選んで使う。英語の声がない端末では、lang の指定だけで読む。
//
// Android の Chrome への対策（ここで変えると、全アプリに効く）：
// - 読み上げを止めた（cancel）すぐあとに読み上げる（speak）と、何も読まないことがある。
//   止めたあとは、少し待ってから読む。読んでいないときは、止める処理（cancel）を呼ばない。
// - 読み上げが「一時停止」のまま残ることがあるので、読む前に resume() する。
// - 声の言語が "en_US" のように "_" で返る端末があるので、"en-US" の形に直してから使う。
//
// 使い方：Speech.speak("Hello", { rate: 0.9, onstart, onend }) / Speech.cancel() / Speech.supported
(function (root) {
  "use strict";
  const synth = root.speechSynthesis;
  const supported = !!synth && typeof root.SpeechSynthesisUtterance === "function";
  const ORDER = ["en-US", "en-GB", "en-AU", "en-CA", "en-IE", "en-NZ", "en-IN"];
  const AFTER_CANCEL_MS = 120; // 止めてから次に読むまで待つ時間
  let voice = null;
  let gen = 0;          // 止めるたびに増える。待っている間に止められた読み上げは読まない
  let readyAt = 0;      // この時刻までは読まずに待つ（止めた直後）

  const normLang = lang => String(lang || "").replace(/_/g, "-");

  // 英語の声に順位をつけて、いちばん良いものを選ぶ（アメリカ英語 → イギリス英語 → …、端末内の声を優先）
  function pickVoice() {
    if (!supported) return;
    let voices = [];
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
    voices = voices.filter(v => /^en([-_]|$)/i.test(v.lang));
    const rank = v => {
      const lang = normLang(v.lang);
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

  function speakNow(text, rate, onstart, onend) {
    const u = new root.SpeechSynthesisUtterance(text);
    u.lang = voice ? normLang(voice.lang) : "en-US";
    // 声を指定できないブラウザでも、lang の指定だけで読めるようにする
    if (voice) { try { u.voice = voice; } catch (e) {} }
    u.rate = rate;
    u.onstart = onstart; u.onend = onend; u.onerror = onend;
    try { if (synth.paused) synth.resume(); } catch (e) {}
    synth.speak(u);
  }

  function speak(text, { rate = 1, onstart = null, onend = null } = {}) {
    if (!supported) { if (onend) onend(); return false; }
    const wait = readyAt - Date.now();
    if (wait <= 0) { speakNow(text, rate, onstart, onend); return true; }
    // 止めた直後：少し待ってから読む（同じ時間に予約したものは、予約した順に読む）
    const g = gen;
    setTimeout(() => { if (g === gen) speakNow(text, rate, onstart, onend); }, wait);
    return true;
  }

  function cancel() {
    if (!supported) return;
    gen++;
    // 読んでいないときは止めない（Android の Chrome では、止めた直後の読み上げが消えることがあるため）
    let busy = false;
    try { busy = synth.speaking || synth.pending; } catch (e) { busy = true; }
    if (!busy) return;
    try { synth.cancel(); } catch (e) {}
    readyAt = Date.now() + AFTER_CANCEL_MS;
  }

  root.Speech = { supported, speak, cancel, voiceName: () => (voice ? `${voice.name} (${normLang(voice.lang)})` : null) };
})(window);
