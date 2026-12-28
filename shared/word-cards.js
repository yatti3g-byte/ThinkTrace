// StudyDesk 共通の「単語カード」（WordSphere・WordNexus・GroupBundle・SquareKnot・ClueBridge・LetterTrail）
//
// 6つの単語アプリは、同じ単語リスト（shared/words.js）を使う。どのアプリで正解した単語も、
// 1つの単語カードにまとめる。記録は localStorage の "wordCardsV1" に1つだけ置き、6つのアプリで共有する。
//
// 使い方：
//   <script src="../shared/word-cards.js?v=…"></script>   （store.js・words.js・speech.js・ui.js のあと）
//   const cards = WordCards.mount({ button: document.getElementById("cardsBtn") }); // ボタンの <b data-cards> に枚数を出す
//   WordCards.record([{ word: "apple", result: "ok", app: "wordsphere" }]);
//     result："ok"（正解した）・"miss"（まちがえた・答えられなかった → 要復習）・"seen"（見ただけ。★は増えない）
//
// ★：正解した日の数（別の日にもう一度正解すると増える。最大3。ThreeStep の英文カードと同じ考え方）。
// 要復習：最後の結果が "miss" の単語。次に正解すると外れる。
//
// 保存データの形：{ v: 1, words: { 単語: { okDays: [日付], ok: 正解の回数, miss: まちがいの回数, review: true/false, seen: 最後に見た日, apps: [アプリ名] } } }
// 形を変えるときは、キー名を変えずに読み込み時に古い形を新しい形に直す（CLAUDE.md）。
(function (root) {
  "use strict";
  const KEY = "wordCardsV1", MAX_STARS = 3;
  const APPS = ["wordsphere", "wordnexus", "groupbundle", "squareknot", "cluebridge", "lettertrail"];
  const RESULTS = ["ok", "miss", "seen"];

  // 記録の読み書き（テストでは storage と today をさしかえる）
  function create({ store, today }) {
    const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
    const num = v => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0);
    const isDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
    function entry(raw) {
      const e = isObj(raw) ? raw : {};
      return {
        okDays: Array.isArray(e.okDays) ? e.okDays.filter(isDay).slice(-MAX_STARS) : [],
        ok: num(e.ok), miss: num(e.miss), review: e.review === true,
        seen: isDay(e.seen) ? e.seen : null,
        apps: Array.isArray(e.apps) ? e.apps.filter(a => APPS.includes(a)) : [],
      };
    }
    function read() {
      const v = store.read(KEY, null);
      const words = {};
      if (isObj(v) && isObj(v.words)) for (const [w, e] of Object.entries(v.words)) if (/^[a-z]+$/.test(w)) words[w] = entry(e);
      return { v: 1, words };
    }
    // 保存の直前に読み直して足す（ほかのタブで増えたカードを、古い記録で消さないため）
    function record(list) {
      const items = (Array.isArray(list) ? list : [list]).filter(x => x && /^[a-z]+$/.test(x.word) && RESULTS.includes(x.result));
      if (!items.length) return { saved: true, added: [], up: [] };
      const data = read(), day = today(), added = [], up = [];
      for (const { word, result, app } of items) {
        const e = data.words[word] || entry(null), before = stars(e);
        e.seen = day;
        if (APPS.includes(app) && !e.apps.includes(app)) e.apps.push(app);
        if (result === "ok") {
          e.ok += 1; e.review = false;
          if (!e.okDays.includes(day)) e.okDays = [...e.okDays, day].slice(-MAX_STARS);
        } else if (result === "miss") { e.miss += 1; e.review = true; }
        data.words[word] = e;
        const after = stars(e);
        if (!before && after) added.push(word); else if (after > before) up.push(word);
      }
      return { saved: store.write(KEY, data), added, up };
    }
    const stars = e => Math.min(MAX_STARS, (e && e.okDays || []).length);
    return { read, record, stars };
  }

  // 「今日」は全アプリ共通の Study.today()（shared/study.js）。study.js より先に読み込まれても動くように、使うときに呼ぶ
  const api = root.Store ? create({ store: root.Store, today: () => root.Study.today() }) : null;

  // ---- 画面 ----
  const CSS = `
  .wc-dlg{width:min(520px,calc(100% - 24px))}
  .wc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:16px 18px;border-bottom:1px solid var(--line,#e4e9f1)}
  .wc-head h2{margin:0;font-size:16px}.wc-head p{margin:3px 0 0;font-size:11.5px;color:var(--muted,#68758a);line-height:1.6}
  .wc-x{border:0;background:#eef2fa;border-radius:50%;width:44px;height:44px;font-weight:800;color:#45536b;flex:none;cursor:pointer}
  .wc-body{padding:14px 18px 18px}
  .wc-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.wc-stats div{background:#f7f8fb;border-radius:12px;padding:10px 6px;text-align:center}
  .wc-stats b{display:block;font-size:20px;line-height:1.2}.wc-stats span{font-size:10.5px;color:var(--muted,#68758a);font-weight:700}
  .wc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 10px}
  .wc-tabs button{border:1px solid var(--line,#e4e9f1);background:#fff;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:750;color:#4a566c;min-height:36px;cursor:pointer;font-family:inherit}
  .wc-tabs button[aria-pressed="true"]{background:var(--navy,#101a2c);border-color:var(--navy,#101a2c);color:#fff}
  .wc-list{display:grid;gap:6px}
  .wc-item{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid var(--line,#e4e9f1);background:#fff;border-radius:12px;padding:8px 12px;cursor:pointer;font-family:inherit;color:var(--ink,#172238)}
  .wc-item:hover{border-color:#9db4ef}.wc-item div{flex:1;min-width:0}
  .wc-item b{font-family:Georgia,serif;font-size:16px}.wc-item p{margin:1px 0 0;font-size:12px;color:#45536b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wc-from{font-size:10px;color:#7b8799;margin-left:4px}
  .wc-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.wc-g{font-size:10px;font-weight:800;color:var(--blue,#315fce)}
  .wc-stars{color:#d69a35;letter-spacing:1px;font-size:12px;white-space:nowrap}.wc-stars .off{color:#d5dbe6}
  .wc-rev{font-size:10px;font-weight:800;color:var(--amber,#a86a13);background:var(--amberbg,#fff4df);border-radius:99px;padding:2px 7px}
  .wc-sp{color:#9aa5b6;flex:none}
  .wc-empty,.wc-note{font-size:12px;color:var(--muted,#68758a);margin:10px 0 0}
  .wc-practice{margin:12px 0;padding:14px;border:1px solid var(--line,#e4e9f1);border-radius:14px;background:#f7f8fb}
  .wc-practice[hidden]{display:none}.wc-practice-head{display:flex;justify-content:space-between;gap:8px;align-items:center}
  .wc-practice-count{font-size:11px;color:var(--muted,#68758a);font-weight:750}
  .wc-prompt{margin:12px 0 4px;font-size:23px;font-weight:850;text-align:center;color:var(--navy,#101a2c)}
  .wc-hint{text-align:center;font-size:15px;font-weight:800;letter-spacing:1px;color:var(--blue,#315fce)}
  .wc-example{margin:7px 0 0;text-align:center;font-size:13px;color:#45536b}
  .wc-pos{text-align:center;font-size:12px;color:var(--muted,#68758a)}
  .wc-answer{display:flex;gap:7px;margin-top:12px}.wc-answer input{min-width:0;flex:1;border:1px solid var(--line,#d8deea);border-radius:10px;padding:10px 12px;font:inherit;font-size:16px}
  .wc-action{min-height:42px;border:0;border-radius:10px;padding:8px 14px;background:var(--blue,#315fce);color:#fff;font:inherit;font-weight:800;cursor:pointer}
  .wc-action.secondary{background:#e9eef9;color:var(--navy,#101a2c)}
  .wc-feedback{margin:10px 0 0;text-align:center;font-size:13px;font-weight:800}
  .wc-feedback.good{color:#23734b}.wc-feedback.bad{color:#a85b19}
  .wc-practice-actions{display:flex;gap:8px;margin-top:10px}.wc-practice-actions button{flex:1}`;

  const TABS = [["all", "すべて"], ["review", "要復習"], ["5", "5級"], ["4", "4級"], ["3", "3級"]];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const display = w => (w.proper ? w.word[0].toUpperCase() + w.word.slice(1) : w.word);
  // 派生語の法則は、単語と from から表示時に決める。辞書データには説明を重ねて持たない。
  const SUFFIX_RULES = [
    ["-ical", "〜に関する"], ["-able", "〜できる"], ["-ible", "〜できる"],
    ["-ful", "〜に満ちた"], ["-less", "〜がない"], ["-ness", "状態・性質"],
    ["-ment", "結果・行為"], ["-tion", "行為・結果"], ["-sion", "行為・結果"],
    ["-ity", "性質"], ["-er", "人"], ["-or", "人"], ["-ist", "人"], ["-ian", "人"],
    ["-al", "〜に関する"], ["-ous", "〜の性質がある"], ["-ive", "〜する性質がある"],
    ["-ence", "状態"], ["-ance", "状態"], ["-ly", "〜に（ようすを表す）"], ["-y", "〜のような"],
  ];
  const PREFIX_RULES = [["un-", "反対の意味"], ["dis-", "反対の意味"], ["im-", "反対の意味"], ["in-", "反対の意味"]];
  const NO_RULE = ["safety", "friendly"];
  function derivationRule(word, from) {
    if (!from || NO_RULE.includes(word)) return "";
    const prefix = PREFIX_RULES.find(([p]) => word.startsWith(p.slice(0, -1)) && word.slice(p.length - 1) === from);
    if (prefix) return prefix[0] + "：" + prefix[1];
    const suffix = SUFFIX_RULES.find(([s]) => word.endsWith(s.slice(1)));
    return suffix ? suffix[0] + "：" + suffix[1] : "";
  }
  const starHtml = n => `<span class="wc-stars" aria-label="★${n}">${"★".repeat(n)}<span class="off">${"★".repeat(MAX_STARS - n)}</span></span>`;

  function mount({ button } = {}) {
    if (!api) return { open() {}, refresh() {} };
    // words.js の WORDS は const なので window にはない。名前で読む（words.js をこのファイルより先に読み込むこと）
    const WORDS_ = typeof WORDS !== "undefined" ? WORDS : [];
    const byWord = new Map(WORDS_.map(w => [w.word, w]));
    let tab = "all", dlg = null, reviewSession = null, reviewIndex = 0, reviewFeedback = null;
    if (!document.getElementById("wcCss")) {
      const st = document.createElement("style"); st.id = "wcCss"; st.textContent = CSS; document.head.appendChild(st);
    }
    function build() {
      dlg = document.createElement("dialog");
      dlg.className = "sd-dialog wc-dlg"; dlg.id = "wcDlg"; dlg.setAttribute("aria-labelledby", "wcTitle");
      dlg.innerHTML = `<div class="wc-head"><div><h2 id="wcTitle">📖 単語カード</h2><p>WordSphere・WordNexus・GroupBundle・SquareKnot・ClueBridge・LetterTrail で正解した単語がカードになります。別の日にもう一度正解すると★が増えます（★3まで）。まちがえた単語は「要復習」になります。要復習タブから、意味を見て英語を入力して復習できます。</p></div><button class="wc-x" data-close aria-label="閉じる">✕</button></div>
        <div class="wc-body"><div class="wc-stats" id="wcStats"></div><div class="wc-tabs" id="wcTabs" role="group" aria-label="しぼりこみ"></div><div class="wc-practice" id="wcPractice" hidden></div><div class="wc-list" id="wcList"></div><p class="wc-note" id="wcNote"></p></div>`;
      document.body.appendChild(dlg);
      if (root.UI) root.UI.setup(dlg);
      dlg.addEventListener("keydown", e => {
        if (e.key === "Enter" && e.target && e.target.id === "wcReviewAnswer") {
          e.preventDefault(); checkReviewAnswer(false);
        }
      });
      dlg.addEventListener("click", e => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.wcTab) { tab = t.dataset.wcTab; reviewSession = null; reviewFeedback = null; render(); }
        else if (t.dataset.wcStart !== undefined) {
          reviewSession = reviewWords({ limit: 10 }).map(x => x.word); reviewIndex = 0; reviewFeedback = null; render();
          const input = dlg.querySelector("#wcReviewAnswer"); if (input) input.focus();
        } else if (t.dataset.wcCheck !== undefined) checkReviewAnswer(false);
        else if (t.dataset.wcSkip !== undefined) checkReviewAnswer(true);
        else if (t.dataset.wcNext !== undefined) {
          reviewIndex++; reviewFeedback = null;
          if (!reviewSession || reviewIndex >= reviewSession.length) reviewSession = null;
          render();
          const input = dlg.querySelector("#wcReviewAnswer"); if (input) input.focus();
        } else if (t.dataset.wcStop !== undefined) { reviewSession = null; reviewFeedback = null; render(); }
        else if (t.dataset.wcSay && root.Speech) root.Speech.speak(t.dataset.wcSay, { rate: 0.9 });
      });
    }
    function render() {
      const data = api.read();
      const known = Object.entries(data.words).filter(([w]) => byWord.has(w));
      const cards = known.filter(([, e]) => api.stars(e) > 0);
      const review = known.filter(([, e]) => e.review);
      if (button) { const b = button.querySelector("[data-cards]"); if (b) b.textContent = cards.length; button.setAttribute("aria-label", `単語カード（${cards.length}枚）`); }
      if (!dlg || !dlg.open) return;
      const starSum = cards.reduce((n, [, e]) => n + api.stars(e), 0);
      dlg.querySelector("#wcStats").innerHTML = `<div><b>${cards.length}</b><span>カード / ${WORDS_.length}語</span></div><div><b>${starSum}</b><span>★ / ${WORDS_.length * MAX_STARS}</span></div><div><b>${review.length}</b><span>要復習</span></div>`;
      dlg.querySelector("#wcTabs").innerHTML = TABS.map(([k, n]) => `<button data-wc-tab="${k}" aria-pressed="${k === tab}">${n}${k === "review" ? `（${review.length}）` : ""}</button>`).join("");
      let list = cards;
      if (tab === "review") list = review;
      else if (tab !== "all") list = cards.filter(([w]) => byWord.get(w).grade === tab);
      // 要復習を先に、そのあとは最近見た順
      list = [...list].sort((a, b) => (b[1].review - a[1].review) || String(b[1].seen).localeCompare(String(a[1].seen)) || a[0].localeCompare(b[0]));
      const practice = dlg.querySelector("#wcPractice"), listEl = dlg.querySelector("#wcList");
      if (reviewSession && reviewSession.length) {
        const word = reviewSession[reviewIndex], info = byWord.get(word);
        practice.hidden = false; listEl.hidden = true;
        if (!info) { reviewSession = null; practice.hidden = true; listEl.hidden = false; }
        else {
          const done = reviewFeedback, parts = splitMeaning(info.ja);
          const hint = word[0] + (word.length > 1 ? " " + Array(word.length - 1).fill("_").join(" ") : "") + "（" + word.length + "文字）";
          practice.innerHTML = '<div class="wc-practice-head"><span class="wc-practice-count">復習 ' + (reviewIndex + 1) + ' / ' + reviewSession.length + '</span><button class="wc-action secondary" data-wc-stop>一覧にもどる</button></div>'
            + '<div class="wc-prompt">' + esc(parts.meaning) + '</div><div class="wc-hint">' + esc(hint) + '</div>'
            + (parts.example ? '<div class="wc-example">例文：' + esc(parts.example) + '</div>' : '')
            + '<div class="wc-pos">' + esc(info.pos) + '・英語でつづってみよう</div>'
            + (done && !done.alternate ? '<p class="wc-feedback ' + (done.result === "ok" ? "good" : "bad") + '">' + (done.result === "ok" ? "正解！" : "正解は " + esc(word) + " だよ") + '</p><div class="wc-practice-actions"><button class="wc-action" id="wcNext" data-wc-next>' + (reviewIndex + 1 >= reviewSession.length ? "おわる" : "次の単語へ") + '</button></div>'
              : '<div class="wc-answer"><input id="wcReviewAnswer" type="text" inputmode="text" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="英単語を入力" placeholder="英単語を入力"><button class="wc-action" data-wc-check>答え合わせ</button></div>'
                + (done && done.alternate ? '<p class="wc-feedback" role="status">' + esc(done.message) + '</p>' : '')
                + '<div class="wc-practice-actions"><button class="wc-action secondary" data-wc-skip>わからない</button></div>');
        }
      } else {
        practice.hidden = !(tab === "review" && review.length);
        listEl.hidden = false;
        const count = Math.min(review.length, 10);
        practice.innerHTML = tab === "review" && review.length ? '<button class="wc-action" data-wc-start>苦手な単語を復習する（' + count + '語）</button>' : "";
      }
      listEl.innerHTML = list.length ? list.map(([w, e]) => {
        const info = byWord.get(w), n = api.stars(e);
        return `<button class="wc-item" data-wc-say="${esc(w)}" aria-label="${esc(display(info))}（${esc(info.ja)}）を読み上げる"><div><div class="wc-meta"><b lang="en">${esc(display(info))}</b>${starHtml(n)}<span class="wc-g">${info.grade}級</span>${e.review ? '<span class="wc-rev">要復習</span>' : ""}</div><p>${esc(info.pos)}・${esc(info.ja)}${info.from ? ` <small class="wc-from">（${esc(info.from)} から${derivationRule(w, info.from) ? `・${esc(derivationRule(w, info.from))}` : ""}）</small>` : ""}</p></div><span class="wc-sp" aria-hidden="true">🔈</span></button>`;
      }).join("") : `<p class="wc-empty">${tab === "review" ? "要復習の単語はありません。" : "まだカードがありません。単語のゲームで正解すると、ここにカードが集まります。"}</p>`;
      dlg.querySelector("#wcNote").textContent = reviewSession ? "意味を見て英語を入力します。まちがえた単語は、もう一度「要復習」に残ります。" : `カードになった単語は${cards.length}語です。単語を押すと発音が聞けます。`;
    }
    function checkReviewAnswer(skip) {
      if (!reviewSession || (reviewFeedback && !reviewFeedback.alternate)) return;
      const word = reviewSession[reviewIndex], input = dlg.querySelector("#wcReviewAnswer");
      const answer = input ? input.value.trim().toLowerCase() : "";
      if (!skip && !answer) { if (root.UI) root.UI.toast("英単語を入力してね"); return; }
      if (!skip && answer !== word) {
        const expected = byWord.get(word), candidate = byWord.get(answer);
        if (candidate && sharesMeaning(expected.ja, candidate.ja)) {
          reviewFeedback = { alternate: true, message: "その単語も合っているけど、ここでは " + word[0] + " で始まる単語だよ" };
          render();
          const retry = dlg.querySelector("#wcReviewAnswer"); if (retry) retry.focus();
          return;
        }
      }
      const result = !skip && answer === word ? "ok" : "miss";
      record({ word, result }); reviewFeedback = { result }; render();
      const next = dlg.querySelector("#wcNext"); if (next) next.focus();
    }
    function open() { if (!dlg) build(); if (root.UI) root.UI.open(dlg); else dlg.showModal(); render(); }
    if (button) button.addEventListener("click", open);
    if (root.Store && root.Store.watch) root.Store.watch(KEY, render); // ほかのタブで増えたカードも表示する
    root.addEventListener("wordcards", render); // このページで記録したとき
    render();
    return { open, refresh: render };
  }

  function splitMeaning(value) {
    const parts = String(value || "").split("：");
    return {
      meaning: parts[0].trim(),
      meanings: parts[0].replace(/[（(][^）)]*[）)]/g, "").split("、").map(x => x.trim()).filter(Boolean),
      example: parts.slice(1).join("：").trim()
    };
  }
  function sharesMeaning(a, b) {
    const left = splitMeaning(a).meanings;
    const right = splitMeaning(b).meanings;
    return left.some(x => right.includes(x));
  }

  function reviewWords({ grade = null, limit = Infinity } = {}) {
    if (!api) return [];
    const dictionary = typeof WORDS !== "undefined" ? WORDS : [];
    const byWord = new Map(dictionary.map(w => [w.word, w]));
    return Object.entries(api.read().words)
      .filter(([word, entry]) => entry.review && byWord.has(word) && (!grade || byWord.get(word).grade === String(grade)))
      .sort((a, b) => (b[1].miss - a[1].miss) || String(a[1].seen || "").localeCompare(String(b[1].seen || "")) || a[0].localeCompare(b[0]))
      .slice(0, Number.isFinite(limit) ? Math.max(0, limit) : Object.keys(api.read().words).length)
      .map(([word, entry]) => ({ ...byWord.get(word), word, review: { ...entry } }));
  }

  function record(list) {
    const r = api ? api.record(list) : { saved: false, added: [], up: [] };
    try { root.dispatchEvent(new CustomEvent("wordcards")); } catch (e) {}
    return r;
  }

  root.WordCards = { KEY, MAX_STARS, create, mount, record, reviewWords, read: () => (api ? api.read() : { v: 1, words: {} }), stars: e => (api ? api.stars(e) : 0) };
})(window);
