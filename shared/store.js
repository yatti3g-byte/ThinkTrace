// StudyDesk 共通の保存と読み込み（ブラウザの localStorage）
//
// 9つのアプリは、保存と読み込みをすべてこの Store を通して行う（localStorage を直接さわらない）。
//   Store.read("threeStepV1", {})          保存した JSON を読む。ないとき・読めないときは fallback
//   Store.write("threeStepV1", st)          JSON にして保存する。保存できたら true
//   Store.readText("thinkTraceGrade")       文字のまま読む（ないときは null）
//   Store.writeText("thinkTraceGrade", "4") 文字のまま保存する
//   Store.available                         この画面で保存できるか
//   Store.onFail(fn)                        保存に失敗したら1回だけ知らせる（series-nav.js が画面にお知らせを出す）
//   Store.watch("threeStepV1", fn)         ほかのタブ（別のアプリ・同じアプリ）がこのキーを書きかえたら fn() を呼ぶ。
//                                           タブにもどってきたとき（スマホで裏にあったタブなど）にも確かめる。
//                                           ページは fn の中で記録を読み直す（古い記録で上書きして、ほかのタブの進み具合を消さないため）
//   Store.exportAll()                      バックアップ：9つのアプリの記録を1つのオブジェクトにまとめる（ファイルに書き出す用）
//   Store.importAll(バックアップ)            バックアップの記録に置きかえる。置きかえる前の記録は thinkTraceBeforeRestore に残す
//   Store.undoImport()                     読み込む前の記録にもどす（Store.canUndoImport() で、もどせるか分かる）
//   Store.grade()                           全アプリ共通の「選んだ級」{ grade: "5"|"4"|"3", at: 選んだ時刻 }（まだないときは null）
//   Store.setGrade("4")                     級を選んだ（子どもが級のボタンを押した）ときだけ呼ぶ。ほかのアプリも次からこの級ではじまる
//   Store.kanjiGrade()                      漢字のアプリ共通の「選んだ漢検の級」{ grade: "4"|"3"|"p2", at }（まだないときは null）。英検の級とは別
//   Store.setKanjiGrade("3")                漢検の級を選んだ（級のボタンを押した）ときだけ呼ぶ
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
    thinkTraceStudyV1: "連続記録・シールド・今日の学習回数（全アプリ共通）",
    thinkTraceGrade: "ThinkTrace で選んだ級",
    thinkTraceV4: "ThinkTrace の記録",
    threeStepV1: "ThreeStep の記録と設定",
    wordSphereV1: "WordSphere の設定と自己ベスト",
    wordNexusV1: "WordNexus の設定と自己ベスト",
    groupBundleV1: "GroupBundle の記録（級ごとのクリア数など）",
    squareKnotV1: "SquareKnot の記録（級ごとのクリア数など）",
    clueBridgeV1: "ClueBridge の記録（正解数・自己ベスト・まちがえた問題など）",
    letterTrailV1: "LetterTrail の記録（クリアした問題・★・今日のパズルなど）",
    grammarScoutV1: "GrammarScout の記録（問題ごとの正解・まちがえた問題など）",
    wordCardsV1: "単語カード（WordSphere・WordNexus・GroupBundle・SquareKnot・ClueBridge・LetterTrail で共通）",
    thinkTraceSfxMuted: "効果音を消しているか（全アプリ共通）",
    thinkTraceSharedGrade: "選んだ級（全アプリ共通）",
    thinkTraceAIPersonaV1: "AIパートナーのキャラクター設定",
    kanjiGradeV1: "選んだ漢検の級（漢字のアプリで共通。英検の級とは別）",
    kanjiCardsV1: "漢字カード（漢字のアプリで共通。単語カードとは別）",
    kanjiMendV1: "KanjiMend の問題ごとの正解・まちがえた問題など",
    thinkTraceBeforeRestore: "バックアップを読み込む前の記録（もとにもどす用。バックアップには入れない）",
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

    // 漢字のアプリ共通の「選んだ漢検の級」。英検の級（thinkTraceSharedGrade）とは別に持つ
    const KANJI_GRADE_KEY = "kanjiGradeV1", KANJI_GRADES = ["4", "3", "p2"];
    function kanjiGrade() {
      const g = read(KANJI_GRADE_KEY, null);
      if (!g || typeof g !== "object" || !KANJI_GRADES.includes(g.grade)) return null;
      return { grade: g.grade, at: Number.isFinite(+g.at) ? +g.at : 0 };
    }
    function setKanjiGrade(g, now = Date.now()) {
      if (!KANJI_GRADES.includes(String(g))) return false;
      return write(KANJI_GRADE_KEY, { grade: String(g), at: now });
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

    // ---- バックアップ（書き出し・読み込み） ----
    // 中身は、保存されている文字をそのまま入れる（形を変えないので、どの版の記録でもそのままもどせる）
    const FORMAT = "studydesk-backup", RESTORE_KEY = "thinkTraceBeforeRestore";
    const backupKeys = () => [...Object.keys(KEYS), ...Object.keys(LEGACY_KEYS)].filter(k => k !== RESTORE_KEY);
    function exportAll(now = Date.now()) {
      const data = {};
      for (const k of backupKeys()) { const raw = readText(k); if (raw != null) data[k] = raw; }
      return { format: FORMAT, version: 1, exportedAt: new Date(now).toISOString(), data };
    }
    // キーごとの中身の形（読み込む前に確かめる。形がちがうものを保存すると、アプリが動かなくなるため）
    const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
    const json = test => raw => { try { return test(JSON.parse(raw)); } catch (e) { return false; } };
    const SHAPES = {
      thinkTraceStudyV1: json(v => isObj(v) && (v.days === undefined || isObj(v.days))),
      thinkTraceV4: json(isObj), thinkTraceV3: json(isObj), thinkTraceV2: json(isObj),
      thinkTraceProgress: json(isObj), thinkEnglishProgress: json(isObj),
      threeStepV1: json(v => isObj(v) && (v.solved === undefined || Array.isArray(v.solved)) && (v.qs === undefined || isObj(v.qs))),
      wordSphereV1: json(v => isObj(v) && (v.best === undefined || isObj(v.best))),
      wordNexusV1: json(v => isObj(v) && (v.best === undefined || isObj(v.best))),
      wordCardsV1: json(v => isObj(v) && (v.words === undefined || isObj(v.words))),
      groupBundleV1: json(v => isObj(v) && ["played", "cleared", "perfect", "daily"].every(k => v[k] === undefined || isObj(v[k]))),
      squareKnotV1: json(v => isObj(v) && ["played", "cleared", "par", "daily"].every(k => v[k] === undefined || isObj(v[k]))),
      clueBridgeV1: json(v => isObj(v) && ["best", "daily"].every(k => v[k] === undefined || isObj(v[k])) && (v.wrong === undefined || Array.isArray(v.wrong))),
      letterTrailV1: json(v => isObj(v) && ["cleared", "stars"].every(k => v[k] === undefined || Array.isArray(v[k])) && ["seen", "daily"].every(k => v[k] === undefined || isObj(v[k]))),
      grammarScoutV1: json(v => isObj(v) && ["qs", "seen"].every(k => v[k] === undefined || isObj(v[k]))),
      thinkTraceSharedGrade: json(v => isObj(v) && ["5", "4", "3"].includes(v.grade)),
      kanjiGradeV1: json(v => isObj(v) && ["4", "3", "p2"].includes(v.grade)),
      kanjiCardsV1: json(v => isObj(v) && (v.items === undefined || isObj(v.items))),
      kanjiMendV1: json(v => isObj(v) && (v.qs === undefined || isObj(v.qs))),
      thinkTraceAIPersonaV1: json(v => isObj(v) && ["先生", "同級生", "先輩", "ライバル"].includes(v.relation) && ["やさしい", "厳しめ", "毒舌だけど褒め上手", "熱血", "冷静・論理的", "褒め上手"].includes(v.personality) && ["標準語", "関西弁", "友達のようなタメ口", "丁寧な敬語", "ギャル口調"].includes(v.tone) && typeof v.name === "string" && v.name.length <= 16),
      thinkTraceGrade: raw => ["5", "4", "3"].includes(raw),
      thinkTraceSfxMuted: raw => raw === "0" || raw === "1",
    };
    const MAX_BACKUP = 4 * 1024 * 1024; // 4MB（ブラウザの保存場所はふつう 5MB くらい）
    // バックアップとして正しいかを確かめる。正しければ { ok: true, data, exportedAt }、ちがえば { ok: false, error: 子ども・おうちの人向けの文 }
    function checkBackup(obj) {
      const bad = error => ({ ok: false, error });
      if (!obj || typeof obj !== "object" || obj.format !== FORMAT) return bad("StudyDesk の記録のファイルではありません。");
      if (obj.version !== 1) return bad("このファイルは、新しい版の StudyDesk で書き出されたため読み込めません。ページを開き直してから、もう一度ためしてください。");
      if (!obj.data || typeof obj.data !== "object") return bad("ファイルの中身がこわれています。");
      const keys = backupKeys(), data = {};
      for (const [k, v] of Object.entries(obj.data)) {
        if (!keys.includes(k)) continue; // 知らない項目は読まない
        if (typeof v !== "string") return bad("ファイルの中身がこわれています。");
        const shape = SHAPES[k];
        if (!shape || !shape(v)) {
          if (k in LEGACY_KEYS) continue; // 昔のキーは引き継ぎに読むだけなので、形がちがえば読みとばす
          return bad(`ファイルの中身がこわれています（${KEYS[k] || k}）。`);
        }
        data[k] = v;
      }
      if (!Object.keys(data).length) return bad("このファイルには記録が入っていません。");
      if (Object.values(data).reduce((n, v) => n + v.length, 0) > MAX_BACKUP) return bad("ファイルが大きすぎて読み込めません。");
      return { ok: true, data, exportedAt: typeof obj.exportedAt === "string" ? obj.exportedAt : null };
    }
    // 記録をそっくり置きかえる（ファイルにないキーは消す。まざらないように）
    // 先に、ファイルにないキーを消して場所をあけてから書く（容量不足で失敗しにくくするため）
    function replaceAll(data) {
      for (const k of backupKeys()) {
        if (k in data) continue;
        try { storage.removeItem(k); seen[k] = null; } catch (e) { return false; }
      }
      for (const k of backupKeys()) if (k in data && !writeText(k, data[k])) return false;
      return true;
    }
    function importAll(obj, now = Date.now()) {
      if (!available) return { ok: false, error: "このブラウザでは、記録を保存できません。" };
      const c = checkBackup(obj); if (!c.ok) return c;
      // 置きかえる前の記録を残しておく（まちがえて読み込んでも、もどせるように）
      if (!writeText(RESTORE_KEY, JSON.stringify(exportAll(now)))) return { ok: false, error: "保存する場所がいっぱいで、読み込めませんでした。" };
      if (!replaceAll(c.data)) {
        // もどせたかどうかを、そのまま伝える（もどせなかったのに「もどしました」と言わない）
        if (undoImport()) return { ok: false, error: "保存する場所が足りず、途中で読み込めなくなりました。記録は読み込む前の状態にもどしました。" };
        return { ok: false, partial: true, error: "保存する場所が足りず、途中で読み込めなくなりました。記録の一部だけが置きかわっているかもしれません。ほかのタブを閉じてから「読み込む前の記録にもどす」を押してください。" };
      }
      return { ok: true, count: Object.keys(c.data).length, exportedAt: c.exportedAt };
    }
    function canUndoImport() { return !!readText(RESTORE_KEY); }
    // 読み込む前の記録は、この端末で書いたものなので、形の確かめはせずに、そのままもどす
    function undoImport() {
      const before = read(RESTORE_KEY, null);
      if (!isObj(before) || before.format !== FORMAT || !isObj(before.data)) return false;
      const data = {};
      for (const k of backupKeys()) if (typeof before.data[k] === "string") data[k] = before.data[k];
      if (!replaceAll(data)) return false; // もどす用の記録は消さずに残す（もう一度ためせるように）
      try { storage.removeItem(RESTORE_KEY); seen[RESTORE_KEY] = null; } catch (e) {}
      return true;
    }

    return {
      KEYS, LEGACY_KEYS, grade, setGrade, kanjiGrade, setKanjiGrade, watch, check, exportAll, checkBackup, importAll, canUndoImport, undoImport,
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
