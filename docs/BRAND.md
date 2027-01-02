# StudyDesk の表記ルール

9つのアプリをまとめるシリーズ名は **StudyDesk** です。表示は `shared/series-nav.js` がまとめて出すので、各ページには書かない。

## 1. シリーズ名

- 書き方：**StudyDesk**（読みを示すときだけ「スタディデスク」）
- 使わない：Study Desk・studydesk・STUDYDESK、本文でのカタカナ表記
- 日本語の文の中では前後にスペースを入れない。「StudyDeskのアプリ」「StudyDeskを応援する」
- 公開アドレスはこれまでどおり `https://yatti3g-byte.github.io/ThinkTrace/`（学習記録を消さないため、変えない）。リポジトリ名の ThinkTrace はアプリ名でもある。

## 2. アプリ名

ThinkTrace　ThreeStep　GrammarScout　ClueBridge　GroupBundle　WordSphere　LetterTrail　SquareKnot　WordNexus

大文字で始まる2語を、スペースなしでつなぐ。カタカナにしない。新しいアプリも同じ形にする。

## 3. アプリのグループと一言説明（どこでも同じ文）

アプリは「教科：学ぶこと」のグループに分ける。グループの中は、基本から・短い時間でできるものから。

| グループ | アプリ | 一言説明 |
|---|---|---|
| 英語：読む・文法 | ThinkTrace | どこに注目すれば解けるかを練習する問題 |
| 英語：読む・文法 | ThreeStep | 1回3文ずつ、英文を読む練習 |
| 英語：読む・文法 | GrammarScout | 英文の中のまちがいを1つ見つけて、正しく直すパズル |
| 英語：単語の意味とつながり | ClueBridge | 2つのヒントの両方とつながる英単語を選ぶパズル |
| 英語：単語の意味とつながり | GroupBundle | 16個の英単語を4つのなかまに分けるパズル |
| 英語：つづりのパズル | WordSphere | A〜Zの26文字で英単語をつづるクイズ |
| 英語：つづりのパズル | LetterTrail | 1文字ずつ変えて、英単語をつないでいくパズル |
| 英語：つづりのパズル | SquareKnot | 12文字をしりとりで使い切る英単語パズル |
| 英語：つづりのパズル | WordNexus | 9枚の文字でいちばん長い英単語を作るパズル |
| 漢字：字の使い分け | KanjiMend | 文の中の漢字のまちがいを1つ見つけて、正しい字に直すパズル |

一覧はいつもこの順番（`shared/series-nav.js` の `APPS` の順）。フッターでは、グループの見出しの下にアプリをならべる。表示しているアプリ自身はリンクを付けず「いまここ」と書く。

- 新しいアプリは、学ぶことが同じグループの中に入れる。合うグループがなければ、グループを足す。
- 漢検のアプリは「漢字：〜」のグループにし、英語のグループのあとにならべる（持ち主が決めた。2026-12-31。Brief #129）。漢字のアプリの名前は Kanji で始める（Brief #133）。
- 英語と漢字のアプリを教科ごとにならべた**入り口ページ**を `/ThinkTrace/home/` に置く（持ち主が決めた。2027-01-02。Brief #139）。一覧は `SeriesNav.apps` から作り、フッターの見出し「StudyDeskのアプリ」はこのページへのリンクにする。`/ThinkTrace/`（ThinkTrace）は変えない。

## 4. ロゴ

机の上のカード。机は紺（`#101a2c`）、カードは濃い青（`#315fce`）。この2色だけを使う。

- StudyDesk のロゴ：机の上に4枚のカード（4枚とも濃い青）。
- 各アプリのロゴ：机の上に大きなカード1枚。カードにアプリの仕組みを表す形を白で描く（字は使わない）。形は `shared/series-nav.js` の `MARKS`、どのアプリがどの形かは `APPS` の `mark` に書く。

  | アプリ | 形（`mark`） |
  |---|---|
  | ThinkTrace | 的（`target`）＝注目する所 |
  | ThreeStep | 3本の線（`lines`）＝3文 |
  | GrammarScout | 虫めがね（`magnifier`）＝まちがいを見つける |
  | ClueBridge | 2つの点をつなぐ橋（`bridge`） |
  | GroupBundle | 2×2 の4つのマス（`four`）＝4つのなかま |
  | WordSphere | 8つの点の輪（`ring`）＝A〜Z の輪 |
  | LetterTrail | 階段と点（`steps`）＝1文字ずつ進む |
  | SquareKnot | 四角と対角線（`knot`）＝4辺をしりとりでつなぐ |
  | WordNexus | 3×3 の9つのマス（`nine`）＝9枚の文字 |
  | KanjiMend | 字のわくと、直したしるし（`mend`）＝まちがいを直す |

- 新しいアプリには、ほかと重ならない形を足す（`MARKS` に足し、`APPS` に `mark` を書く）。小さく（ファビコンの 16〜32px）しても形が分かるよう、線は太く・数は少なくする。
- ファビコン・ホーム画面のアイコン（`icons/<アプリのid>-192.png`・`-512.png`・`-apple-180.png`）・SNS 用の画像は、`node tools/make-ogp.mjs` でロゴから作る（手で描かない）。ページのファビコンは `icons/<アプリのid>-192.png` を指す。
- ロゴを傾けない・色を変えない・影や縁取りを付けない。グループごとに色を分けない。
- 絵文字をロゴの代わりにしない。

## 5. ヘッダー（各アプリの画面のいちばん上）

- 左にアプリのロゴとアプリ名。その下に小さく「StudyDesk」。アプリ名が主役。
- 右に🔥連続記録・🛡️シールドのボタンと、そのアプリの道具（級・効果音など）、9つのアプリ共通の「使い方」ボタン。
- **ヘッダーにはほかのアプリへのリンクを置かない。**
- スマホ幅では、1行目にアプリ名と連続記録、2行目にそのアプリの道具。

## 6. フッター（全アプリ同じ形）

短く・読みやすくするため、**左そろえ**にし、ヘッダーと同じ情報はくり返さない（今のアプリ名はヘッダーにあるので、フッターには書かない）。

1. StudyDeskのアプリ（上の3の表のとおり、グループの見出しの下にならべる）。見出しの「StudyDeskのアプリ」は入り口ページ（`home/`）へのリンク。パソコン幅は2列で一言説明つき、スマホ幅（600px 以下）は2列でアプリ名だけ（一言説明と「いまここ」は出さず、今のアプリは色で示す）
2. 線で区切って、その下に小さく：
   - ☕ StudyDeskを応援する（https://buymeacoffee.com/formnote）
   - 同じ作者のアプリ・サイト：見出しの下に、LinkChain・GeoDrill・DugoutTools を1つずつ行を分けてならべる（1行につなげると、変な所で改行されて読みにくいため）。パソコン幅では、名前のあとに一言説明（LinkChain（中学の社会・理科・国語・英語をつながりで覚える一問一答）・GeoDrill（地図で覚える中学の世界地理）・DugoutTools（野球のアプリ集））を付ける。一言説明は台帳（yatti3g-byte.github.io の `apps.json`）と同じにする。StudyDeskのアプリではないので、アプリの一覧には入れない。同じタブで開く（DugoutTools は https://yatti3g-byte.github.io/DugoutTools/ の専用ページ）
   - 更新日
3. 「英検®は公益財団法人 日本英語検定協会の登録商標です。このアプリは日本英語検定協会とは関係ありません。」（英文があるアプリは「英文はすべて学習用に作成したものです。」も）。漢字のアプリは「漢検®は公益財団法人 日本漢字能力検定協会の登録商標です。このアプリは協会とは関係ありません。」にし、英検の文は書かない（Brief #139）。入り口ページには両方の協会の文を書く。

1・2は `shared/series-nav.js` が出す。3はページの `<footer id="seriesFoot">` に書く（JavaScript が動かなくても出るように）。

**ほかのアプリへのリンクは、このフッター（一覧と、同じ作者のアプリ・サイトの行）だけ。** ページの中（カード・説明・よくある質問）にはリンクを書かず、アプリ名を書くだけにする。GitHub Actions がこれを確かめる。 例外は、ThreeStep から ThinkTrace の考え方の練習への案内と、ThinkTrace の学習ホームの「今日のおすすめ」の2つだけ（どちらも JavaScript で作る。`CLAUDE.md`）。

## 7. 検索エンジン・SNS・ホーム画面向けの情報

StudyDesk がシリーズ名、各アプリ名がアプリの名前。ページの `<head>` とホーム画面の情報はこの形にそろえる（`tools/check-brand.mjs` が確かめる）。

| 場所 | 書き方 | 例（ThreeStep） |
|---|---|---|
| `<title>`・`og:title` | 「（検索で探される説明）｜アプリ名（StudyDesk）」。同じ文にする | 英検5級・4級・3級の長文が苦手な人向け｜短い英文を読む練習｜ThreeStep（StudyDesk） |
| `description`・`og:description` | 説明のあと、最後に「StudyDeskのアプリです。」 | …全100問。StudyDeskのアプリです。 |
| `og:site_name` | StudyDesk | StudyDesk |
| `og:image` | `icons/ogp-<アプリのid>.png`（1200×630）を StudyDesk の公開アドレスから指す。`og:image:width`・`og:image:height`・`og:image:alt`（「アプリ名（StudyDesk）：一言説明」）も書き、`twitter:card` は `summary_large_image` | https://yatti3g-byte.github.io/ThinkTrace/icons/ogp-threestep.png |
| 構造化データ（JSON-LD） | `WebApplication` の `name` はアプリ名、`isPartOf` は `WebSite`「StudyDesk」（`url` は StudyDesk のトップ）。トップページ（ThinkTrace）には `WebSite`「StudyDesk」も書く | `"name": "ThreeStep"`, `"isPartOf": {"@type": "WebSite", "name": "StudyDesk", …}` |
| `manifest.webmanifest` | `short_name` はアプリ名、`name` は「アプリ名（StudyDesk）」 | ThreeStep／ThreeStep（StudyDesk） |
| `apple-mobile-web-app-title` | アプリ名 | ThreeStep |

- 「ThinkTrace シリーズ」とは書かない。ThinkTrace はアプリ名としてだけ使う（公開アドレスの `/ThinkTrace/` とリポジトリ名はそのまま）。
- README の見出しも、いちばん上は「StudyDesk」、その下に各アプリ。
- SNS 用の画像は `node tools/make-ogp.mjs` で作る（手で描かない）。左にアプリのロゴ（4のとおり）、右に「StudyDesk」・アプリ名・一言説明（3の文）・「英検®5級・4級・3級」（漢字のアプリは「漢検®4級・3級・準2級」）「無料・登録不要」。アプリ名・一言説明・ロゴを変えたら作り直す。
