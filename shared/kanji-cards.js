// 漢字のアプリ共通の「漢字カード」の記録（Brief #133 の PR 5）。単語カード（wordCardsV1）とは別。
// 漢字のアプリが読み込む（KanjiMend から）。
//
//   <script src="../shared/kanji-cards.js?v=…"></script>   （store.js・study.js・kanji.js・jukugo.js のあと）
//   KanjiCards.record([{ item: "影響", result: "ok", app: "kanjiscout" }]);
//     item：熟語データ（shared/jukugo.js）の熟語か、漢字データ（shared/kanji.js）の1字
//     result："ok"（正解した）・"miss"（まちがえた・答えられなかった → 要復習）・"seen"（見ただけ。★は増えない）
//   KanjiCards.read()                          記録 { v: 1, items: { 語や字: { okDays, ok, miss, review, seen, apps } } }
//   KanjiCards.reviewItems({ grade, limit })   要復習の語や字（まちがいの多い順）。ほかのアプリの出題に使う
//   KanjiCards.mount({ button })                ヘッダーの 📖 ボタンで、漢字カードの画面（ダイアログ）を開く。
//                                              ボタンの中の [data-cards] に、カードの枚数を出す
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

  // ---- 漢字カードの画面（単語カードとは別の画面） ----
  const CSS = `
  .kc-dlg{width:min(520px,calc(100% - 24px))}
  .kc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:16px 18px;border-bottom:1px solid var(--line,#e4e9f1)}
  .kc-head h2{margin:0;font-size:16px}.kc-head p{margin:3px 0 0;font-size:11.5px;color:var(--muted,#68758a);line-height:1.6}
  .kc-x{border:0;background:#eef2fa;border-radius:50%;width:44px;height:44px;font-weight:800;color:#45536b;flex:none;cursor:pointer}
  .kc-body{padding:14px 18px 18px}
  .kc-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.kc-stats div{background:#f7f8fb;border-radius:12px;padding:10px 6px;text-align:center}
  .kc-stats b{display:block;font-size:20px;line-height:1.2}.kc-stats span{font-size:10.5px;color:var(--muted,#68758a);font-weight:700}
  .kc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 10px}
  .kc-tabs button{border:1px solid var(--line,#e4e9f1);background:#fff;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:750;color:#4a566c;min-height:44px;cursor:pointer;font-family:inherit}
  .kc-tabs button[aria-pressed="true"]{background:var(--navy,#101a2c);border-color:var(--navy,#101a2c);color:#fff}
  .kc-list{display:grid;gap:6px;margin:0;padding:0;list-style:none}
  .kc-item{border:1px solid var(--line,#e4e9f1);background:#fff;border-radius:12px;padding:8px 12px;color:var(--ink,#172238)}
  .kc-top{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.kc-top b{font-size:19px}.kc-r{font-size:12px;color:#45536b}
  .kc-item p{margin:2px 0 0;font-size:12px;color:#45536b;line-height:1.5}
  .kc-g{font-size:10px;font-weight:800;color:var(--blue,#315fce)}
  .kc-stars{color:#d69a35;letter-spacing:1px;font-size:12px;white-space:nowrap;margin-left:auto}.kc-stars .off{color:#d5dbe6}
  .kc-rev{font-size:10px;font-weight:800;color:var(--amber,#a86a13);background:var(--amberbg,#fff4df);border-radius:99px;padding:2px 7px}
  .kc-empty{font-size:12px;color:var(--muted,#68758a);margin:10px 0 0}`;
  const TABS = [["all", "すべて"], ["4", "4級"], ["3", "3級"], ["p2", "準2級"], ["review", "要復習"]];
  const GRADE_NAME = { "5": "小学校", "4": "4級", "3": "3級", p2: "準2級", "2": "2級" };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function mountFor(api) {
    return function mount({ button } = {}) {
      let tab = "all", dlg = null;
      if (!document.getElementById("kcCss")) { const st = document.createElement("style"); st.id = "kcCss"; st.textContent = CSS; document.head.appendChild(st); }
      function build() {
        dlg = document.createElement("dialog");
        dlg.className = "sd-dialog kc-dlg"; dlg.id = "kcDlg"; dlg.setAttribute("aria-labelledby", "kcTitle");
        dlg.innerHTML = `<div class="kc-head"><div><h2 id="kcTitle">📖 漢字カード</h2><p>漢字のアプリで正解した熟語がカードになります。別の日にもう一度正解すると★が増えます（★3まで）。まちがえた熟語は「要復習」になります。英語の単語カードとは別のカードです。</p></div><button class="kc-x" data-close aria-label="閉じる">✕</button></div>
          <div class="kc-body"><div class="kc-stats" id="kcStats"></div><div class="kc-tabs" id="kcTabs" role="group" aria-label="しぼりこみ"></div><ul class="kc-list" id="kcList"></ul></div>`;
        document.body.appendChild(dlg);
        if (root.UI) root.UI.setup(dlg);
        dlg.addEventListener("click", e => { const t = e.target.closest("button[data-kc-tab]"); if (t) { tab = t.dataset.kcTab; render(); } });
      }
      function render() {
        const items = Object.entries(api.read().items).map(([k, e]) => ({ k, e, info: lookup(k) })).filter(x => x.info);
        const cards = items.filter(x => api.stars(x.e) > 0), review = items.filter(x => x.e.review);
        if (button) { const b = button.querySelector("[data-cards]"); if (b) b.textContent = cards.length; button.setAttribute("aria-label", `漢字カード（${cards.length}枚）`); }
        if (!dlg || !dlg.open) return;
        const starSum = cards.reduce((n, x) => n + api.stars(x.e), 0);
        dlg.querySelector("#kcStats").innerHTML = `<div><b>${cards.length}</b><span>カード</span></div><div><b>${starSum}</b><span>★</span></div><div><b>${review.length}</b><span>要復習</span></div>`;
        dlg.querySelector("#kcTabs").innerHTML = TABS.map(([k, n]) => `<button type="button" data-kc-tab="${k}" aria-pressed="${k === tab}">${n}${k === "review" ? `（${review.length}）` : ""}</button>`).join("");
        let list = tab === "review" ? review : tab === "all" ? cards : cards.filter(x => x.info.grade === tab);
        list = [...list].sort((a, b) => (b.e.review - a.e.review) || String(b.e.seen).localeCompare(String(a.e.seen)) || a.k.localeCompare(b.k));
        const word = k => (root.KanjiRules && root.KanjiRules.word(k)) || null;
        dlg.querySelector("#kcList").innerHTML = list.length ? list.map(x => {
          const w = word(x.k), s = api.stars(x.e);
          return `<li class="kc-item"><div class="kc-top"><b>${esc(x.k)}</b>${w ? `<span class="kc-r">${esc(w.readings.map(r => r.r).join("・"))}</span>` : ""}<span class="kc-g">${GRADE_NAME[x.info.grade] || ""}</span>${x.e.review ? '<span class="kc-rev">要復習</span>' : ""}<span class="kc-stars" aria-label="★${s}">${"★".repeat(s)}<span class="off">${"★".repeat(MAX_STARS - s)}</span></span></div>${w ? `<p>${esc(w.imi)}</p>` : ""}</li>`;
        }).join("") : `<li class="kc-empty">${tab === "review" ? "要復習の熟語はありません。" : "まだカードがありません。問題に正解すると、熟語がカードになります。"}</li>`;
      }
      function open() { if (!dlg) build(); if (root.UI) root.UI.open(dlg.id); else dlg.showModal(); render(); }
      if (button) button.addEventListener("click", open);
      if (root.Store && root.Store.watch) root.Store.watch(KEY, render);
      render();
      return { open, refresh: render };
    };
  }

  root.createKanjiCards = create;
  if (root.Store) { root.KanjiCards = create({ store: root.Store, today: () => root.Study.today(), lookup }); root.KanjiCards.mount = mountFor(root.KanjiCards); }
})(typeof window !== "undefined" ? window : globalThis);
