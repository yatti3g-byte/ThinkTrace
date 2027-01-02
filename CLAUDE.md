# StudyDesk（リポジトリ名は ThinkTrace）

英検5級・4級・3級を目指す中学生向けの、無料の英語学習アプリ集 **StudyDesk** です。GitHub Pages で公開しています。名前・ロゴ・ヘッダーとフッターの形は `docs/BRAND.md` に従う。

| アプリ | 場所 | 公開 URL | 内容 |
|---|---|---|---|
| ThinkTrace | `index.html` | https://yatti3g-byte.github.io/ThinkTrace/ | 文法・単語・読解の問題で「どこに注目すれば解けるか」を練習 |
| ThreeStep | `reading/` | https://yatti3g-byte.github.io/ThinkTrace/reading/ | 1回3文のリーディング練習 |
| GrammarScout | `scout/` | https://yatti3g-byte.github.io/ThinkTrace/scout/ | 英文の中のまちがいを1つ見つけて、正しく直すパズル |
| ClueBridge | `bridge/` | https://yatti3g-byte.github.io/ThinkTrace/bridge/ | 2つのヒントの両方とつながる英単語を選ぶパズル |
| GroupBundle | `bundle/` | https://yatti3g-byte.github.io/ThinkTrace/bundle/ | 16個の英単語を4つのなかまに分けるパズル |
| WordSphere | `sphere/` | https://yatti3g-byte.github.io/ThinkTrace/sphere/ | A〜Z の円環スペリングクイズ |
| LetterTrail | `trail/` | https://yatti3g-byte.github.io/ThinkTrace/trail/ | 1文字ずつ変えて、英単語をつないでいくパズル |
| SquareKnot | `knot/` | https://yatti3g-byte.github.io/ThinkTrace/knot/ | 12文字をしりとりで使い切る英単語パズル |
| WordNexus | `nexus/` | https://yatti3g-byte.github.io/ThinkTrace/nexus/ | 9枚の文字で最長の単語を作るパズル |
| KanjiMend | `kanji/mend/` | https://yatti3g-byte.github.io/ThinkTrace/kanji/mend/ | 文の中の漢字のまちがいを1つ見つけて、正しい字に直すパズル（漢検4級・3級・準2級） |

入り口ページ `home/`（https://yatti3g-byte.github.io/ThinkTrace/home/）に、英語と漢字のアプリを教科ごとにならべる（Brief #139。一覧は `SeriesNav.apps` から作る。`/ThinkTrace/` は ThinkTrace のまま変えない）。

共通の部品は `shared/` にあります（共通の見た目 `base.css`、保存と読み込み `store.js`、短いお知らせとダイアログ `ui.js`、乱数とシャッフル `rand.js`、単語リスト `words.js`、連続記録・シールド `study.js` とその画面 `study-ui.js`、単語カード `word-cards.js`、ロゴ・アプリ名・フッターのアプリ一覧 `series-nav.js`、外部AI相談 `ai-consult.js`、SNS投稿用の結果コピー `result-share.js`、結果画面のキャラクター `mascot.js`（画像は `shared/mascot/`）、英語の読み上げ `speech.js`、効果音 `sfx.js`）。9つのアプリはどれも、ヘッダーにアプリのロゴと名前（`<div id="seriesBrand">`）と🔥連続記録・🛡️シールドのボタン、フッター（`<footer id="seriesFoot">`）にアプリの一覧を置く。ほかのアプリへのリンクはフッターの中だけに置き、ページの本文には足さない。フッターには、StudyDesk の9アプリの一覧のほかに、「同じ作者の学習アプリ・サイト」の案内の行（LinkChain・GeoDrill・DugoutTools。`docs/BRAND.md` の6）を置いてよい。ただし、次の2つだけは例外として認める：①ThreeStep の結果画面と英文カードから ThinkTrace の考え方の練習へ進むリンク、②ThinkTrace の学習ホームの「今日のおすすめ」から、すすめたアプリへ進むリンク（行き先は `SeriesNav.apps` から作る）。フッターのリンクも、この例外のリンクも JavaScript で生成し、HTML に他アプリへの href を直接書かない。GitHub Actions のリンクチェックは残す。詳しい仕組みは README.md を見てください。いまの進み具合と次の作業は `docs/ROADMAP.md` にあります。

## 作り方のルール

- **ビルドも外部ライブラリも使わない。** 各アプリは HTML・CSS・JavaScript だけで動かす。Tailwind・Tone.js・Google Fonts などの CDN は読み込まない。例外は、開発のときだけ使う道具 Playwright（テストの `tools/browser-check.mjs` と、SNS 用の画像を作る `tools/make-ogp.mjs`）。アプリのページからは読み込まず、`package.json` や `node_modules/` もリポジトリに入れない。
- **シリーズ名は StudyDesk、ThinkTrace はアプリ名。** 表記は `docs/BRAND.md` のとおり（「ThinkTrace シリーズ」とは書かない）。検索エンジン・SNS・ホーム画面向けの情報（`<title>`・`og:title`・`description`・`og:site_name`・`og:image`・構造化データの `isPartOf`・`manifest.webmanifest`）も `docs/BRAND.md` の 7 の形にする（`tools/check-brand.mjs` が止める）。SNS で共有したときの画像（`icons/ogp-<アプリのid>.png`、1200×630）とアイコン（`icons/<アプリのid>-192.png` など）は `node tools/make-ogp.mjs` で作る。アプリ名・一言説明・ロゴは `shared/series-nav.js` から読むので、変えたら画像も作り直す。
- **見た目は ThinkTrace にそろえる。** 色の CSS 変数（`--navy`・`--blue` など）は `shared/base.css` の `:root` にあり、9つのアプリが読み込む。名前と値は変えない（足すのはよい）。9つのアプリで同じ見た目（土台・キーボード操作の枠・カード・動きを減らす設定など）は `shared/base.css` に、そのアプリだけの形は各ページの `<style>` に書く（ページの `<style>` があとに読まれるので、同じものを書けばページが勝つ）。
- **利用者は中学生。** 画面の文言は中学生が読みやすい日本語で、何をすればよいか迷わないようにする。中学生が読める漢字は使ってよい（ひらがなにしすぎない）。むずかしい言葉・大人向けの言い回しは使わない。
- **短いお知らせは `UI.toast(文)`、ダイアログは `<dialog class="sd-dialog">` と `UI.open(id)`**（`shared/ui.js`）。ページで自分のトーストを作らない。ダイアログは右上の ✕（`data-close`）・戻る・Esc・外側で閉じる。入力や確認の画面（`data-form` を付けた所か、文字の入力欄が出ている間）は、外側では閉じない。戻るはいちばん上のダイアログだけを閉じ、ページで `history` を使って作らない。閉じたら開く前のボタンにもどる（自動で設定される）。
- **更新日**：ページか `shared/` を変えたら、そのページの `<footer id="seriesFoot" data-updated="YYYY-MM-DD">` を作業した日（日本時間）に直す（`shared/` を変えたら9ページとも）。画面の一番下に「更新日」として出る。公開中の画面が新しい版かを、スマホで確かめるため。直し忘れは `tools/check-updated.mjs` が PR で止める。
- **英文は学習用に作ったものにする。** 実在の人物と分かる語り手や、有名人の言葉に近い文は使わない。
- **テレビ番組や他社の名前・ロゴを使わない。** 「El Rosco」「Cifras y Letras」「本家準拠」などの表現も使わない。URL（フォルダ名）にも使わない。
- **「英検」はアプリ名に入れない。** ページには「英検®は公益財団法人 日本英語検定協会の登録商標です。」と書く。
- **SNS投稿用の結果コピー**（`shared/result-share.js`）：9アプリの結果画面は `StudyDeskResultShare.copy({ app, result })` を使う。アプリ名・結果文・アプリへの直接リンク・共通ハッシュタグの書式と、クリップボード／非対応環境の代替処理は共通部品にまとめ、ページごとにコピー処理を重複させない。
- **結果画面のキャラクター**（`shared/mascot.js`）：9アプリの結果画面と🔥連続記録の画面（今日学習したら `happy`、まだなら `cheer`）に、子犬のキャラクターを `StudyDeskMascot.show(要素, ポーズ)` で出す。ポーズは `happy`（よくできた）・`sit`（ふつう）・`cheer`（「またやろう」の応援）の3つで、割合から決めるときは `StudyDeskMascot.byRate(割合)`（8割以上・5割以上・それより下）を使う。キャラクターは結果の見出し・点数・ひとことの横に `<div class="sd-result-head">` でならべ、上に大きく置いて画面を縦に間延びさせない。画像はかざりなので `alt=""` にし、キャラクターの名前は画面に出さない。正解が少ないときも、落ちこんだ顔や寝ている絵にはしない。しつこくならないよう、毎問の答え合わせ・スタート画面・ヘッダー・トーストには出さない。SNS 用の画像（OGP）にも入れない（絵のタッチが合わないため）。画像は `shared/mascot/` に置き（3枚とも同じ大きさ・同じ足の位置の WebP）、変えたら版の番号を上げる（`?v=` つきで読み込む）。 別リポジトリの TapRhythm（https://yatti3g-byte.github.io/TapRhythm/）も、同じアドレスから `/ThinkTrace/shared/mascot.js` と `shared/mascot/` の画像を読み込んで、同じキャラクターを出している（コピーはしていない）。ファイルの場所・名前と `StudyDeskMascot` の形（`POSES`・`byRate`・`show`）を変えるときは、TapRhythm も合わせて直す。
- **使い方とよくある質問は9つのアプリでそろえる。** ヘッダーに「使い方」ボタン（`<button class="pill" id="helpBtn">使い方</button>`、「遊び方」とは書かない）を置き、「📖 〇〇の使い方」のダイアログ（`<dialog class="help sd-help sd-dialog" id="helpDlg">`）を開く。ダイアログは「やること」→（アプリごとの説明）→「今日の学習」の順。ページ下の「〇〇について」は、説明 →「こんな人におすすめ」→「よくある質問」の順にし、よくある質問には9つのアプリ共通の4問（無料・スマホ・記録の保存・公式かどうか）を同じ文で入れて、アプリごとの質問を足す（共通の4問は `tools/check-brand.mjs` の `COMMON_FAQ`）。説明やよくある質問は検索エンジンにも読まれるので、ページに直接書き（JavaScript で作らない）、直すときは今ある説明を削りすぎない。 よくある質問は1問ずつ `<details>` でたたみ、質問を `<summary>`、答えを `<p>` に入れる（最初は閉じる）。答えの文はページに直接書き、JavaScript で作らない。
- **事実と違う説明を書かない。** たとえば、ブラウザの読み上げ機能を「ネイティブ音声」と書かない。単語数などの数は実際のデータと合わせる。

## 学習記録を消さないためのルール（重要）

記録はブラウザの localStorage にあり、全アプリが同じアドレス（`yatti3g-byte.github.io`）なので共有されています。

- **保存と読み込みは `shared/store.js` の `Store` を通す。** ページで `localStorage` を直接さわらない（`Store.read`・`Store.write`・`Store.readText`・`Store.writeText`）。こわれた記録は `キー名_broken` に残り、保存できないブラウザではヘッダーの下にお知らせが出る。
- **保存のキー名は変えない。** `thinkTraceStudyV1`（シリーズ共通）、`threeStepV1`（ThreeStep）、`thinkTraceV4`（ThinkTrace）、`thinkTraceGrade`（ThinkTrace で選んだ級）、`wordSphereV1`（WordSphere の設定と自己ベスト）、`wordNexusV1`（WordNexus の設定と自己ベスト）、`groupBundleV1`（GroupBundle の級ごとのクリア数・選んだモードなど）、`squareKnotV1`（SquareKnot の級ごとのクリア数など）、`clueBridgeV1`（ClueBridge の正解数・自己ベスト・まちがえた問題など）、`letterTrailV1`（LetterTrail のクリアした問題・★・今日のパズルなど）、`grammarScoutV1`（GrammarScout の問題ごとの正解・まちがえた問題など）、`wordCardsV1`（単語カード。WordSphere・WordNexus・GroupBundle・SquareKnot・ClueBridge・LetterTrail で共通）、`thinkTraceSfxMuted`（効果音の消音）、`thinkTraceSharedGrade`（全アプリ共通の選んだ級）、`kanjiGradeV1`（漢字のアプリで共通の、選んだ漢検の級。英検の級とは別）、`kanjiCardsV1`（漢字カード。漢字のアプリで共通。単語カードとは別）、`kanjiMendV1`（KanjiMend の問題ごとの正解・まちがえた問題など）、`thinkTraceBeforeRestore`（バックアップを読み込む前の記録。もとにもどす用）。シリーズ名が StudyDesk に変わっても、`thinkTrace…` で始まるキー名はそのまま使う（`studyDesk…` に変えない）。昔の ThinkTrace のキー（`thinkTraceV3`・`thinkTraceV2`・`thinkTraceProgress`・`thinkEnglishProgress`）は引き継ぎのために読むだけ。AIパートナー設定 `thinkTraceAIPersonaV1` も保存キーとして管理する。新しいキーを足すときは `shared/store.js` の `KEYS` とこの一覧に書く（`tools/test-store.mjs` が食い違いを止める）。
- **ほかのタブが記録を変えたら読み直す。** 同じアプリを2つのタブで開くと、古い記録のまま保存してほかのタブの進み具合を消してしまう。記録を画面の中に持っているページは `Store.watch(キー名, 読み直す関数)` を使う（ほかのタブが書いたとき・タブにもどってきたときに呼ばれる）。自己ベストのように「高いほうを残す」ものは、保存の前に保存済みの値と合わせる。
- **バックアップ**（🔥のボタンの画面の「記録のバックアップ」）は、`Store.exportAll()`・`Store.importAll()`・`Store.undoImport()` を使う。`Store.KEYS`・`Store.LEGACY_KEYS` のキーを、保存されている文字のまま書き出す。新しいキーは `KEYS` に足せば、自動でバックアップに入る。読み込みはそっくり置きかえで、読み込む前の記録は `thinkTraceBeforeRestore` に残して「読み込む前の記録にもどす」でもどせる。読み込む前に、キーごとの中身の形を `Store.checkBackup()` で確かめる（`KEYS` にキーを足したら、`SHAPES` にも形を足す）。
- **保存データの形を変えるとき** は、読み込むときに古い形を新しい形に直す処理を入れ、テストを書く。
- **公開した問題の id は消さない・変えない。** 正解済み・★・カードなどの記録のキーになっている。`tools/check-questions.mjs` が欠番を止める。
- **アプリを別のアドレス（独自ドメインなど）に移さない。** 記録が引き継がれなくなる。

## 作業の流れ

- `main` には直接 push しない。ブランチを作って PR を出し、マージは持ち主（yatti3g-byte）がする。
- PR を出す前に、次の15個がすべて通ることを確かめる（GitHub Actions でも動く）。

  ```sh
  node tools/check-words.mjs      # 共通の単語リスト・GroupBundle のなかま・SquareKnot の盤面
  node tools/test-study.mjs       # 連続記録・シールド・今日の学習
  node tools/test-store.mjs       # 保存と読み込み・保存のキー名
  node tools/test-rand.mjs        # 乱数とシャッフル
  node tools/check-brand.mjs      # StudyDesk の名前の書き方（タイトル・説明・構造化データ・manifest・README）
  node tools/check-questions.mjs  # ThreeStep の問題データ
  node tools/check-bridge.mjs     # ClueBridge の問題データ
  node tools/check-trail.mjs      # LetterTrail の問題データ
  node tools/check-scout.mjs      # GrammarScout の問題データ
  node tools/check-kanji.mjs      # 漢字データ（漢字のアプリの土台）
  node tools/check-jukugo.mjs     # 熟語データ（漢字のアプリの土台）
  node tools/test-kanji.mjs       # 漢字のアプリ共通の部品（判定・同じ読みの字・形の似た字・タイル・漢字カード）
  node tools/check-kanjimend.mjs  # KanjiMend の問題データ
  node tools/check-version.mjs    # shared/ を変えたら版の番号が上がっているか（origin/main とくらべる）
  node tools/check-updated.mjs    # 画面を変えたら更新日を直しているか（origin/main とくらべる）
  ```

  GitHub Actions は、この15個に加えて、9つのページの部品も確かめる：`shared/` のファイルを版の番号つきで読み込んでいるか（番号が9ページでそろっているか）、`<div id="seriesBrand">`・`<footer id="seriesFoot">`・商標の文・ファビコンがあるか、ページの中にほかのアプリへのリンク（フッターの一覧と重なるもの）を書いていないか。

- 画面や `shared/` を変えたら、`node tools/browser-check.mjs` も通す（GitHub Actions でも動く）。9つのアプリをスマホ幅（390px）とパソコン幅（1280px）で開き、エラー・外への通信・ヘッダーとフッター・はみ出し・基本の操作（1問答える・ゲームを始める）・記録を保存できないときのお知らせを確かめる。はじめての1回だけ `npm install --no-save playwright@1.63.0` と `npx playwright install chromium` が要る（入っている Chrome を使うときは `CHROME=/path/to/chrome`）。
- 新しい画面や操作を足したら、`tools/browser-check.mjs` の確かめる内容も足す。
- 自動チェックに加えて、ブラウザで実際に動かして確かめる。スマホ幅（390px）で、横にはみ出さないかも見る。
  - パソコンで確かめるときは、リポジトリのルートで `python3 -m http.server 8000` を動かし、http://localhost:8000/ を開く。
  - スマホで確かめるときは、同じ Wi-Fi から `http://<パソコンの IP アドレス>:8000/` を開く。音声の読み上げは、実機（iPhone の Safari、Android の Chrome）で確かめる。
- PR の説明には、目的・変更内容・確認したことを日本語で書く（`.github/pull_request_template.md` の形）。
- `AGENTS.md` は、Claude 以外の AI のためのルールの入口。Codex など `AGENTS.md` に対応したコーディングエージェントは自動で読む。ふつうの ChatGPT などに作業を頼むときは、はじめに「`AGENTS.md` を読んでから作業して」と指示する。ここ（`CLAUDE.md`）のルールは、AI の種類にかかわらず当てはまる。
- ルールを変えたら、`AGENTS.md`（「とくに大事なこと」・チェック）と `.github/pull_request_template.md`（確認項目）も合わせて直す。

## AI どうしの分担

- **原本は GitHub に置く。** 大きめの作業は Brief の Issue（`.github/ISSUE_TEMPLATE/brief.yml`）を先に作り、PR の説明に `Closes #番号` と書く。どの AI も、要約ではなく Brief・`CLAUDE.md`・差分をじかに読む。小さな直しは、PR の説明の「目的」を原本とする。
- **PR はまず下書き（Draft）で出す。** GitHub Actions の検査がすべて成功してから「Ready for review」にする（検査に落ちて直すたびに、レビューの回数を使わないため）。検査に落ちたら、下書きのまま直す。自分で切りかえられない AI は、検査が成功したことを持ち主に伝えて、切りかえてもらう。
- **レビューは自動で最大2回**（`.github/workflows/ai-review.yml`）。直すのは、持ち主が PR に `@claude 直して` と書いたときだけ（`.github/workflows/ai-fix.yml`）。AI どうしで自動の往復をさせない。下書きの PR は数えない。上限のあとにもう一度見せるときは `@claude レビューして` と書く。
- **1つのアプリで同時に作る AI は1つ。** muse・Grok などの指摘は参考で、直すかどうかは持ち主が決める。Claude・ChatGPT・muse・Grok はマージしない。
- **秘密のことは Issue・PR に書かない。** このリポジトリは公開されている。

## データを変えるとき

- **共通の単語**：WordSphere・WordNexus・GroupBundle・SquareKnot・ClueBridge・LetterTrail で使う単語は `shared/words.js` に1語1行で書く。2つ以上の級に出てくる語は、いちばんやさしい級にする。CEFR-J は参考にするが、A1だから一律に4級とはしない。A2 は4級か3級、B1 は3級を基本にする。曜日・月・数・体の部分・文ぼう具のような基本語は5級に置き、同じGroupBundleのなかまの語は原則として同じ級にそろえる。服・乗り物・食器のなかまは4級にそろえる。5級に置くA1語は `tools/check-words.mjs` の許可リストで管理する。WordNexusで使う単語も例外にせず、共通辞書に追加する。派生語は、もとの単語と家族ごとに足し、派生語には `from` にもとの単語のつづりを書く。単語カードに出す接尾辞・接頭辞の法則の意味は `shared/word-cards.js` の表で `word` と `from` から決める（`shared/words.js` には書き足さない）。比較級・過去形などの規則的な変化形は1語として足さない。
- **LinkChain（別リポジトリ・同じアドレス）も `shared/words.js` を読んでいる。** `WORDS`（`{ word, grade, pos, ja, proper? }`）の場所・名前・項目を変えない。単語を足すのはよい。単語を消す・つづりを変えると、LinkChain の問題（`en:ja2en:<単語>` など）がなくなるので、先に LinkChain の `chains.js` からその単語を外して、マージしてから変える。GitHub Actions が、すべての PR で LinkChain の検査も動かす（手元では、LinkChain のフォルダで `node tools/check.mjs ../ThinkTrace ../GeoDrill`）。LinkChain は `/ThinkTrace/sphere/`（WordSphere）にもリンクしているので、この場所も変えない。
- **GroupBundle のなかま**：`bundle/themes.js` に書く。単語は共通の単語リストから選ぶ（ここには書き足さない）。意味のなかまは、当てはまる単語を `core`（出してよい）と `maybe`（そう思う子もいる）にもれなく書く（書きもらすと答えが2つになる）。`tools/check-words.mjs` が、単語がリストにあるか・どの級でもパズルが作れて答えが1つに決まるかを確かめる。 同じ意味・反対の意味など、関係のある語のなかまは `pairs` に2語ずつの組、`maybe` にまぎらわしい関連語を書き、出題時は完全なペアを2組（4語）選ぶ。
- **SquareKnot の盤面**：`knot/puzzles.js` が共通の単語リストから作る（盤面のデータは書かない）。その級で使える単語から、しりとりでつながり12種類の文字をちょうど使う2〜4語（なるべく3語）を解答例として選び、解答例の中でとなり合う文字が同じ辺にならないように4辺×3文字にならべる。答えとして受けつけるのは、共通の単語リストにある2文字以上の語で、盤面で作れるもの。5級の盤面は5級の単語だけ、4級・3級はやさしい級の単語もまぜ、解答例には選んだ級の単語を1つ以上入れる。`tools/check-words.mjs` が、どの級でも盤面が作れ、解答例で12文字を使い切れるかを確かめる。
- **ClueBridge の問題**：`bridge/questions.js` に1行1問で書く。連語は「左＋正解」「正解＋右」の順で、どちらも自然な英語にする。誤答には片方のヒントにだけ合う語をまぜ、両方に合う語は入れない（正解が2つになる）。同じ級・同じモードで正解の語を重ねない。各級・各モード40問ずつ、合計240問（Brief #124）。公開した問題の id は変えない・消さない。`tools/check-bridge.mjs` が単語・級・id・重なり・問題数を確かめる（英語が自然か、正解が1つに決まるかは人の目で確かめる）。問題を増やすときは、`tools/check-bridge.mjs` の `PER_POOL_BY`（級ごとの数）・`TOTAL` と、ページ・README の「全◯問」「◯問」も合わせる。
- **LetterTrail の問題**：`trail/puzzles.js` に `[id, 級, スタート, ゴール]` を1行1問で書く。5級・4級・3級を20問ずつ、合計60問。さらに、同じ決まりに合うスタートとゴールの組を、`trailGenerated`（`trail/puzzles.js`）が単語リストから自動で作る（id は `t級-スタート-ゴール`、スタートはアルファベット順で先の語。手で書いた60問と同じ組は作らない。今日のパズルは手で書いた60問から出す。Brief #122）。途中で使えるのは、共通の単語リストにある同じ文字数の語（全級。固有名詞は除く）。**最短の手数は問題データに書かず**、いつも `trailRules`（`trail/puzzles.js`）で単語リストから計算する（ゲームと検査で同じものを使う）。最短は5級（3文字）が2〜4手、4級（4文字）が3〜4手、3級（4文字）が4〜6手。スタートかゴールの少なくとも一方はその級の語にし、最短の道のうち1本以上は、その級以下の語だけで進めるようにする。`tools/check-trail.mjs` が確かめる（`--report` で1問ずつの道すじを出す）。リストにない語は「まちがい」と言わず「このアプリの単語リストにない語です」と出す。公開した id は変えない・消さない。**共通の単語リストに3文字・4文字の語を足す・消すと、最短の手数が変わることがある。** `check-trail` が止まったら、検査の基準や単語リストではなく、その問題のスタートかゴールの組を直す（id はそのまま）。
- **GrammarScout の問題**：`scout/questions.js` に `[id, 級, 文法, 英文（まちがいを [ ] でかこむ）, 正しい文の意味, 直し方, ヒント, 解説, ほかの正しい文]` を1行1問で書く。5級・4級・3級を40問ずつ、合計120問。どの級も、文法ごとに4問以上にする（級ごとの数と、文法ごとのいちばん少ない数は `tools/check-scout.mjs` の `PER_GRADE_BY`・`MIN_PER_TAG_BY`）。問題を足すときは、ThinkTrace の穴うめ問題と同じ所をまちがいにする（Brief #118）。まちがいは1文に1か所。日本語の意味は最初から画面に出すので、意味といっしょに読めば直し方が1つに決まるようにする。別の直し方でも正しい文になるときは、`直し方` か `ほかの正しい文` にすべて書く（書きもらすと、正しい答えがまちがいになる）。判定は、直したあとの**文全体**でする（`scoutRules`。ゲームと検査で同じものを使う）。大文字・小文字、文の終わりの記号、空白、全角・半角は区別せず、短縮形はもとの形にそろえる（`'s` はそろえないので、必要なら直し方に書く）。ヒントに答えの語を書かない。文法の名前は `SCOUT_TAGS` にあるものだけを使う。`tools/check-scout.mjs` が形・判定・ヒント・解説を確かめる（`--report` で1問ずつ出す）。英語が自然か・ほかの直し方がないかは、人の目で確かめる。公開した id は変えない・消さない。正解に数えるのは1回目で直せたときだけで、あとから直せた問題は「まちがえた問題」に残す。級の難しさを、正解の数で変えない。単語カードは使わない。
- **漢字データ**：`shared/kanji.js` に、常用漢字2,136字を `[字, 級, 読み]` の1字1行で書く（Brief #133。漢検4級・3級・準2級の漢字のアプリの土台で、まだどのページも読み込んでいない）。級は漢検の級で `"4"`・`"3"`・`"p2"`（準2級）・`"2"`、小学校の1,026字は `"5"`。漢検協会の「級別漢字表」（2020年2月発表）の、字が何級かという事実だけを使い、表は写さない。読みは「音訓の小・中・高等学校段階別割り振り表」（文部科学省、平成29年3月）の音訓と学校段階（小・中・高）をそのまま書く。読みの級は書かず、いつも `KanjiData.readingGrade`（字の級と、学校段階の級＝小→5・中→4・高→準2の、上のほう）で求める（漢検では中学校の読みは4級から、高校の読みは準2級から出る）。部首・画数・訓の送り仮名の位置は、それを使うアプリを作るときに資料を決めて足す。`tools/check-kanji.mjs` が、級ごとの字の数・全部で4,388音訓・形を確かめる。
- **熟語データ**：`shared/jukugo.js` に `[熟語, 読み, 構成, 意味, 中学生が知っている語か(1/0)]` を1語1行で書く（Brief #133。4級・3級・準2級の字の熟語）。熟語の級は書かず、`JukugoData` が使っている字と読みの級のいちばん上から求める。読みはひらがなで、2つ以上なら `|` で区切る。読みは漢字データの音訓で1字ずつに分けられるようにする（連濁・半濁音・促音・連用形・送り仮名が続くときの語幹は認める）。分けられない特別な読み（付表の熟字訓など：芝生・吹雪・一人）は先頭に `!` を付ける。構成は漢字2字の語だけに、似・反・修・目・否 か空で書く。意味はこのアプリのために書いた中学生向けの短い文にし（辞書の文は写さない）、熟語そのものを書かない。小学校の字と読みだけの熟語は入れない。その級の字は、どれも2語以上の熟語に出てくるようにする（熟語を作りにくい字は `tools/check-jukugo.mjs` の `FEW`）。JMdict などの辞書はリポジトリに入れず、手元で `--jmdict=<パス>` を付けて照らし合わせるだけにする。言葉として正しいか・中学生に合うかは、持ち主が目で確かめる。
- **漢字のアプリ共通の部品**（Brief #133。KanjiMend が読み込む）：読み込む順は `kanji.js` → `jukugo.js` → `kanji-rules.js` → `kanji-cards.js`（`store.js`・`rand.js`・`study.js` のあと）。
  - 漢検の級は `Store.kanjiGrade()`・`Store.setKanjiGrade(g)`（保存先は `kanjiGradeV1`。`"4"`・`"3"`・`"p2"`）。英検の級（`thinkTraceSharedGrade`）とは別にし、漢字のアプリでは英検の級を読まない・書かない。級のボタンを押したときだけ書く。
  - 答えの判定は `KanjiRules.judge(答え, 正解)` だけを使う（ゲームと検査で同じもの）。熟語データにある別解は、正解の配列に入れる。データにない語は「まちがい」と言わず「このアプリの熟語リストにない語です」と出す。
  - 誤字・誤答・タイルにまぜる字は、`KanjiRules.sameSound(字, 級, 読み)`（同じ音読みの字。漢字データから作る。読みを入れるとその読みで同じ字だけ。一致した読みの級が、両方の字とも選んだ級以下のものだけを返す）と `KanjiRules.similarShape`（形の似た字の組 `SHAPE_GROUPS`）から選び、アプリごとに組を作らない。タイル盤のタイルは `KanjiRules.tiles`。
  - 漢字カードは `KanjiCards.record({ item, result, app })`（保存先は `kanjiCardsV1`。`item` は熟語データの熟語か漢字データの1字）。★と要復習の考え方は単語カードと同じで、記録も画面も単語カードとは別。カードを見る画面は `KanjiCards.mount({ button })`（ヘッダーの 📖 ボタン）。漢字のアプリの商標の文は「漢検®は公益財団法人 日本漢字能力検定協会の登録商標です。このアプリは協会とは関係ありません。」にし、英検の文は書かない。よくある質問の「公式かどうか」も漢検の文にする（`tools/check-brand.mjs` の `KANJI_FAQ`）。
  - `tools/test-kanji.mjs` が確かめる。
- **KanjiMend の問題**：`kanji/mend/questions.js` に `[id, 級, 文（誤字を [誤|正] と書く）, 熟語, ヒント, 解説]` を1行1問で書く（Brief #139）。4級・3級・準2級を40問ずつ、合計120問。誤字は1文に1字。正しい字はその級の字、誤字は正しい字と同じ読みの字（`KanjiRules.sameSound`）か形の似た字（`KanjiRules.similarShape`）にし、誤字を入れた語が熟語データにある別の語にならないようにする。熟語は熟語データにある語にする。「まちがいなし」の問題は入れない（漢検の誤字訂正は、かならず1字あるため）。ヒントに正しい字を書かない。漢検の過去問・問題集・辞書の文を写さない。`tools/check-kanjimend.mjs` が確かめる（`--report` で1問ずつ）。文として自然か・ほかに直し方がないかは人の目で確かめる。公開した id は変えない・消さない。正解に数えるのは1回目で直せたときだけ。
- **ThreeStep の問題**：`reading/questions.js` に書く。問題を増やす・減らすときは、`tools/check-questions.mjs` の `EXPECTED` と、ページ・README の「全◯問」「◯級（◯問）」も合わせる。文法のタグ（`grammar`）は `tools/check-questions.mjs` の `GRAMMAR_TAGS` にある言い方だけを使う（同じものを「when」「接続詞when」のように別の言い方で書かない。まちがえた問題から ThinkTrace の同じ考え方へ案内するときの対応表の入口になる）。タグは本文（`sentences`）にある文法だけに付ける（質問文の疑問詞や、every Saturday を「頻度副詞」とするのはまちがい。every ～ は「every ～」）。言葉で決まるタグは `tools/check-questions.mjs` が本文と照らし合わせる。4級・5級の本文と選択肢に上の級の文法（a dog named 〜・現在完了・関係代名詞とそれを省いた形・間接疑問・ask 人 to・受け身、5級はさらに過去形・未来・比較・must、want to・like to・like 〜ing・love 〜ing のほかの動名詞・不定詞（enjoy 〜ing・hope to など）など）を使わない（`tools/check-questions.mjs` が止める。本文を変えられない公開ずみの問題は `LEVEL_EXCEPTIONS` に id ごとに書く）。ほかの AI に問題を下書きしてもらうときは `docs/threestep-prompt.md` を渡し、`node tools/check-questions.mjs --report` の場面の一覧と重ならないようにする。質問の種類（What・Who・Where・When・Why・How など）は、1つの種類をその級の半分までにする。複数の文をつなげて読む必要がある問題だけ `multiSentence: true` を付け、その級の15%以上にする。`evidence` は答えに必要な最小限の文番号にする。複数文が本当に必要かは自動では判定できないため、人の目で確かめる（`tools/check-questions.mjs` はフラグと文番号の整合性を検査する）。公開した問題の質問を直すときは、id はそのままにして本文（`sentences`）は変えない（記録とカードが別の英文を指さないように）。
- **オフライン（PWA）**：トップの `sw.js`（サービスワーカー）が、9つのアプリをつながっていなくても開けるようにする。ページと版の番号がないファイルは「ネットワークが先」（つながっていればいつも最新）、`shared/` の `?v=` つきのファイルは「保存したものが先」。`sw.js` の `VERSION` は `shared/` の版の番号と同じにする（`tools/check-version.mjs` が止める）。各アプリのフォルダに `manifest.webmanifest`（ホーム画面に追加するための情報）、アイコンは `icons/`。
- **`shared/` を変えたら版の番号を上げる。** ページは `shared/` のファイル（`base.css` も）を `?v=YYYYMMDD`（変えた日付。同じ日に2回目からは `YYYYMMDD02` のように2けたの番号を足す）を付けて読み込む。`store.js` はほかの `shared/` より先に読み込み、そのすぐあとに `ui.js`・`rand.js` を読み込む。どれか1つでも変えたら、すべてのページの `?v=` と `sw.js` の `VERSION` を同じ新しい番号にする（古いキャッシュと新しいページが組み合わさると、ロゴやフッターが出なくなるため）。番号の付け忘れ・食い違い・上げ忘れは `tools/check-version.mjs` と GitHub Actions が止める。
- **「今日」の日付は `Study.today()` で決める**（`"YYYY-MM-DD"`、昨日は `Study.today(-1)`）。ページで `new Date()` から日付の文字を作らない（連続記録とアプリごとの「今日解いた」がずれないように。`tools/test-study.mjs` が止める）。
- **乱数とシャッフルは `Rand`**（`shared/rand.js`：`Rand.shuffle`・`Rand.pick`・`Rand.int`・`Rand.seeded`）。ページで `Math.random` を直接使わない（`tools/test-rand.mjs` が止める）。`Rand.seeded` の計算は WordSphere の「今日のチャレンジ」の問題を決めているので変えない。
- **選んだ級は全アプリ共通**（`Store.grade()`・`Store.setGrade(g)`、保存先は `thinkTraceSharedGrade`）。ページを開いたときは共通の級を使い、利用者が級のボタンを押したときだけ `Store.setGrade` で書く（開いただけ・カードから別の級の問題を開いただけでは書かない）。WordNexus は級を選ばない（共通の級を使わない）。GroupBundle は共通の級を使う。
- 学習の記録は、`Study.record("アプリ名", 問題の id)` で残す。アプリ名は `thinktrace`・`threestep`・`wordsphere`・`wordnexus`・`groupbundle`・`squareknot`・`cluebridge`・`lettertrail`・`grammarscout`・`kanjimend`。
- 今日の学習回数は正解数ではなく学習への取り組みを数える。ThinkTrace・ThreeStepは回答が確定した問題ごとに `Study.record` を呼び、同じアプリ・同じ問題は1日1回分まで。WordSphereは空でない答えを確定した文字ごとに呼び、同じ級・文字は1日1回分まで（「あとで」は数えない）。WordNexusは2文字以上ならべて答えを確定したときに `Study.record` を呼び、単語リストにあるかどうかは問わない。2文字未満なら数えない。GroupBundleは最初に「これで決定」を押したときに、パズルの id で呼ぶ（途中でやめても記録し、同じパズルは1日1回分まで）。SquareKnotは2文字以上ならべて「決定」を押したときに、パズルの id と単語で呼ぶ（単語リストにあるかどうかは問わない。同じパズルの同じ単語は1日1回分まで）。ClueBridgeは答えを選んだときに、問題の id で呼ぶ（「あとで」や、答えを見ただけの問題は数えない）。LetterTrailは、はじめて1手進めたときに、パズルの id で呼ぶ（とちゅうでやめても記録し、同じパズルは1日1回分まで。リストにない語を入れただけでは数えない）。GrammarScout・KanjiMendは、はじめて答え合わせをしたときに、問題の id で呼ぶ（答えを見ただけの問題は数えない）。1日1回分以上学習すると連続記録がつき、学習した日が5日たまるごとにシールドが1個たまる（最大3個）。
- **単語カード**（`shared/word-cards.js`）：WordSphere・WordNexus・GroupBundle・SquareKnot・ClueBridge・LetterTrail は、単語に答えたら `WordCards.record({ word, result, app })` を呼ぶ（`result` は `"ok"`：正解・`"miss"`：まちがえた／答えられなかった・`"seen"`：見ただけ）。★は正解した日の数（別の日にもう一度正解すると増える。最大3）、最後が `miss` の単語は「要復習」。カード一覧（「すべて」と級ごと）は★1つ以上、要復習一覧は★0も含む。ヘッダーの 📖 ボタン（`WordCards.mount({ button })`）で、どのアプリからも同じカードが見られる。要復習タブでは日本語の意味から英単語を入力する復習クイズができる。ほかのアプリの出題連携には `WordCards.reviewWords({ grade, limit })` を使い、各アプリの問題ルールに合う単語だけを出す。
- **外部AI相談**（`shared/ai-consult.js`）：相談文には現在の学習内容と、保存済みの学習記録のまとめ（3000文字まで）を含める。保存データをそのまま入れない。共通の連続記録・2週間の学習日・各アプリの学習状況・単語カードを日本語で要約し、旧形式のキーと `thinkTraceBeforeRestore` は含めない。保存キーは変えない。ThinkTrace の `thinkTraceV4.qs` には考え方・級の `s` / `g` を追加し、古い回答記録には ThinkTrace 起動時に補う（問題カードの★の日付 `okDays` も同じ記録にある。既存の `n` / `ok` / `day` は残す）。保存済みデータは `Store.read` で読み取る。共有前の画面では、共有後に共有先で内容を確認してから送れることを説明する。 キャラクター設定（関係性・性格・話し方・呼び名）も相談文に反映し、会話の雰囲気だけを変える。 共通プロンプトでは先生・同級生などの役割を固定せず、相手の関係性はキャラクター設定に任せる。
- **新しいアプリを足すとき**：次をすべて更新する。
  - `shared/study.js` の `APPS` と `shared/series-nav.js` の `APPS`（`shared/` を変えるので、全ページの版の番号も上げる）。`series-nav.js` には `group`（「英語：〜」のようなグループ名）を書き、同じグループのアプリのところに入れる（フッターの一覧はこの順にグループごとに出る）
  - `docs/BRAND.md` のグループと一言説明の表（一覧の順番）。アプリ名は `docs/BRAND.md` の形にする
  - ロゴの形：ほかのアプリと重ならない形を `shared/series-nav.js` の `MARKS` に足し、`APPS` に `mark` を書く（`docs/BRAND.md` の「ロゴ」）。アイコン（192・512・apple-180）・SNS 用の画像は `node tools/make-ogp.mjs` で作る
  - ページ：ヘッダーに `<div id="seriesBrand"></div>`、最後に `<footer class="sd-foot" id="seriesFoot">`（商標の文はページに直接書く）、`shared/` の読み込みに版の番号、ファビコンはそのアプリのロゴ（`icons/<アプリのid>-192.png`）。ほかのアプリへのリンクはページに書かない
  - `.github/workflows/check-questions.yml` のページ一覧（`PAGES`。版の番号・seriesBrand・seriesFoot・商標の文・ファビコン・リンクの重複のチェック）と `paths`（main への push のとき）
  - `manifest.webmanifest`（そのアプリのフォルダ。`scope` は StudyDesk のトップ）、`icons/` のアイコン（192・512・apple-180。`node tools/make-ogp.mjs` で作る）、ページの `<link rel="manifest">`・`<link rel="apple-touch-icon">`
  - SNS 用の画像（`node tools/make-ogp.mjs` で `icons/ogp-<アプリのid>.png` を作る）と、ページの `og:image`・`og:image:width`・`og:image:height`・`og:image:alt`・`twitter:card`（`summary_large_image`）。`tools/check-brand.mjs` の `APPS` にも足す
  - `sw.js` の `PRECACHE`（ページ・manifest・アイコン）
  - `sitemap.xml`・README・この表
