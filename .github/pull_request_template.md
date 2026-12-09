<!-- CLAUDE.md・AGENTS.md のルールに従って、日本語で書いてください。 -->

## 目的
<!-- なぜこの変更をするのか。だれの、どんな困りごとを解決するのか。 -->

## 変更内容
<!-- main とくらべて、実際に変わったことだけを書く。 -->
-

## 確かめたこと
<!-- 実際にやったことだけを書く。できなかったことは「できなかった」と書く。 -->
- [ ] `node tools/check-words.mjs`
- [ ] `node tools/test-study.mjs`
- [ ] `node tools/test-store.mjs`
- [ ] `node tools/test-rand.mjs`
- [ ] `node tools/check-brand.mjs`
- [ ] `node tools/check-questions.mjs`
- [ ] `node tools/check-version.mjs`
- [ ] `node tools/browser-check.mjs`（画面や `shared/` を変えたとき）
- [ ] ブラウザで実際に動かした（スマホ幅 390px で、横にはみ出さない）

## ルールの確認
- [ ] 保存のキー名・保存データの形・公開した問題の id を変えていない（変えたときは、古い形を直す処理とテストを入れた）
- [ ] `shared/` を変えたときは、4つのページの `?v=` と `sw.js` の `VERSION` を同じ新しい番号にした
- [ ] 画面の文言は、子どもが分かるやさしい日本語で、事実と違う説明・数がない
- [ ] コミットメッセージは日本語
