// 漢字のアプリ共通の決まり（Brief #133 の PR 5）。ゲームと検査（tools/test-kanji.mjs）で同じものを使う。
// shared/kanji.js（KanjiData）・shared/jukugo.js（JukugoData）のあとに読み込む。まだどのページも読み込んでいない。
//
//   KanjiRules.GRADES                 漢字のアプリで選べる級 ["4", "3", "p2"]（準2級は "p2"）
//   KanjiRules.gradeName("p2")        画面に出す級の名前「準2級」
//   KanjiRules.word("影響")           熟語データの1語（{ w, readings, grade, imi, … }）。ないときは null
//   KanjiRules.judge(答え, 正解)       答えを判定する。{ ok, known, message }
//                                      正解は熟語か、熟語の配列（別解）。データにない語は「まちがい」と言わない
//   KanjiRules.sameSound("行", "4", "ギョウ")
//                                      同じ音読みをもつ字。読みを入れると、その読みで同じ字だけ。
//                                      一致した読みの級が、両方の字とも選んだ級以下のものだけ返す。誤字・誤答を作るときに使う
//   KanjiRules.similarShape("末")      形の似た字（SHAPE_GROUPS から）
//   KanjiRules.tiles({ answer, count, grade, rnd })
//                                      タイル盤のタイル：答えの字に、同じ読み・形の似た字などをまぜる
//
// 決まり：
// - 正解の判定は、いつもこの judge で行う（ページで自分の判定を作らない）。
// - 答えの語が熟語データにないときは「このアプリの熟語リストにない語です」と出す（LetterTrail と同じ。
//   データにない語でも、正しい日本語のことがあるため）。
// - 誤字・誤答の字は、sameSound・similarShape から選ぶ（アプリごとに組を作らない）。
(function (root) {
  "use strict";
  const GRADES = ["4", "3", "p2"];
  const NAMES = { "5": "5級", "4": "4級", "3": "3級", p2: "準2級", "2": "2級" };
  const NOT_IN_LIST = "このアプリの熟語リストにない語です";

  // 形の似た字の組（1組に2字以上）。誤字は小学校の字とのまちがいも多いので、小学校の字だけの組も入れる。
  // 常用漢字（shared/kanji.js）の字だけを使い、同じ組を2回書かない（tools/test-kanji.mjs が確かめる）
  const SHAPE_GROUPS = [
    "未末", "土士", "人入", "待持侍", "析折", "徴微", "績積", "債積", "壊懐", "壌嬢譲", "陳陣",
    "侵浸", "候侯", "偶隅遇", "径経軽", "険検験剣", "慎鎮", "捕補", "栽裁載", "祈析", "微徹",
    "幣弊", "墳噴憤", "暮墓募慕", "倹険", "緑縁", "治冶", "綱網", "撤徹", "復複腹", "授援",
    "贈憎増", "陥陪", "識織職", "鋳鋼", "錠綻", "殖植", "獲穫護", "慨概", "悔侮", "拠処",
    "迭送", "逐遂", "斥斤", "汗干", "刈刑", "忙忘", "帳張", "博簿薄", "般搬盤",
    "派脈", "脂指", "肢枝", "怠怒", "悠修", "措借", "惜措", "糾叫", "拍泊迫", "跳挑眺",
    "披被彼", "坪評", "揚場陽", "揺謡", "滴摘適", "殴欧", "紛粉", "偏遍編", "敢散", "喚換",
    "峰縫蜂", "砕粋酔", "妨防訪", "拐拒", "猛猶", "猫描", "漆膝", "逮建", "胆担",
    "宰幸", "錯措借", "摂扱", "掃帰", "謄騰", "巡災", "拷考",
  ].map(s => [...new Set([...s])]).filter(g => g.length >= 2);

  // kanji.js・jukugo.js の const は window のプロパティにならないので、名前で直接さがす
  const K = () => (typeof KanjiData !== "undefined" ? KanjiData : root.KanjiData);
  const J = () => (typeof JukugoData !== "undefined" ? JukugoData : root.JukugoData);
  let byWord = null;
  function word(w) {
    if (!byWord) byWord = new Map(J().list.map(x => [x.w, x]));
    return byWord.get(String(w)) || null;
  }
  // 答えをそろえる：前後の空白と、全角・半角のちがいをなくす
  const norm = s => String(s == null ? "" : s).normalize("NFKC").replace(/\s+/g, "");

  // 答えの判定。accept は正解の語か、その配列（熟語データにある別解は、呼ぶ側で入れておく）
  function judge(answer, accept) {
    const a = norm(answer);
    const list = (Array.isArray(accept) ? accept : [accept]).map(norm).filter(Boolean);
    if (!a) return { ok: false, known: false, message: "答えを入れてください" };
    if (list.includes(a)) return { ok: true, known: !!word(a), message: "" };
    if (!word(a)) return { ok: false, known: false, message: NOT_IN_LIST };
    return { ok: false, known: true, message: "" };
  }

  const inGrade = (k, grade) => !!K().get(k) && K().rank(K().get(k).grade) <= K().rank(grade);
  // 同じ音読み（特別な読みはのぞく）をもつ字。reading を入れると、その読みで同じ字だけ。
  // 一致した読みの級（KanjiData の読みの級：字の級と学校段階の上のほう）が、両方の字とも grade 以下のものだけ。
  // 例：押のオウは高校の読み（準2級）なので、4級では同じ読みの字を返さない
  const yomiIn = (y, grade) => y.on && !y.special && K().rank(y.grade) <= K().rank(grade);
  function sameSound(k, grade = "p2", reading = null) {
    const x = K().get(k);
    if (!x) return [];
    const ons = new Set(x.yomi.filter(y => yomiIn(y, grade) && (reading == null || y.r === reading)).map(y => y.r));
    if (!ons.size) return [];
    return K().list.filter(o => o.k !== k && o.yomi.some(y => yomiIn(y, grade) && ons.has(y.r))).map(o => o.k);
  }
  function similarShape(k, grade = "p2") {
    const out = new Set();
    for (const g of SHAPE_GROUPS) if (g.includes(k)) for (const o of g) if (o !== k && inGrade(o, grade)) out.add(o);
    return [...out];
  }

  // タイル盤のタイル：答えの字をすべて入れ、残りを、同じ読み・形の似た字 → その級の字 の順にうめて、まぜる
  function tiles({ answer, count = 8, grade = "p2", rnd }) {
    const need = [...norm(answer)];
    const shuffle = arr => (root.Rand ? root.Rand.shuffle(arr, rnd) : arr);
    const picked = [...new Set(need)];
    const add = list => { for (const k of shuffle(list)) { if (picked.length >= count) return; if (!picked.includes(k)) picked.push(k); } };
    for (const k of need) add(shuffle([...similarShape(k, grade), ...sameSound(k, grade)]).slice(0, 40));
    add(K().list.filter(o => o.grade === grade).map(o => o.k));
    return shuffle(picked);
  }

  root.KanjiRules = {
    GRADES, SHAPE_GROUPS, NOT_IN_LIST,
    gradeName: g => NAMES[g] || "",
    word, judge, sameSound, similarShape, tiles, norm,
  };
})(typeof window !== "undefined" ? window : globalThis);
