// StudyDesk 共通の画面の部品：短いお知らせ（トースト）とダイアログ（ヘルプ・カードなど）
//
//   UI.toast("4級にしました")      画面の下に短いお知らせを出す（約3秒で消える。読み上げソフトにも伝わる）
//   UI.open("helpDlg")             ダイアログを開く（id か要素）。閉じたら、開く前に押したボタンにもどる
//   UI.close("helpDlg")            ダイアログを閉じる
//
// ページの <dialog> はどれも、次のように動く（ページの読み込み時に自動で設定する）：
// - 右上の ✕（data-close のボタン）・戻る（Android の戻るボタン、iPhone のスワイプなど）・Esc キー・外側（暗いところ）で閉じる
// - 入力や確認の画面（data-form を付けた所か、文字の入力欄が出ている間）は、外側を押しても閉じない（書きかけを消さないため）
// - 戻るは、いちばん上のダイアログだけを閉じる。もう一度戻ると、前のページへ行く（下の「戻るで閉じる」）
// - 閉じたら、開く前に押していたボタンにフォーカスをもどす（キーボードや読み上げソフトで迷わないように）
// 見た目は shared/base.css の .sd-toast・.sd-dialog。
(function (root) {
  "use strict";
  const TOAST_MS = 3200;
  let toastEl = null, toastTimer = null;

  function toast(msg, ms = TOAST_MS) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "sd-toast"; toastEl.id = "sdToast";
      toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite");
      toastEl.hidden = true;
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
  }

  const el = d => (typeof d === "string" ? document.getElementById(d) : d);

  // ---- 戻るで閉じる ----
  // 開くと履歴を1つ足し（アドレスは変えない）、✕ などで閉じたら足した分を戻す。DugoutTools の shared/popup.v1.js と同じ動き
  const KEY = "sdDialog";
  let stack = [], depth = 0, moving = 0, timer = 0, leaving = 0, scrollMode = "auto", canHistory = !!(window.history && history.pushState);
  const stateDepth = () => { const s = history.state; return s && typeof s === "object" && s[KEY] > 0 ? s[KEY] : 0; };
  function push() {
    const s = history.state && typeof history.state === "object" ? Object.assign({}, history.state) : {};
    try {
      // 履歴を戻したときに、ブラウザがスクロールの位置を開く前に戻さないようにする
      if (!depth) { scrollMode = history.scrollRestoration; history.scrollRestoration = "manual"; }
      s[KEY] = depth + 1; history.pushState(s, ""); depth++; return true;
    } catch (e) { canHistory = false; return false; }
  }
  // 足した履歴の数を、開いているダイアログの数にそろえる
  function settle() {
    if (!canHistory || moving || leaving) return;
    while (depth < stack.length) if (!push()) return;
    // 閉じてすぐ別のダイアログを開くことがあるので、少し待ってから戻す
    if (depth > stack.length && !timer) timer = setTimeout(() => {
      timer = 0;
      if (moving || leaving || depth <= stack.length) return;
      // 戻る処理の知らせ（popstate）が来ないときのために、時間でも元に戻す
      moving = setTimeout(() => { moving = 0; depth = stateDepth(); settle(); }, 1000);
      history.go(stack.length - depth);
    }, 0);
  }
  function sync() {
    stack = stack.filter(d => d.open && d.isConnected);
    dialogs.forEach(d => { if (d.open && d.isConnected && !stack.includes(d)) stack.push(d); });
    settle();
  }
  const dialogs = [];
  window.addEventListener("popstate", () => {
    depth = stateDepth();
    if (!depth) history.scrollRestoration = scrollMode;
    if (moving) { clearTimeout(moving); moving = 0; }                          // この部品が戻した分
    else while (stack.length > depth) { const d = stack.pop(); if (d.open) d.close(); } // 利用者が戻った分
    sync();
  });
  // 閉じるのと同時に別のページへ移る・読み込み直すとき：履歴を戻すと、その移動を取り消してしまうので戻さない
  const stay = () => { clearTimeout(leaving); leaving = 0; settle(); };
  const leave = () => { clearTimeout(leaving); leaving = setTimeout(stay, 3000); };
  window.addEventListener("beforeunload", leave);
  if (window.navigation && navigation.addEventListener) navigation.addEventListener("navigate", e => {
    if (e.navigationType !== "traverse" && !e.hashChange && !e.destination.sameDocument && e.downloadRequest == null) leave();
  });
  window.addEventListener("pageshow", e => { if (e.persisted) { depth = stateDepth(); stay(); } });
  // 開いたまま読み込み直したとき：ダイアログはもう無いので、足した分を戻す
  if (canHistory) depth = stateDepth();
  if (depth) window.addEventListener("load", settle);

  // 書きかけ・確認の途中か（外側を押しても閉じない）
  const isForm = d => d.matches("[data-form]") || [...d.querySelectorAll('[data-form],textarea,input:not([type="file"])')].some(x => x.offsetParent !== null);

  function setup(d) {
    if (!d || d._sdReady) return;
    d._sdReady = true;
    dialogs.push(d);
    new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ["open"] });
    if (d.open) sync();
    d.addEventListener("click", e => {
      if (e.target === d) { if (!isForm(d)) d.close(); return; } // 外側（暗いところ）
      const c = e.target.closest("[data-close]");
      if (c && c.closest("dialog") === d) d.close();
    });
    d.addEventListener("close", () => {
      const o = d._sdOpener; d._sdOpener = null;
      if (o && o.isConnected && typeof o.focus === "function") { try { o.focus({ preventScroll: true }); } catch (e) {} }
    });
  }
  function open(d) {
    d = el(d); if (!d) return;
    setup(d);
    if (d.open) return;
    const a = document.activeElement;
    d._sdOpener = a && a !== document.body ? a : null;
    d.showModal();
  }
  function close(d) { d = el(d); if (d && d.open) d.close(); }
  function setupAll() { document.querySelectorAll("dialog").forEach(setup); }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupAll); else setupAll();
  root.UI = { toast, open, close, setup };
})(window);
