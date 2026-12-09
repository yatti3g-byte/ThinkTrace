// StudyDesk 共通の画面の部品：短いお知らせ（トースト）とダイアログ（ヘルプ・カードなど）
//
//   UI.toast("4級にしました")      画面の下に短いお知らせを出す（約3秒で消える。読み上げソフトにも伝わる）
//   UI.open("helpDlg")             ダイアログを開く（id か要素）。閉じたら、開く前に押したボタンにもどる
//   UI.close("helpDlg")            ダイアログを閉じる
//
// ページの <dialog> はどれも、次のように動く（ページの読み込み時に自動で設定する）：
// - 外側（暗いところ）を押す・Esc キー・data-close のボタンで閉じる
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
  function setup(d) {
    if (!d || d._sdReady) return;
    d._sdReady = true;
    d.addEventListener("click", e => {
      if (e.target === d) return d.close(); // 外側（暗いところ）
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
