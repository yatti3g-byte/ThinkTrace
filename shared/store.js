// StudyDesk 共通の保存と読み込み（ブラウザの localStorage）
//
// 4つのアプリは、保存と読み込みをすべてこの Store を通して行う（localStorage を直接さわらない）。
//   Store.read("threeStepV1", {})          保存した JSON を読む。ないとき・読めないときは fallback
//   Store.write("threeStepV1", st)          JSON にして保存する。保存できたら true
//   Store.readText("thinkTraceGrade")       文字のまま読む（ないときは null）
//   Store.writeText("thinkTraceGrade", "4") 文字のまま保存する
//   Store.available                         この画面で保存できるか
//   Store.onFail(fn)                        保存に失敗したら1回だけ知らせる（series-nav.js が画面にお知らせを出す）
//
// 記録を消さないための決まり：
// - 読んだ JSON がこわれていたら、元の文字を「キー名_broken」に残してから fallback を返す。
//   そのあと新しい内容で上書きされても、こわれた記録は手で取り出せる。
// - キー名は KEYS にすべて書く（tools/test-store.mjs が、ページや shared/ で使っているキーとの食い違いを止める）。
//   名前は変えない。StudyDesk に変わっても thinkTrace… のまま。
(function (root) {
  "use strict";

  // いま使っているキー（バックアップするときはこの全部）
  const KEYS = {
    thinkTraceStudyV1: "連続記録・シールド・今日の目標（全アプリ共通）",
    thinkTraceGrade: "ThinkTrace で選んだ級",
    thinkTraceV4: "ThinkTrace の記録",
    threeStepV1: "ThreeStep の記録と設定",
    wordSphereV1: "WordSphere の設定と自己ベスト",
    wordNexusV1: "WordNexus の設定と自己ベスト",
    thinkTraceSfxMuted: "効果音を消しているか（全アプリ共通）",
  };
  // 昔の ThinkTrace のキー。新しい形に引き継ぐために読むだけで、書かない
  const LEGACY_KEYS = {
    thinkTraceV3: "ThinkTrace の記録（v3）",
    thinkTraceV2: "ThinkTrace の記録（v2）",
    thinkTraceProgress: "ThinkTrace の記録（最初の形）",
    thinkEnglishProgress: "ThinkTrace の記録（公開前の名前）",
  };
  const BROKEN = "_broken";

  function createStore(storage) {
    let available = false;
    try {
      const t = "__studyDeskTest";
      storage.setItem(t, "1"); storage.removeItem(t);
      available = true;
    } catch (e) { available = false; }

    let failed = !available;
    const listeners = new Set();
    function fail() {
      if (failed) return;
      failed = true;
      listeners.forEach(fn => { try { fn(); } catch (e) {} });
    }

    function readText(key) {
      try { return storage ? storage.getItem(key) : null; } catch (e) { return null; }
    }
    function writeText(key, text) {
      if (!available) return false;
      try { storage.setItem(key, String(text)); return true; } catch (e) { fail(); return false; }
    }
    function read(key, fallback = null) {
      const raw = readText(key);
      if (raw == null || raw === "") return fallback;
      try { return JSON.parse(raw); } catch (e) {
        // こわれた記録は消さずに残しておく（いちばん最初にこわれたものを残す）
        try { if (available && storage.getItem(key + BROKEN) == null) storage.setItem(key + BROKEN, raw); } catch (e2) {}
        return fallback;
      }
    }
    function write(key, value) {
      let text;
      try { text = JSON.stringify(value); } catch (e) { return false; }
      return writeText(key, text);
    }

    return {
      KEYS, LEGACY_KEYS,
      get available() { return available; },
      get failed() { return failed; },
      read, write, readText, writeText,
      onFail(fn) { if (failed) { try { fn(); } catch (e) {} } else listeners.add(fn); },
    };
  }

  root.createStudyDeskStore = createStore;
  if (typeof root.document !== "undefined") {
    let storage = null;
    try { storage = root.localStorage; } catch (e) { storage = null; }
    root.Store = createStore(storage);
  }
})(typeof window !== "undefined" ? window : globalThis);
