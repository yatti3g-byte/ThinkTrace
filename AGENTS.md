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
- **SNS投稿用の結果コピーは共通部品を使う。** 5アプリの結果画面では `StudyDeskResultShare.copy({ app, result })` を使い、アプリごとのコピー処理を重複させない。
- **結果画面のキャラクターは共通部品を使う。** `StudyDeskMascot.show(要素, ポーズ)`（`shared/mascot.js`）で出し、結果の見出し・点数・ひとことの横に `sd-result-head` でならべる（上に大きく置かない）。名前は画面に出さない。画像（`shared/mascot/`）を変えたら版の番号を上げる。
- **`shared/` を変えたら、版の番号を上げる。** すべてのページの `?v=` と `sw.js` の `VERSION` を、同じ新しい番号にする。
- **ビルドも外部ライブラリも使わない**（CDN も使わない）。`package.json` や `node_modules/` はコミットしない。開発の道具の Playwright（`tools/browser-check.mjs`・`tools/make-ogp.mjs`）だけは例外。
- **SNS 用の画像は `node tools/make-ogp.mjs` で作る。** アプリ名・一言説明・ロゴを変えたら、画像も作り直す（手で描かない）。
- **単語の級を機械的に決めない。** CEFR-J は参考にするが、基本語（曜日・月・数・体の部分・文ぼう具）は5級、服・乗り物・食器は4級にそろえる。同じGroupBundleのなかまは原則同じ級にし、詳しいルールは `CLAUDE.md` と `tools/check-words.mjs` に合わせる。
- **ThreeStep の問題は、決めた文法タグと質問の種類のバランスを守る。** 文法のタグは `tools/check-questions.mjs` の `GRAMMAR_TAGS` の言い方だけを使う。質問の種類は1つを級の半分まで。複数の文をつなげて読む必要がある問題だけ `multiSentence: true` を付け、その級の15%以上にする。`evidence` は答えに必要な最小限の文番号にし、複数文が本当に必要かは人の目で確かめる。公開した問題の質問を直すときは、id と本文はそのまま。
- **ほかのアプリへのリンク**：原則フッターの一覧だけ。ただし ThreeStep の不正解結果画面と要復習の英文カードから ThinkTrace の考え方の練習へ進むリンクだけは例外として認める。リンクは JavaScript で生成し、HTML に他アプリへの href を直接書かない。GitHub Actions のリンクチェックは残す。
- **事実と違う説明を書かない。** 単語数などの数は、実際のデータと合わせる。
- **画面の文言は、中学生が読みやすい日本語にする。**（中学生が読める漢字は使ってよい。むずかしい言葉は使わない）

## PR を出す前に、手元で通すチェック（CLAUDE.md の「作業の流れ」と同じ）
**毎回**、次の7つを通す。

```sh
node tools/check-words.mjs      # 共通の単語リスト・GroupBundle のなかま
node tools/test-study.mjs       # 連続記録・シールド・今日の学習
node tools/test-store.mjs       # 保存と読み込み・保存のキー名
node tools/test-rand.mjs        # 乱数とシャッフル
node tools/check-brand.mjs      # StudyDesk の名前の書き方
node tools/check-questions.mjs  # ThreeStep の問題データ
node tools/check-version.mjs    # shared/ を変えたら版の番号が上がっているか
```

**画面（5つのページ）や `shared/` を変えたとき**は、次も通す。はじめての1回だけ、先に `npm install --no-save playwright@1.63.0` と `npx playwright install chromium` が要る。

```sh
node tools/browser-check.mjs    # 5つのアプリをブラウザで開いて確かめる
```

- これとは別に、GitHub Actions が、ページ・`shared/`・`tools/`・ドキュメントなど関係するファイルを変えた PR で、上のチェック（`browser-check` もふくむ）とページの部品のチェックを自動で動かす。手元のチェックの代わりにはしない。結果は PR の画面で確かめる。
- 手元で動かせなかったチェックは、「動かせなかった」と書く（GitHub Actions で通ったことと、手元で通したことは分けて書く）。

## PR とコミット
- `main` には直接 push しない。ブランチを作って PR を出す。マージは持ち主がする。
- コミットメッセージと PR の説明は**日本語**で書く。
- PR の説明は「目的」「変更内容」「確かめたこと」に分ける（`.github/pull_request_template.md` の形）。
  - 「確かめたこと」には、実際にやったことだけを書く。やっていないことを「確認した」「想定どおり」と書かない。できなかったことは「できなかった」と書く。
  - main とくらべて実際に変わったことだけを書く（PR の途中で作って消したものは書かない）。
- 1つの PR では、1つの目的だけをあつかう。
