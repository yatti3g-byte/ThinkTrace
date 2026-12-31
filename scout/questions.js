// GrammarScout の問題と、答え合わせの計算。1行1問。id は公開後に変えない・消さない。
// [id, 級, 文法, 英文（まちがいを [ ] でかこむ）, 正しい文の意味, 直し方, ヒント, 解説, ほかの正しい文（あるときだけ）]
// 決まり：
// - まちがいは1文に1か所。意味といっしょに読めば、直し方が1つに決まるようにする（別の直し方もあるときは、すべて書く）。
// - 直し方は [ ] の中と入れかえる語句。はじめの1つが、画面に出す答え。
// - ヒントに答えの語を書かない。解説には、まちがいの理由を書く。
// - 判定は、直したあとの文全体でする（scoutRules。ゲームと tools/check-scout.mjs が同じものを使う）。
const SCOUT_TAGS = {
  "5": ["be動詞", "一般動詞", "三人称単数", "単数・複数", "代名詞", "疑問文・否定文", "語順"],
  "4": ["過去形", "進行形", "比較", "不定詞", "動名詞", "助動詞", "前置詞", "接続詞"],
  "3": ["現在完了", "受動態", "関係代名詞", "接続詞", "間接疑問文", "文型", "時制"],
};
const SCOUT_QUESTIONS = [
  // 5級
  ["s5-01", "5", "be動詞", "My two brothers [is] in the park now.", "私の2人の兄は、今、公園にいます。", ["are"], "主語は1人ですか、2人以上ですか？", "主語 My two brothers は2人なので、be動詞は is ではなく are を使います。"],
  ["s5-02", "5", "be動詞", "You and Ken [is] good friends.", "あなたとケンは仲のよい友だちです。", ["are"], "だれとだれの話ですか？ 主語をまるごと見てみよう。", "主語は Ken だけではなく You and Ken の2人です。2人以上なので are を使います。"],
  ["s5-03", "5", "be動詞", "[Is] your parents at home?", "あなたの両親は家にいますか。", ["Are"], "主語の your parents は何人ですか？", "your parents（両親）は2人なので、疑問文では Are を前に出します。"],
  ["s5-04", "5", "三人称単数", "Emi [like] music very much.", "エミは音楽がとても好きです。", ["likes", "loves"], "主語は「私」でも「あなた」でもない1人です。動詞の形はどうなりますか？", "主語 Emi は三人称で1人（三人称単数）なので、現在の文では動詞に s をつけて likes にします。"],
  ["s5-05", "5", "三人称単数", "Ken [go] to school by bus.", "ケンはバスで学校に行きます。", ["goes"], "主語が1人の人の名前のとき、動詞の終わりはどうなりますか？", "主語 Ken は三人称単数です。go は s ではなく es をつけて goes にします。"],
  ["s5-06", "5", "三人称単数", "Mr. Brown [have] two dogs.", "ブラウンさんは犬を2ひき飼っています。", ["has", "has got", "keeps", "owns"], "この動詞は、主語が三人称単数のとき、特別な形になります。", "主語 Mr. Brown は三人称単数です。have は haves ではなく has になります。"],
  ["s5-07", "5", "疑問文・否定文", "They [doesn't] live in Tokyo.", "彼らは東京に住んでいません。", ["don't"], "否定文で使う語は、主語によって2種類あります。", "主語が They のときの否定文は don't を使います。doesn't は、主語が三人称単数のときの形です。"],
  ["s5-08", "5", "疑問文・否定文", "Yuki [don't] eat breakfast.", "ユキは朝ごはんを食べません。", ["doesn't"], "主語は1人の人の名前です。否定文の形はどうなりますか？", "主語 Yuki は三人称単数なので、否定文は doesn't を使います。後ろの動詞は eat のままです。"],
  ["s5-09", "5", "疑問文・否定文", "Does Tom [plays] the piano?", "トムはピアノをひきますか。", ["play"], "文の最初に Does があるとき、後ろの動詞はどんな形ですか？", "Does を使う疑問文では、後ろの動詞は s のつかない元の形（原形）の play にします。"],
  ["s5-10", "5", "疑問文・否定文", "[Do] your father cook dinner?", "あなたのお父さんは夕食を作りますか。", ["Does"], "主語の your father は1人です。疑問文は何で始めますか？", "主語 your father は三人称単数なので、疑問文は Does で始めます。"],
  ["s5-11", "5", "単数・複数", "I have three [cat].", "私はネコを3びき飼っています。", ["cats"], "数を表す語を見て、名詞の形を考えよう。", "three（3つの）の後ろの数えられる名詞は、複数形の cats にします。"],
  ["s5-12", "5", "単数・複数", "I see many [child] in the park.", "公園にたくさんの子どもが見えます。", ["children", "kids"], "many の後ろの名詞は複数形です。この語は、s をつけない特別な形になります。", "many の後ろは複数形です。child の複数形は childs ではなく children です。"],
  ["s5-13", "5", "単数・複数", "This [cars] is new.", "この車は新しいです。", ["car"], "This は、いくつの物をさすときに使いますか？", "This は1つの物をさす語なので、後ろの名詞は単数形の car にします。動詞の is とも合います。"],
  ["s5-14", "5", "代名詞", "I know [he] very well.", "私は彼のことをよく知っています。", ["him"], "動詞の後ろに置く代名詞は、どんな形ですか？", "動詞 know の後ろで「彼を」という意味になるときは、he ではなく目的格の him を使います。"],
  ["s5-15", "5", "代名詞", "This is [me] bag.", "これは私のかばんです。", ["my"], "「だれの」かばんかを表す形を思い出そう。", "名詞 bag の前で「私の」と言うときは、me ではなく所有格の my を使います。"],
  ["s5-16", "5", "一般動詞", "I [am not] like coffee.", "私はコーヒーが好きではありません。", ["don't"], "この文の動詞は「好む」という意味の一般動詞です。否定文の作り方は be動詞と同じですか？", "like は一般動詞なので、否定文は am not ではなく don't（do not）を使います。"],
  ["s5-17", "5", "代名詞", "Kumi and [me] are in the same class.", "クミと私は同じクラスです。", ["I"], "この部分は、文の主語です。主語になる代名詞の形はどれですか？", "Kumi and ～ は文の主語なので、「私は」の形（主格）の I を使います。"],
  ["s5-18", "5", "語順", "What [you do] do on Sundays?", "あなたは日曜日に何をしますか。", ["do you"], "疑問詞の後ろは、疑問文の語順です。", "What の後ろは疑問文の語順にするので、do you の順です。最後の do は「する」という意味の動詞です。"],
  ["s5-19", "5", "語順", "How old [your brother is]?", "あなたの弟は何歳ですか。", ["is your brother"], "ふつうの文と、たずねる文では、be動詞の場所がちがいます。となりの語もいっしょに選んで直そう。", "How old の後ろは疑問文の語順にするので、be動詞を主語の前に出して is your brother とします。"],
  ["s5-20", "5", "一般動詞", "[Are] you like cats?", "あなたはネコが好きですか。", ["Do"], "この文の動詞は「好む」という意味の一般動詞です。be動詞といっしょに使えますか？", "like は一般動詞なので、疑問文は Are ではなく Do で始めます。"],
  ["s5-21", "5", "be動詞", "My new car [are] very fast.", "私の新しい車はとても速いです。", ["is"], "主語の My new car は、いくつですか？", "主語 My new car は1台（単数）なので、be動詞は are ではなく is を使います。", ["My new cars are very fast."]],
  ["s5-22", "5", "be動詞", "Computers [is] my best friends.", "コンピュータは私の親友です。", ["are"], "主語の Computers の最後の文字に注目しよう。", "主語 Computers は s がついた複数形なので、be動詞は is ではなく are を使います。"],
  ["s5-23", "5", "be動詞", "Tom and I [am] good friends.", "トムと私は仲のよい友達です。", ["are"], "すぐ前の I だけでなく、主語をまるごと見てみよう。", "主語は I だけではなく Tom and I の2人です。2人以上なので、be動詞は am ではなく are を使います。"],
  ["s5-24", "5", "一般動詞", "I [am like] big rockets.", "私は大きなロケットが好きです。", ["like"], "この文の動詞は「好む」です。be動詞もいっしょに使いますか？", "like は一般動詞です。一般動詞の文では be動詞はいらないので、am を消して like だけにします。"],
  ["s5-25", "5", "一般動詞", "[Are] you play video games?", "あなたはテレビゲームをしますか。", ["Do"], "この文の動詞は play（一般動詞）です。疑問文は何で始めますか？", "play は一般動詞なので、疑問文は be動詞の Are ではなく、主語 you に合わせて Do で始めます。"],
  ["s5-26", "5", "一般動詞", "They [are play] soccer every Sunday.", "彼らは毎週日曜日にサッカーをします。", ["play"], "「サッカーをする」の「する」は一般動詞です。be動詞もいりますか？", "play は一般動詞です。一般動詞の文では be動詞はいらないので、are を消して play だけにします。主語 They は複数なので、s もつけません。"],
  ["s5-27", "5", "三人称単数", "My father [wear] a black jacket every day.", "父は毎日黒いジャケットを着ています。", ["wears"], "主語は「私」でも「あなた」でもない1人です。動詞の形はどうなりますか？", "主語 My father は三人称単数なので、動詞に s をつけて wears にします。"],
  ["s5-28", "5", "三人称単数", "Ken [studys] English and math.", "ケンは英語と数学を勉強します。", ["studies"], "「子音字＋y」で終わる動詞に s をつけるとき、つづりはどう変わりますか？", "study のように「子音字＋y」で終わる動詞は、y を i にかえて es をつけ、studies にします。"],
  ["s5-29", "5", "三人称単数", "My cat [have] a long tail.", "私のネコは長いしっぽを持っています。", ["has", "has got"], "この動詞は、主語が三人称単数のとき、特別な形になります。", "主語 My cat は三人称単数です。have は haves ではなく、特別な形の has にします。"],
  ["s5-30", "5", "疑問文・否定文", "My sister [don't] like rockets.", "姉はロケットが好きではありません。", ["doesn't"], "主語は1人です。否定文で使う語は、主語によって2種類あります。", "主語 My sister は三人称単数なので、一般動詞の否定文は don't ではなく doesn't を使います。後ろの like は元の形のままです。"],
  ["s5-31", "5", "疑問文・否定文", "[Do] your brother like computers?", "あなたのお兄さんはコンピュータが好きですか。", ["Does"], "主語の your brother は1人です。疑問文は何で始めますか？", "主語 your brother は三人称単数なので、疑問文は Do ではなく Does で始めます。"],
  ["s5-32", "5", "疑問文・否定文", "We [doesn't] go to school on Sundays.", "私たちは日曜日には学校に行きません。", ["don't"], "主語の We は何人ですか？", "主語 We は複数なので、否定文は doesn't ではなく don't を使います。doesn't は、主語が三人称単数のときに使います。"],
  ["s5-33", "5", "単数・複数", "I have two [watch].", "私は腕時計を2つ持っています。", ["watches"], "two のあとの名詞の形と、最後の文字に注意しよう。", "two（2つの）のあとは複数形にします。watch のように ch で終わる名詞は、es をつけて watches にします。"],
  ["s5-34", "5", "単数・複数", "There are three [apple] on the table.", "テーブルの上にりんごが3つあります。", ["apples"], "three のあとの名詞は、どんな形ですか？", "three（3つの）のあとの数えられる名詞は、複数形の apples にします。"],
  ["s5-35", "5", "代名詞", "This is my friend. I like [he] very much.", "こちらは私の友達です。私は彼が大好きです。", ["him"], "動詞 like の後ろに置く代名詞は、どんな形ですか？", "動詞 like の後ろで「彼を」という意味になるときは、he ではなく目的格の him を使います。"],
  ["s5-36", "5", "代名詞", "Look at the rockets. [It] are very big.", "ロケットを見て。それらはとても大きいです。", ["They", "Those"], "the rockets は1つですか、2つ以上ですか？", "the rockets（ロケットたち）は2つ以上なので、「それらは」の They を使います。It は1つの物をさすときに使います。"],
  ["s5-37", "5", "代名詞", "This is my sister. [Her] is a student.", "こちらは私の姉です。彼女は学生です。", ["She"], "文の主語になる「彼女は」の形を思い出そう。", "文の主語になる「彼女は」は She です。Her は「彼女の・彼女を」の形です。"],
  ["s5-38", "5", "語順", "I [rockets like].", "私はロケットが好きです。", ["like rockets"], "英語は「主語 → 動詞 → 目的語」の順にならべます。", "英語は日本語とちがい、「主語 I → 動詞 like → 目的語 rockets」の順にならべます。"],
  ["s5-39", "5", "語順", "Ken [a computer has].", "ケンはコンピュータを持っています。", ["has a computer"], "動詞は、主語のすぐあとに置きます。", "「主語 Ken → 動詞 has → 目的語 a computer」の順にならべます。日本語の「〜を持っています」と順番がちがいます。"],
  ["s5-40", "5", "語順", "This [not is] your bag.", "これはあなたのかばんではありません。", ["is not"], "be動詞の否定文では、not をどこに置きますか？", "be動詞の否定文は、be動詞 is のあとに not を置いて is not（isn't）にします。"],
  // 4級
  ["s4-01", "4", "過去形", "I [go] to the zoo last Sunday.", "私は先週の日曜日に動物園に行きました。", ["went"], "last Sunday は、いつのことですか？ この動詞は不規則に変化します。", "last Sunday（先週の日曜日）は過去のことなので、go の過去形 went を使います。", ["I visited the zoo last Sunday."]],
  ["s4-02", "4", "過去形", "Did you [watched] TV last night?", "あなたは昨夜テレビを見ましたか。", ["watch"], "過去を表すはたらきは、もう別の語がしています。", "Did が過去を表しているので、後ろの動詞は元の形（原形）の watch にします。"],
  ["s4-03", "4", "過去形", "We [are] in Kyoto last summer.", "私たちは去年の夏、京都にいました。", ["were", "stayed"], "last summer は過去のことです。be動詞の過去形は、主語によって2種類あります。", "last summer は過去のことで、主語が We なので、are の過去形 were を使います。"],
  ["s4-04", "4", "進行形", "Emi is [write] a letter now.", "エミは今、手紙を書いています。", ["writing"], "now と is があります。「～している」と言うとき、動詞はどんな形ですか？", "「～しています」は〈be動詞＋動詞のing形〉で表します。write は e をとって writing にします。"],
  ["s4-05", "4", "進行形", "They [was] playing soccer then.", "彼らはそのとき、サッカーをしていました。", ["were"], "be動詞の過去形は2種類あります。主語に合うのはどちらですか？", "過去進行形は〈was / were＋動詞のing形〉です。主語が They なので were を使います。"],
  ["s4-06", "4", "比較", "This bag is [more big] than that one.", "このかばんは、あのかばんより大きいです。", ["bigger", "larger"], "短い形容詞の比較級は、1語で表します。つづりにも注意しよう。", "big のような短い形容詞の比較級は、more をつけず er をつけます。g を重ねて bigger にします。"],
  ["s4-07", "4", "比較", "Ken is the [taller] boy in his class.", "ケンはクラスでいちばん背の高い少年です。", ["tallest"], "2人をくらべていますか、それともクラスの全員の中での話ですか？", "「クラスの中でいちばん」は最上級で表します。the の後ろを tallest にします。"],
  ["s4-08", "4", "比較", "My dog can run faster [that] yours.", "私の犬は、あなたの犬より速く走れます。", ["than"], "比較級の後ろで「～より」を表す語は何ですか？ つづりが似た語に注意しよう。", "比較級 faster の後ろで「～より」と言うときは than を使います。that は「あれ」「～ということ」などの意味です。"],
  ["s4-09", "4", "不定詞", "I want [be] a doctor.", "私は医者になりたいです。", ["to be", "to become"], "want の後ろに動詞を続けるとき、間に必要な語があります。", "「～したい」は〈want to＋動詞の原形〉です。be の前に to を入れて to be にします。"],
  ["s4-10", "4", "不定詞", "She went to the library to [studied] math.", "彼女は数学を勉強するために図書館に行きました。", ["study", "learn"], "「～するために」を表す to の後ろの動詞は、過去の文でも同じ形です。", "「～するために」は〈to＋動詞の原形〉です。過去の文でも、to の後ろは study のままです。"],
  ["s4-11", "4", "動名詞", "We enjoyed [to swim] in the sea.", "私たちは海で泳ぐのを楽しみました。", ["swimming"], "enjoy の後ろに続く動詞は、to を使う形ではありません。", "enjoy の後ろは、不定詞ではなく動名詞（ing形）を使います。swim は m を重ねて swimming にします。"],
  ["s4-12", "4", "動名詞", "Thank you for [help] me.", "私を手伝ってくれてありがとう。", ["helping"], "前置詞 for の後ろに動詞を置くとき、どんな形にしますか？", "前置詞 for の後ろの動詞は、動名詞（ing形）の helping にします。", ["Thank you for your help."]],
  ["s4-13", "4", "助動詞", "You must [are] quiet here.", "ここでは静かにしなければなりません。", ["be", "keep", "stay", "remain"], "助動詞の後ろの動詞は、いつも同じ形です。are の元の形は何ですか？", "助動詞 must の後ろは動詞の原形です。are の原形は be です。"],
  ["s4-14", "4", "助動詞", "Tom can [speaks] Japanese.", "トムは日本語を話せます。", ["speak"], "主語は三人称単数ですが、can があるとき動詞はどうなりますか？", "助動詞 can の後ろは、主語が三人称単数でも動詞の原形の speak にします。"],
  ["s4-15", "4", "助動詞", "Yumi [have] to get up early every morning.", "ユミは毎朝、早く起きなければなりません。", ["has", "needs"], "「～しなければならない」の表現も、主語に合わせて形が変わります。", "主語 Yumi は三人称単数なので、have to は has to になります。", ["Yumi must get up early every morning."]],
  ["s4-16", "4", "前置詞", "My birthday is [in] May 5.", "私の誕生日は5月5日です。", ["on", ""], "月だけのときと、日付まで言うときでは、使う前置詞がちがいます。", "日付の前には on を使います。in は in May のように、月だけを言うときに使います。"],
  ["s4-17", "4", "前置詞", "School starts [on] eight thirty.", "学校は8時30分に始まります。", ["at"], "日付や曜日ではなく、時刻の前に置く前置詞は何ですか？", "時刻の前には at を使います。on は曜日や日付の前に使います。"],
  ["s4-18", "4", "前置詞", "I'm waiting [to] the bus.", "私はバスを待っています。", ["for"], "「～を待つ」は、wait と前置詞の決まった組み合わせで表します。", "「～を待つ」は wait for ～ で表します。"],
  ["s4-19", "4", "接続詞", "I was tired, [but] I went to bed early.", "私は疲れていたので、早く寝ました。", ["so", "and so", "and"], "前の文と後ろの文は、「しかし」の関係ですか？", "疲れていたことが理由で、早く寝たことが結果です。結果をつなぐときは so（だから）を使います。"],
  ["s4-20", "4", "接続詞", "[If] I got home, my mother was cooking.", "私が家に着いたとき、母は料理をしていました。", ["When", "As"], "「もし」の話ですか、それとも「そのとき」の話ですか？", "「～したとき」は When で表します。If は「もし～なら」という意味です。"],
  ["s4-21", "4", "過去形", "I [visit] my grandmother last Sunday.", "私はこの前の日曜日に祖母を訪ねました。", ["visited"], "last Sunday は、いつのことを表していますか？", "last Sunday（この前の日曜日）は過去のことなので、動詞は過去形の visited にします。"],
  ["s4-22", "4", "過去形", "She [buyed] a nice T-shirt at the store yesterday.", "彼女は昨日、お店ですてきなTシャツを買いました。", ["bought"], "この動詞は、ed をつけない特別な過去形になります。", "buy は不規則動詞で、過去形は buyed ではなく bought です。"],
  ["s4-23", "4", "過去形", "Kenji [writed] a letter to his friend last night.", "ケンジは昨夜、友達に手紙を書きました。", ["wrote"], "この動詞は、ed をつけない特別な過去形になります。", "write は不規則動詞で、過去形は writed ではなく wrote です。"],
  ["s4-24", "4", "進行形", "I [am] playing a computer game when my mother came home.", "母が帰ってきたとき、私はコンピュータゲームをしていました。", ["was"], "「母が帰ってきたとき」は、今ですか、過去ですか？", "came（帰ってきた）と同じ過去の時点でしていたことなので、過去進行形 was playing にします。主語が I なので was です。"],
  ["s4-25", "4", "進行形", "What [are] you doing at eight last night?", "昨夜8時に、あなたは何をしていましたか。", ["were"], "last night は過去です。主語 you に合う過去の be動詞を考えよう。", "last night（昨夜）の8時にしていたことを聞く過去進行形です。主語 you に合わせて were を使います。"],
  ["s4-26", "4", "進行形", "They were [play] soccer in the park then.", "彼らはそのとき公園でサッカーをしていました。", ["playing"], "were のあとに動詞が来ると、「〜していました」になります。動詞の形は？", "「〜していました」は過去進行形で、were のあとは動詞の ing 形にします。play ではなく playing です。"],
  ["s4-27", "4", "比較", "This tower is [more tall] than the other buildings in the city.", "このタワーは、街のほかの建物より高いです。", ["taller", "higher"], "tall のような短い語の比較級は、more を使いますか？", "tall のような短い語は、more ではなく er をつけて比較級にします。more tall ではなく taller です。"],
  ["s4-28", "4", "比較", "This is the [more] interesting book of all.", "これはすべての中で一番面白い本です。", ["most"], "the と of all があります。「一番」を表す形を考えよう。", "「すべての中で一番」は最上級です。interesting のような長い語は、the most interesting にします。"],
  ["s4-29", "4", "不定詞", "I want [build] a big city on Mars in the future.", "私は将来、火星に大きな都市を建てたいです。", ["to build"], "want のあとに動詞を続けるとき、どんな形にしますか？", "「〜したい」は want のあとに「to＋動詞の原形」を続けて、want to build にします。"],
  ["s4-30", "4", "不定詞", "I want [go] to Mars in the future.", "私は将来、火星に行きたいです。", ["to go"], "「〜したい」は want のあとに何を置きますか？", "「〜したい」は want のあとに「to＋動詞の原形」を続けて、want to go にします。"],
  ["s4-31", "4", "不定詞", "I went to the library [study] English.", "私は英語を勉強するために図書館へ行きました。", ["to study", "to learn"], "「〜するために」を表す形を思い出そう。", "「〜するために」は「to＋動詞の原形」で表します。study の前に to を置いて to study にします。"],
  ["s4-32", "4", "動名詞", "When I was young, I enjoyed [to play] computer games every day.", "若いころ、私は毎日コンピュータゲームをして楽しみました。", ["playing"], "enjoy のあとに動詞を続けるとき、どんな形にしますか？", "enjoy（楽しむ）のあとは、to＋動詞ではなく ing 形を続けます。enjoyed playing にします。"],
  ["s4-33", "4", "動名詞", "Ken finished [to do] his homework at nine.", "ケンは9時に宿題を終えました。", ["doing"], "finish のあとに動詞を続けるとき、どんな形にしますか？", "finish（終える）のあとは、to＋動詞ではなく ing 形を続けます。finished doing にします。"],
  ["s4-34", "4", "動名詞", "Thank you for [come] to my concert tonight!", "今夜はコンサートに来てくれてありがとう。", ["coming"], "for のような前置詞のあとに動詞を置くとき、どんな形にしますか？", "前置詞 for のあとに動詞を置くときは ing 形にします。come は e をとって coming にします。"],
  ["s4-35", "4", "助動詞", "Tomorrow is Sunday, so you don't [must] get up early.", "明日は日曜日なので、早く起きなくてもいいですよ。", ["have to", "need to"], "「〜しなくてもよい」を表す形を思い出そう。", "「〜しなくてもよい」は don't have to で表します。must は don't のあとには使いません。"],
  ["s4-36", "4", "助動詞", "You [must to] exercise every morning to stay healthy.", "健康でいるために、毎朝運動しなければなりません。", ["must", "have to", "need to"], "must のあとの動詞は、どんな形ですか？", "must のあとは、to をつけずに動詞の原形を続けます。must to exercise ではなく must exercise です。"],
  ["s4-37", "4", "前置詞", "I am interested [at] space.", "私は宇宙に興味があります。", ["in"], "「〜に興味がある」は、決まった言い方です。", "「〜に興味がある」は be interested in 〜 で表します。前置詞は at ではなく in です。"],
  ["s4-38", "4", "前置詞", "My brother takes care [for] our dog.", "兄は私たちの犬の世話をしています。", ["of"], "「〜の世話をする」は、決まった言い方です。", "「〜の世話をする」は take care of 〜 で表します。前置詞は for ではなく of です。", ["My brother looks after our dog."]],
  ["s4-39", "4", "接続詞", "I'll stay home [but] it rains tomorrow.", "明日雨が降ったら、私は家にいます。", ["if"], "「〜したら」と、条件を表す語を考えよう。", "「明日雨が降ったら」は条件なので、but（しかし）ではなく if（もし〜なら）を使います。"],
  ["s4-40", "4", "接続詞", "[Because] I was young, I lived in Osaka.", "私は若いころ、大阪に住んでいました。", ["When", "While"], "「〜のころ」と、時を表す語を考えよう。", "「若いころ」は時を表すので、Because（〜なので）ではなく When（〜のとき）を使います。"],
  // 3級
  ["s3-01", "3", "現在完了", "I have [live] in this town for ten years.", "私はこの町に10年間住んでいます。", ["lived", "been living"], "have の後ろの動詞は、どんな形にしますか？", "前から今まで続いていることは、現在完了〈have＋過去分詞〉で表します。live の過去分詞は lived です。"],
  ["s3-02", "3", "現在完了", "She has [went] to Canada twice.", "彼女はカナダに2回行ったことがあります。", ["been", "traveled", "travelled"], "「行ったことがある」という経験は、go ではない動詞の過去分詞で表します。", "「～に行ったことがある」は have been to ～ で表します。has gone to ～ は「行ってしまって、今ここにいない」という意味になります。", ["She has visited Canada twice."]],
  ["s3-03", "3", "現在完了", "Ken has not finished his homework [already].", "ケンはまだ宿題を終えていません。", ["yet"], "否定文で「まだ」を表す語は何ですか？", "現在完了の否定文で「まだ（～ない）」と言うときは yet を文の終わりに置きます。already は「すでに」という意味です。"],
  ["s3-04", "3", "現在完了", "We have known each other [since] five years.", "私たちは知り合って5年になります。", ["for"], "five years は、始まった時ですか、それとも続いている長さですか？", "five years は期間の長さなので for を使います。since は since 2020 のように、始まった時を表す語の前に置きます。"],
  ["s3-05", "3", "受動態", "This bridge was [build] fifty years ago.", "この橋は50年前に造られました。", ["built", "made", "constructed"], "「～された」は、be動詞とどんな形の動詞で表しますか？", "「～された」は受動態〈be動詞＋過去分詞〉で表します。build の過去分詞は built です。"],
  ["s3-06", "3", "受動態", "English is [speaking] in many countries.", "英語は多くの国で話されています。", ["spoken"], "英語は「話す」側ですか、「話される」側ですか？", "「話されている」は受動態なので、is の後ろは ing形ではなく過去分詞の spoken にします。"],
  ["s3-07", "3", "受動態", "These pictures were taken [from] my uncle.", "これらの写真は、私のおじによって撮られました。", ["by"], "受動態で「～によって」を表す前置詞は何ですか？", "受動態の文で「だれによって」されたのかを表すときは by を使います。"],
  ["s3-08", "3", "関係代名詞", "I have a friend [which] lives in London.", "私にはロンドンに住んでいる友だちがいます。", ["who", "that"], "説明しているのは、人ですか、物ですか？", "説明する名詞 a friend は人なので、関係代名詞は who（または that）を使います。which は物や動物に使います。", ["I have a friend living in London."]],
  ["s3-09", "3", "関係代名詞", "The boy who is playing soccer over there [are] my brother.", "あそこでサッカーをしている男の子は、私の弟です。", ["is"], "長い主語です。中心になる名詞はどれですか？", "who から over there までは The boy の説明です。文の主語は The boy（1人）なので、動詞は is にします。"],
  ["s3-10", "3", "関係代名詞", "This is the camera [who] my father gave me.", "これは父が私にくれたカメラです。", ["which", "that", ""], "説明しているのは、人ですか、物ですか？", "説明する名詞 the camera は物なので、関係代名詞は which（または that）を使います。この文では省略もできます。"],
  ["s3-11", "3", "接続詞", "[Because] it was raining, we played soccer outside.", "雨が降っていましたが、私たちは外でサッカーをしました。", ["Although", "Though", "Even though", "While"], "雨は、外でサッカーをした理由ですか？", "「～だけれども」と、予想とちがう内容をつなぐときは Although（Though）を使います。Because は理由を表します。"],
  ["s3-12", "3", "接続詞", "Please call me when you [will arrive] at the station.", "駅に着いたら、私に電話してください。", ["arrive", "have arrived"], "「～するとき」を表す when の中では、未来のことをどの形で表しますか？", "時を表す when の中では、未来のことも will を使わず現在形の arrive で表します。", ["Please call me when you get to the station.", "Please call me when you reach the station."]],
  ["s3-13", "3", "間接疑問文", "Do you know where [does he live]?", "あなたは、彼がどこに住んでいるか知っていますか。", ["he lives", "he is living", "he's living"], "文の中に入った疑問文は、ふつうの文の語順になります。となりの語もいっしょに選んで直そう。", "文の中に入った疑問文（間接疑問文）は〈疑問詞＋主語＋動詞〉の語順です。does を使わず、where he lives とします。"],
  ["s3-14", "3", "間接疑問文", "I don't know what [is this].", "これが何か、私にはわかりません。", ["this is"], "what の後ろの語順に注目しよう。直接たずねている文ではありません。", "文の中に入った疑問文は〈疑問詞＋主語＋動詞〉の語順なので、what this is になります。"],
  ["s3-15", "3", "間接疑問文", "Please tell me how [can I] get to the station.", "駅への行き方を私に教えてください。", ["I can"], "how の後ろは、たずねる文の語順のままでよいですか？", "tell me の後ろに入った疑問文は、主語を先に置いて how I can get の語順にします。how to get と言うこともできます。", ["Please tell me how to get to the station."]],
  ["s3-16", "3", "文型", "The news made us [happily].", "その知らせは、私たちをうれしい気持ちにしました。", ["happy", "glad"], "「人を～の状態にする」と言うとき、最後の語は副詞ですか、形容詞ですか？", "〈make＋人＋形容詞〉で「人を～にする」という意味です。副詞の happily ではなく形容詞の happy を使います。"],
  ["s3-17", "3", "文型", "My father bought [to me] a new bike.", "父は私に新しい自転車を買ってくれました。", ["me"], "「人に物を買う」は、動詞のすぐ後ろに人を置きます。前置詞は必要ですか？", "〈buy＋人＋物〉の語順では、人の前に前置詞を置きません。bought me a new bike になります。", ["My father bought a new bike for me."]],
  ["s3-18", "3", "文型", "He asked me [open] the window.", "彼は私に、窓を開けるように頼みました。", ["to open"], "「人に～するように頼む」は、人の後ろに動詞をどうつなげますか？", "「人に～するように頼む」は〈ask＋人＋to＋動詞の原形〉で表します。open の前に to を入れて asked me to open にします。"],
  ["s3-19", "3", "時制", "When I visited her, she [is] reading a book.", "私が彼女をたずねたとき、彼女は本を読んでいました。", ["was"], "前半の動詞 visited は、いつのことを表していますか？", "前半が過去の話なので、「読んでいた」も過去進行形にして was reading とします。"],
  ["s3-20", "3", "時制", "I [have visited] Nara last year.", "私は去年、奈良を訪れました。", ["visited", "went to"], "last year のように、はっきりした過去の時を言うときに使う形はどれですか？", "last year のような過去の時を表す語があるときは、現在完了ではなく過去形の visited を使います。"],
  ["s3-21", "3", "現在完了", "I have [lose] my keys. I cannot open the door.", "私は鍵をなくしてしまいました。ドアを開けられません。", ["lost"], "have のあとに置く動詞の形を思い出そう。", "「〜してしまった」は現在完了「have＋過去分詞」で表します。lose の過去分詞は lost です。"],
  ["s3-22", "3", "現在完了", "Have you ever [ate] sushi?", "あなたは今までにすしを食べたことがありますか。", ["eaten", "had"], "Have you ever のあとの動詞は、どの形ですか？", "経験をたずねる現在完了は「Have you ever＋過去分詞」です。eat の過去分詞は eaten です（had を使っても言えます）。"],
  ["s3-23", "3", "受動態", "This song [sings] by many people around the world.", "この歌は世界中の多くの人に歌われています。", ["is sung"], "by があります。「〜される」を表す形を考えよう。", "「〜されている」は受動態「be動詞＋過去分詞」で表します。sing の過去分詞は sung なので is sung です。"],
  ["s3-24", "3", "受動態", "This picture was [drew] by a famous artist.", "この絵は有名な画家によって描かれました。", ["drawn", "painted"], "was のあとで「〜された」を表す動詞の形を考えよう。", "受動態は「be動詞＋過去分詞」です。draw の過去分詞は drew ではなく drawn です（絵の具でかいた絵なら painted も使えます）。"],
  ["s3-25", "3", "受動態", "Our cars [use] in many countries.", "私たちの車は多くの国で使われています。", ["are used"], "車は「使う」側ですか、「使われる」側ですか？", "車は人に使われる側なので、受動態「be動詞＋過去分詞」にします。主語 Our cars は複数なので are used です。"],
  ["s3-26", "3", "関係代名詞", "The girl [which] is playing the piano is my sister.", "ピアノを弾いている女の子は私の妹です。", ["who", "that"], "説明している名詞は、人ですか、物ですか？", "説明する名詞 The girl は人なので、関係代名詞は which ではなく who（または that）を使います。"],
  ["s3-27", "3", "関係代名詞", "This is the book [who] my father bought in London.", "これは父がロンドンで買った本です。", ["which", "that"], "説明している名詞は、人ですか、物ですか？", "説明する名詞 the book は物なので、関係代名詞は who ではなく which（または that）を使います。"],
  ["s3-28", "3", "関係代名詞", "People [which] work hard are respected by many others.", "一生懸命働く人は、多くの人から尊敬されます。", ["who", "that"], "説明している名詞 People は、人ですか、物ですか？", "説明する名詞 People は人なので、関係代名詞は which ではなく who（または that）を使います。"],
  ["s3-29", "3", "接続詞", "I stayed home [so] it rained yesterday.", "昨日は雨が降ったので、私は家にいました。", ["because", "since", "as"], "「雨が降った」は、家にいた理由ですか、結果ですか？", "「雨が降った」は家にいた理由です。理由を後ろに続けるときは、so（だから）ではなく because（〜なので）を使います。"],
  ["s3-30", "3", "接続詞", "I will go to bed early [so] I am sleepy.", "私は眠いので、早く寝ます。", ["because", "since", "as"], "「眠い」は、早く寝る理由ですか、結果ですか？", "「眠い」は早く寝る理由です。理由を後ろに続けるときは、so ではなく because（〜なので）を使います。"],
  ["s3-31", "3", "接続詞", "I run every day [although] I want to be healthy.", "私は毎日走っています。健康になりたいからです。", ["because", "since", "as"], "「健康になりたい」は、走ることとどんな関係ですか？", "「健康になりたい」は走る理由です。although（〜だけれども）ではなく、理由を表す because を使います。"],
  ["s3-32", "3", "間接疑問文", "Do you know [how does this AI tool work]?", "あなたは、このAIツールがどのように動くか知っていますか。", ["how this AI tool works"], "文の中に入った疑問文は、どんな語順になりますか？", "Do you know のあとに入る疑問文は、「疑問詞＋主語＋動詞」の順にします。does はいらず、how this AI tool works になります。"],
  ["s3-33", "3", "間接疑問文", "Please tell me [what can we do] for the Earth.", "私たちが地球のために何ができるか教えてください。", ["what we can do"], "tell me のあとに入る疑問文の語順を考えよう。", "tell me のあとに入る疑問文は、「疑問詞＋主語＋動詞」の順にします。what can we do ではなく what we can do です。"],
  ["s3-34", "3", "間接疑問文", "Can you tell me [when does the next train leave]?", "次の電車がいつ出発するか教えてくれますか。", ["when the next train leaves", "when the next train will leave"], "文の中に入った疑問文では、does を使いますか？", "tell me のあとに入る疑問文は、「疑問詞＋主語＋動詞」の順にします。does はいらず、when the next train leaves になります。"],
  ["s3-35", "3", "文型", "Can you show [me to] the book?", "その本を私に見せてくれますか。", ["me"], "「人に物を見せる」は、show のあとに何をどの順でならべますか？", "「人に物を見せる」は show＋人＋物 の順で、show me the book です。人と物の間に to は入れません。"],
  ["s3-36", "3", "文型", "Smart computers can help us [doing] difficult work easily.", "賢いコンピュータは、私たちが難しい仕事を簡単にするのを助けてくれます。", ["do", "to do"], "「人が〜するのを助ける」は help＋人＋どんな形の動詞ですか？", "「人が〜するのを助ける」は help＋人＋動詞の原形（または to＋動詞の原形）で、help us do です。ing 形は使いません。"],
  ["s3-37", "3", "時制", "She [goes] to Kyoto two days ago.", "彼女は2日前に京都へ行きました。", ["went"], "two days ago は、いつのことを表していますか？", "two days ago（2日前）は過去のことなので、goes ではなく過去形の went にします。"],
  ["s3-38", "3", "時制", "Look! It [rains] heavily outside.", "見て！外で激しく雨が降っています。", ["is raining"], "Look! と言っています。今、何が起きているところですか？", "Look!（見て！）とあるので、今まさに降っているところです。現在進行形 is raining にします。"],
  ["s3-39", "3", "時制", "My father [has lived] in this city when he was young.", "父は若いころ、この市に住んでいました。", ["lived"], "when he was young は、いつのことを表していますか？", "when he was young（若いころ）は過去のある時なので、現在完了ではなく過去形の lived にします。"],
  ["s3-40", "3", "時制", "He started working on health problems twenty years ago, and he is still working on them. He [worked] hard for twenty years.", "彼は20年前に健康問題に取り組み始め、今も取り組んでいます。彼は20年間ずっと懸命に働いてきました。", ["has worked", "has been working"], "今も続いていることを「20年間ずっと」と言うとき、どの形にしますか？", "今も続いていて「20年間ずっと〜してきた」と言うときは、現在完了 has worked（または has been working）にします。"],
];

// 答え合わせの計算
const scoutRules = (() => {
  // 短縮形は、もとの形にそろえてくらべる（don't = do not）。's は is・has・所有の見分けがつかないので、そのまま
  const SHORT = { "won't": "will not", "can't": "can not", "cannot": "can not", "shan't": "shall not" };
  const plain = text => String(text).normalize("NFKC").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[.,?!。、？！]/g, " ")
    .split(/\s+/).filter(Boolean).map(w => SHORT[w] || w.replace(/n't$/, " not").replace(/'m$/, " am").replace(/'re$/, " are").replace(/'ve$/, " have").replace(/'ll$/, " will")).join(" ");
  // 英文を語に分ける。前後の記号は、選ぶ語に入れない
  function parse([id, grade, tag, text, ja, fixes, hint, point, also = []]) {
    const open = text.indexOf("["), close = text.indexOf("]"), words = [];
    let from = -1, to = -1;
    text.split(" ").forEach((raw, i) => {
      if (raw.includes("[")) from = i;
      if (raw.includes("]")) to = i;
      const bare = raw.replace(/[[\]]/g, ""), m = bare === "Mr." ? [, bare, ""] : bare.match(/^(.*?)([.,?!]*)$/);
      words.push({ text: m[1], after: m[2] });
    });
    const put = fix => (text.slice(0, open) + fix + text.slice(close + 1)).replace(/ +/g, " ").trim();
    const answers = [...fixes.map(put), ...also];
    return { id, grade, tag, ja, hint, point, words, from, to, wrong: text.replace(/[[\]]/g, ""), fix: fixes[0], answer: answers[0], answers, before: text.slice(0, open), rest: text.slice(close + 1) };
  }
  // from〜to 番目の語を input に直した文
  const replace = (q, from, to, input) => [...q.words.slice(0, from).map(w => w.text + w.after), input.trim() + q.words[to].after, ...q.words.slice(to + 1).map(w => w.text + w.after)].join(" ");
  // "ok"：正しい文になった・"fix"：場所は合っている・"place"：場所がちがう・"same"：何も変えていない・"empty"：何も書いていない
  function judge(q, from, to, input) {
    if (!plain(input)) return "empty";
    const now = plain(replace(q, from, to, input));
    if (now === plain(q.wrong)) return "same";
    if (q.answers.some(a => plain(a) === now)) return "ok";
    return from <= q.to && to >= q.from ? "fix" : "place";
  }
  return { plain, parse, replace, judge };
})();
