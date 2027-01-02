// StudyDesk のサービスワーカー：インターネットにつながっていないときも、StudyDesk のアプリと入り口ページを開けるようにする
//
// 決まり（古いファイルが残って更新が届かない、ということを起こさないため）：
// - ページ（HTML）と、版の番号がないファイル（questions.js・themes.js・アイコンなど）は「ネットワークが先」。
//   つながっていれば、いつも最新を使う。つながらないときだけ、前に保存したものを使う。
// - shared/ のファイルは ?v=版の番号 つきなので「保存したものが先」。番号が変われば別のファイルになる。
// - VERSION は shared/ の版の番号と同じにする（tools/check-version.mjs が9つのページとの食い違いを止める）。
//   番号を上げるとこのファイルも変わるので、ブラウザが新しいサービスワーカーに入れかえ、古い保存は消す。
// - 学習の記録（localStorage）には、さわらない。
const VERSION = "2027010208";
const CACHE = `studydesk-${VERSION}`;
const SHARED = ["base.css", "store.js", "ui.js", "rand.js", "words.js", "study.js", "study-ui.js", "speech.js", "sfx.js", "word-cards.js", "series-nav.js", "ai-consult.js", "result-share.js", "mascot.js", "kanji.js", "jukugo.js", "kanji-rules.js", "kanji-cards.js", "mascot/happy.webp", "mascot/sit.webp", "mascot/cheer.webp"];
const PRECACHE = [
  "./", "reading/", "sphere/", "nexus/", "bundle/", "knot/", "bridge/", "trail/", "scout/", "reading/questions.js", "reading/thinktrace-links.js", "bundle/themes.js", "knot/puzzles.js", "bridge/questions.js", "bridge/game.js", "trail/puzzles.js", "trail/game.js", "scout/questions.js", "scout/game.js", "kanji/mend/", "kanji/mend/questions.js", "kanji/mend/game.js", "home/",
  "manifest.webmanifest", "reading/manifest.webmanifest", "sphere/manifest.webmanifest", "nexus/manifest.webmanifest", "bundle/manifest.webmanifest", "knot/manifest.webmanifest", "bridge/manifest.webmanifest", "trail/manifest.webmanifest", "scout/manifest.webmanifest", "kanji/mend/manifest.webmanifest",
  ...["thinktrace", "threestep", "wordsphere", "wordnexus", "groupbundle", "squareknot", "cluebridge", "lettertrail", "grammarscout", "kanjimend"].map(a => `icons/${a}-192.png`),
  ...SHARED.map(f => `shared/${f}?v=${VERSION}`),
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 1つ取れなくても、ほかは保存する（全部そろわないとサービスワーカーが入らない、ということにしない）
    await Promise.allSettled(PRECACHE.map(u => cache.add(new Request(u, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("studydesk-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL("./", location).pathname)) return;
  if (url.pathname.includes("/shared/") && url.searchParams.has("v")) e.respondWith(cacheFirst(req));
  else e.respondWith(networkFirst(req));
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    // つながらないとき：保存したものを使う（ページは ?… がちがっても同じページとして探す）
    const hit = (await cache.match(req)) || (req.mode === "navigate" && (await cache.match(req, { ignoreSearch: true })));
    if (hit) return hit;
    throw err;
  }
}
