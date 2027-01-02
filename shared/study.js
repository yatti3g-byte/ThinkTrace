// StudyDesk 共通の学習記録：連続記録・シールド・今日の学習
//
// どのアプリも、学習したときに Study.record(アプリ名, 問題などの id) を呼ぶだけでよい。
// 記録は localStorage の "thinkTraceStudyV1" に1つだけ置き、全アプリ（同じアドレス）で共有する。
//
// ルール
//   - 1日に1回分以上学習すると、その日の連続記録がつく。正解・不正解は問わない。
//   - 同じ問題などは1日1回分まで数える。
//   - シールド：学習した日が5日たまるごとに1個（最大3個）。
//     1日以上あいたときに、シールドを1個使って連続記録を続けられる（使うかどうかは本人が選ぶ）
//
// 保存データの形を変えるときは、KEY を変えずに読み込み時に古い形を新しい形に直すこと（記録が消えないように）。
(function (root) {
  "use strict";

  const KEY = "thinkTraceStudyV1";
  const MAX_SHIELDS = 3, STUDY_DAYS_PER_SHIELD = 5, KEEP_DAYS = 120;
  const APPS = { thinktrace: "ThinkTrace", threestep: "ThreeStep", wordsphere: "WordSphere", wordnexus: "WordNexus", groupbundle: "GroupBundle", squareknot: "SquareKnot", cluebridge: "ClueBridge", lettertrail: "LetterTrail", grammarscout: "GrammarScout", kanjimend: "KanjiMend" };

  function createStudy({ storage, now = () => new Date() } = {}) {
    const listeners = new Set();
    let memory = null; // いちばん新しい記録（localStorage が使えないときは、ここだけに置く）
    let unsaved = false; // 最後の保存に失敗したか。失敗している間は、古い保存値ではなく memory を使う

    const dayStr = (offset = 0) => {
      const d = now(); d.setDate(d.getDate() + offset);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const fresh = () => ({ v: 1, streak: 0, best: 0, last: null, pending: 0, pendingStudy: null, shields: 1, shieldDays: 0, days: {}, migrated: [] });
    const num = (v, d = 0) => (Number.isFinite(+v) && +v >= 0 ? Math.floor(+v) : d);

    function read(key) {
      let raw = null;
      try { raw = storage && storage.getItem(key); } catch (e) { return null; }
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) {
        // こわれた記録は消さずに「キー名_broken」に残す（shared/store.js と同じ決まり）
        try { if (storage.getItem(key + "_broken") == null) storage.setItem(key + "_broken", raw); } catch (e2) {}
        return null;
      }
    }
    // 保存：まず memory を最新にする。保存に失敗したら unsaved にして、次の保存でもう一度試す
    // （容量がいっぱい・保存が止められたときでも、画面を開いている間の進み具合を失わないため）
    function write(data) {
      memory = JSON.parse(JSON.stringify(data));
      if (!storage) return;
      try { storage.setItem(KEY, JSON.stringify(data)); unsaved = false; } catch (e) { unsaved = true; }
    }

    // ThreeStep が使っていた記録（threeStepV1）から、初回だけ引き継ぐ
    function migrate(data) {
      const old = read("threeStepV1");
      if (!old) return data;
      data.streak = num(old.streak);
      data.best = data.streak;
      data.shields = Math.min(MAX_SHIELDS, num(old.shields, 1));
      data.last = typeof old.last === "string" ? old.last : null;
      data.pending = num(old.pending);
      data.pendingStudy = typeof old.pendingStudy === "string" ? old.pendingStudy : null;
      const ids = old.daily && old.daily.date === dayStr() && Array.isArray(old.daily.ids) ? old.daily.ids : [];
      if (ids.length) {
        data.days[dayStr()] = { n: ids.length, apps: { threestep: ids.length }, keys: ids.map(id => `threestep:${id}`), shield: true };
        data.shieldDays = 1;
      }
      data.migrated.push("threeStepV1");
      return data;
    }

    // 読み込み：形をととのえる（壊れた値や古い形でも動くように）
    function load() {
      // 保存に失敗している間は、保存されている古い値より memory（最新）を使う
      let data = unsaved && memory ? JSON.parse(JSON.stringify(memory)) : read(KEY);
      if (!data || typeof data !== "object") data = storage ? migrate(fresh()) : (memory ? JSON.parse(JSON.stringify(memory)) : fresh());
      const d = Object.assign(fresh(), data);
      d.streak = num(d.streak); d.best = Math.max(num(d.best), d.streak); d.pending = num(d.pending);
      d.shields = Math.min(MAX_SHIELDS, num(d.shields, 1));
      // 旧データの goalDays は「目標を達成した日」の数。新ルールの shieldDays に引き継ぐ。
      d.shieldDays = Math.min(STUDY_DAYS_PER_SHIELD - 1, num(data.shieldDays, num(data.goalDays)));
      delete d.goalDays;
      if (!d.days || typeof d.days !== "object") d.days = {};
      for (const day of Object.values(d.days)) {
        if (day && typeof day === "object") day.shield = !!day.shield || day.goal === true;
      }
      if (!Array.isArray(d.migrated)) d.migrated = [];
      return d;
    }
    function prune(d) {
      const limit = dayStr(-KEEP_DAYS);
      for (const k of Object.keys(d.days)) if (k < limit) delete d.days[k];
    }
    const emit = () => { const s = state(); listeners.forEach(fn => { try { fn(s); } catch (e) {} }); };
    function commit(d) { prune(d); write(d); emit(); }

    // 1日以上あいていたら、連続記録を「途切れかけ」にする（シールドで続けるかは本人が選ぶ）
    function check() {
      const d = load();
      if (d.last && d.last !== dayStr() && d.last !== dayStr(-1) && d.streak > 0 && !d.pending) { d.pending = d.streak; commit(d); }
      else write(d);
      return state();
    }

    // 学習の取り組みを1回分記録する。正解・不正解は問わない。key を渡すと、同じ key は1日1回分まで
    function record(app, key = null, weight = 1) {
      const d = load(), today = dayStr();
      const day = d.days[today] || (d.days[today] = { n: 0, apps: {}, keys: [] });
      const k = key == null ? null : `${app}:${key}`;
      if (k && day.keys.includes(k)) return { counted: false, firstToday: false, shieldEarned: false, askShield: false, state: state() };
      if (k) day.keys.push(k);
      const firstToday = day.n === 0 && weight > 0;
      const firstShieldDay = !day.shield && weight > 0;
      day.n += weight; day.apps[app] = (day.apps[app] || 0) + weight;
      let askShield = false;
      if (d.pending) { d.pendingStudy = today; askShield = true; }
      else {
        if (d.last === today) { if (!d.streak) d.streak = 1; }
        else if (d.last === dayStr(-1)) d.streak += 1;
        else d.streak = 1;
        d.last = today;
      }
      d.best = Math.max(d.best, d.streak);
      let shieldEarned = false;
      if (firstShieldDay) {
        day.shield = true;
        if (d.shields < MAX_SHIELDS) d.shieldDays += 1;
        if (d.shieldDays >= STUDY_DAYS_PER_SHIELD) {
          d.shieldDays = 0; d.shields += 1; shieldEarned = true;
        }
      }
      commit(d);
      return { counted: true, firstToday, shieldEarned, askShield, state: state() };
    }

    function useShield() {
      const d = load();
      if (d.shields <= 0 || !d.pending) return false;
      d.shields -= 1; d.streak = d.pending; d.pending = 0;
      if (d.pendingStudy === dayStr()) { d.streak += 1; d.last = dayStr(); } else d.last = dayStr(-1);
      d.pendingStudy = null; d.best = Math.max(d.best, d.streak);
      commit(d); return true;
    }
    function resetStreak() {
      const d = load(), studied = d.pendingStudy === dayStr();
      d.pending = 0; d.pendingStudy = null; d.streak = studied ? 1 : 0; d.last = studied ? dayStr() : null;
      commit(d); return true;
    }

    // 画面に出すための状態
    function state() {
      const d = load(), today = d.days[dayStr()] || { n: 0, apps: {} };
      const recent = [];
      for (let i = 13; i >= 0; i--) {
        const k = dayStr(-i), x = d.days[k];
        recent.push({ date: k, n: x ? x.n : 0, studied: !!(x && x.n > 0), apps: x ? Object.keys(x.apps) : [] });
      }
      return {
        streak: d.pending ? 0 : d.streak, best: d.best, pending: d.pending, shields: d.shields, maxShields: MAX_SHIELDS,
        shieldDays: d.shieldDays, studyDaysPerShield: STUDY_DAYS_PER_SHIELD,
        today: { n: today.n, studied: today.n > 0, apps: Object.assign({}, today.apps) },
        recent, apps: APPS,
      };
    }
    function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

    // today()：今日の日付 "YYYY-MM-DD"（端末の時計の日付）。today(-1) で昨日。
    // 9つのアプリは「今日」をすべてこれで決める（連続記録と、アプリごとの「今日解いた」がずれないように）。
    return { KEY, MAX_SHIELDS, STUDY_DAYS_PER_SHIELD, APPS, check, record, useShield, resetStreak, state, subscribe, today: dayStr, _dayStr: dayStr, _onStorage: emit };
  }

  root.createThinkTraceStudy = createStudy;
  if (typeof root.document !== "undefined") {
    let storage = null;
    const S = root.Store; // shared/store.js（先に読み込む）。保存の失敗をまとめて知らせるため、これを通す
    if (S && S.available) storage = { getItem: k => S.readText(k), setItem: (k, v) => { if (!S.writeText(k, v)) throw new Error("保存できませんでした"); } };
    else if (!S) { try { storage = root.localStorage; storage.getItem(KEY); } catch (e) { storage = null; } }
    root.Study = createStudy({ storage });
    // ほかのタブ（別のアプリ）で記録が変わったら、この画面にも反映する
    root.addEventListener("storage", e => { if (e.key === KEY) root.Study._onStorage(); });
  }
})(typeof window !== "undefined" ? window : globalThis);
