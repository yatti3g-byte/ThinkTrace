# ThreeStep の問題づくりの説明書

ThreeStep（`reading/`）の問題を、ほかの AI（ChatGPT・Gemini など）に下書きしてもらうための説明書です。
下の「1. AI に渡す文」をそのまま貼り、`{ }` の部分だけ書きかえて使います。下書きは、そのまま使わずに「2. リポジトリに入れる手順」で確かめてから入れます。

---

## 1. AI に渡す文

````text
中学生向けの英語読解アプリ「ThreeStep」の問題を作ってください。
1問は「3文だけの短い英文」と「3択の質問」です。英検{級}級を目指す中学生が読みます。

【作る数】{級}級を {数} 問。id は g{級}-{はじまりの番号} から順に付ける。

【すでにある場面】次の場面とは、話題も場面も重ならないようにしてください（同じ部活・同じ持ち物・同じ出来事は使わない）。
{ここに node tools/check-questions.mjs --report の「{級}級の場面の一覧」を貼る}

【英文のきまり】
・英文は学習用に作ったものにする。実在の人物・有名人・会社・テレビ番組・商品の名前は使わない。人の名前は Ken・Yuna・Tom のような短い名前にする。
・3文で、話の始まりから終わりまでが分かるようにする。3文の合計の語数は、5級 12〜23語、4級 16〜29語、3級 20〜35語。
・使う文法は、その級までにする。
  - 5級：現在形・be動詞・三人称単数・現在進行形・can・命令文・want to・like to・like 〜ing・love 〜ing・疑問詞・前置詞。過去形・未来（will・be going to）・比較・must・have to・should は使わない。「〜すること」は want to・like to・like 〜ing・love 〜ing の決まった言い方だけにし、enjoy 〜ing・stop 〜ing・start 〜ing や hope to・need to・try to などは使わない（4級で習う）。
  - 4級：5級の文法に加えて、過去形・過去進行形・will・be going to・must・have to・should・比較級・最上級・不定詞・動名詞・when・if・because・so・there is。
  - 3級：4級の文法に加えて、現在完了・受け身・関係代名詞・分詞（a dog named Pochi など）・間接疑問（how the pandas live など）・ask／tell／want 人 to。
  - 4級と5級では、次の形は使わない：a dog named 〜／have＋過去分詞／who・which・whose を使った説明／the fruit Mika bought のように who・which を省いた説明（選択肢でも使わない。Tom's friend's dog. のように言う）／文の中に入れる疑問文／ask・tell・want 人 to／受け身。
・単語は、その級の中学生が知っていそうなものにする。むずかしい単語を使うときは keywords に入れる。

【質問と選択肢のきまり】
・質問は What・Who・Where・When・Why・How・Which などを使い、同じ種類ばかりにしない。
・選択肢は3つ。正解は1つだけで、本文を読めば必ず決まるようにする。本文に書いていないことを正解にしない（本文が a cat なら正解に brave cat と書かない）。
・正解は、本文の言葉をそのまま写さず、言いかえる（例：walks → On foot.、Leo → The boy in her class.）。言いかえられない短い場所や時の答えはそのままでよい。
・正解と同じ意味に取れるまちがいの選択肢を作らない（正解が On Friday afternoon. なら、After school on Friday. はまちがいの選択肢にしない）。
・3つの選択肢の長さをだいたいそろえる（正解だけが長い・短いと、読まずに当てられる）。
・質問が話し手のことを外から聞いているときは、正解も外から見た言い方にする（My music. ではなく Their music.）。
・{数}問のうち2割くらいは、2つの文をつなげて読まないと答えられない問題にする（multiSentence: true）。

【書く形】次の形の JavaScript のオブジェクトを、問題の数だけ書いてください。説明の文は書かず、コードだけを出してください。

{
  id: "g5-41", grade: "5", icon: "🍳", topic: "家族・朝ごはん",
  grammar: ["現在形", "三人称単数"],
  sentences: ["英文1", "英文2", "英文3"],
  slashes: ["英文1を / で区切ったもの", "英文2を / で区切ったもの", "英文3を / で区切ったもの"],
  translations: ["英文1の和訳", "英文2の和訳", "英文3の和訳"],
  question: "質問の英文",
  choices: ["選択肢1", "選択肢2", "選択肢3"],
  answerIndex: 0,
  evidence: [1, 2],
  multiSentence: true,
  keywords: [{ word: "英単語", meaning: "日本語の意味" }]
}

・slashes は、/ をはずすと sentences と1文字もちがわないようにする。
・translations は英文に書いてあることだけを訳す（英文にない言葉を足さない）。
・answerIndex は 0 にし、正解を choices の最初に書く（画面では選択肢の順番をまぜて出す）。
・evidence は、答えを決めるのに必要な文の番号（0・1・2）だけ。2つ以上なら multiSentence: true、1つなら multiSentence は書かない。
・grammar は、本文にある文法だけを、次の言い方から選ぶ（質問文の疑問詞は数えない。every Saturday は「every ～」で、「頻度副詞」ではない）：
  {ここに tools/check-questions.mjs の GRAMMAR_TAGS を貼る}
````

---

## 2. リポジトリに入れる手順

1. 下書きを `reading/questions.js` の、その級の最後に足す。
2. `tools/check-questions.mjs` の `EXPECTED` と、`reading/index.html`・README の「全◯問」「◯級（◯問）」を新しい数にする。
3. `node tools/check-questions.mjs` を動かす。
   - **エラー**（✗）はすべて直す。級に合わない文法・スラッシュのずれ・選択肢の長さ・根拠の番号などを止める。
   - **注意**は、新しく足した問題（`origin/main` にない問題）について、正解が本文の丸写しになっていないか、ほかの問題と場面が似ていないかを知らせる。人の目で確かめて、直すか、そのままでよい理由を PR の説明に書く。
4. 自動では分からないところを、人の目で1問ずつ確かめる。
   - 正解が本文から1つに決まるか。まちがいの選択肢が正解にも取れないか。
   - 和訳が英文どおりか。
   - 話が自然につながっているか。中学生に向いた話題か。
5. 残りのチェック（CLAUDE.md の15個）を通して PR を出す。PR は級ごとに10〜20問ずつにする（1回で確かめきれる量にするため）。

## 3. 今ある問題をまとめて見る

```sh
node tools/check-questions.mjs --report
```

次の4つを一覧で出します（エラーにはならない）。

- 正解が本文の言葉そのままの問題（言いかえを進めるときの候補）
- 場面が似ている問題の組
- 級ごとの場面の一覧（1の「すでにある場面」に貼る）
- 共通の単語リスト（`shared/words.js`）にない語（単語アプリに足す単語の候補）
