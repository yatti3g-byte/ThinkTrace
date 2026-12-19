// StudyDesk 共通：結果画面に出すキャラクター（子犬）
// - 画像は shared/mascot/ の3つ（WebP のイラスト。同じ大きさ 251×300、足の位置もそろえている）。
//   happy（両手を上げて大よろこび）・sit（おすわりでにっこり）・cheer（片手を上げて「またやろう！」の応援）。
// - 画像はこのファイルと同じ版の番号（?v=）で読み込む。画像を変えたら、版の番号を上げる。
// - かざりなので、読み上げには出さない（alt=""）。名前は出さない。
(function (root) {
  "use strict";
  const script = document.currentScript;
  const src = script && script.src ? new URL(script.src) : new URL("shared/mascot.js", location.href);
  const version = src.searchParams.get("v") || "";
  const POSES = {
    happy: { w: 251, h: 300 },
    sit: { w: 251, h: 300 },
    cheer: { w: 251, h: 300 },
  };
  const url = pose => {
    const u = new URL(`mascot/${pose}.webp`, src);
    u.search = version ? `v=${version}` : "";
    return u.href;
  };
  // 割合（0〜1）からポーズを決める。8割以上は笑顔、5割以上はおすわり、それより下は応援（落ちこんだ顔にはしない）。
  const byRate = rate => (rate >= 0.8 ? "happy" : rate >= 0.5 ? "sit" : "cheer");
  // el の中身をキャラクターの画像にする。pose が正しくなければ何も出さない。
  function show(el, pose) {
    if (!el) return;
    const p = POSES[pose];
    el.textContent = "";
    el.hidden = !p;
    if (!p) return;
    const img = document.createElement("img");
    img.className = `sd-mascot sd-mascot-${pose}`;
    img.src = url(pose);
    img.width = p.w; img.height = p.h;
    img.alt = "";
    img.decoding = "async";
    img.dataset.pose = pose;
    el.appendChild(img);
  }
  root.StudyDeskMascot = { POSES: Object.keys(POSES), byRate, show, url };
})(window);
