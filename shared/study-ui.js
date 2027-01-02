// StudyDesk 共通の「連続記録とシールド」の画面（shared/study.js の Study を表示する）
//
// 使い方：
//   <script src="../shared/study.js"></script>
//   <script src="../shared/study-ui.js"></script>
//   const ui = StudyUI.mount({ button: document.getElementById("streakBtn") });
//   ui.open();                     // ダイアログを開く
//   StudyUI.notify(Study.record("wordsphere", id), toast);  // 記録の結果を知らせる（toast は文字を出す関数）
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
  .sui-today .sd-result-text{flex:1}.sui-today .sd-mascot{height:64px}.sui-cheer{margin:4px 0 0;font-size:13px;font-weight:750}
  .sui-sub{font-size:11px;color:var(--muted,#68758a)}.sui-note{font-size:11px;color:var(--muted,#68758a);margin:8px 0 0}
  .sui-bar{height:8px;background:#edf0f5;border-radius:20px;overflow:hidden;margin-top:8px}.sui-bar span{display:block;height:100%;background:var(--blue,#315fce);border-radius:20px;transition:width .25s}
  .sui-days{display:grid;grid-template-columns:repeat(14,1fr);gap:4px;margin-top:8px}.sui-days span{aspect-ratio:1;border-radius:6px;background:#edf0f5}
  .sui-days span.some{background:#b9cdf6}.sui-days span.goal{background:var(--blue,#315fce)}.sui-days span.today{outline:2px solid var(--navy,#101a2c);outline-offset:1px}
  .sui-backup{border-top:1px solid var(--line,#e4e9f1);padding-top:12px}
  .sui-backup .sui-acts{margin-top:8px}.sui-backup .sui-acts button{background:#eef2fa;color:#34435e}
  .sui-confirm{margin-top:10px;border:1.5px solid #e0b44a;background:#fff4df;border-radius:13px;padding:12px}.sui-confirm[hidden],.sui-undo[hidden]{display:none}
  .sui-confirm p{margin:0 0 8px;font-size:12px;color:#5c4a24}.sui-confirm .sui-acts button.sui-go{background:var(--blue,#315fce);color:#fff}
  .sui-undo{margin-top:8px;width:100%;border:0;border-radius:10px;padding:10px;min-height:44px;font-weight:750;font-size:12px;background:transparent;color:var(--blue,#315fce);text-decoration:underline;cursor:pointer;font-family:inherit}
  .sui-msg{margin:8px 0 0;font-size:12px;font-weight:700;color:#b54d4d}.sui-msg.ok{color:var(--green,#16835d)}.sui-msg:empty{display:none}
  .sui-legend{display:flex;gap:10px;margin-top:6px;font-size:10.5px;color:var(--muted,#68758a)}.sui-legend i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px;vertical-align:-1px}`;

  const HTML = `
  <div class="sui-head"><div><h2 id="suiTitle">🔥 連続記録とシールド</h2><p>StudyDeskのどのアプリでも、1日1回学習すれば連続記録が続きます。</p></div><button class="sui-x" data-sui-close aria-label="閉じる">✕</button></div>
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
    <div class="sui-today sd-result-head start">
      <div class="sd-mascot-box" data-sui-mascot hidden></div>
      <div class="sd-result-text">
        <div class="sui-row"><b>今日の学習</b><span class="sui-sub" data-sui-today></span></div>
        <p class="sui-cheer" data-sui-cheer></p>
        <p class="sui-note">正解・不正解に関係なく、取り組んだ回数です。</p>
      </div>
    </div>
    <div>
      <div class="sui-row"><b>次のシールドまで</b><span class="sui-sub" data-sui-shieldtext></span></div>
      <div class="sui-bar"><span data-sui-shieldbar style="width:0%"></span></div>
      <p class="sui-note">学習した日が5日たまるごとに、シールドが1個たまります（最大3個）。</p>
    </div>
    <div>
      <div class="sui-row"><b>この2週間</b><span class="sui-sub" data-sui-best></span></div>
      <div class="sui-days" data-sui-days aria-label="この2週間の学習"></div>
      <div class="sui-legend"><span><i style="background:var(--blue,#315fce)"></i>学習した日</span><span><i style="background:#edf0f5"></i>学習なし</span></div>
    </div>
    <div class="sui-backup">
      <div class="sui-row"><b>記録のバックアップ</b><span class="sui-sub">おうちの人といっしょに</span></div>
      <p class="sui-note">機種を変えるときや、ブラウザのデータを消す前に、記録をファイルに書き出しておけます。StudyDeskのアプリの記録が、まとめて入ります。</p>
      <div class="sui-acts"><button data-sui-export>記録を書き出す</button><button data-sui-import>ファイルから読み込む</button></div>
      <input type="file" accept=".json,application/json" data-sui-file hidden>
      <div class="sui-confirm" data-sui-confirm data-form hidden>
        <p data-sui-confirmtext></p>
        <div class="sui-acts"><button class="sui-go" data-sui-go>置きかえる</button><button data-sui-cancel>やめる</button></div>
      </div>
      <button class="sui-undo" data-sui-undo hidden>読み込む前の記録にもどす</button>
      <p class="sui-msg" role="status" data-sui-msg></p>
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
    if (root.UI) root.UI.setup(dlg); // 閉じ方（戻る・外側など）は shared/ui.js
    const q = sel => dlg.querySelector(sel);
    let lastPose = "";

    function render() {
      const s = root.Study.state();
      if (button) {
        const st = button.querySelector("[data-streak]"), sh = button.querySelector("[data-shields]");
        if (st) st.textContent = s.streak; if (sh) sh.textContent = s.shields;
        button.setAttribute("aria-label", `連続記録 ${s.streak}日、シールド ${s.shields}個`);
      }
      q("[data-sui-streak]").textContent = s.streak; q("[data-sui-shields]").textContent = s.shields;
      q("[data-sui-today]").textContent = s.today.n ? `${s.today.n}回` : "まだ学習していません";
      // キャラクター（shared/mascot.js）：今日学習したらばんざい、まだなら「今日もやろう」の応援。同じポーズなら出し直さない
      const pose = s.today.n ? "happy" : "cheer";
      q("[data-sui-cheer]").textContent = s.today.n ? "今日の学習、できたね！" : "まずは1問、やってみよう！";
      if (root.StudyDeskMascot && lastPose !== pose) { root.StudyDeskMascot.show(q("[data-sui-mascot]"), pose); lastPose = pose; }
      if (s.shields >= s.maxShields) { q("[data-sui-shieldtext]").textContent = "最大の3個まであります"; q("[data-sui-shieldbar]").style.width = "100%"; }
      else { q("[data-sui-shieldtext]").textContent = `学習した日 あと${s.studyDaysPerShield - s.shieldDays}日`; q("[data-sui-shieldbar]").style.width = `${s.shieldDays / s.studyDaysPerShield * 100}%`; }
      q("[data-sui-best]").textContent = `いちばん長い連続記録 ${s.best}日`;
      q("[data-sui-days]").innerHTML = s.recent.map((r, i) => {
        const names = r.apps.map(a => s.apps[a] || a).join("・");
        const label = `${r.date.slice(5).replace("-", "/")} ${r.studied ? `${r.n}回学習` : "学習なし"}${names ? `（${names}）` : ""}`;
        return `<span class="${r.studied ? "goal" : ""}${i === s.recent.length - 1 ? " today" : ""}" title="${label}" aria-label="${label}"></span>`;
      }).join("");
      q("[data-sui-alert]").hidden = !s.pending;
      if (s.pending) {
        q("[data-sui-pending]").textContent = s.pending;
        const b = q("[data-sui-use]");
        b.disabled = s.shields <= 0;
        b.textContent = s.shields > 0 ? `シールドで続ける（残り${s.shields}個）` : "シールドがありません";
      }
      const S = root.Store;
      q("[data-sui-undo]").hidden = !(S && S.canUndoImport && S.canUndoImport());
      q("[data-sui-export]").disabled = q("[data-sui-import]").disabled = !(S && S.available);
      if (onChange) onChange(s);
    }
    const open = () => { render(); if (root.UI) root.UI.open(dlg); else if (!dlg.open) dlg.showModal(); };

    // ---- 記録のバックアップ（書き出し・読み込み。shared/store.js） ----
    let pending = null; // 読み込もうとしているファイルの中身（「置きかえる」を押すまで使わない）
    const msg = (t, good = false) => { const m = q("[data-sui-msg]"); m.textContent = t || ""; m.classList.toggle("ok", good); }; // ダイアログの中に出す（トーストはダイアログの後ろにかくれるため）
    const when = iso => { const d = new Date(iso); return isNaN(d) ? "" : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; };
    function exportFile() {
      const data = JSON.stringify(root.Store.exportAll(), null, 1);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = `studydesk-kiroku-${root.Study.today()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      msg("✅ 記録をファイルに書き出しました。なくさないように保存しておいてね。", true);
    }
    async function readFile(file) {
      msg(""); pending = null; q("[data-sui-confirm]").hidden = true;
      let obj = null;
      try { obj = JSON.parse(await file.text()); } catch (e) { return msg("StudyDesk の記録のファイルではありません。"); }
      const c = root.Store.checkBackup(obj);
      if (!c.ok) return msg(c.error);
      pending = obj;
      const d = c.exportedAt ? when(c.exportedAt) : "";
      q("[data-sui-confirmtext]").textContent = `${d ? `${d}に書き出した` : "このファイルの"}記録に置きかえます。いまのこの端末の記録は、ファイルの記録に変わります（あとで「読み込む前の記録にもどす」でもどせます）。`;
      q("[data-sui-confirm]").hidden = false;
      q("[data-sui-go]").focus();
    }
    function doImport() {
      if (!pending) return;
      const r = root.Store.importAll(pending); pending = null;
      q("[data-sui-confirm]").hidden = true;
      if (!r.ok) { render(); return msg(r.error); } // 途中で失敗したときは「読み込む前の記録にもどす」を出す
      msg("✅ 記録を読み込みました。ページを開き直します…", true);
      setTimeout(() => root.location.reload(), 600); // StudyDesk のアプリの画面に、読み込んだ記録を出すため
    }
    function doUndo() {
      if (!root.Store.undoImport()) return msg("もどせませんでした。ほかのタブを閉じてから、もう一度押してください。");
      msg("✅ 読み込む前の記録にもどしました。ページを開き直します…", true);
      setTimeout(() => root.location.reload(), 600);
    }
    q("[data-sui-file]").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) readFile(f); });

    dlg.addEventListener("click", e => {
      if (e.target.closest("[data-sui-close]")) dlg.close();
      else if (e.target.closest("[data-sui-use]")) { if (root.Study.useShield()) toastIn(`🛡️ シールドを使って、${root.Study.state().streak}日の連続記録を続けました`); }
      else if (e.target.closest("[data-sui-reset]")) { root.Study.resetStreak(); toastIn("連続記録をリセットしました。今日からまた始めましょう"); }
      else if (e.target.closest("[data-sui-export]")) exportFile();
      else if (e.target.closest("[data-sui-import]")) q("[data-sui-file]").click();
      else if (e.target.closest("[data-sui-go]")) doImport();
      else if (e.target.closest("[data-sui-cancel]")) { pending = null; q("[data-sui-confirm]").hidden = true; msg(""); }
      else if (e.target.closest("[data-sui-undo]")) doUndo();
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
    if (result.shieldEarned) setTimeout(() => toast("🛡️ 学習した日が5日になり、シールドが1個たまりました"), 400);
    else if (result.firstToday && !result.askShield) setTimeout(() => toast(`🔥 連続${result.state.streak}日目！`), 2000);
    if (result.askShield && ui) setTimeout(() => ui.open(), 900);
  }

  root.StudyUI = { mount, notify };
})(window);
