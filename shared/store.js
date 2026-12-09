// StudyDesk 共通の保存と読み込み（ブラウザの localStorage）
//
// 4つのアプリは、保存と読み込みをすべてこの Store を通して行う（localStorage を直接さわらない）。
//   Store.read("threeStepV1", {})          保存した JSON を読む。ないとき・読めないときは fallback
//   Store.write("threeStepV1", st)          JSON にして保存する。保存できたら true
//   Store.readText("thinkTraceGrade")       文字のまま読む（ないときは null）
//   Store.writeText("thinkTraceGrade", "4") 文字のまま保存する
//   Store.available                         この画面で保存できるか
//   Store.onFail(fn)                        保存に失敗したら1回だけ知らせる（series-nav.js が画面にお知らせを出す）
//   Store.watch("threeStepV1", fn)         ほかのタブ（別のアプリ・同じアプリ）がこのキーを書きかえたら fn() を呼ぶ。
//                                           タブにもどってきたとき（スマホで裏にあったタブなど）にも確かめる。
//                                           ページは fn の中で記録を読み直す（古い記録で上書きして、ほかのタブの進み具合を消さないため）
//   Store.grade()                           全アプリ共通の「選んだ級」{ grade: "5"|"4"|"3", at: 選んだ時刻 }（まだないときは null）
//   Store.setGrade("4")                     級を選んだ（子どもが級のボタンを押した）ときだけ呼ぶ。ほかのアプリも次からこの級ではじまる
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
    thinkTraceSharedGrade: "選んだ級（全アプリ共通）",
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
    const seen = {}; // このタブが最後に読んだ・書いた中身（watch で、ほかのタブが変えたかをくらべる）
    function writeText(key, text) {
      if (!available) return false;
      try { storage.setItem(key, String(text)); seen[key] = String(text); return true; } catch (e) { fail(); return false; }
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

    // 全アプリ共通の「選んだ級」。級のボタンを押したときだけ書く（開いただけでは書かない）
    const GRADE_KEY = "thinkTraceSharedGrade", GRADES = ["5", "4", "3"];
    function grade() {
      const g = read(GRADE_KEY, null);
      if (!g || typeof g !== "object" || !GRADES.includes(g.grade)) return null;
      return { grade: g.grade, at: Number.isFinite(+g.at) ? +g.at : 0 };
    }
    function setGrade(g, now = Date.now()) {
      if (!GRADES.includes(String(g))) return false;
      return write(GRADE_KEY, { grade: String(g), at: now });
    }

    // ほかのタブがキーを書きかえたら知らせる。check() は、タブにもどってきたときなどに呼ぶ
    const watchers = new Map();
    function watch(key, fn) {
      if (!watchers.has(key)) watchers.set(key, new Set());
      watchers.get(key).add(fn);
      if (!(key in seen)) seen[key] = readText(key);
      return () => watchers.get(key).delete(fn);
    }
    function check(key) {
      for (const k of key ? [key] : [...watchers.keys()]) {
        const now = readText(k);
        if (now === seen[k]) continue;
        seen[k] = now;
        (watchers.get(k) || []).forEach(fn => { try { fn(); } catch (e) {} });
      }
    }

    return {
      KEYS, LEGACY_KEYS, grade, setGrade, watch, check,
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
    // ほかのタブが書きかえたとき・このタブにもどってきたときに、Store.watch の相手に知らせる
    root.addEventListener("storage", e => { if (e.key) root.Store.check(e.key); else root.Store.check(); });
    root.document.addEventListener("visibilitychange", () => { if (root.document.visibilityState === "visible") root.Store.check(); });
    root.addEventListener("pageshow", e => { if (e.persisted) root.Store.check(); });
  }
})(typeof window !== "undefined" ? window : globalThis);
