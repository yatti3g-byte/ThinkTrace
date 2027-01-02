// KanjiMend：文の中の漢字のまちがいを1つ見つけて、正しい字に直すパズル（Brief #139）
// 問題と答え合わせの決まりは questions.js、共通の部品は ../../shared/（index.html で先に読み込む）
(() => {
"use strict";
const APP = "kanjimend", KEY = "kanjiMendV1", SIZE = 5, TILES = 8;
const GRADES = { "4": "4級", "3": "3級", p2: "準2級" };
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
const QS = MEND_QUESTIONS.map(([id, grade, text, word, hint, point]) => ({ id, grade, text, word, hint, point, ...mendRules.parse(text) }));
const BY_ID = new Map(QS.map(q => [q.id, q]));
const pool = g => QS.filter(q => q.grade === g);
const isKanji = c => /[\u4e00-\u9fff々]/.test(c);

// ---- 記録：{ qs: { id: { n, ok, last, day } }, seen: { 級: [id] } }（GrammarScout と同じ形） ----
// n＝答えた回数・ok＝1回目で正解した回数・last＝"ok"（1回目で正解）／"fixed"（あとから直せた）／"seen"（答えを見た）・day＝最後の日
function readStats() {
  const v = Store.read(KEY, {}), s = isObj(v) ? v : {}, seen = isObj(s.seen) ? s.seen : {}, qs = {};
  for (const [id, r] of Object.entries(isObj(s.qs) ? s.qs : {})) if (isObj(r)) qs[id] = { ...r, n: count(r.n), ok: count(r.ok) };
  return { ...s, qs, seen: { ...seen, ...Object.fromEntries(Object.keys(GRADES).map(g => [g, Array.isArray(seen[g]) ? seen[g].filter(i => typeof i === "string") : []])) } };
}
// 保存の直前に読み直して足す（ほかのタブの記録を消さないため）
function saveAnswer(id, last) {
  const s = readStats(), r = s.qs[id] || { n: 0, ok: 0 };
  s.qs[id] = { ...r, n: r.n + 1, ok: r.ok + (last === "ok" ? 1 : 0), last, day: Study.today() };
  Store.write(KEY, s);
}
const missedIn = (s, g) => pool(g).filter(q => s.qs[q.id] && s.qs[q.id].last !== "ok");

// ---- いまの状態 ----
// 漢検の級は、漢字のアプリ共通の kanjiGradeV1（英検の級とは別）
let grade = "4", run = null, cur = null, giveupArmed = false;
{ const g = Store.kanjiGrade(); if (g && GRADES[g.grade]) grade = g.grade; }

function show(view) {
  for (const id of ["setup", "play", "result"]) $(id).hidden = id !== view;
  window.scrollTo({ top: 0 });
}

// ---- はじめる画面 ----
function renderSetup() {
  $("gradeOpts").replaceChildren(...Object.keys(GRADES).map(g => {
    const b = el("button", { type: "button", className: "opt", textContent: GRADES[g], data: { grade: g } });
    b.setAttribute("aria-pressed", String(g === grade));
    return b;
  }));
  const s = readStats(), list = pool(grade), missed = missedIn(s, grade).length;
  $("gradeNote").textContent = `漢検${GRADES[grade]}の字のまちがい直し（${list.length}問）`;
  $("reviewBtn").disabled = !missed;
  $("reviewNote").textContent = missed ? `${missed}問あります` : "まだありません";
  $("stats").textContent = `${GRADES[grade]}：1回目で正解した問題 ${list.filter(q => s.qs[q.id] && s.qs[q.id].last === "ok").length} / ${list.length}問`;
}
function showSetup() { run = cur = null; renderSetup(); show("setup"); }

// ---- 出題 ----
// その級の問題がひと通り出るまで、同じ問題は出さない（ページを開き直しても続きから）
function pickNew() {
  const s = readStats(), list = pool(grade);
  let seen = s.seen[grade].filter(id => BY_ID.has(id)), picked = Rand.shuffle(list.filter(q => !seen.includes(q.id))).slice(0, SIZE);
  if (picked.length < SIZE) {
    const had = new Set(picked.map(q => q.id)), recent = new Set(seen.slice(-SIZE));
    seen = picked.map(q => q.id);
    picked = [...picked, ...Rand.shuffle(list.filter(q => !had.has(q.id) && !recent.has(q.id))).slice(0, SIZE - picked.length)];
  }
  s.seen[grade] = [...new Set([...seen, ...picked.map(q => q.id)])];
  Store.write(KEY, s);
  return picked;
}
function start(list, label) {
  if (!list.length) return toast("出せる問題がありません");
  run = { list, label, grade: list[0].grade, i: 0, results: [], counted: 0, studied: 0 };
  Sfx.play("deal"); show("play"); showQuestion();
}
const startNew = () => start(pickNew(), "5問");
const startReview = () => start(Rand.shuffle(missedIn(readStats(), grade)).slice(0, SIZE), "まちがえた問題");

function showQuestion() {
  cur = { q: run.list[run.i], pos: -1, tries: 0, over: false, tiles: [] };
  $("playLabel").textContent = `${GRADES[run.grade]}・${run.label}`;
  $("progress").textContent = `${run.i + 1} / ${run.list.length}問`;
  $("ask").hidden = false; $("done").hidden = true; $("hint").hidden = true;
  disarm(); renderSentence(); say("まちがった漢字が1字あります。その字を押してください");
}
// 文を1字ずつのボタンにする。押せるのは漢字だけ（まちがいは、かならず漢字）
function renderSentence() {
  const chars = [...cur.q.shown];
  $("sent").replaceChildren(...chars.map((c, i) => {
    if (!isKanji(c)) return el("span", { className: "pun", textContent: c });
    const b = el("button", { type: "button", className: "ch", textContent: c, data: { pos: i } });
    b.setAttribute("aria-pressed", String(i === cur.pos));
    return b;
  }));
  $("tilesBox").hidden = cur.pos < 0;
  if (cur.pos < 0) return;
  const c = chars[cur.pos];
  $("tileTarget").textContent = c;
  $("tiles").replaceChildren(...cur.tiles.map(k => el("button", { type: "button", className: "tile", textContent: k, data: { tile: k } })));
}
// タイル：正しい字に、同じ読み・形の似た字をまぜる（KanjiRules.tiles）。押した字そのものは入れない
function makeTiles(pos) {
  const chars = [...cur.q.shown], picked = chars[pos];
  // まちがいの場所なら正しい字が入る。ちがう場所なら、その字の仲間から作る（場所のまちがいに、あとで気づけるように）
  const answer = pos === cur.q.index ? cur.q.right : picked;
  let list = KanjiRules.tiles({ answer, count: TILES + 1, grade: run.grade }).filter(k => k !== picked);
  if (pos === cur.q.index && !list.includes(cur.q.right)) list.unshift(cur.q.right);
  return Rand.shuffle(list.slice(0, TILES));
}
function say(text, kind = "") { $("msg").className = `msg${kind ? ` ${kind}` : ""}`; $("msg").textContent = text; }
function disarm() { giveupArmed = false; $("giveupBtn").textContent = "答えを見る"; }
function select(pos) {
  if (!cur || cur.over) return;
  cur.pos = pos; cur.tiles = makeTiles(pos); disarm(); renderSentence();
  say("正しい字をタイルから選んでください");
  const first = $("tiles").querySelector("button"); if (first) first.focus();
}
function check(char) {
  if (!cur || cur.over || cur.pos < 0) return;
  const v = mendRules.judge(cur.q.text, cur.pos, char);
  disarm();
  if (!cur.tries) {
    const study = Study.record(APP, cur.q.id);
    run.studied += 1; if (study.counted) run.counted += 1;
    StudyUI.notify(study, toast, studyUI);
  }
  cur.tries += 1;
  if (v.ok) return finish(cur.tries === 1 ? "ok" : "fixed");
  Sfx.play("pass");
  $("hint").textContent = `💡 ヒント：${cur.q.hint}`; $("hint").hidden = false;
  if (v.foundPos) { cur.tiles = cur.tiles.filter(k => k !== char); renderSentence(); say(`場所は合っています。「${char}」ではありません。文の意味から、もう一度考えてみよう`, "warn"); }
  else { const was = [...cur.q.shown][cur.pos]; cur.pos = -1; renderSentence(); say(`「${was}」は、直さなくてもよさそうです。ほかの字をさがしてみよう`, "warn"); }
}
function giveUp() {
  if (!cur || cur.over) return;
  if (!giveupArmed) { giveupArmed = true; $("giveupBtn").textContent = "もう一度押すと答えが出ます"; return; }
  finish("seen");
}
function finish(result) {
  const { q } = cur;
  cur.over = true;
  run.results.push({ q, result });
  saveAnswer(q.id, result);
  // 漢字カード：1回目で直せたら ok、そうでなければ要復習
  const cards = KanjiCards.record({ item: q.word, result: result === "ok" ? "ok" : "miss", app: APP });
  if (cards.added.length) toast(`📖 漢字カードに「${q.word}」が入りました`);
  $("verdict").className = `verdict ${result === "ok" ? "ok" : "later"}`;
  $("verdict").textContent = { ok: "⭕ 正解！ 1回目で直せました", fixed: "🔧 直せた！ あとでもう一度やってみよう", seen: "📖 答えを確かめよう" }[result];
  const chars = [...q.fixed], before = chars.slice(0, q.index).join(""), after = chars.slice(q.index + 1).join("");
  $("sentences").replaceChildren(
    el("p", { className: "x" }, before, el("del", { textContent: q.wrong }), after),
    el("p", {}, before, el("ins", { textContent: q.right }), after));
  const w = KanjiRules.word(q.word);
  $("wordInfo").replaceChildren(el("b", { textContent: q.word }), `（${w ? w.readings.map(r => r.r).join("・") : ""}）`, document.createElement("br"), w ? w.imi : "");
  $("point").replaceChildren(el("b", { textContent: mendRules.kind(q.wrong, q.right, q.grade) === "形" ? "形の似た字" : "同じ読みの字" }), document.createElement("br"), q.point);
  $("nextBtn").textContent = run.i + 1 < run.list.length ? "次の問題 ▶" : "結果を見る ▶";
  $("ask").hidden = true; $("done").hidden = false;
  Sfx.play(result === "seen" ? "tap" : "correct");
  window.scrollTo({ top: 0 }); $("verdict").focus({ preventScroll: true });
}
function next() {
  if (!cur || !cur.over) return;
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
    el("small", { textContent: `${{ ok: "⭕ 正解", fixed: "🔧 直せた", seen: "📖 答えを見た" }[result]}・${q.wrong} → ${q.right}` }), el("span", { textContent: q.fixed }))));
  $("studyNote").className = `study-note${run.counted ? " ok" : ""}`;
  $("studyNote").textContent = run.counted ? `✅ 今日の学習${run.counted}回分になりました` : run.studied ? "今日の学習には、もう数えている問題です" : "答え合わせをすると、今日の学習になります";
  $("resReviewBtn").disabled = !missedIn(readStats(), grade).length;
  show("result");
  StudyDeskMascot.show($("resMascot"), StudyDeskMascot.byRate(ok / n));
  Sfx.play(ok === n ? "fanfare" : "finish");
  $("resTitle").focus({ preventScroll: true });
}
const copyResult = () => StudyDeskResultShare.copy({ app: APP, result: `漢検${GRADES[run.grade]}・漢字のまちがい直し\n1回目で正解 ${firstOk()} / ${run.results.length}問` });

// ---- イベント ----
document.addEventListener("click", e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.pos !== undefined && t.closest("#sent")) select(+t.dataset.pos);
  else if (t.dataset.tile !== undefined && t.closest("#tiles")) check(t.dataset.tile);
  else if (t.dataset.grade && t.closest("#gradeOpts")) {
    const g = t.dataset.grade;
    if (g !== grade) { Store.setKanjiGrade(g); toast(`漢検${GRADES[g]}にしました`); }
    grade = g; renderSetup(); document.querySelector(`#gradeOpts [data-grade="${g}"]`).focus();
  }
});
$("newBtn").onclick = startNew;
$("againBtn").onclick = startNew;
$("reviewBtn").onclick = startReview;
$("resReviewBtn").onclick = startReview;
$("giveupBtn").onclick = giveUp;
$("nextBtn").onclick = next;
$("quitBtn").onclick = showSetup;
$("backBtn").onclick = showSetup;
$("copyResultBtn").onclick = copyResult;
$("helpBtn").onclick = () => UI.open("helpDlg");
function renderSound() { $("soundBtn").textContent = Sfx.isMuted() ? "🔇" : "🔊"; $("soundBtn").setAttribute("aria-pressed", String(!Sfx.isMuted())); }
$("soundBtn").onclick = () => { Sfx.setMuted(!Sfx.isMuted()); renderSound(); Sfx.play("tap"); };
// ほかのタブで記録や級が変わったら読み直す（問題の途中では変えない）
Store.watch(KEY, () => { if (!$("setup").hidden) renderSetup(); });
Store.watch("kanjiGradeV1", () => { const g = Store.kanjiGrade(); if (g && GRADES[g.grade] && !$("setup").hidden) { grade = g.grade; renderSetup(); } });

// ---- 起動 ----
const studyUI = StudyUI.mount({ button: $("streakBtn") });
studyUI.setToast(toast);
KanjiCards.mount({ button: $("cardsBtn") });
StudyDeskAIConsult.setContext(() => {
  if (!run) return "まだKanjiMendの問題を始めていません。";
  const lines = [`KanjiMend 漢検${GRADES[run.grade]}`, "文の中の漢字のまちがいを1つ見つけて、正しい字に直すパズルです。"];
  if (!cur) return [...lines, `結果：1回目で正解 ${firstOk()}/${run.results.length}問`, ...run.results.map(({ q, result }) => `${q.wrong} → ${q.right}（${q.word}・${{ ok: "1回目で正解", fixed: "あとから直せた", seen: "答えを見た" }[result]}）`)].join("\n");
  const { q } = cur;
  lines.push(`まちがいのある文：${q.shown}`);
  if (cur.over) lines.push(`正しい文：${q.fixed}`, `正しい字：${q.right}（熟語：${q.word}）`, `解説：${q.point}`);
  else lines.push(cur.tries ? `${cur.tries}回答えましたが、まだ直せていません。` : "まだ答えていません。");
  return lines.join("\n");
});
renderSetup(); renderSound(); show("setup");
})();
