// StudyDesk 共通のブランド表示：ヘッダーのロゴ・アプリ名と、フッターのアプリ一覧、記録を保存できないときのお知らせ
//
// 使い方：
//   ヘッダーに <div id="seriesBrand"></div>
//   ページの最後に <footer class="sd-foot" id="seriesFoot"><p class="sd-legal">英検®は…</p></footer>
//   <script src="../shared/series-nav.js?v=20261209" data-app="threestep"></script>（data-app は今いるアプリ。?v= は README の「版の番号」）
//
// 表記ルール（docs/BRAND.md）：
// - アプリの一覧はフッターだけに置く（ヘッダーにはリンクを置かない）。
// - 一覧はいつも同じ順番・同じ一言説明。表示しているアプリ自身は太字にして、リンクを付けない。
// - リンク先は、このファイルの場所から計算するので、どのフォルダのページからでも同じ書き方でよい。
(function (root) {
  "use strict";
  const me = document.currentScript;
  const current = me && me.dataset.app;
  // shared/series-nav.js の1つ上のフォルダが、StudyDesk のトップ
  const base = me ? new URL("../", me.src).href : "./";
  const SERIES = "StudyDesk";
  const SUPPORT_URL = "https://buymeacoffee.com/formnote";
  const SITE_URL = "https://yatti3g-byte.github.io/"; // 同じ作者のアプリは、どれも同じアドレスの中にある。同じタブで開く
  const DUGOUT_URL = SITE_URL + "DugoutTools/"; // 野球アプリのシリーズ DugoutTools の専用ページ
  // 同じ作者の、StudyDesk ではない学習アプリ。アプリの一覧（APPS）には入れず、フッターに1行で出す（docs/BRAND.md の6）。
  // 一言説明は、同じ作者のアプリの台帳（yatti3g-byte.github.io の apps.json）の tagline と同じにする
  const STUDY_LINKS = [
    { name: "LinkChain", desc: "中学の社会・理科・国語・英語をつながりで覚える一問一答", url: SITE_URL + "LinkChain/" },
    { name: "GeoDrill", desc: "地図で覚える中学の世界地理", url: SITE_URL + "GeoDrill/" },
  ];
  // group：フッターの一覧の見出し（「教科：学ぶこと」）。一覧はこの配列の順にならべ、同じ group が続くところを1つのまとまりにする。
  // 順番は、グループの中で基本から・短い時間でできるものから（docs/BRAND.md の3。Brief #129）。漢字のアプリは「漢字：〜」のグループ（英語のあと）
  // mark：ロゴのカードに描く形（下の MARKS のどれか。アプリの仕組みを表す。docs/BRAND.md の4。Brief #129）
  const APPS = [
    { id: "thinktrace", name: "ThinkTrace", desc: "どこに注目すれば解けるかを練習する問題", path: "", mark: "target", group: "英語：読む・文法" },
    { id: "threestep", name: "ThreeStep", desc: "1回3文ずつ、英文を読む練習", path: "reading/", mark: "lines", group: "英語：読む・文法" },
    { id: "grammarscout", name: "GrammarScout", desc: "英文の中のまちがいを1つ見つけて、正しく直すパズル", path: "scout/", mark: "magnifier", group: "英語：読む・文法" },
    { id: "cluebridge", name: "ClueBridge", desc: "2つのヒントの両方とつながる英単語を選ぶパズル", path: "bridge/", mark: "bridge", group: "英語：単語の意味とつながり" },
    { id: "groupbundle", name: "GroupBundle", desc: "16個の英単語を4つのなかまに分けるパズル", path: "bundle/", mark: "four", group: "英語：単語の意味とつながり" },
    { id: "wordsphere", name: "WordSphere", desc: "A〜Zの26文字で英単語をつづるクイズ", path: "sphere/", mark: "ring", group: "英語：つづりのパズル" },
    { id: "lettertrail", name: "LetterTrail", desc: "1文字ずつ変えて、英単語をつないでいくパズル", path: "trail/", mark: "steps", group: "英語：つづりのパズル" },
    { id: "squareknot", name: "SquareKnot", desc: "12文字をしりとりで使い切る英単語パズル", path: "knot/", mark: "knot", group: "英語：つづりのパズル" },
    { id: "wordnexus", name: "WordNexus", desc: "9枚の文字でいちばん長い英単語を作るパズル", path: "nexus/", mark: "nine", group: "英語：つづりのパズル" },
    { id: "kanjimend", name: "KanjiMend", desc: "文の中の漢字のまちがいを1つ見つけて、正しい字に直すパズル", path: "kanji/mend/", mark: "mend", group: "漢字：字の使い分け" },
  ];
  const BLUE = "#315fce", NAVY = "#101a2c";

  // ロゴの形（カードの上に白で描く。64×64 の中で、カードは x10〜54・y4〜44）。字は使わない
  const LINE = 'stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const dot = (x, y, r = 2.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
  const box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.6" fill="#fff"/>`;
  const MARKS = {
    target: `<circle cx="32" cy="24" r="11" ${LINE}/>${dot(32, 24, 3.2)}`, // 的＝注目する所（ThinkTrace）
    lines: `<path d="M20 15H44M20 24H44M20 33H36" ${LINE}/>`, // 3本の線＝3文（ThreeStep）
    magnifier: `<circle cx="29" cy="21" r="8" ${LINE}/><path d="M35 27L42 34" ${LINE}/>`, // 虫めがね＝まちがいを見つける（GrammarScout）
    bridge: `<path d="M18 32Q32 10 46 32" ${LINE}/>${dot(18, 32, 3)}${dot(46, 32, 3)}`, // 2つの点をつなぐ橋（ClueBridge）
    four: box(19, 12, 11, 10) + box(34, 12, 11, 10) + box(19, 26, 11, 10) + box(34, 26, 11, 10), // 4つのなかま（GroupBundle）
    ring: [0, 1, 2, 3, 4, 5, 6, 7].map(i => dot((32 + 12 * Math.cos(i * Math.PI / 4)).toFixed(1), (24 + 12 * Math.sin(i * Math.PI / 4)).toFixed(1))).join(""), // A〜Z の輪（WordSphere）
    steps: `<path d="M18 34H26V26H34V18H42" ${LINE}/>${dot(42, 13)}`, // 1文字ずつ進む階段（LetterTrail）
    knot: `<rect x="20" y="12" width="24" height="24" rx="2" ${LINE}/><path d="M20 12L44 36" ${LINE}/>`, // 4辺をつなぐ（SquareKnot）
    nine: [0, 1, 2].map(r => [0, 1, 2].map(c => box(19 + c * 10, 11 + r * 10, 7, 7)).join("")).join(""), // 9枚の文字（WordNexus）
    mend: `<rect x="17" y="10" width="18" height="18" rx="2" ${LINE}/><path d="M30 31L36 37L47 22" ${LINE}/>`, // 字のわくと、直したしるし（KanjiMend）
  };

  // ロゴ：机の上のカード。mark を指定すると、大きなカード1枚にその形（アプリのロゴ）、
  // 指定しないと4枚のカードがすべて濃い青（StudyDesk のロゴ）。
  function logo(mark, size, label) {
    const cards = MARKS[mark]
      ? `<rect x="10" y="4" width="44" height="40" rx="6" fill="${BLUE}"/>${MARKS[mark]}`
      : [[8, 4], [34, 4], [8, 26], [34, 26]].map(([x, y]) => `<rect x="${x}" y="${y}" width="22" height="18" rx="4" fill="${BLUE}"/>`).join("");
    const desk = `<rect x="2" y="48" width="60" height="7" rx="3" fill="${NAVY}"/><rect x="8" y="53" width="6" height="9" rx="2" fill="${NAVY}"/><rect x="50" y="53" width="6" height="9" rx="2" fill="${NAVY}"/>`;
    const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" ${a11y}>${cards}${desk}</svg>`;
  }

  const CSS = `
  .sd-brand{display:flex;align-items:center;gap:10px;min-width:0}
  .sd-brand svg{flex:none;display:block}
  .sd-brand b{display:block;font-size:18px;font-weight:850;line-height:1.15;color:var(--navy,#101a2c);letter-spacing:-.01em}
  .sd-brand small{display:block;font-size:11px;font-weight:700;color:var(--muted,#68758a);line-height:1.3}
  .sd-foot{margin:34px 0 0;padding:20px 12px 8px;border-top:1px solid var(--line,#e4e9f1);text-align:left;color:var(--muted,#68758a);font-size:12px;line-height:1.6}
  .sd-foot>*{max-width:640px;margin-left:auto;margin-right:auto}
  .sd-foot p{margin-top:0;margin-bottom:6px}
  .sd-foot .sd-title{font-size:13px;font-weight:800;color:var(--ink,#172033);margin:0 auto 2px}
  .sd-apps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;max-width:640px;margin:4px auto 10px;padding:0;list-style:none}
  .sd-foot .sd-group{max-width:640px;margin:10px auto 0;font-size:12px;font-weight:700;color:var(--muted,#68758a)}
  .sd-foot .sd-study-head{margin-bottom:2px}
  .sd-foot .sd-study{margin:0 0 8px;padding:0 0 0 1em;list-style:disc}
  .sd-foot .sd-study li{margin:0 0 2px}
  .sd-foot .sd-more{margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#e4e9f1)}
  .sd-foot .sd-legal,.sd-foot .sd-updated,.sd-foot .sd-legal~p{font-size:11px;margin-bottom:2px}
  .sd-apps a,.sd-apps span{display:flex;align-items:center;gap:10px;min-height:48px;box-sizing:border-box;height:100%;padding:8px 12px;border-radius:14px;border:1px solid var(--line,#e4e9f1);background:#fff;text-decoration:none;color:var(--ink,#172033)}
  .sd-apps a:hover{border-color:#9db4ef}
  .sd-apps b{display:block;font-size:13px;font-weight:800;line-height:1.3}
  .sd-apps small{display:block;font-size:11px;font-weight:600;line-height:1.4;color:var(--muted,#68758a)}
  .sd-apps span{background:#eef2fa;border-color:#c9d6f3}
  .sd-apps em{font-style:normal;font-size:10px;font-weight:800;color:var(--blue,#315fce);margin-left:4px}
  .sd-apps svg{flex:none}
  .sd-foot .sd-support{color:var(--blue,#315fce);font-weight:750;text-decoration:none}
  .sd-foot .sd-support:hover{text-decoration:underline}
  .sd-foot .sd-portal,.sd-foot .sd-study-link{color:var(--muted,#68758a);font-weight:700;text-decoration:none}
  .sd-foot .sd-portal b,.sd-foot .sd-study-link b{color:var(--ink,#172033)}
  .sd-foot .sd-portal:hover,.sd-foot .sd-study-link:hover{text-decoration:underline}
  .sd-foot .sd-legal{font-size:11px}
  .sd-foot .sd-home{color:inherit;text-decoration:none}.sd-foot .sd-home:hover{text-decoration:underline}
  .sd-warn{margin:0 0 14px;padding:10px 14px;border-radius:12px;background:var(--amberbg,#fff4df);color:var(--amber,#a86a13);font-size:13px;font-weight:700;line-height:1.6}
  /* スマホ：1行目にアプリ名と連続記録、2行目にそのアプリの道具（級・音・遊び方など） */
  @media(max-width:600px){
    .sd-apps small,.sd-apps em,.sd-foot .sd-d{display:none}
    .sd-apps a,.sd-apps span{gap:8px;padding:6px 10px;min-height:44px}
    .sd-head{row-gap:8px!important;column-gap:8px!important;justify-content:flex-start!important}
    .sd-head .header-right{display:contents}
    .sd-head>*,.sd-head .header-right>*{order:3}
    .sd-head>.sd-brand{order:0}
    .sd-head #streakBtn{order:1;margin-left:auto}
    .sd-head::after{content:"";flex-basis:100%;order:2;height:0}
  }`;

  function render() {
    if (!document.getElementById("sd-style")) {
      const s = document.createElement("style"); s.id = "sd-style"; s.textContent = CSS; document.head.appendChild(s);
    }
    const app = APPS.find(a => a.id === current);
    const brand = document.getElementById("seriesBrand");
    if (brand && app) {
      brand.className = "sd-brand";
      if (brand.parentElement && brand.parentElement.tagName === "HEADER") brand.parentElement.classList.add("sd-head");
      brand.innerHTML = `${logo(app.mark, 40)}<div><b>${app.name}</b><small>${SERIES}</small></div>`;
    }
    const foot = document.getElementById("seriesFoot");
    if (foot && !foot.querySelector(".sd-apps")) {
      const item = a => {
        const inner = `${logo(a.mark, 30)}<div><b>${a.name}${a.id === current ? "<em>いまここ</em>" : ""}</b><small>${a.desc}</small></div>`;
        return a.id === current ? `<li><span aria-current="page">${inner}</span></li>` : `<li><a href="${base}${a.path}">${inner}</a></li>`;
      };
      // グループ（group）ごとに、見出しと一覧を出す
      const groups = [];
      for (const a of APPS) { const last = groups[groups.length - 1]; if (last && last.name === a.group) last.apps.push(a); else groups.push({ name: a.group, apps: [a] }); }
      const items = groups.map(g => `<p class="sd-group">${g.name}</p><ul class="sd-apps">${g.apps.map(item).join("")}</ul>`).join("");
      // スマホ幅では、一言説明（small・.sd-d）を出さず、アプリ名だけを2列にならべる（フッターを短くするため）
      // 見出しは、英語と漢字のアプリをならべた入り口ページ（home/）へのリンク
      const head = `<nav aria-label="${SERIES}のアプリ"><p class="sd-title"><a class="sd-home" href="${base}home/">${SERIES}のアプリ</a></p>${items}</nav>`
        + `<div class="sd-more"><p><a class="sd-support" href="${SUPPORT_URL}" target="_blank" rel="noopener">☕ ${SERIES}を応援する</a></p>`
        + `<p class="sd-study-head">同じ作者のアプリ・サイト</p><ul class="sd-study">`
        + STUDY_LINKS.map(a => `<li><a class="sd-study-link" href="${a.url}"><b>${a.name}</b><span class="sd-d">（${a.desc}）</span></a></li>`).join("")
        + `<li><a class="sd-portal" href="${DUGOUT_URL}"><b>DugoutTools</b><span class="sd-d">（野球のアプリ集）</span></a></li></ul>`
        + (/^\d{4}-\d{2}-\d{2}$/.test(foot.dataset.updated || "") ? `<p class="sd-updated">更新日 <time datetime="${foot.dataset.updated}">${foot.dataset.updated}</time></p>` : "") + `</div>`; // 更新日：公開中の画面が新しい版かを確かめるため
      foot.insertAdjacentHTML("afterbegin", head);
    }
  }
  // 記録を保存できないとき（プライベートモードや、保存をとめる設定など）は、ヘッダーの下で知らせる
  function showSaveNotice() {
    if (document.getElementById("sdWarn")) return;
    const p = document.createElement("p");
    p.id = "sdWarn"; p.className = "sd-warn"; p.setAttribute("role", "status");
    p.textContent = "このブラウザでは、学習の記録を保存できません。おうちの人に、ブラウザの設定（プライベートモードなど）を見てもらってね。";
    const brand = document.getElementById("seriesBrand");
    const head = brand && brand.closest("header");
    if (head) head.after(p); else document.body.prepend(p);
  }
  function watchSave() { if (root.Store) root.Store.onFail(showSaveNotice); }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchSave); else watchSave();

  // インターネットにつながっていないときも開けるように、サービスワーカー（StudyDesk のトップの sw.js）を登録する
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    root.addEventListener("load", () => { navigator.serviceWorker.register(base + "sw.js").catch(() => {}); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render();
  root.SeriesNav = { series: SERIES, apps: APPS, logo, render };
})(window);
