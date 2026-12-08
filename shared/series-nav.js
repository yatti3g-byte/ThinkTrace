// ThinkTrace シリーズ共通の「アプリの切り替え」（ページのいちばん上に出す細い帯）
//
// 使い方：ページの好きな場所に <nav id="seriesNav"></nav> を置き、
//   <script src="../shared/series-nav.js" data-app="threestep"></script>
// のように読み込む（data-app は今いるアプリ）。リンク先は、このファイルの場所から計算するので、
// どのフォルダのページからでも同じ書き方でよい。
(function (root) {
  "use strict";
  const me = document.currentScript;
  const current = me && me.dataset.app;
  // shared/series-nav.js の1つ上のフォルダが、シリーズのトップ
  const base = me ? new URL("../", me.src).href : "./";
  const APPS = [
    { id: "thinktrace", name: "ThinkTrace", sub: "考え方", path: "", icon: "T" },
    { id: "threestep", name: "ThreeStep", sub: "3文を読む", path: "reading/", icon: "3" },
    { id: "wordsphere", name: "WordSphere", sub: "A〜Zをつづる", path: "sphere/", icon: "◎" },
    { id: "wordnexus", name: "WordNexus", sub: "長い単語を作る", path: "nexus/", icon: "▦" },
  ];
  const CSS = `
  .series-nav{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 14px;padding:2px}
  .series-nav::-webkit-scrollbar{display:none}
  .series-nav a{flex:none;display:flex;align-items:center;gap:7px;text-decoration:none;color:#45536b;background:#fff;border:1px solid var(--line,#e4e9f1);border-radius:99px;padding:5px 12px 5px 5px;font-size:12px;font-weight:750;line-height:1.2}
  .series-nav a:hover{border-color:#9db4ef}
  .series-nav i{font-style:normal;width:24px;height:24px;border-radius:50%;background:#eef2fa;color:var(--navy,#101a2c);display:grid;place-items:center;font-size:12px;font-weight:800}
  .series-nav small{display:block;font-size:10px;font-weight:700;color:var(--muted,#68758a)}
  .series-nav a[aria-current="page"]{background:var(--navy,#101a2c);border-color:var(--navy,#101a2c);color:#fff}
  .series-nav a[aria-current="page"] i{background:#fff}.series-nav a[aria-current="page"] small{color:#a9bee9}
  @media(max-width:600px){
    .series-nav{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;overflow:visible}
    .series-nav a{justify-content:center;text-align:center;padding:6px 2px;font-size:11px;border-radius:10px;flex-direction:column;gap:2px}
    .series-nav i{width:20px;height:20px;font-size:11px}
    .series-nav small{font-size:9px;white-space:nowrap;letter-spacing:-.03em}
  }`;

  function render() {
    const nav = document.getElementById("seriesNav");
    if (!nav) return;
    if (!document.getElementById("series-nav-style")) {
      const s = document.createElement("style"); s.id = "series-nav-style"; s.textContent = CSS; document.head.appendChild(s);
    }
    nav.className = "series-nav";
    nav.setAttribute("aria-label", "ThinkTrace シリーズのアプリ");
    nav.innerHTML = APPS.map(a => `<a href="${base}${a.path}"${a.id === current ? ' aria-current="page"' : ""}><i aria-hidden="true">${a.icon}</i><span>${a.name}<small>${a.sub}</small></span></a>`).join("");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render();
  root.SeriesNav = { apps: APPS, render };
})(window);
