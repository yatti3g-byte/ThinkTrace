// ClueBridge：左右のヒントの両方とつながる単語を選ぶ、5問1セットのパズル
// 問題は questions.js、共通の部品は ../shared/（index.html で先に読み込む）
(() => {
"use strict";
const APP = "cluebridge", KEY = "clueBridgeV1", SET_SIZE = 5, MAX_REVIEW = 2;
const GRADES = { "5": "5級", "4": "4級", "3": "3級" };
const MODES = {
  phrase: { name: "連語", arrow: "→", note: "「左＋答え」「答え＋右」の両方が、自然な英語になる単語を選びます。", ask: "「左＋？」「？＋右」の両方が自然な英語になる単語はどれ？（a や the は省いています）" },
  semantic: { name: "意味連想", arrow: "↔", note: "左右の両方と、意味でつながる単語を選びます。", ask: "左右の両方と、意味でつながる単語はどれ？" },
};
const $ = id => document.getElementById(id);
const byWord = new Map(WORDS.map(w => [w.word, w]));
const meaning = w => byWord.get(w).ja.replace(/：.*/, "");
const display = w => (byWord.get(w).proper ? w[0].toUpperCase() + w.slice(1) : w);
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
const QUESTIONS = [];
for (const [id, level, mode, left, right, word, wrong, note] of BRIDGE_QUESTIONS) {
  const missing = [left, right, word, ...wrong].filter(w => !byWord.has(w));
  // 単語リストにない語があると意味を出せないので、その問題は使わない（tools/check-bridge.mjs が先に見つける）
  if (missing.length) { console.error(`ClueBridge ${id}：単語リストにない語があります（${missing.join("・")}）`); continue; }
  QUESTIONS.push({ id, level, mode, left, right, word, wrong, note });
}
const pool = () => QUESTIONS.filter(q => q.level === grade && q.mode === mode);

// ---- 記録：{ played, correct, best: {級: 正解数}, wrong: [問題の id], daily: {"級-モード": 日付} } ----
function readStats() {
  const v = Store.read(KEY, {}), s = isObj(v) ? v : {};
  return { ...s, played: count(s.played), correct: count(s.correct), best: isObj(s.best) ? s.best : {},
    wrong: Array.isArray(s.wrong) ? s.wrong.filter(x => typeof x === "string") : [], daily: isObj(s.daily) ? s.daily : {} };
}
// 保存の直前に読み直して足す（ほかのタブの記録を消さないため）。保存できないときのお知らせは series-nav.js が出す
function saveResult() {
  const s = readStats(), wrong = new Set(s.wrong), ok = correctCount();
  for (const x of run.items) {
    if (x.result === "ok") wrong.delete(x.q.id);
    else if (x.result === "miss" || x.result === "skipped") wrong.add(x.q.id);
  }
  s.wrong = [...wrong];
  if (answeredCount()) {
    s.played += 1; s.correct += ok;
    s.best = { ...s.best, [run.level]: Math.max(count(s.best[run.level]), ok) };
    if (run.daily && answeredCount() === run.items.length) s.daily = { ...s.daily, [`${run.level}-${run.mode}`]: run.date };
  }
  Store.write(KEY, s);
}

// ---- いまの状態 ----
let grade = "5", mode = "phrase", run = null, giveupArmed = false;
{ const g = Store.grade(); if (g && GRADES[g.grade]) grade = g.grade; }
const recent = new Map(); // 級・モードごとに、この画面を開いてから出した問題（全部出したら、はじめから）
const current = () => run.queue[0];
const answeredCount = () => run.items.filter(x => x.result === "ok" || x.result === "miss").length;
const correctCount = () => run.items.filter(x => x.result === "ok").length;

function show(view) {
  for (const id of ["setup", "play", "result"]) $(id).hidden = id !== view;
  window.scrollTo({ top: 0 });
}

// ---- はじめる画面 ----
function renderSetup() {
  const opts = (box, list, now, key) => $(box).replaceChildren(...list.map(([v, name]) => {
    const b = el("button", { type: "button", className: "opt", textContent: name, data: { [key]: v } });
    b.setAttribute("aria-pressed", String(v === now));
    return b;
  }));
  opts("gradeOpts", ["5", "4", "3"].map(g => [g, GRADES[g]]), grade, "grade");
  opts("modeOpts", Object.entries(MODES).map(([k, m]) => [k, m.name]), mode, "mode");
  $("modeNote").textContent = MODES[mode].note;
  const s = readStats(), done = s.daily[`${grade}-${mode}`] === Study.today();
  $("stats").textContent = `これまで ${s.played}セット・正解 ${s.correct}問／${GRADES[grade]}の自己ベスト ${count(s.best[grade])}問${done ? "　✓ 今日のパズルは取り組みずみ" : ""}`;
}
function showSetup() { Speech.cancel(); run = null; renderSetup(); show("setup"); }

// ---- 出題 ----
function pickQuestions(daily) {
  const all = pool();
  if (daily) return Rand.shuffle(all, Rand.seeded(`cluebridge:${Study.today()}:${grade}:${mode}`)).slice(0, SET_SIZE);
  // まちがえた問題を少しだけ先に選び、残りは、まだ出していない問題から選ぶ
  const key = `${grade}-${mode}`, wrong = new Set(readStats().wrong);
  let seen = recent.get(key) || new Set();
  const picked = Rand.shuffle(all.filter(q => wrong.has(q.id) && !seen.has(q.id))).slice(0, MAX_REVIEW);
  const add = list => { for (const q of Rand.shuffle(list)) if (picked.length < SET_SIZE && !picked.includes(q)) picked.push(q); };
  add(all.filter(q => !seen.has(q.id)));
  if (picked.length < SET_SIZE) { seen = new Set(); add(all); }
  picked.forEach(q => seen.add(q.id));
  recent.set(key, seen);
  return Rand.shuffle(picked);
}
function start(daily) {
  const date = Study.today();
  const items = pickQuestions(daily).map(q => ({
    q, result: null, again: false,
    options: Rand.shuffle([q.word, ...q.wrong], daily ? Rand.seeded(`cluebridge-options:${date}:${q.id}`) : undefined),
  }));
  run = { daily, date, level: grade, mode, items, queue: [...items], counted: 0, over: false };
  Sfx.play("deal"); show("play"); renderQuestion();
}
function disarmGiveup() { giveupArmed = false; $("giveupBtn").textContent = "答えを見て終わる"; }

function renderQuestion() {
  disarmGiveup();
  if (!run.queue.length) return finish(false);
  const x = current(), { q } = x, m = MODES[run.mode];
  $("playLabel").textContent = `${GRADES[run.level]}・${m.name}・${run.daily ? "今日のパズル" : "新しいパズル"}`;
  $("progress").textContent = x.again ? `「あとで」の問題　残り${run.queue.length}問` : `${run.items.indexOf(x) + 1} / ${run.items.length}`;
  $("ask").textContent = m.ask;
  $("left").textContent = display(q.left); $("right").textContent = display(q.right);
  $("middle").textContent = "?"; $("middle").className = "bridge-word missing";
  document.querySelectorAll(".bridge-arrow").forEach(a => { a.textContent = m.arrow; });
  $("bridge").setAttribute("aria-label", `${display(q.left)}、空らん、${display(q.right)}`);
  $("options").replaceChildren(...x.options.map((w, i) => {
    const key = el("i", { textContent: i + 1 }); key.setAttribute("aria-hidden", "true");
    return el("button", { type: "button", className: "option", data: { word: w } }, key, el("span", { textContent: display(w), lang: "en" }));
  }));
  $("feedback").hidden = true; $("nextBtn").hidden = true;
  $("skipBtn").hidden = false; $("skipBtn").textContent = x.again ? "⏭ とばす" : "⏭ あとで";
  $("giveupBtn").hidden = false;
  $("bridge").focus({ preventScroll: true });
}

function answer(word) {
  if (!run || run.over || !run.queue.length || current().result) return;
  const x = current(), { q } = x, ok = word === q.word;
  x.result = ok ? "ok" : "miss"; x.chosen = word;
  const study = Study.record(APP, q.id);
  if (study.counted) run.counted += 1;
  StudyUI.notify(study, toast, studyUI);
  WordCards.record({ word: q.word, result: x.result, app: APP });
  Sfx.play(ok ? "correct" : "wrong");
  disarmGiveup();
  $("middle").textContent = display(q.word); $("middle").className = `bridge-word ${x.result}`;
  $("bridge").setAttribute("aria-label", [q.left, q.word, q.right].map(display).join("、"));
  for (const b of $("options").children) {
    b.disabled = true;
    if (b.dataset.word === q.word) { b.classList.add("right"); b.firstChild.textContent = "✓"; }
    else if (b.dataset.word === word) { b.classList.add("wrong"); b.firstChild.textContent = "✕"; }
  }
  $("feedback").className = `feedback${ok ? " ok" : ""}`;
  $("feedback").replaceChildren(
    el("h3", { textContent: ok ? "✓ 正解です！" : `答えは「${display(q.word)}」です` }),
    el("p", {}, el("b", { textContent: display(q.word), lang: "en" }), `：${meaning(q.word)}`),
    el("p", { textContent: q.note }),
    ...(ok ? [] : [el("p", {}, "選んだ単語 ", el("b", { textContent: display(word), lang: "en" }), `：${meaning(word)}`)]),
    ...sayButton(q.word, "🔊 発音を聞く"));
  $("feedback").hidden = false;
  $("skipBtn").hidden = true; $("giveupBtn").hidden = run.queue.length === 1;
  $("nextBtn").hidden = false; $("nextBtn").textContent = run.queue.length === 1 ? "結果を見る ▶" : "次の問題へ ▶";
  $("nextBtn").focus({ preventScroll: true });
  $("nextBtn").scrollIntoView({ block: "nearest" });
}
// 読み上げできないブラウザでは、ボタンを出さない
function sayButton(word, text) {
  if (!Speech.supported) return [];
  const b = el("button", { type: "button", className: "say", textContent: text, data: { say: word } });
  b.setAttribute("aria-label", `${display(word)}の発音を聞く`);
  return [b];
}
function next() { if (!run || run.over || !current()?.result) return; Speech.cancel(); run.queue.shift(); renderQuestion(); }
function skip() {
  if (!run || run.over || !run.queue.length || current().result) return;
  const x = run.queue.shift();
  Sfx.play("pass");
  if (x.again) x.result = "skipped"; // 2回とばした問題は、結果の画面で答えを見せる
  else { x.again = true; run.queue.push(x); }
  renderQuestion();
}
function giveUp() {
  if (!run || run.over) return;
  if (!giveupArmed) { giveupArmed = true; $("giveupBtn").textContent = "もう一度押すと終わります"; return; }
  finish(true);
}

// ---- 結果 ----
function finish(gaveUp) {
  if (!run || run.over) return;
  run.over = true; Speech.cancel();
  for (const x of run.items) if (!x.result) x.result = "seen";
  // 答えられなかった単語は要復習（miss）、途中で終わって答えを見ただけの単語は seen
  WordCards.record(run.items.filter(x => x.result === "skipped" || x.result === "seen")
    .map(x => ({ word: x.q.word, result: x.result === "seen" ? "seen" : "miss", app: APP })));
  saveResult();
  const n = answeredCount(), ok = correctCount(), total = run.items.length;
  $("resTitle").textContent = !n ? "今回は答えを確かめました" : ok === total ? "全問正解です！" : `${n}問に取り組みました`;
  $("resSub").textContent = `${GRADES[run.level]}・${MODES[run.mode].name}／${n ? `${n}問中${ok}問正解` : "答えた問題はありません"}`;
  const MARK = { ok: ["✓ 正解", "ok"], miss: ["要復習", "miss"], skipped: ["とばした", ""], seen: ["答えを見た", ""] };
  const row = x => {
    const [text, cls] = MARK[x.result], arrow = ` ${MODES[run.mode].arrow} `;
    return el("div", { className: "rrow" }, el("div", {},
      el("span", { className: `mark ${cls}`, textContent: text }),
      el("b", { lang: "en" }, display(x.q.left), arrow, el("u", { textContent: display(x.q.word) }), arrow, display(x.q.right)),
      el("p", { textContent: `${display(x.q.word)}：${meaning(x.q.word)}` }), el("p", { textContent: x.q.note })), ...sayButton(x.q.word, "🔊"));
  };
  const review = run.items.filter(x => x.result !== "ok"), good = run.items.filter(x => x.result === "ok");
  $("review").replaceChildren(
    ...(review.length ? [el("h3", { textContent: "ふり返る問題" }), ...review.map(row)] : []),
    ...(good.length ? [el("h3", { textContent: "正解した問題" }), ...good.map(row)] : []));
  $("studyNote").className = `study-note${run.counted ? " ok" : ""}`;
  $("studyNote").textContent = run.counted ? `✅ 今日の学習${run.counted}回分になりました` : n ? "今回の問題は、今日の学習に数え済みです" : "答えを選ぶと、今日の学習になります";
  $("copyResultBtn").hidden = !n;
  show("result");
  StudyDeskMascot.show($("resMascot"), StudyDeskMascot.byRate(ok / total));
  Sfx.play(ok === total ? "fanfare" : "finish");
  $("resTitle").focus({ preventScroll: true });
}
function copyResult() {
  const date = run.daily ? `・今日のパズル ${run.date.slice(5).replace("-", "/")}` : "";
  StudyDeskResultShare.copy({ app: APP, result: `${GRADES[run.level]}・${MODES[run.mode].name}${date}\n${answeredCount()}問中${correctCount()}問正解` });
}

// ---- イベント ----
document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.say) Speech.speak(t.dataset.say, { rate: 0.9 });
  else if (t.classList.contains("option")) answer(t.dataset.word);
  else if (t.dataset.grade && t.closest("#gradeOpts")) {
    const g = t.dataset.grade;
    if (g !== grade) toast(Store.setGrade(g) ? `${GRADES[g]}にしました。ほかのアプリも${GRADES[g]}ではじまります` : `${GRADES[g]}にしました`);
    grade = g; renderSetup(); document.querySelector(`#gradeOpts [data-grade="${g}"]`).focus();
  } else if (t.dataset.mode && t.closest("#modeOpts")) {
    mode = t.dataset.mode; renderSetup(); document.querySelector(`#modeOpts [data-mode="${mode}"]`).focus();
  }
});
document.addEventListener("keydown", e => {
  if ($("play").hidden || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (/^[1-4]$/.test(e.key)) { const b = $("options").children[+e.key - 1]; if (b && !b.disabled) answer(b.dataset.word); }
});
$("dailyBtn").onclick = () => start(true);
$("newBtn").onclick = () => start(false);
$("againBtn").onclick = () => start(false);
$("nextBtn").onclick = next;
$("skipBtn").onclick = skip;
$("giveupBtn").onclick = giveUp;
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
  if (!run) return "まだClueBridgeのパズルを始めていません。";
  const head = `ClueBridge ${GRADES[run.level]}・${MODES[run.mode].name}`;
  if (run.over) return [`${head}の結果：${answeredCount()}問に答えて${correctCount()}問正解`,
    ...run.items.filter(x => x.result !== "ok").map(x => `ふり返る問題：${x.q.left} / ${x.q.word} / ${x.q.right}`)].join("\n");
  const x = current();
  return [head, MODES[run.mode].note, `左のヒント：${x.q.left}、右のヒント：${x.q.right}`, `選択肢：${x.options.join("、")}`,
    x.result ? `選んだ答え：${x.chosen}、正解：${x.q.word}` : "まだ答えていません。"].join("\n");
});
renderSetup(); renderSound(); show("setup");
})();
