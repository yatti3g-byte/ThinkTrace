<!-- CLAUDE.md・AGENTS.md のルールに従って、日本語で書いてください。 -->

## 目的
<!-- なぜこの変更をするのか。だれの、どんな困りごとを解決するのか。 -->

## 変更内容
<!-- main とくらべて、実際に変わったことだけを書く。 -->
-

## 確かめたこと
<!-- 実際にやったことだけを書く。できなかったことは「できなかった」と書く。
     手元で通したものに ✓ を付ける。GitHub Actions の結果は、手元の結果とは分けて書く。 -->
毎回（手元で）：
- [ ] `node tools/check-words.mjs`
- [ ] `node tools/test-study.mjs`
- [ ] `node tools/test-store.mjs`
- [ ] `node tools/test-rand.mjs`
- [ ] `node tools/check-brand.mjs`
- [ ] `node tools/check-questions.mjs`
- [ ] `node tools/check-bridge.mjs`
- [ ] `node tools/check-trail.mjs`
- [ ] `node tools/check-scout.mjs`
- [ ] `node tools/check-kanji.mjs`
- [ ] `node tools/check-jukugo.mjs`
- [ ] `node tools/test-kanji.mjs`
- [ ] `node tools/check-kanjimend.mjs`
- [ ] `node tools/check-version.mjs`
- [ ] `node tools/check-updated.mjs`

画面や `shared/` を変えたとき（手元で）：
- [ ] `node tools/browser-check.mjs`
- [ ] ブラウザで実際に動かした（スマホ幅 390px で、横にはみ出さない）

GitHub Actions：
- [ ] PR のチェックがすべて成功した

## ルールの確認
- [ ] Brief の Issue があるときは、「目的」に `Closes #番号` を書いた
- [ ] 下書き（Draft）で出し、GitHub Actions の検査がすべて成功してから「Ready for review」にした
- [ ] 保存のキー名・保存データの形・公開した問題の id を変えていない（変えたときは、古い形を直す処理とテストを入れた）
- [ ] `shared/` を変えたときは、すべてのページの `?v=` と `sw.js` の `VERSION` を同じ新しい番号にした
- [ ] SNS投稿用の結果コピーは `shared/result-share.js` の共通機能を使っている
- [ ] 使い方のダイアログ・「〇〇について」・よくある質問の形を9つのアプリでそろえている（共通の4問は同じ文）
- [ ] 結果画面のキャラクターは `shared/mascot.js` の共通機能で出している（名前は画面に出さない）
- [ ] `shared/mascot.js`・`shared/mascot/` の場所・名前・`StudyDeskMascot` の形を変えたときは、TapRhythm も合わせて直した
- [ ] 単語を消す・つづりを変えるときは、先に LinkChain の `chains.js` からその単語を外した
- [ ] 単語を追加・変更したとき、CEFR-J だけで級を決めず、基本語とGroupBundleのなかまの級をそろえた
- [ ] 5級に置くA1語は `tools/check-words.mjs` の許可リストに反映した
- [ ] ThreeStep の問題を変えたとき、文法のタグは `GRAMMAR_TAGS` の言い方を使って本文にある文法だけに付け、複数文が必要な問題だけ `multiSentence: true` を付け、`evidence` を目視確認した。公開した問題の id と本文（`sentences`）は変えていない。5級では「〜すること」を want to・like to・like 〜ing・love 〜ing だけにした。新しい問題について `check-questions` の「注意」（本文の丸写し・似た場面）を確かめた
- [ ] 他アプリへのリンクはフッター（アプリの一覧と、同じ作者のアプリ・サイトの行）だけ（例外：ThreeStep の不正解結果・要復習カードから ThinkTrace への案内、ThinkTrace の「今日のおすすめ」からすすめたアプリへの案内。JavaScript で生成し、HTML に href を直接書かない。リンクチェックは維持）
- [ ] アプリ名・一言説明・ロゴを変えたときは、`node tools/make-ogp.mjs` で SNS 用の画像を作り直した
- [ ] 画面の文言は、中学生が読みやすい日本語で、事実と違う説明・数がない
- [ ] コミットメッセージは日本語
