// StudyDesk 共通の外部AI相談
// 現在の学習内容と、保存済みの学習記録のまとめを相談文に含める。
// 保存データは Store.read で読み取り、元のJSONは相談文に入れない。
// 共有先への送信は、利用者が選んだときだけ行う。
(function (root) {
  "use strict";
  const script = document.currentScript;
  const appId = script && script.dataset.app;
  const APP_NAMES = { thinktrace:"ThinkTrace", threestep:"ThreeStep", wordsphere:"WordSphere", wordnexus:"WordNexus", groupbundle:"GroupBundle", squareknot:"SquareKnot", cluebridge:"ClueBridge", lettertrail:"LetterTrail", grammarscout:"GrammarScout", kanjimend:"KanjiMend" };
  const appName = APP_NAMES[appId] || "StudyDesk";
  const CONSENT_TEXT = "いまの問題と、StudyDeskのアプリに保存された学習記録のまとめを相談文に含めます。共有したあと、送る前に共有先で内容を確かめられます。送るかどうかは自分で決めます。\nAIを使うときは、そのサービスの年齢のルールを守り、おうちの人と相談してから使おう。";
  const RECORD_KEYS = {
    common: "thinkTraceStudyV1", thinktrace: "thinkTraceV4", threestep: "threeStepV1",
    wordsphere: "wordSphereV1", wordnexus: "wordNexusV1", groupbundle: "groupBundleV1", squareknot: "squareKnotV1", cluebridge: "clueBridgeV1", lettertrail: "letterTrailV1", grammarscout: "grammarScoutV1", kanjimend: "kanjiMendV1", cards: "wordCardsV1", kanjiCards: "kanjiCardsV1",
  };
  const APP_NAMES_BY_ID = { thinktrace:"ThinkTrace", threestep:"ThreeStep", wordsphere:"WordSphere", wordnexus:"WordNexus", groupbundle:"GroupBundle", squareknot:"SquareKnot", cluebridge:"ClueBridge", lettertrail:"LetterTrail", grammarscout:"GrammarScout", kanjimend:"KanjiMend" };
  let contextProvider = null, dialog = null, personaDialog = null;
  const PERSONA_KEY = "thinkTraceAIPersonaV1";
  const PERSONA_DEFAULT = { relation: "先生", personality: "やさしい", tone: "標準語", name: "" };
  const PERSONA_OPTIONS = {
    relation: ["先生", "同級生", "先輩", "ライバル"],
    personality: ["やさしい", "厳しめ", "毒舌だけど褒め上手", "熱血", "冷静・論理的", "褒め上手"],
    tone: ["標準語", "関西弁", "友達のようなタメ口", "丁寧な敬語", "ギャル口調"],
  };
  function getPersona() {
    const saved = root.Store && root.Store.read ? root.Store.read(PERSONA_KEY, {}) : {};
    const p = Object.assign({}, PERSONA_DEFAULT, saved && typeof saved === "object" ? saved : {});
    for (const key of Object.keys(PERSONA_OPTIONS)) if (!PERSONA_OPTIONS[key].includes(p[key])) p[key] = PERSONA_DEFAULT[key];
    p.name = String(p.name || "").replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 16);
    return p;
  }
  function personaInstruction() {
    const p = getPersona();
    const label = p.name ? p.name : p.relation;
    return [
      "【AIパートナーのキャラクター設定】",
      "あなたは「" + label + "」として会話してください。",
      "関係性：" + p.relation + "。性格：" + p.personality + "。話し方：" + p.tone + "。",
      "この設定は会話の雰囲気だけに反映し、学習内容の正確さ・説明の根拠・学習者への安全な対応は変えないでください。",
      "厳しめ・毒舌の設定でも、人格否定、侮辱、脅し、過度な競争心をあおる表現は使わないでください。"
    ].join("\n");
  }

  const CSS = `
  .ai-dialog{width:min(520px,calc(100% - 24px));max-width:520px;padding:0;border:0;border-radius:18px;overflow:hidden;color:var(--ink,#172238);background:#fff;box-shadow:0 18px 60px #101a2c40}
  .ai-dialog::backdrop{background:#101a2c80}
  .ai-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid var(--line,#e4e9f1)}
  .ai-head h2{margin:0;font-size:17px;line-height:1.4;font-weight:800}
  .ai-x{display:grid;place-items:center;flex:0 0 44px;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border:0;border-radius:50%;background:#eef2fa;color:#45536b;font-family:inherit;font-size:16px;font-weight:800;line-height:1;cursor:pointer}
  .ai-body{padding:16px 20px 18px}
  .ai-body p{margin:0;white-space:pre-line;font-size:14px;line-height:1.85;color:var(--ink,#172238)}
  .ai-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:18px}
  .ai-action{min-height:44px;padding:10px 18px;border:1px solid var(--line,#dce3ef);border-radius:12px;background:#fff;color:var(--ink,#172238);font-family:inherit;font-size:14px;font-weight:700;line-height:1.3;cursor:pointer}
  .ai-action-primary{border-color:var(--blue,#315fce);background:var(--blue,#315fce);color:#fff}
  .ai-fields{display:grid;gap:12px;margin-top:16px}
  .ai-field{display:grid;gap:6px;font-size:13px;font-weight:700}
  .ai-field select,.ai-field input{width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--line,#dce3ef);border-radius:10px;background:#fff;color:var(--ink,#172238);font:inherit;font-weight:500}
  .ai-hint{margin-top:12px!important;font-size:12px!important;color:#58677d!important}
  @media(max-width:420px){.ai-head{padding:14px 16px}.ai-body{padding:14px 16px 16px}.ai-head h2{font-size:16px}}
  `;
  function installCss() {
    if (document.getElementById("aiConsultCss")) return;
    const style = document.createElement("style"); style.id = "aiConsultCss"; style.textContent = CSS;
    document.head.appendChild(style);
  }

  function fallbackContext() {
    const rootEl = document.querySelector("main") || document.querySelector(".app") || document.body;
    const clone = rootEl.cloneNode(true);
    clone.querySelectorAll(".about, footer, dialog, button, .btn, .pill, [role='button'], script, style, #intro, [id*='intro']").forEach(el => el.remove());
    const lines = (clone.innerText || "").split("\n").map(line => line.replace(/\s+/g, " ").trim())
      .filter(line => line && !line.includes("はじめての人へ"));
    const values = [];
    rootEl.querySelectorAll("input:not([type='hidden']), textarea, select").forEach(el => {
      if (el.disabled || el.closest("dialog, .about, footer, #intro")) return;
      if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
      const value = el.value && el.value.trim(); if (value) values.push(value);
    });
    return [...lines, ...values].join("\n").slice(0, 1200) || "学習画面から取得できる問題・回答情報はありません。";
  }
  function learningContext() {
    if (typeof contextProvider === "function") {
      try { const value = contextProvider(); if (typeof value === "string" && value.trim()) return value.trim().slice(0, 1200); }
      catch (_) { /* 取得できない場合だけ画面の文字を使う */ }
    }
    return fallbackContext();
  }
  function readRecord(key) {
    if (!root.Store || typeof root.Store.read !== "function") return { status: "missing", value: null };
    const raw = typeof root.Store.readText === "function" ? root.Store.readText(key) : null;
    if (raw == null || raw === "") return { status: "missing", value: null };
    const value = root.Store.read(key, null);
    return value === null ? { status: "broken", value: null } : { status: "ok", value };
  }
  const isObj = value => !!value && typeof value === "object" && !Array.isArray(value);
  const count = value => Number.isFinite(+value) && +value >= 0 ? Math.floor(+value) : 0;
  function fitSection(title, items, maxChars) {
    const lines = [title];
    let used = title.length, shown = 0;
    for (let i = 0; i < items.length; i++) {
      const line = String(items[i]).replace(/\s+/g, " ");
      const remaining = items.length - i - 1;
      const suffix = remaining ? `ほか${remaining}件` : "";
      if (used + 1 + line.length + (suffix ? suffix.length + 1 : 0) > maxChars) break;
      lines.push(line); used += 1 + line.length; shown++;
    }
    if (shown < items.length) {
      let omitted = items.length - shown;
      while (lines.length > 1 && used + 1 + (`ほか${omitted}件`).length > maxChars) {
        const removed = lines.pop(); used -= removed.length + 1; omitted++;
      }
      lines.push(`ほか${omitted}件`);
    }
    return lines.join("\n");
  }
  function learningSummary() {
    const sections = [];
    const common = readRecord(RECORD_KEYS.common);
    if (common.status === "broken") sections.push(fitSection("【共通】", ["読めませんでした"], 520));
    else if (common.status === "missing" || !isObj(common.value)) sections.push(fitSection("【共通】", ["まだ記録がありません"], 520));
    else {
      const d = common.value, items = [
        `連続記録：${d.pending ? 0 : count(d.streak)}日`,
        `いちばん長い連続記録：${count(d.best)}日`,
        `シールド：${count(d.shields)}個`,
      ];
      const days = isObj(d.days) ? d.days : {};
      const today = root.Study.today();
      const from = root.Study.today(-13);
      const recent = Object.keys(days).filter(day => day >= from && day <= today && isObj(days[day]) && count(days[day].n) > 0).sort().reverse();
      if (recent.length) {
        for (const day of recent) {
          const x = days[day], apps = isObj(x.apps) ? Object.entries(x.apps).filter(([, n]) => count(n) > 0).map(([id, n]) => `${APP_NAMES_BY_ID[id] || id} ${count(n)}回`) : [];
          items.push(`${day}：${count(x.n)}回${apps.length ? `（${apps.join("、")}）` : ""}`);
        }
      } else items.push("この2週間：まだ記録がありません");
      sections.push(fitSection("【共通】", items, 520));
    }

    const think = readRecord(RECORD_KEYS.thinktrace);
    if (think.status === "broken") sections.push(fitSection("【ThinkTrace】", ["読めませんでした"], 500));
    else if (think.status === "missing" || !isObj(think.value) || !Object.keys(isObj(think.value.qs) ? think.value.qs : {}).length) sections.push(fitSection("【ThinkTrace】", ["まだ記録がありません"], 500));
    else {
      const qs = isObj(think.value.qs) ? think.value.qs : {}, skills = isObj(think.value.skills) ? think.value.skills : {};
      const questions = typeof ALLQ !== "undefined" && Array.isArray(ALLQ) ? ALLQ : [];
      const questionById = new Map(questions.map(q => [q.id, q]));
      const answered = Object.keys(qs).length;
      const skillRows = Object.keys(skills).map(key => {
        const split = key.indexOf(":"), grade = split >= 0 ? key.slice(0, split) : "", name = split >= 0 ? key.slice(split + 1) : key;
        const rows = Object.entries(qs).filter(([id, result]) => {
          const meta = result && result.s && result.g ? result : questionById.get(id);
          return meta && String(meta.g) === grade && meta.s === name;
        }).map(([, result]) => result);
        const savedOk = Array.isArray(skills[key].ok) ? skills[key].ok.length : 0;
        const ok = rows.length ? rows.filter(result => result.ok === true).length : savedOk;
        const miss = rows.length ? rows.filter(result => result.ok === false).length : (skills[key].status === "review" ? 1 : 0);
        return { name, ok, miss };
      });
      const items = [`答えた問題：${answered}問`, ...skillRows.map(x => `${x.name}：正解${x.ok}・まちがい${x.miss}`)];
      const worst = skillRows.filter(x => x.miss > 0).sort((a, b) => b.miss - a.miss || a.name.localeCompare(b.name, "ja")).slice(0, 5);
      items.push("まちがいが多い考え方（上位5つ）：" + (worst.length ? worst.map(x => `${x.name} ${x.miss}回`).join("、") : "まだありません"));
      sections.push(fitSection("【ThinkTrace】", items, 500));
    }

    const reading = readRecord(RECORD_KEYS.threestep);
    if (reading.status === "broken") sections.push(fitSection("【ThreeStep】", ["読めませんでした"], 260));
    else if (reading.status === "missing" || !isObj(reading.value) || !(Array.isArray(reading.value.solved) && reading.value.solved.length) && !(isObj(reading.value.qs) && Object.keys(reading.value.qs).length)) sections.push(fitSection("【ThreeStep】", ["まだ記録がありません"], 260));
    else {
      const solved = Array.isArray(reading.value.solved) ? reading.value.solved : [];
      const qs = isObj(reading.value.qs) ? reading.value.qs : {};
      const items = ["5級：" + solved.filter(id => String(id).startsWith("g5-")).length + "問", "4級：" + solved.filter(id => String(id).startsWith("g4-")).length + "問", "3級：" + solved.filter(id => String(id).startsWith("g3-")).length + "問",
        "いままちがえている問題：" + Object.values(qs).filter(x => x && x.ok === false).length + "問"];
      sections.push(fitSection("【ThreeStep】", items, 260));
    }

    for (const [id, title, budget] of [["wordsphere", "WordSphere", 220], ["wordnexus", "WordNexus", 220]]) {
      const rec = readRecord(RECORD_KEYS[id]);
      if (rec.status === "broken") sections.push(fitSection(`【${title}】`, ["読めませんでした"], budget));
      else if (rec.status === "missing" || !isObj(rec.value) || !isObj(rec.value.best) || !Object.keys(rec.value.best).some(k => Number.isFinite(+rec.value.best[k]))) sections.push(fitSection(`【${title}】`, ["まだ記録がありません"], budget));
      else {
        const labels = id === "wordsphere" ? { "5":"5級", "4":"4級", "3":"3級" } : { standard:"4ラウンド", practice:"1ラウンド", endless:"エンドレス" };
        const best = Object.entries(rec.value.best).filter(([k, v]) => Number.isFinite(+v) && labels[k]).map(([k, v]) => labels[k] + "：" + count(v) + "点");
        sections.push(fitSection("【" + title + "】自己ベスト", best.length ? best : ["まだ記録がありません"], budget));
      }
    }

    const bundle = readRecord(RECORD_KEYS.groupbundle);
    if (bundle.status === "broken") sections.push(fitSection("【GroupBundle】", ["読めませんでした"], 250));
    else if (bundle.status === "missing" || !isObj(bundle.value) || !isObj(bundle.value.played) || !Object.keys(bundle.value.played).length) sections.push(fitSection("【GroupBundle】", ["まだ記録がありません"], 250));
    else {
      const labels = { "5":"5級", "4":"4級", "3":"3級", mix:"全級ミックス", "challenge-5":"チャレンジ（5級）", "challenge-4":"チャレンジ（4級）", "challenge-3":"チャレンジ（3級）" };
      const keys = [...new Set([...Object.keys(bundle.value.played || {}), ...Object.keys(bundle.value.cleared || {}), ...Object.keys(bundle.value.perfect || {})])];
      const items = keys.map(key => `${labels[key] || key}：遊んだ${count(bundle.value.played && bundle.value.played[key])}回・クリア${count(bundle.value.cleared && bundle.value.cleared[key])}回・ノーミス${count(bundle.value.perfect && bundle.value.perfect[key])}回`);
      sections.push(fitSection("【GroupBundle】級・モードごとの記録", items, 250));
    }

    const knot = readRecord(RECORD_KEYS.squareknot);
    if (knot.status === "broken") sections.push(fitSection("【SquareKnot】", ["読めませんでした"], 200));
    else if (knot.status === "missing" || !isObj(knot.value) || !isObj(knot.value.played) || !Object.keys(knot.value.played).length) sections.push(fitSection("【SquareKnot】", ["まだ記録がありません"], 200));
    else {
      const labels = { "5":"5級", "4":"4級", "3":"3級" };
      const items = Object.keys(knot.value.played).map(key => `${labels[key] || key}：遊んだ${count(knot.value.played[key])}回・クリア${count(knot.value.cleared && knot.value.cleared[key])}回・目標の語数以内${count(knot.value.par && knot.value.par[key])}回`);
      sections.push(fitSection("【SquareKnot】級ごとの記録", items, 200));
    }

    const bridge = readRecord(RECORD_KEYS.cluebridge);
    if (bridge.status === "broken") sections.push(fitSection("【ClueBridge】", ["読めませんでした"], 150));
    else if (bridge.status === "missing" || !isObj(bridge.value) || !count(bridge.value.played)) sections.push(fitSection("【ClueBridge】", ["まだ記録がありません"], 150));
    else {
      const best = isObj(bridge.value.best) ? bridge.value.best : {}, wrong = Array.isArray(bridge.value.wrong) ? bridge.value.wrong.length : 0;
      sections.push(fitSection("【ClueBridge】", [`取り組んだ${count(bridge.value.played)}セット・正解${count(bridge.value.correct)}問`, `いま復習が必要な問題：${wrong}問`,
        "自己ベスト（5問中）：" + (["5", "4", "3"].filter(g => count(best[g])).map(g => `${g}級 ${count(best[g])}問`).join("・") || "まだありません")], 150));
    }

    const trail = readRecord(RECORD_KEYS.lettertrail);
    if (trail.status === "broken") sections.push(fitSection("【LetterTrail】", ["読めませんでした"], 120));
    else if (trail.status === "missing" || !isObj(trail.value) || !count(trail.value.played)) sections.push(fitSection("【LetterTrail】", ["まだ記録がありません"], 120));
    else {
      const ids = key => (Array.isArray(trail.value[key]) ? trail.value[key] : []), of = (key, g) => ids(key).filter(id => String(id).startsWith(`t${g}-`)).length;
      sections.push(fitSection("【LetterTrail】", [`遊んだ${count(trail.value.played)}回`,
        "クリアした問題（★は最短）：" + (["5", "4", "3"].filter(g => of("cleared", g)).map(g => `${g}級 ${of("cleared", g)}問・★${of("stars", g)}`).join("／") || "まだありません")], 120));
    }

    const scout = readRecord(RECORD_KEYS.grammarscout), scoutQs = isObj(scout.value) && isObj(scout.value.qs) ? Object.entries(scout.value.qs).filter(([, r]) => isObj(r)) : [];
    if (scout.status === "broken") sections.push(fitSection("【GrammarScout】", ["読めませんでした"], 130));
    else if (!scoutQs.length) sections.push(fitSection("【GrammarScout】", ["まだ記録がありません"], 130));
    else {
      const rows = ["5", "4", "3"].map(g => [g, scoutQs.filter(([id]) => id.startsWith(`s${g}-`)).map(([, r]) => r)]).filter(([, list]) => list.length);
      sections.push(fitSection("【GrammarScout】英文のまちがい探し", rows.map(([g, list]) => `${g}級 1回目で正解${list.filter(r => r.last === "ok").length}問・まちがえた問題${list.filter(r => r.last !== "ok").length}問`), 130));
    }

    const mend = readRecord(RECORD_KEYS.kanjimend), mendQs = isObj(mend.value) && isObj(mend.value.qs) ? Object.entries(mend.value.qs).filter(([, r]) => isObj(r)) : [];
    if (mend.status === "broken") sections.push(fitSection("【KanjiMend】", ["読めませんでした"], 130));
    else if (!mendQs.length) sections.push(fitSection("【KanjiMend】", ["まだ記録がありません"], 130));
    else {
      const names = { "4": "4級", "3": "3級", p2: "準2級" };
      const rows = ["4", "3", "p2"].map(g => [g, mendQs.filter(([id]) => id.startsWith(`km${g}-`)).map(([, r]) => r)]).filter(([, list]) => list.length);
      sections.push(fitSection("【KanjiMend】漢字のまちがい直し（漢検）", rows.map(([g, list]) => `${names[g]} 1回目で正解${list.filter(r => r.last === "ok").length}問・まちがえた問題${list.filter(r => r.last !== "ok").length}問`), 130));
    }
    const kcards = readRecord(RECORD_KEYS.kanjiCards), kItems = isObj(kcards.value) && isObj(kcards.value.items) ? Object.entries(kcards.value.items).filter(([, e]) => isObj(e)) : [];
    if (kcards.status !== "broken" && kItems.length) {
      const review = kItems.filter(([, e]) => e.review === true).map(([k]) => k).slice(0, 20);
      sections.push(fitSection("【漢字カード】", [`カード：${kItems.filter(([, e]) => Array.isArray(e.okDays) && e.okDays.length).length}語`, `要復習：${review.length ? review.join("・") : "ありません"}`], 160));
    }

    const cards = readRecord(RECORD_KEYS.cards);
    if (cards.status === "broken") sections.push(fitSection("【単語カード】", ["読めませんでした"], 420));
    else if (cards.status === "missing" || !isObj(cards.value) || !isObj(cards.value.words) || !Object.keys(cards.value.words).length) sections.push(fitSection("【単語カード】", ["まだ記録がありません"], 420));
    else {
      const entries = Object.entries(cards.value.words).filter(([word, e]) => /^[a-z]+$/.test(word) && isObj(e));
      const star = e => Math.min(3, Array.isArray(e.okDays) ? e.okDays.length : 0);
      const items = [`カード：${entries.filter(([, e]) => star(e) > 0).length}語`,
        `★1：${entries.filter(([, e]) => star(e) === 1).length}語・★2：${entries.filter(([, e]) => star(e) === 2).length}語・★3：${entries.filter(([, e]) => star(e) === 3).length}語`];
      const words = typeof WORDS !== "undefined" && Array.isArray(WORDS) ? new Map(WORDS.map(w => [w.word, w])) : new Map();
      const review = entries.filter(([, e]) => e.review === true).sort((a, b) => String(b[1].seen || "").localeCompare(String(a[1].seen || ""))).slice(0, 30);
      items.push("要復習（最近見た順・最大30語）");
      if (review.length) items.push(...review.map(([word]) => {
        const info = words.get(word); return info && info.ja ? `${word}（${String(info.ja).replace(/\s+/g, " ").slice(0, 24)}）` : word;
      }));
      else items.push("ありません");
      sections.push(fitSection("【単語カード】", items, 420));
    }

    return sections.join("\n").slice(0, 3000);
  }
  function makePrompt() {
    const summary = learningSummary();
    return [
      "【StudyDeskの学習相談】",
      "学習者は英検5級・4級・3級を学ぶ中学生を想定し、難しい言葉を避けて説明してください。",
      "学習者が自分で考えることを大切にしてください。すぐに正解だけを伝えるのではなく、必要なら小さなヒントや問いかけから始めてください。ただし、説明を求められたら、理由も含めてきちんと答えてください。",
      "間違いを責めず、できている点を認めてください。記録にない情報を知っているふりはせず、不明な点は質問してください。",
      "", personaInstruction(), "", "【相談を始めたアプリ】" + appName,
      "【今の学習内容】", learningContext(),
      "", "【StudyDeskのアプリの学習記録のまとめ】",
      "以下は端末に保存されている学習記録のまとめです。アプリをまたいだ得意・苦手、学習の変化、継続状況を踏まえて相談に乗ってください。記録にないことは推測で断定しないでください。",
      summary,
      "", "この学習内容と記録のまとめを踏まえて、学習者の相談に乗ってください。まず記録から分かることを短く整理し、会話を始めてください。",
    ].join("\n");
  }
  function toast(message) { if (root.UI && typeof root.UI.toast === "function") root.UI.toast(message); }
  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    const area = document.createElement("textarea"); area.value = text; area.setAttribute("readonly", "");
    area.style.position = "fixed"; area.style.opacity = "0"; document.body.appendChild(area); area.select();
    let copied = false; try { copied = document.execCommand("copy"); } catch (_) {} area.remove(); return copied;
  }
  async function share() {
    const text = makePrompt();
    if (typeof navigator.share === "function") {
      try { await navigator.share({ title: "StudyDeskの学習相談", text }); return; }
      catch (error) { if (error && error.name === "AbortError") return; }
    }
    try {
      if (await copyText(text)) toast("相談文をコピーしました。AIを開いて貼り付けてください。");
      else toast("相談文をコピーできませんでした。もう一度お試しください。");
    } catch (_) { toast("相談文をコピーできませんでした。もう一度お試しください。"); }
  }
  function buildDialog() {
    if (dialog) return dialog;
    installCss();
    dialog = document.createElement("dialog"); dialog.id = "aiConsultDialog"; dialog.className = "sd-dialog ai-dialog";
    dialog.setAttribute("aria-labelledby", "aiConsultTitle"); dialog.setAttribute("data-form", "");
    dialog.innerHTML = `<div class="ai-head"><h2 id="aiConsultTitle">AIに相談する前に</h2><button class="ai-x" type="button" data-close aria-label="閉じる">✕</button></div>
      <div class="ai-body"><p class="ai-consult-consent"></p>
      <div class="ai-actions">
      <button class="ai-action" type="button" id="aiPersonaChange">キャラを変える</button>
      <button class="ai-action" type="button" id="aiConsultCancel" data-close>やめる</button>
      <button class="ai-action ai-action-primary" type="button" id="aiConsultShare">共有する</button></div></div>`;
    dialog.querySelector(".ai-consult-consent").textContent = CONSENT_TEXT; document.body.appendChild(dialog);
    dialog.querySelector("#aiPersonaChange").addEventListener("click", customize);
    dialog.querySelector("#aiConsultShare").addEventListener("click", () => { if (root.UI) root.UI.close(dialog); else dialog.close(); share(); });
    return dialog;
  }
  function consult() { const d = buildDialog(); if (root.UI && typeof root.UI.open === "function") root.UI.open(d); else d.showModal(); }
  function buildPersonaDialog() {
    if (personaDialog) return personaDialog;
    installCss();
    personaDialog = document.createElement("dialog");
    personaDialog.id = "aiPersonaDialog"; personaDialog.className = "sd-dialog ai-dialog";
    personaDialog.setAttribute("aria-labelledby", "aiPersonaTitle"); personaDialog.setAttribute("data-form", "");
    const p = getPersona();
    const select = (id, label, options, value) => '<label class="ai-field">' + label + '<select id="' + id + '">' + options.map(x => '<option' + (x === value ? ' selected' : '') + '>' + x + '</option>').join("") + '</select></label>';
    personaDialog.innerHTML = '<div class="ai-head"><h2 id="aiPersonaTitle">AIパートナーをカスタマイズ</h2><button class="ai-x" type="button" data-close aria-label="閉じる">✕</button></div><div class="ai-body"><p>好きな先生や相棒に変えてみよう。設定はこの端末に保存されます。</p><div class="ai-fields">' +
      select("aiPersonaRelation", "関係性", PERSONA_OPTIONS.relation, p.relation) +
      select("aiPersonaPersonality", "性格", PERSONA_OPTIONS.personality, p.personality) +
      select("aiPersonaTone", "話し方", PERSONA_OPTIONS.tone, p.tone) +
      '<label class="ai-field">呼び名（なくてもOK）<input id="aiPersonaName" maxlength="16" placeholder="例：ミライ先生" value="' + p.name.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;") + '"></label></div><p class="ai-hint">キャラクターが変わっても、答えの正しさや学習の方針は変わりません。</p><div class="ai-actions"><button class="ai-action" type="button" data-close>キャンセル</button><button class="ai-action ai-action-primary" type="button" id="aiPersonaSave">保存する</button></div></div>';
    document.body.appendChild(personaDialog);
    personaDialog.querySelector("#aiPersonaSave").addEventListener("click", () => {
      const next = {
        relation: personaDialog.querySelector("#aiPersonaRelation").value,
        personality: personaDialog.querySelector("#aiPersonaPersonality").value,
        tone: personaDialog.querySelector("#aiPersonaTone").value,
        name: personaDialog.querySelector("#aiPersonaName").value.replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, 16)
      };
      if (root.Store && root.Store.write && !root.Store.write(PERSONA_KEY, next)) { toast("設定を保存できませんでした。"); return; }
      if (root.UI) root.UI.close(personaDialog); else personaDialog.close();
      toast("AIパートナーの設定を保存しました。");
    });
    return personaDialog;
  }
  function customize() {
    const d = buildPersonaDialog(), p = getPersona();
    d.querySelector("#aiPersonaRelation").value = p.relation;
    d.querySelector("#aiPersonaPersonality").value = p.personality;
    d.querySelector("#aiPersonaTone").value = p.tone;
    d.querySelector("#aiPersonaName").value = p.name;
    if (root.UI && typeof root.UI.open === "function") root.UI.open(d); else d.showModal();
  }
  function mount() {
    const headerRight = document.querySelector("header .header-right");
    if (!headerRight || headerRight.querySelector("#aiConsultBtn")) return;
    const button = document.createElement("button"); button.type = "button"; button.className = "pill";
    button.id = "aiConsultBtn"; button.textContent = "AIに相談"; button.setAttribute("aria-label", "学習内容を使ってAIに相談する");
    button.addEventListener("click", consult); headerRight.appendChild(button);

  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, { once:true }); else mount();
  root.StudyDeskAIConsult = { makePrompt, learningSummary, setContext(fn) { contextProvider = typeof fn === "function" ? fn : null; } };
})(window);
