// LetterTrail：英単語を1文字ずつ変えて、スタートからゴールまでつなぐパズル
// 問題と道すじの計算は puzzles.js、共通の部品は ../shared/（index.html で先に読み込む）
(() => {
"use strict";
const APP = "lettertrail", KEY = "letterTrailV1";
const GRADES = { "5": "5級", "4": "4級", "3": "3級" };
const NOTES = { "5": "3文字の単語。最短2〜4手", "4": "4文字の単語。最短3〜4手", "3": "4文字の単語。最短4〜6手" };
const NOT_IN_LIST = "このアプリの単語リストにない語です";
const $ = id => document.getElementById(id);
const rules = trailRules(WORDS);
const meaning = w => rules.usable.get(w).ja.replace(/：.*/, "");
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const count = v => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : 0);
const toast = msg => UI.toast(msg);
// 要素を作る（文字はそのまま入れるので、HTML としては読まれない）
function el(tag, props = {}, ...children) {
  const { data, ...rest } = props, e = Object.assign(document.createElement(tag), rest);
  Object.assign(e.dataset, data || {});
  e.append(...children);
  return e;
}

// ---- 問題 ----
// 手で書いた問題（TRAIL_PUZZLES）と、単語リストから自動で作る問題（trailGenerated）の両方を使う
const PUZZLES = [];
for (const [id, level, start, goal] of [...TRAIL_PUZZLES, ...trailGenerated(WORDS, TRAIL_PUZZLES)]) {
  // 単語リストから語がなくなって道がつながらない問題は使わない（tools/check-trail.mjs が先に見つける）
  if (!rules.usable.has(start) || !rules.usable.has(goal) || !rules.distances(goal).has(start)) { console.error(`LetterTrail ${id}：ゴールまでの道がありません`); continue; }
  PUZZLES.push({ id, level, start, goal });
}
const pool = g => PUZZLES.filter(p => p.level === g);

// ---- 記録：{ played, cleared: [id], stars: [id], seen: {級: [id]}, daily: { date, result } } ----
// seen は「ひと通り出したか」の記録。今日のパズルは daily だけに残し、級ごとの進み具合（cleared・stars）には入れない
function readStats() {
  const v = Store.read(KEY, {}), s = isObj(v) ? v : {}, ids = x => (Array.isArray(x) ? x.filter(i => typeof i === "string") : []);
  const seen = isObj(s.seen) ? s.seen : {};
  return { ...s, played: count(s.played), cleared: ids(s.cleared), stars: ids(s.stars),
    seen: { ...seen, ...Object.fromEntries(Object.keys(GRADES).map(g => [g, ids(seen[g])])) }, daily: isObj(s.daily) ? s.daily : {} };
}
// 保存の直前に読み直して足す（ほかのタブの記録を消さないため）。保存できないときのお知らせは series-nav.js が出す
function saveResult() {
  const s = readStats(), { id } = run.puzzle, add = (list, x) => (list.includes(x) ? list : [...list, x]);
  s.played += 1;
  if (run.daily) {
    const rank = { tried: 0, clear: 1, star: 2 }, now = run.star ? "star" : run.cleared ? "clear" : "tried";
    // 同じ日にもう一度遊んだときは、よいほうを残す
    if (s.daily.date !== run.date || !(rank[s.daily.result] >= rank[now])) s.daily = { date: run.date, result: now };
  } else {
    if (run.cleared) s.cleared = add(s.cleared, id);
    if (run.star) s.stars = add(s.stars, id);
  }
  Store.write(KEY, s);
}

// ---- いまの状態 ----
let grade = "5", run = null, giveupArmed = false;
{ const g = Store.grade(); if (g && GRADES[g.grade]) grade = g.grade; }
const word = () => run.path[run.path.length - 1];
const moves = () => run.path.length - 1;

function show(view) {
  for (const id of ["setup", "play", "result"]) $(id).hidden = id !== view;
  window.scrollTo({ top: 0 });
}

// ---- はじめる画面 ----
function renderSetup() {
  $("gradeOpts").replaceChildren(...["5", "4", "3"].map(g => {
    const b = el("button", { type: "button", className: "opt", textContent: GRADES[g], data: { grade: g } });
    b.setAttribute("aria-pressed", String(g === grade));
    return b;
  }));
  $("gradeNote").textContent = NOTES[grade];
  const s = readStats(), list = pool(grade), has = ids => list.filter(p => ids.includes(p.id)).length;
  const done = s.daily.date === Study.today() ? { star: "★ 最短でゴールずみ", clear: "✓ クリアずみ", tried: "取り組みずみ" }[s.daily.result] : "";
  $("newNote").textContent = `${GRADES[grade]}の問題から1問`;
  $("dailyNote").textContent = done || "全級から1問・みんな同じ";
  $("stats").textContent = `${GRADES[grade]}：クリア ${has(s.cleared)} / ${list.length}問・★ ${has(s.stars)}問`;
}
function showSetup() { Speech.cancel(); run = null; renderSetup(); show("setup"); }

// ---- 出題 ----
// その級の問題（手で書いた問題と自動の問題）がひと通り出るまで、同じ問題は出さない（ページを開き直しても続きから）
function pickNext() {
  const s = readStats(), list = pool(grade), seen = s.seen[grade];
  let rest = list.filter(p => !seen.includes(p.id));
  if (!rest.length) { const last = seen[seen.length - 1]; s.seen[grade] = []; rest = list.filter(p => p.id !== last); }
  const p = Rand.pick(rest);
  s.seen[grade] = [...s.seen[grade], p.id];
  Store.write(KEY, s);
  return p;
}
function start(puzzle, daily) {
  run = { puzzle, daily, date: Study.today(), path: [puzzle.start], pos: null, hints: 0, hintFor: "", studied: false, counted: false, words: new Set(),
    best: rules.shortest(puzzle.start, puzzle.goal, puzzle.level), cleared: false, star: false, over: false };
  $("startWord").textContent = puzzle.start; $("startJa").textContent = meaning(puzzle.start);
  $("goalWord").textContent = puzzle.goal; $("goalJa").textContent = meaning(puzzle.goal);
  $("playLabel").textContent = `${GRADES[puzzle.level]}・${daily ? "今日のパズル" : "パズル"}`;
  Sfx.play("deal"); show("play");
  render("変える文字を1つ押してください。遠回りしてもクリアできます");
}
// 今日のパズルは、手で書いた問題から出す（自動の問題は単語リストで数が変わり、日付の順番がずれるため）
const startDaily = () => { const [id] = trailDaily(TRAIL_PUZZLES, Study.today(), Rand); const p = PUZZLES.find(x => x.id === id); if (p) start(p, true); else toast("今日のパズルを出せませんでした"); };

function render(text, kind = "") {
  giveupArmed = false; $("giveupBtn").textContent = "答えを見て終わる";
  const now = word(), { goal } = run.puzzle;
  $("progress").textContent = `${moves()}手`;
  $("path").replaceChildren(...run.path.map(w => el("li", { textContent: w })));
  $("tiles").replaceChildren(...[...now].map((c, i) => {
    const same = c === goal[i], b = el("button", { type: "button", className: `tile${same ? " same" : ""}`, textContent: c, data: { pos: i } });
    b.setAttribute("aria-pressed", String(run.pos === i));
    b.setAttribute("aria-label", `${i + 1}文字目 ${c}${same ? "（ゴールと同じ）" : ""}`);
    return b;
  }));
  $("now").textContent = `${now}：${meaning(now)}`;
  $("keys").classList.toggle("off", run.pos === null);
  $("undoBtn").disabled = $("resetBtn").disabled = moves() === 0;
  say(text, kind);
}
function say(text, kind = "") { $("msg").className = `msg${kind ? ` ${kind}` : ""}`; $("msg").textContent = text; }

function choose(pos) {
  if (!run || run.over) return;
  run.pos = run.pos === pos ? null : pos;
  render(run.pos === null ? "変える文字を1つ押してください" : `${pos + 1}文字目の「${word()[pos]}」を、どの文字に変えますか？`);
  $("tiles").children[pos].focus({ preventScroll: true });
}
function type(c) {
  if (!run || run.over) return;
  if (run.pos === null) return say("先に、変える文字を押してください", "warn");
  const from = word(), to = from.slice(0, run.pos) + c + from.slice(run.pos + 1);
  if (to === from) return say(`いまと同じ「${c}」です。ちがう文字を選んでください`, "warn");
  if (!rules.usable.has(to)) { Sfx.play("pass"); return say(`「${to}」：${NOT_IN_LIST}`, "warn"); }
  const back = run.path.indexOf(to);
  if (back >= 0) { run.path.length = back + 1; run.pos = null; Sfx.play("tap"); return render(`「${to}」までもどりました`); }
  run.path.push(to); run.pos = null;
  if (!run.studied) {
    run.studied = true;
    const study = Study.record(APP, run.puzzle.id);
    run.counted = study.counted;
    StudyUI.notify(study, toast, studyUI);
  }
  if (to === run.puzzle.goal) return finish(true);
  // 自分で作れた単語は正解としてカードに入れる（1つのパズルで同じ単語は1回だけ）
  if (!run.words.has(to)) { run.words.add(to); WordCards.record({ word: to, result: "ok", app: APP }); }
  Sfx.play("correct");
  render(`✓ ${to}：${meaning(to)}`, "ok");
}
function undo() { if (!run || run.over || !moves()) return; run.path.pop(); run.pos = null; Sfx.play("tap"); render(`「${word()}」にもどりました`); }
function reset() { if (!run || run.over || !moves()) return; run.path.length = 1; run.pos = null; Sfx.play("tap"); render("最初の単語にもどりました"); }
// 1回目は変える文字、同じ単語で2回目は次の単語の意味
function hint() {
  if (!run || run.over) return;
  const now = word(), to = rules.shortest(now, run.puzzle.goal, run.puzzle.level)[1], pos = [...now].findIndex((c, i) => c !== to[i]);
  const second = run.hintFor === now;
  run.hints += 1; run.hintFor = now; run.pos = pos;
  render(second ? `${pos + 1}文字目を変えて、「${meaning(to)}」という意味の単語にしよう` : `${pos + 1}文字目を変えてみよう`, "hint");
}
function giveUp() {
  if (!run || run.over) return;
  if (!giveupArmed) { giveupArmed = true; $("giveupBtn").textContent = "もう一度押すと終わります"; return; }
  finish(false);
}

// ---- 結果 ----
// 読み上げできないブラウザでは、ボタンを出さない
function sayButton(w) {
  if (!Speech.supported) return [];
  const b = el("button", { type: "button", className: "say", textContent: "🔊", data: { say: w } });
  b.setAttribute("aria-label", `${w}の発音を聞く`);
  return [b];
}
const rows = path => path.map((w, i) => {
  const b = el("b", { lang: "en" });
  b.append(...[...w].map((c, k) => (i && path[i - 1][k] !== c ? el("u", { textContent: c }) : c)));
  return el("div", { className: "rrow" }, el("div", {}, b, meaning(w)), ...sayButton(w));
});
function finish(cleared) {
  run.over = true; Speech.cancel();
  const { goal, start: first } = run.puzzle, best = run.best.length - 1, n = moves();
  run.cleared = cleared; run.star = cleared && n === best;
  // スタートとゴール、答えで見た単語は、見ただけ（seen）にする
  const shown = new Set([first, goal, ...(cleared ? [] : run.best)]);
  WordCards.record([...shown].filter(w => !run.words.has(w)).map(w => ({ word: w, result: "seen", app: APP })));
  if (run.studied) saveResult();
  $("resTitle").textContent = run.star ? "★ 最短でゴール！" : cleared ? "ゴール！ クリアです" : "答えを確かめました";
  $("resSub").textContent = `${first} → ${goal}／` + (run.star ? `${n}手は、いちばん少ない手数です` : cleared ? `${n}手でクリア。最短は${best}手です` : `最短は${best}手です`);
  const example = [el("h3", { textContent: `最短の道の例（${best}手）` }), ...rows(run.best)];
  $("route").replaceChildren(...(cleared
    ? [el("h3", { textContent: `あなたの道（${n}手）` }), ...rows(run.path), ...(run.star ? [] : [el("details", {}, el("summary", { textContent: "最短の道の例を見る" }), ...rows(run.best))])]
    : example));
  $("retryBtn").textContent = cleared && !run.star ? "🔁 最短にちょうせん" : "🔁 同じ問題をもう一度";
  $("studyNote").className = `study-note${run.counted ? " ok" : ""}`;
  $("studyNote").textContent = run.counted ? "✅ 今日の学習1回分になりました" : run.studied ? "このパズルは、今日の学習に数え済みです" : "1手でも進めると、今日の学習になります";
  $("copyResultBtn").hidden = !cleared;
  show("result");
  StudyDeskMascot.show($("resMascot"), run.star ? "happy" : cleared ? "sit" : "cheer");
  Sfx.play(run.star ? "fanfare" : "finish");
  $("resTitle").focus({ preventScroll: true });
}
function copyResult() {
  const { level, start: first, goal } = run.puzzle, date = run.daily ? `・今日のパズル ${run.date.slice(5).replace("-", "/")}` : "";
  StudyDeskResultShare.copy({ app: APP, result: `${GRADES[level]}${date}\n${first} → ${goal}\n${moves()}手でゴール${run.star ? "（★最短）" : ""}` });
}

// ---- イベント ----
$("keys").replaceChildren(...[..."abcdefghijklmnopqrstuvwxyz"].map(c => el("button", { type: "button", className: "key", textContent: c, data: { key: c } })));
document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.say) Speech.speak(t.dataset.say, { rate: 0.9 });
  else if (t.dataset.pos) choose(+t.dataset.pos);
  else if (t.dataset.key) type(t.dataset.key);
  else if (t.dataset.grade && t.closest("#gradeOpts")) {
    const g = t.dataset.grade;
    if (g !== grade) toast(Store.setGrade(g) ? `${GRADES[g]}にしました。ほかのアプリも${GRADES[g]}ではじまります` : `${GRADES[g]}にしました`);
    grade = g; renderSetup(); document.querySelector(`#gradeOpts [data-grade="${g}"]`).focus();
  }
});
document.addEventListener("keydown", e => {
  if ($("play").hidden || !run || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const len = word().length;
  if (/^[a-z]$/i.test(e.key)) type(e.key.toLowerCase());
  else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    const right = e.key === "ArrowRight", pos = run.pos === null ? (right ? 0 : len - 1) : (run.pos + (right ? 1 : len - 1)) % len;
    run.pos = null; choose(pos);
  } else if (e.key === "Backspace") { e.preventDefault(); undo(); }
});
$("newBtn").onclick = () => start(pickNext(), false);
$("nextBtn").onclick = () => start(pickNext(), false);
$("dailyBtn").onclick = startDaily;
$("retryBtn").onclick = () => start(run.puzzle, run.daily && run.date === Study.today());
$("undoBtn").onclick = undo;
$("resetBtn").onclick = reset;
$("hintBtn").onclick = hint;
$("giveupBtn").onclick = giveUp;
$("quitBtn").onclick = showSetup;
$("backBtn").onclick = showSetup;
$("copyResultBtn").onclick = copyResult;
$("helpBtn").onclick = () => UI.open("helpDlg");
function renderSound() { $("soundBtn").textContent = Sfx.isMuted() ? "🔇" : "🔊"; $("soundBtn").setAttribute("aria-pressed", String(!Sfx.isMuted())); }
$("soundBtn").onclick = () => { Sfx.setMuted(!Sfx.isMuted()); renderSound(); Sfx.play("tap"); };
// ほかのタブで記録や級が変わったら読み直す（問題の途中では変えない）
Store.watch(KEY, () => { if (!$("setup").hidden) renderSetup(); });
Store.watch("thinkTraceSharedGrade", () => { const g = Store.grade(); if (g && !$("setup").hidden) { grade = g.grade; renderSetup(); } });
addEventListener("pagehide", () => Speech.cancel());

// ---- 起動 ----
const studyUI = StudyUI.mount({ button: $("streakBtn") });
studyUI.setToast(toast);
WordCards.mount({ button: $("cardsBtn") });
StudyDeskAIConsult.setContext(() => {
  if (!run) return "まだLetterTrailのパズルを始めていません。";
  const { level, start: first, goal } = run.puzzle;
  const lines = [`LetterTrail ${GRADES[level]}`, "英単語を1文字ずつ変えて、スタートからゴールまでつなぐパズルです。使えるのは、アプリの単語リストにある同じ文字数の単語だけです。",
    `スタート：${first}（${meaning(first)}）、ゴール：${goal}（${meaning(goal)}）`, `ここまでの道：${run.path.join(" → ")}（${moves()}手）`];
  if (run.over) lines.push(run.star ? "結果：最短の手数でゴール" : run.cleared ? `結果：クリア（最短は${run.best.length - 1}手）` : "結果：答えを見て終わりました", `最短の道の例：${run.best.join(" → ")}`);
  else lines.push("まだゴールしていません。");
  return lines.join("\n");
});
renderSetup(); renderSound(); show("setup");
})();
