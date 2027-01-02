# AGENTS.md（AI でこのリポジトリを作業するときのルールの入口）

このリポジトリは、中学生向けの英語学習アプリ集 **StudyDesk** です（リポジトリ名と公開アドレスの ThinkTrace は、アプリの名前の1つ）。

## このファイルを読む AI
- **Codex など、`AGENTS.md` に対応したコーディングエージェント**：作業を始めるときに、このファイルを自動で読みます。
- **ふつうの ChatGPT（チャット）など、`AGENTS.md` を自動で読まない AI**：リポジトリの `AGENTS.md` をいつも自動で読むとは限りません。作業を頼む人が、作業を始めるときに「`AGENTS.md` を読んでから作業して」と指示してください。
- **Claude**：`CLAUDE.md` を自動で読みます。
- `CLAUDE.md` のルールは、AI の種類にかかわらず、すべての作業に当てはまります。

## 作業の前に、必ず読むこと
1. **`CLAUDE.md`**：このリポジトリのルールのすべて。名前は Claude 向けですが、**AI の種類にかかわらず、同じルールに従います**。
2. **`docs/BRAND.md`**：名前・ロゴ・表記のルール。
3. `docs/ROADMAP.md`：決まったことと、いまの進み具合。

ルールとちがうことをしたくなったら、やる前に持ち主（yatti3g-byte）に聞いてください。

## とくに大事なこと（くわしくは CLAUDE.md）
- **学習の記録を消さない。**
  - AI相談では、保存済みの学習記録のまとめ（3000文字まで）を含める。保存データをそのまま入れない。
  - 保存のキー名は変えない。
  - 保存データの形を変えるときは、古い形を新しい形に直す処理とテストを入れる。
  - 公開した問題の id を消さない・変えない。
- **SNS投稿用の結果コピーは共通部品を使う。** 9アプリの結果画面では `StudyDeskResultShare.copy({ app, result })` を使い、アプリごとのコピー処理を重複させない。
- **使い方とよくある質問は9つのアプリでそろえる。** ヘッダーに「使い方」ボタン（「遊び方」とは書かない）と「📖 〇〇の使い方」のダイアログを置く。「〇〇について」は説明 → こんな人におすすめ → よくある質問の順で、共通の4問（`tools/check-brand.mjs` の `COMMON_FAQ`）を同じ文で入れる。検索向けの説明は削りすぎない。 よくある質問は1問ずつ `<details>` でたたみ、質問を `<summary>`、答えを `<p>` に入れる（最初は閉じる）。答えの文はページに直接書き、JavaScript で作らない。
- **ページか `shared/` を変えたら、そのページの更新日（フッターの `data-updated`）を直す。** 直し忘れは検査で止まる。
- **ダイアログの閉じ方は `shared/ui.js` でそろえる。** ✕・戻る・Esc・外側で閉じる。入力や確認の画面（`data-form`）は、外側では閉じない。
- **結果画面のキャラクターは共通部品を使う。** `StudyDeskMascot.show(要素, ポーズ)`（`shared/mascot.js`）で出し、結果の見出し・点数・ひとことの横に `sd-result-head` でならべる（上に大きく置かない）。名前は画面に出さない。出すのは結果画面と🔥連続記録の画面だけ（毎問の答え合わせ・スタート画面・SNS 用の画像には出さない）。画像（`shared/mascot/`）を変えたら版の番号を上げる。 TapRhythm（別リポジトリ）も `/ThinkTrace/shared/mascot.js` と画像を読み込んでいるので、場所・名前・`StudyDeskMascot` の形を変えるときは TapRhythm も直す。
- **`shared/` を変えたら、版の番号を上げる。** すべてのページの `?v=` と `sw.js` の `VERSION` を、同じ新しい番号にする。
- **ビルドも外部ライブラリも使わない**（CDN も使わない）。`package.json` や `node_modules/` はコミットしない。開発の道具の Playwright（`tools/browser-check.mjs`・`tools/make-ogp.mjs`）だけは例外。
- **SNS 用の画像は `node tools/make-ogp.mjs` で作る。** アプリ名・一言説明・ロゴを変えたら、画像も作り直す（手で描かない）。
- **単語の級を機械的に決めない。** CEFR-J は参考にするが、A2 は4級か3級、B1 は3級を基本にする。基本語（曜日・月・数・体の部分・文ぼう具）は5級、服・乗り物・食器は4級にそろえる。同じGroupBundleのなかまは原則同じ級にし、派生語には `from` にもとの単語のつづりを書く。比較級・過去形などの規則的な変化形は1語として足さない。詳しいルールは `CLAUDE.md` と `tools/check-words.mjs` に合わせる。
- **ThreeStep の問題は、決めた文法タグと質問の種類のバランスを守る。** 文法のタグは `tools/check-questions.mjs` の `GRAMMAR_TAGS` の言い方だけを使い、本文にある文法だけに付ける（質問文の疑問詞は数えない）。質問の種類は1つを級の半分まで。複数の文をつなげて読む必要がある問題だけ `multiSentence: true` を付け、その級の15%以上にする。`evidence` は答えに必要な最小限の文番号にし、複数文が本当に必要かは人の目で確かめる。公開した問題の質問を直すときは、id と本文はそのまま。4級・5級では上の級の文法（a dog named 〜・現在完了・関係代名詞・間接疑問・ask 人 to・受け身など）を使わない。5級の「〜すること」は want to・like to・like 〜ing・love 〜ing だけ（enjoy 〜ing・hope to などは4級から）（`check-questions` が止める）。問題の下書きの作り方は `docs/threestep-prompt.md`。
- **ClueBridge の問題は、正解が1つに決まるようにする。** 誤答に、左右のヒントの両方に合う語を入れない。連語は「左＋正解」「正解＋右」の順にする。公開した id は変えない。
- **LetterTrail の問題に、最短の手数を書かない。** いつも単語リストから計算する。3文字・4文字の単語を足す・消すと最短が変わることがあるので、`tools/check-trail.mjs` で確かめる。公開した id は変えない。
- **GrammarScout の問題は、正しくなる直し方をすべて書く。** 書きもらすと、正しい答えがまちがいになる。ヒントに答えの語を書かない。公開した id は変えない（`tools/check-scout.mjs`）。
- **LinkChain（別リポジトリ）も `shared/words.js` を読んでいる。** 単語を足すのはよい。消す・つづりを変えるときは、先に LinkChain の `chains.js` から外す（CLAUDE.md の「データを変えるとき」）。
- **ほかのアプリへのリンク**：原則フッター（アプリの一覧と、同じ作者のアプリ・サイトの行）だけ。ただし、①ThreeStep の不正解結果画面と要復習の英文カードから ThinkTrace の考え方の練習へ進むリンク、②ThinkTrace の学習ホームの「今日のおすすめ」から、すすめたアプリへ進むリンクの2つだけは例外として認める。リンクは JavaScript で生成し、HTML に他アプリへの href を直接書かない。GitHub Actions のリンクチェックは残す。
- **派生語は、もとの単語と家族ごとに足す。** 単語カードの法則の意味は `shared/word-cards.js` の表で決める（`shared/words.js` には説明を書き足さない）。
- **漢字のアプリは、英検の級・単語カードを使わない。** 漢検の級は `Store.kanjiGrade()`（`kanjiGradeV1`）、カードは `KanjiCards`（`kanjiCardsV1`）。答えの判定は `KanjiRules.judge`、誤字・誤答の字は `KanjiRules.sameSound`・`similarShape` から選ぶ（アプリごとに作らない）。熟語データにない語は「このアプリの熟語リストにない語です」と出す（CLAUDE.md の「漢字のアプリ共通の部品」）。
- **KanjiMend の問題は、誤字を1文に1字だけにする。** 誤字は正しい字と同じ読みの字か形の似た字、正しい字はその級の字、熟語は熟語データにある語にする。ヒントに正しい字を書かない。公開した id は変えない（`tools/check-kanjimend.mjs`）。
- **事実と違う説明を書かない。** 単語数などの数は、実際のデータと合わせる。
- **画面の文言は、中学生が読みやすい日本語にする。**（中学生が読める漢字は使ってよい。むずかしい言葉は使わない）

## PR を出す前に、手元で通すチェック（CLAUDE.md の「作業の流れ」と同じ）
**毎回**、次の15個を通す。

```sh
node tools/check-words.mjs      # 共通の単語リスト・GroupBundle のなかま・SquareKnot の盤面
node tools/test-study.mjs       # 連続記録・シールド・今日の学習
node tools/test-store.mjs       # 保存と読み込み・保存のキー名
node tools/test-rand.mjs        # 乱数とシャッフル
node tools/check-brand.mjs      # StudyDesk の名前の書き方
node tools/check-questions.mjs  # ThreeStep の問題データ
node tools/check-bridge.mjs     # ClueBridge の問題データ
node tools/check-trail.mjs      # LetterTrail の問題データ
node tools/check-scout.mjs      # GrammarScout の問題データ
node tools/check-kanji.mjs      # 漢字データ（漢字のアプリの土台）
node tools/check-jukugo.mjs     # 熟語データ（漢字のアプリの土台）
node tools/test-kanji.mjs       # 漢字のアプリ共通の部品
node tools/check-kanjimend.mjs  # KanjiMend の問題データ
node tools/check-version.mjs    # shared/ を変えたら版の番号が上がっているか
node tools/check-updated.mjs   # 画面を変えたら更新日を直しているか
```

**画面（9つのページ）や `shared/` を変えたとき**は、次も通す。はじめての1回だけ、先に `npm install --no-save playwright@1.63.0` と `npx playwright install chromium` が要る。

```sh
node tools/browser-check.mjs    # 9つのアプリをブラウザで開いて確かめる
```

- これとは別に、GitHub Actions が、すべての PR で、上のチェック（`browser-check` もふくむ）とページの部品のチェックを自動で動かす。手元のチェックの代わりにはしない。結果は PR の画面で確かめる。
- 手元で動かせなかったチェックは、「動かせなかった」と書く（GitHub Actions で通ったことと、手元で通したことは分けて書く）。

## PR とコミット
- `main` には直接 push しない。ブランチを作って PR を出す。マージは持ち主がする。
- コミットメッセージと PR の説明は**日本語**で書く。
- PR の説明は「目的」「変更内容」「確かめたこと」に分ける（`.github/pull_request_template.md` の形）。
  - 「確かめたこと」には、実際にやったことだけを書く。やっていないことを「確認した」「想定どおり」と書かない。できなかったことは「できなかった」と書く。
  - main とくらべて実際に変わったことだけを書く（PR の途中で作って消したものは書かない）。
- 1つの PR では、1つの目的だけをあつかう。
- **PR に結びついた Brief の Issue があれば、作業の前に必ず読む。** 分担とレビューの回数は `CLAUDE.md` の「AI どうしの分担」に従う。
- PR はまず下書き（Draft）で出し、GitHub Actions の検査がすべて成功してから「Ready for review」にする。
