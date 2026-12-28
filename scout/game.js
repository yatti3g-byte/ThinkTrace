// GrammarScout：英文の中の文法のまちがいを1つ見つけて、正しく直すパズル
// 問題と答え合わせの計算は questions.js、共通の部品は ../shared/（index.html で先に読み込む）
(() => {
"use strict";
const APP = "grammarscout", KEY = "grammarScoutV1", SIZE = 5;
const GRADES = { "5": "5級", "4": "4級", "3": "3級" };
const $ = id => document.getElementById(id);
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
const QS = SCOUT_QUESTIONS.map(scoutRules.parse), BY_ID = new Map(QS.map(q => [q.id, q]));
const pool = g => QS.filter(q => q.grade === g);

// ---- 記録：{ qs: { id: { n, ok, last, day } }, seen: { 級: [id] } } ----
// n＝答えた回数・ok＝1回目で正解した回数・last＝"ok"（1回目で正解）／"fixed"（あとから直せた）／"seen"（答えを見た）・day＝最後の日
// 文法ごとの正解と「まちがえた問題」は、いつも qs から計算する。seen は「ひと通り出したか」の記録
function readStats() {
  const v = Store.read(KEY, {}), s = isObj(v) ? v : {}, seen = isObj(s.seen) ? s.seen : {}, qs = {};
  for (const [id, r] of Object.entries(isObj(s.qs) ? s.qs : {})) if (isObj(r)) qs[id] = { ...r, n: count(r.n), ok: count(r.ok) };
  return { ...s, qs, seen: { ...seen, ...Object.fromEntries(Object.keys(GRADES).map(g => [g, Array.isArray(seen[g]) ? seen[g].filter(i => typeof i === "string") : []])) } };
}
// 保存の直前に読み直して足す（ほかのタブの記録を消さないため）。保存できないときのお知らせは series-nav.js が出す
function saveAnswer(id, last) {
  const s = readStats(), r = s.qs[id] || { n: 0, ok: 0 };
  s.qs[id] = { ...r, n: r.n + 1, ok: r.ok + (last === "ok" ? 1 : 0), last, day: Study.today() };
  Store.write(KEY, s);
}
const missedIn = (s, g) => pool(g).filter(q => s.qs[q.id] && s.qs[q.id].last !== "ok");
// 文法ごとの正解。weak は、1回目の正解が7割より少ない文法のうち、いちばん少ないもの
function tagStats(s, g) {
  return SCOUT_TAGS[g].map(tag => {
    const list = pool(g).filter(q => q.tag === tag).map(q => s.qs[q.id]).filter(Boolean), sum = k => list.reduce((n, r) => n + r[k], 0);
    return { tag, n: sum("n"), ok: Math.min(sum("ok"), sum("n")) };
  });
}
function weakTag(s, g) {
  const list = tagStats(s, g).filter(t => t.n && t.ok / t.n < 0.7).sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n);
  return list[0] || null;
}

// ---- いまの状態 ----
let grade = "5", run = null, cur = null, giveupArmed = false;
{ const g = Store.grade(); if (g && GRADES[g.grade]) grade = g.grade; }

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
  const s = readStats(), list = pool(grade), missed = missedIn(s, grade).length, weak = weakTag(s, grade);
  $("gradeNote").textContent = `${SCOUT_TAGS[grade].join("・")}`;
  $("reviewBtn").disabled = !missed;
  $("reviewNote").textContent = missed ? `${missed}問あります` : "まだありません";
  $("weak").hidden = !weak;
  if (weak) $("weakText").textContent = `苦手な文法：${weak.tag}（1回目で正解 ${weak.ok}/${weak.n}）`;
  $("tagList").replaceChildren(...tagStats(s, grade).map(t => el("li", {}, t.tag, el("b", { textContent: t.n ? `1回目で正解 ${t.ok}/${t.n}` : "まだ" }))));
  $("stats").textContent = `${GRADES[grade]}：1回目で正解した問題 ${list.filter(q => s.qs[q.id] && s.qs[q.id].last === "ok").length} / ${list.length}問`;
}
function showSetup() { Speech.cancel(); run = cur = null; renderSetup(); show("setup"); }

// ---- 出題 ----
// となりの問題が同じ文法にならないように、できるだけならべかえる
function spread(list) {
  const rest = Rand.shuffle(list), out = [];
  while (rest.length) {
    const last = out.length ? out[out.length - 1].tag : "", i = rest.findIndex(q => q.tag !== last);
    out.push(...rest.splice(Math.max(i, 0), 1));
  }
  return out;
}
// その級の20問がひと通り出るまで、同じ問題は出さない（ページを開き直しても続きから）
function pickNew() {
  const s = readStats(), list = pool(grade);
  let seen = s.seen[grade].filter(id => BY_ID.has(id)), picked = Rand.shuffle(list.filter(q => !seen.includes(q.id))).slice(0, SIZE);
  if (picked.length < SIZE) {
    // ひと通り出たら、いちばん前に出した問題から、もう一度まぜて出す
    const had = new Set(picked.map(q => q.id)), recent = new Set(seen.slice(-SIZE));
    seen = picked.map(q => q.id);
    picked = [...picked, ...Rand.shuffle(list.filter(q => !had.has(q.id) && !recent.has(q.id))).slice(0, SIZE - picked.length)];
  }
  s.seen[grade] = [...new Set([...seen, ...picked.map(q => q.id)])];
  Store.write(KEY, s);
  return spread(picked);
}
function start(list, label) {
  if (!list.length) return toast("出せる問題がありません");
  run = { list, label, grade: list[0].grade, i: 0, results: [], counted: 0, studied: 0 };
  Sfx.play("deal"); show("play"); showQuestion();
}
const startNew = () => start(pickNew(), "5問");
const startReview = () => start(spread(Rand.shuffle(missedIn(readStats(), grade)).slice(0, SIZE)), "まちがえた問題");
const startWeak = () => { const w = weakTag(readStats(), grade); if (w) start(Rand.shuffle(pool(grade).filter(q => q.tag === w.tag)).slice(0, SIZE), "苦手な文法"); };

function showQuestion() {
  cur = { q: run.list[run.i], from: -1, to: -1, tries: 0, over: false };
  $("playLabel").textContent = `${GRADES[run.grade]}・${run.label}`;
  $("progress").textContent = `${run.i + 1} / ${run.list.length}問`;
  $("ja").textContent = cur.q.ja;
  $("ask").hidden = false; $("done").hidden = true; $("hint").hidden = true;
  disarm(); $("fixInput").value = "";
  renderWords(); say("まちがいは1か所です。まちがっている語を押してください");
}
function renderWords() {
  const { q, from, to } = cur, on = i => from >= 0 && i >= from && i <= to;
  $("words").replaceChildren(...q.words.flatMap((w, i) => {
    const b = el("button", { type: "button", className: "word", textContent: w.text, data: { word: i } });
    b.setAttribute("aria-pressed", String(on(i)));
    return w.after ? [b, el("span", { className: "after", textContent: w.after })] : [b];
  }));
  $("fix").hidden = from < 0;
  if (from < 0) return;
  $("fixTarget").textContent = original();
  $("leftBtn").disabled = from === 0;
  $("rightBtn").disabled = to === q.words.length - 1;
}
const original = () => cur.q.words.slice(cur.from, cur.to + 1).map(w => w.text).join(" ");
function say(text, kind = "") { $("msg").className = `msg${kind ? ` ${kind}` : ""}`; $("msg").textContent = text; }
function disarm() { giveupArmed = false; $("giveupBtn").textContent = "答えを見る"; }
function select(from, to) {
  if (!cur || cur.over) return;
  Object.assign(cur, { from, to }); disarm(); renderWords();
  // はじめから元の語を入れておく（s をつけるだけ、などの直しがしやすい）
  const input = $("fixInput"); input.value = original(); input.focus(); input.setSelectionRange(input.value.length, input.value.length);
  say("正しい形に書き直して、「答え合わせ」を押してください");
}
// 選ぶ語を広げる。書きかけの文字は残して、となりの語を足す
function widen(step) {
  if (!cur || cur.over || cur.from < 0) return;
  const typed = $("fixInput").value.trim(), i = step < 0 ? cur.from - 1 : cur.to + 1, w = cur.q.words[i];
  if (!w) return;
  if (step < 0) cur.from = i; else cur.to = i;
  renderWords();
  const input = $("fixInput"); input.value = (step < 0 ? `${w.text} ${typed}` : `${typed} ${w.text}`).trim(); input.focus();
}
function check() {
  if (!cur || cur.over || cur.from < 0) return;
  const input = $("fixInput"), verdict = scoutRules.judge(cur.q, cur.from, cur.to, input.value);
  disarm();
  if (verdict === "empty") { say("何も書かれていません。語を消したいときは、となりの語もいっしょに選んで、残す語だけを書いてください", "warn"); return input.focus(); }
  if (verdict === "same") { say("まだ、もとのままです。正しい形に書き直してください", "warn"); return input.focus(); }
  if (!cur.tries) {
    const study = Study.record(APP, cur.q.id);
    run.studied += 1; if (study.counted) run.counted += 1;
    StudyUI.notify(study, toast, studyUI);
  }
  cur.tries += 1;
  if (verdict === "ok") return finish(cur.tries === 1 ? "ok" : "fixed", input.value);
  Sfx.play("pass");
  $("hint").textContent = `💡 ヒント：${cur.q.hint}`; $("hint").hidden = false;
  if (verdict === "fix") { say("場所は合っています。直し方をもう一度考えてみよう。となりの語をいっしょに選ぶこともできます", "warn"); input.focus(); }
  else { const was = original(); cur.from = cur.to = -1; renderWords(); say(`「${was}」は、直さなくてもよさそうです。ほかの場所をさがしてみよう`, "warn"); }
}
function giveUp() {
  if (!cur || cur.over) return;
  if (!giveupArmed) { giveupArmed = true; $("giveupBtn").textContent = "もう一度押すと答えが出ます"; return; }
  finish("seen");
}
function finish(result, typed) {
  const { q } = cur;
  cur.over = true;
  run.results.push({ q, result });
  saveAnswer(q.id, result);
  // 自分の直し方が、画面に出す答えとちがっても正しいときは、それも見せる
  const mine = typed === undefined ? "" : scoutRules.replace(q, cur.from, cur.to, typed), other = mine && scoutRules.plain(mine) !== scoutRules.plain(q.answer);
  $("verdict").className = `verdict ${result === "ok" ? "ok" : "later"}`;
  $("verdict").textContent = { ok: "⭕ 正解！ 1回目で直せました", fixed: "🔧 直せた！ あとでもう一度やってみよう", seen: "📖 答えを確かめよう" }[result];
  const span = q.words.slice(q.from, q.to + 1).map(w => w.text).join(" ");
  $("sentences").replaceChildren(
    el("p", { className: "x" }, q.before, el("del", { textContent: span }), q.rest),
    el("p", {}, q.before, el("ins", { textContent: q.fix }), q.rest),
    ...(other ? [el("p", { className: "x", textContent: `あなたの答えも正解：${mine}` })] : []));
  $("point").replaceChildren(el("b", { textContent: q.tag }), document.createElement("br"), q.point);
  $("sayBtn").hidden = !Speech.supported;
  $("nextBtn").textContent = run.i + 1 < run.list.length ? "次の問題 ▶" : "結果を見る ▶";
  $("ask").hidden = true; $("done").hidden = false;
  Sfx.play(result === "seen" ? "tap" : "correct");
  window.scrollTo({ top: 0 }); $("verdict").focus({ preventScroll: true });
}
function next() {
  if (!cur || !cur.over) return;
  Speech.cancel();
  run.i += 1;
  if (run.i < run.list.length) { window.scrollTo({ top: 0 }); return showQuestion(); }
  showResult();
}

// ---- 結果 ----
const firstOk = () => run.results.filter(r => r.result === "ok").length;
function showResult() {
  cur = null;
  const n = run.results.length, ok = firstOk(), fixed = run.results.filter(r => r.result === "fixed").length;
  $("resTitle").textContent = `1回目で正解 ${ok} / ${n}問`;
  $("resSub").textContent = ok === n ? "全部、1回目で直せました！" : `${fixed ? `あとから直せた問題が${fixed}問。` : ""}まちがえた問題は、あとでもう一度練習できます`;
  $("rows").replaceChildren(...run.results.map(({ q, result }) => el("div", { className: "rrow" },
    el("small", { textContent: `${{ ok: "⭕ 正解", fixed: "🔧 直せた", seen: "📖 答えを見た" }[result]}・${q.tag}` }), el("span", { lang: "en", textContent: q.answer }))));
  $("studyNote").className = `study-note${run.counted ? " ok" : ""}`;
  $("studyNote").textContent = run.counted ? `✅ 今日の学習${run.counted}回分になりました` : run.studied ? "今日の学習には、もう数えている問題です" : "答え合わせをすると、今日の学習になります";
  $("resReviewBtn").disabled = !missedIn(readStats(), grade).length;
  show("result");
  StudyDeskMascot.show($("resMascot"), StudyDeskMascot.byRate(ok / n));
  Sfx.play(ok === n ? "fanfare" : "finish");
  $("resTitle").focus({ preventScroll: true });
}
const copyResult = () => StudyDeskResultShare.copy({ app: APP, result: `${GRADES[run.grade]}・英文のまちがい探し\n1回目で正解 ${firstOk()} / ${run.results.length}問` });

// ---- イベント ----
document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.word) select(+t.dataset.word, +t.dataset.word);
  else if (t.dataset.grade && t.closest("#gradeOpts")) {
    const g = t.dataset.grade;
    if (g !== grade) toast(Store.setGrade(g) ? `${GRADES[g]}にしました。ほかのアプリも${GRADES[g]}ではじまります` : `${GRADES[g]}にしました`);
    grade = g; renderSetup(); document.querySelector(`#gradeOpts [data-grade="${g}"]`).focus();
  }
});
// 日本語入力の変換を決める Enter では、答え合わせをしない
$("fixInput").addEventListener("keydown", e => { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); check(); } });
$("checkBtn").onclick = check;
$("leftBtn").onclick = () => widen(-1);
$("rightBtn").onclick = () => widen(1);
$("newBtn").onclick = startNew;
$("againBtn").onclick = startNew;
$("reviewBtn").onclick = startReview;
$("resReviewBtn").onclick = startReview;
$("weakBtn").onclick = startWeak;
$("giveupBtn").onclick = giveUp;
$("nextBtn").onclick = next;
$("sayBtn").onclick = () => { if (cur && cur.over) Speech.speak(cur.q.answer, { rate: 0.9 }); };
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
StudyDeskAIConsult.setContext(() => {
  if (!run) return "まだGrammarScoutの問題を始めていません。";
  const lines = [`GrammarScout ${GRADES[run.grade]}`, "英文の中の文法のまちがいを1つ見つけて、正しく直すパズルです。"];
  if (!cur) return [...lines, `結果：1回目で正解 ${firstOk()}/${run.results.length}問`, ...run.results.map(({ q, result }) => `${q.wrong} → ${q.answer}（${q.tag}・${{ ok: "1回目で正解", fixed: "あとから直せた", seen: "答えを見た" }[result]}）`)].join("\n");
  const { q } = cur;
  lines.push(`まちがいのある英文：${q.wrong}`, `正しい文の意味：${q.ja}`);
  if (cur.over) lines.push(`正しい文：${q.answer}`, `文法：${q.tag}`, `解説：${q.point}`);
  else lines.push(cur.tries ? `${cur.tries}回答えましたが、まだ直せていません。` : "まだ答えていません。");
  return lines.join("\n");
});
renderSetup(); renderSound(); show("setup");
})();
