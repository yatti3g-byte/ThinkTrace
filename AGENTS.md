# AGENTS.md（ChatGPT・Codex など、Claude 以外の AI 向け）

このリポジトリは、子ども向けの英語学習アプリ集 **StudyDesk** です（リポジトリ名と公開アドレスの ThinkTrace は、アプリの名前の1つ）。

## 作業の前に、必ず読むこと
1. **`CLAUDE.md`**：このリポジトリのルールのすべて。名前は Claude 向けですが、**どの AI も同じルールに従います**。
2. **`docs/BRAND.md`**：名前・ロゴ・表記のルール。
3. `docs/ROADMAP.md`：決まったことと、いまの進み具合。

ルールとちがうことをしたくなったら、やる前に持ち主（yatti3g-byte）に聞いてください。

## とくに大事なこと（くわしくは CLAUDE.md）
- **学習の記録を消さない。**
  - 保存のキー名は変えない。
  - 保存データの形を変えるときは、古い形を新しい形に直す処理とテストを入れる。
  - 公開した問題の id を消さない・変えない。
- **`shared/` を変えたら、版の番号を上げる。** 4つのページのすべての `?v=` と `sw.js` の `VERSION` を、同じ新しい番号にする。
- **ビルドも外部ライブラリも使わない**（CDN も使わない）。`package.json` や `node_modules/` はコミットしない。
- **事実と違う説明を書かない。** 単語数などの数は、実際のデータと合わせる。
- **画面の文言は、子どもが分かるやさしい日本語にする。**

## PR を出す前に、全部通す
```sh
node tools/check-words.mjs
node tools/test-study.mjs
node tools/test-store.mjs
node tools/test-rand.mjs
node tools/check-brand.mjs
node tools/check-questions.mjs
node tools/check-version.mjs
node tools/browser-check.mjs   # 画面や shared/ を変えたとき（はじめは npm install --no-save playwright@1.63.0 と npx playwright install chromium）
```

## PR とコミット
- `main` には直接 push しない。ブランチを作って PR を出す。マージは持ち主がする。
- コミットメッセージと PR の説明は**日本語**で書く。
- PR の説明は「目的」「変更内容」「確かめたこと」に分ける（`.github/pull_request_template.md` の形）。
  - 「確かめたこと」には、実際にやったことだけを書く。やっていないことを「確認した」「想定どおり」と書かない。できなかったことは「できなかった」と書く。
  - main とくらべて実際に変わったことだけを書く（PR の途中で作って消したものは書かない）。
- 1つの PR では、1つの目的だけをあつかう。
