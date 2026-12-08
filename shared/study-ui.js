// ThinkTrace シリーズ共通の「連続記録とシールド」の画面（shared/study.js の Study を表示する）
//
// 使い方：
//   <script src="../shared/study.js"></script>
//   <script src="../shared/study-ui.js"></script>
//   const ui = StudyUI.mount({ button: document.getElementById("streakBtn") });
//   ui.open();                     // ダイアログを開く
//   StudyUI.notify(Study.record("wordsphere", id, 3), toast);  // 記録の結果を知らせる（toast は文字を出す関数）
//
// ボタンの中に <b data-streak></b> と <b data-shields></b> があれば、数字を入れる。
// 見た目はページの CSS 変数（--navy・--blue・--line など）に合わせる。
(function (root) {
  "use strict";
  const CSS = `
  .sui-dlg{border:0;border-radius:20px;padding:0;width:min(440px,calc(100% - 32px));max-height:calc(100% - 48px);box-shadow:0 24px 60px rgba(16,26,44,.25);color:var(--ink,#172238);background:#fff}
  .sui-dlg::backdrop{background:rgba(16,26,44,.55)}
  .sui-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 18px;border-bottom:1px solid var(--line,#e4e9f1)}
  .sui-head h2{margin:0;font-size:16px}.sui-head p{margin:2px 0 0;font-size:11px;color:var(--muted,#68758a)}
  .sui-x{border:0;background:#eef2fa;border-radius:50%;width:44px;height:44px;font-weight:800;color:#45536b;flex:none;cursor:pointer}
  .sui-body{padding:16px 18px;display:grid;gap:12px}
  .sui-alert{border:1.5px solid #e0b44a;background:#fff4df;border-radius:13px;padding:13px}.sui-alert[hidden]{display:none}
  .sui-alert strong{display:block;font-size:13px;color:#a86a13}.sui-alert p{margin:4px 0 10px;font-size:12px;color:#5c4a24}
  .sui-acts{display:flex;gap:8px}.sui-acts button{flex:1;border:0;border-radius:10px;padding:10px;font-weight:750;font-size:12px;min-height:44px;cursor:pointer;font-family:inherit}
  .sui-use{background:var(--blue,#315fce);color:#fff}.sui-use:disabled{opacity:.55;cursor:not-allowed}.sui-reset{background:#eef2fa;color:#34435e}
  .sui-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sui-stat{background:#f7f8fb;border-radius:12px;padding:12px;text-align:center}
  .sui-stat span{font-size:11px;color:var(--muted,#68758a);font-weight:700}.sui-stat b{display:block;font-size:24px}.sui-stat small{font-size:12px}
  .sui-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px}.sui-row b{font-weight:750}
  .sui-sub{font-size:11px;color:var(--muted,#68758a)}.sui-note{font-size:11px;color:var(--muted,#68758a);margin:8px 0 0}
  .sui-bar{height:8px;background:#edf0f5;border-radius:20px;overflow:hidden;margin-top:8px}.sui-bar span{display:block;height:100%;background:var(--blue,#315fce);border-radius:20px;transition:width .25s}
  .sui-days{display:grid;grid-template-columns:repeat(14,1fr);gap:4px;margin-top:8px}.sui-days span{aspect-ratio:1;border-radius:6px;background:#edf0f5}
  .sui-days span.some{background:#b9cdf6}.sui-days span.goal{background:var(--blue,#315fce)}.sui-days span.today{outline:2px solid var(--navy,#101a2c);outline-offset:1px}
  .sui-legend{display:flex;gap:10px;margin-top:6px;font-size:10.5px;color:var(--muted,#68758a)}.sui-legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px;vertical-align:-1px}`;

  const HTML = `
  <div class="sui-head"><div><h2 id="suiTitle">🛡️ 連続記録とシールド</h2><p>ThinkTrace のどのアプリでも、1回分学習するとその日の学習になります。</p></div><button class="sui-x" data-sui-close aria-label="閉じる">✕</button></div>
  <div class="sui-body">
    <div class="sui-alert" data-sui-alert hidden>
      <strong>連続記録が途切れかけています</strong>
      <p>前回の学習から1日以上あきました。シールドを1個使うと、<b data-sui-pending>0</b>日の連続記録を続けられます。</p>
      <div class="sui-acts"><button class="sui-use" data-sui-use>シールドで続ける</button><button class="sui-reset" data-sui-reset>リセットする</button></div>
    </div>
    <div class="sui-stats">
      <div class="sui-stat"><span>連続記録</span><b>🔥 <span data-sui-streak>0</span><small>日</small></b></div>
      <div class="sui-stat"><span>シールド</span><b>🛡️ <span data-sui-shields>1</span><small> / 3</small></b></div>
    </div>
    <div>
      <div class="sui-row"><b>今日の目標</b><span class="sui-sub" data-sui-today></span></div>
      <div class="sui-bar"><span data-sui-todaybar style="width:0%"></span></div>
      <p class="sui-note">どのアプリでも合計3回分で達成です。</p>
    </div>
    <div>
      <div class="sui-row"><b>次のシールドまで</b><span class="sui-sub" data-sui-shieldtext></span></div>
      <div class="sui-bar"><span data-sui-shieldbar style="width:0%"></span></div>
      <p class="sui-note">今日の目標を達成した日が5日たまるごとに、シールドが1個たまります（最大3個）。</p>
    </div>
    <div>
      <div class="sui-row"><b>この2週間</b><span class="sui-sub" data-sui-best></span></div>
      <div class="sui-days" data-sui-days aria-label="この2週間の学習"></div>
      <div class="sui-legend"><span><i style="background:var(--blue,#315fce)"></i>目標達成</span><span><i style="background:#b9cdf6"></i>少し学習</span><span><i style="background:#edf0f5"></i>学習なし</span></div>
    </div>
  </div>`;

  function injectStyle() {
    if (document.getElementById("sui-style")) return;
    const s = document.createElement("style"); s.id = "sui-style"; s.textContent = CSS; document.head.appendChild(s);
  }

  function mount({ button = null, autoOpenPending = true, onChange = null } = {}) {
    injectStyle();
    const dlg = document.createElement("dialog");
    dlg.className = "sui-dlg"; dlg.setAttribute("aria-labelledby", "suiTitle"); dlg.innerHTML = HTML;
    document.body.appendChild(dlg);
    const q = sel => dlg.querySelector(sel);

    function render() {
      const s = root.Study.state();
      if (button) {
        const st = button.querySelector("[data-streak]"), sh = button.querySelector("[data-shields]");
        if (st) st.textContent = s.streak; if (sh) sh.textContent = s.shields;
        button.setAttribute("aria-label", `連続記録 ${s.streak}日、シールド ${s.shields}個`);
      }
      q("[data-sui-streak]").textContent = s.streak; q("[data-sui-shields]").textContent = s.shields;
      q("[data-sui-today]").textContent = s.today.done ? `達成 ${s.today.n} / ${s.today.goal}` : `${s.today.n} / ${s.today.goal}`;
      q("[data-sui-todaybar]").style.width = `${Math.min(100, s.today.n / s.today.goal * 100)}%`;
      if (s.shields >= s.maxShields) { q("[data-sui-shieldtext]").textContent = "最大の3個まであります"; q("[data-sui-shieldbar]").style.width = "100%"; }
      else { q("[data-sui-shieldtext]").textContent = `目標を達成した日 あと${s.goalDaysPerShield - s.goalDays}日`; q("[data-sui-shieldbar]").style.width = `${s.goalDays / s.goalDaysPerShield * 100}%`; }
      q("[data-sui-best]").textContent = `いちばん長い連続記録 ${s.best}日`;
      q("[data-sui-days]").innerHTML = s.recent.map((r, i) => {
        const names = r.apps.map(a => s.apps[a] || a).join("・");
        const label = `${r.date.slice(5).replace("-", "/")} ${r.goal ? "目標達成" : r.n ? `${r.n}回分` : "学習なし"}${names ? `（${names}）` : ""}`;
        return `<span class="${r.goal ? "goal" : r.n ? "some" : ""}${i === s.recent.length - 1 ? " today" : ""}" title="${label}" aria-label="${label}"></span>`;
      }).join("");
      q("[data-sui-alert]").hidden = !s.pending;
      if (s.pending) {
        q("[data-sui-pending]").textContent = s.pending;
        const b = q("[data-sui-use]");
        b.disabled = s.shields <= 0;
        b.textContent = s.shields > 0 ? `シールドで続ける（残り${s.shields}個）` : "シールドがありません";
      }
      if (onChange) onChange(s);
    }
    const open = () => { render(); if (!dlg.open) dlg.showModal(); };

    dlg.addEventListener("click", e => {
      if (e.target === dlg || e.target.closest("[data-sui-close]")) dlg.close();
      else if (e.target.closest("[data-sui-use]")) { if (root.Study.useShield()) toastIn(`🛡️ シールドを使って、${root.Study.state().streak}日の連続記録を続けました`); }
      else if (e.target.closest("[data-sui-reset]")) { root.Study.resetStreak(); toastIn("連続記録をリセットしました。今日からまた始めましょう"); }
    });
    let toastIn = msg => {};
    if (button) button.addEventListener("click", open);
    root.Study.subscribe(render);
    root.Study.check();
    render();
    if (autoOpenPending && root.Study.state().pending) setTimeout(open, 400);
    return { open, render, dialog: dlg, setToast(fn) { toastIn = fn; } };
  }

  // Study.record の結果を、ページのトースト（短いお知らせ）で知らせる。途切れかけのときはダイアログを開く
  function notify(result, toast, ui) {
    if (!result) return;
    if (result.shieldEarned) setTimeout(() => toast("🎯 今日の目標を達成！ 🛡️ シールドが1個たまりました"), 400);
    else if (result.goalReached) setTimeout(() => toast("🎯 今日の目標を達成しました"), 400);
    if (result.askShield && ui) setTimeout(() => ui.open(), 900);
  }

  root.StudyUI = { mount, notify };
})(window);
