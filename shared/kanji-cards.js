// 漢字のアプリ共通の「漢字カード」の記録（Brief #133 の PR 5）。単語カード（wordCardsV1）とは別。
// まだどのページも読み込んでいない。カードを見る画面は、最初の漢字のアプリといっしょに作る。
//
//   <script src="../shared/kanji-cards.js?v=…"></script>   （store.js・study.js・kanji.js・jukugo.js のあと）
//   KanjiCards.record([{ item: "影響", result: "ok", app: "kanjiscout" }]);
//     item：熟語データ（shared/jukugo.js）の熟語か、漢字データ（shared/kanji.js）の1字
//     result："ok"（正解した）・"miss"（まちがえた・答えられなかった → 要復習）・"seen"（見ただけ。★は増えない）
//   KanjiCards.read()                          記録 { v: 1, items: { 語や字: { okDays, ok, miss, review, seen, apps } } }
//   KanjiCards.reviewItems({ grade, limit })   要復習の語や字（まちがいの多い順）。ほかのアプリの出題に使う
//
// ★：正解した日の数（別の日にもう一度正解すると増える。最大3）。要復習：最後の結果が "miss" のもの。
// 単語カードと同じ考え方にする（CLAUDE.md の「単語カード」）。
// 形を変えるときは、キー名を変えずに読み込み時に古い形を新しい形に直す（CLAUDE.md）。
(function (root) {
  "use strict";
  const KEY = "kanjiCardsV1", MAX_STARS = 3;
  const RESULTS = ["ok", "miss", "seen"];
  const GRADES = ["5", "4", "3", "p2", "2"];

  // 記録の読み書き（テストでは store・today・知っている語や字の調べ方をさしかえる）
  function create({ store, today, lookup }) {
    const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
    const num = v => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0);
    const isDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
    const isApp = a => typeof a === "string" && /^[a-z]{1,30}$/.test(a);
    const isItem = s => typeof s === "string" && s.length > 0 && s.length <= 12;
    function entry(raw) {
      const e = isObj(raw) ? raw : {};
      return {
        okDays: Array.isArray(e.okDays) ? e.okDays.filter(isDay).slice(-MAX_STARS) : [],
        ok: num(e.ok), miss: num(e.miss), review: e.review === true,
        seen: isDay(e.seen) ? e.seen : null,
        apps: Array.isArray(e.apps) ? e.apps.filter(isApp) : [],
      };
    }
    function read() {
      const v = store.read(KEY, null);
      const items = {};
      if (isObj(v) && isObj(v.items)) for (const [k, e] of Object.entries(v.items)) if (isItem(k)) items[k] = entry(e);
      return { v: 1, items };
    }
    const stars = e => Math.min(MAX_STARS, (e && e.okDays || []).length);
    // 保存の直前に読み直して足す（ほかのタブで増えたカードを、古い記録で消さないため）。
    // 熟語データ・漢字データにない語や字は記録しない
    function record(list) {
      const all = (Array.isArray(list) ? list : [list]).filter(x => x && isItem(x.item) && RESULTS.includes(x.result) && lookup(x.item));
      if (!all.length) return { saved: true, added: [], up: [] };
      const data = read(), day = today(), added = [], up = [];
      for (const { item, result, app } of all) {
        const e = data.items[item] || entry(null), before = stars(e);
        e.seen = day;
        if (isApp(app) && !e.apps.includes(app)) e.apps.push(app);
        if (result === "ok") {
          e.ok += 1; e.review = false;
          if (!e.okDays.includes(day)) e.okDays = [...e.okDays, day].slice(-MAX_STARS);
        } else if (result === "miss") { e.miss += 1; e.review = true; }
        data.items[item] = e;
        const after = stars(e);
        if (!before && after) added.push(item); else if (after > before) up.push(item);
      }
      return { saved: store.write(KEY, data), added, up };
    }
    // 要復習の語や字。grade を入れると、その級までのものだけ（級は lookup が返す）
    function reviewItems({ grade = null, limit = Infinity } = {}) {
      const rank = g => GRADES.indexOf(g);
      return Object.entries(read().items)
        .filter(([k, e]) => e.review && lookup(k) && (!grade || rank(lookup(k).grade) <= rank(grade)))
        .sort((a, b) => (b[1].miss - a[1].miss) || String(a[1].seen || "").localeCompare(String(b[1].seen || "")) || a[0].localeCompare(b[0]))
        .slice(0, Number.isFinite(limit) ? Math.max(0, limit) : undefined)
        .map(([k, e]) => ({ item: k, grade: lookup(k).grade, review: { ...e } }));
    }
    return { read, record, stars, reviewItems };
  }

  // 知っている語や字：熟語データの熟語か、漢字データの字。{ grade } を返す
  function lookup(item) {
    const w = root.KanjiRules && root.KanjiRules.word(item);
    if (w) return { grade: w.grade };
    const data = typeof KanjiData !== "undefined" ? KanjiData : root.KanjiData;
    const k = data && [...item].length === 1 && data.get(item);
    return k ? { grade: k.grade } : null;
  }

  root.createKanjiCards = create;
  if (root.Store) root.KanjiCards = create({ store: root.Store, today: () => root.Study.today(), lookup });
})(typeof window !== "undefined" ? window : globalThis);
