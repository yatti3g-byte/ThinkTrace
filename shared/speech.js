// StudyDesk 共通の英語の読み上げ（ブラウザの読み上げ機能を使う）
//
// lang を "en-US" にするだけだと、端末によっては日本語の声で英語を読んでしまう。
// そこで、端末にある声の中から英語の声を選んで使う。英語の声がない端末では、lang の指定だけで読む。
//
// Android の Chrome への対策（ここで変えると、全アプリに効く）：
// - 読み上げを止めた（cancel）すぐあとに読み上げる（speak）と、何も読まないことがある。
//   止めたあとは、少し待ってから読む。読んでいないときは、止める処理（cancel）を呼ばない。
// - 読む前の resume() と、声の言語（lang）の書きかえはしない。
//   PR #31 で入れたあと、Android の Chrome で3つのアプリとも音が出なくなったため、もとにもどした。
//   lang は、選んだ声の lang をそのまま使う（声と lang がちがうと読まない端末がある）。
// - 読み上げ中の SpeechSynthesisUtterance を手元に持っておく（Chrome では、持っていないと途中で消えることがある）。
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
  let waitTimer = null;
  let delayed = [];     // 待機中の読み上げ。まとめて予約順に再生する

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

  const live = new Set(); // 読み上げ中・読み上げ待ちの文（Chrome で途中で消えないように持っておく）
  function speakNow(text, rate, onstart, onend) {
    const u = new root.SpeechSynthesisUtterance(text);
    u.lang = voice ? voice.lang : "en-US";
    // 声を指定できないブラウザでも、lang の指定だけで読めるようにする
    if (voice) { try { u.voice = voice; } catch (e) {} }
    u.rate = rate;
    const done = () => { live.delete(u); if (onend) onend(); };
    u.onstart = onstart; u.onend = done; u.onerror = done;
    live.add(u);
    synth.speak(u);
  }

  function flushDelayed() {
    waitTimer = null;
    const wait = readyAt - Date.now();
    if (wait > 0) {
      waitTimer = setTimeout(flushDelayed, wait);
      return;
    }
    const queue = delayed;
    delayed = [];
    queue.forEach(item => {
      if (item.gen === gen) speakNow(item.text, item.rate, item.onstart, item.onend);
    });
  }

  function speak(text, { rate = 1, onstart = null, onend = null } = {}) {
    if (!supported) { if (onend) onend(); return false; }
    // 待機中の予約があれば、その後ろに追加して順番を保つ
    if (delayed.length || readyAt > Date.now()) {
      delayed.push({ gen, text, rate, onstart, onend });
      if (waitTimer === null) waitTimer = setTimeout(flushDelayed, Math.max(0, readyAt - Date.now()));
      return true;
    }
    speakNow(text, rate, onstart, onend);
    return true;
  }

  function cancel() {
    if (!supported) return;
    gen++;
    // ブラウザに渡す前の予約も取り消す
    delayed = [];
    // 持っておいた文も手放す（止めたときに「終わった」の知らせが来ない端末でも、残り続けないように）
    live.clear();
    if (waitTimer !== null) { clearTimeout(waitTimer); waitTimer = null; }
    // 読んでいないときは止めない（Android の Chrome では、止めた直後の読み上げが消えることがあるため）
    let busy = false;
    try { busy = synth.speaking || synth.pending; } catch (e) { busy = true; }
    if (!busy) return;
    try { synth.cancel(); } catch (e) {}
    readyAt = Date.now() + AFTER_CANCEL_MS;
  }

  root.Speech = { supported, speak, cancel, voiceName: () => (voice ? `${voice.name} (${voice.lang})` : null) };
})(window);
