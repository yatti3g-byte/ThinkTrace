// ThreeStep の問題データ（全150問）
//
// 1問の項目
//   id           "g5-1" のように「g + 級 + 番号」。一度公開したら変えない（学習記録のキーになる）
//   grade        "5" | "4" | "3"
//   icon, topic  カードと問題の上に出るアイコンとテーマ名
//   grammar      本文に出てくる文法だけを書く
//   sentences    英文3文
//   slashes      sentences を「 / 」で区切ったもの。/ を外すと sentences と一致させる
//   translations 1文ずつの和訳
//   question     英語の質問
//   choices      選択肢3つ（表示順は毎回シャッフルされる）
//   answerIndex  正解の位置（0〜2）
//   evidence     答えの根拠になる文の番号（0〜2、必要最小限）
//   multiSentence 複数の文をつなげないと答えを決められない問題だけ true（省略時は false）
//   keywords     カギになる単語 { word, meaning }
//
// 変更したら、リポジトリのルートで node tools/check-questions.mjs を実行して確認する。
const QUESTIONS = [
  // ==================== 英検5級（50問） ====================
  {
    id: "g5-1", grade: "5", icon: "🚀", topic: "宇宙開発・次世代技術",
    grammar: ["現在形", "can", "want to"],
    sentences: [
      "I like rockets.",
      "They can go into space.",
      "I want to build more of them."
    ],
    slashes: [
      "I like / rockets.",
      "They can go / into space.",
      "I want to build / more of them."
    ],
    translations: [
      "私はロケットが好きです。",
      "それらは宇宙へ行くことができます。",
      "私はそれをもっとたくさん作りたいです。"
    ],
    question: "What does the speaker want to build?",
    choices: ["More rockets.", "Trips into space.", "A rocket school."],
    answerIndex: 0,
    evidence: [0, 2],
    multiSentence: true,
    keywords: [{ word: "space", meaning: "宇宙" }, { word: "build", meaning: "〜を作る、建てる" }]
  },
  {
    id: "g5-2", grade: "5", icon: "🎤", topic: "音楽活動・ライブ表現",
    grammar: ["現在形", "複数形"],
    sentences: [
      "I love music.",
      "I sing songs for many people.",
      "People enjoy my concerts."
    ],
    slashes: [
      "I love / music.",
      "I sing songs / for many people.",
      "People enjoy / my concerts."
    ],
    translations: [
      "私は音楽が大好きです。",
      "私はたくさんの人々のために歌を歌います。",
      "人々は私のコンサートを楽しみます。"
    ],
    question: "What do people do at the speaker's concerts?",
    choices: ["They enjoy the concerts.", "They sing songs for the speaker.", "They play music with the speaker."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "sing", meaning: "歌う" }, { word: "enjoy", meaning: "〜を楽しむ" }]
  },
  {
    id: "g5-3", grade: "5", icon: "⚾", topic: "プロスポーツ・日々の練習",
    grammar: ["現在形", "every day", "want to"],
    sentences: [
      "I play baseball every day.",
      "I practice hard every day.",
      "I want to be a great player."
    ],
    slashes: [
      "I play baseball / every day.",
      "I practice hard / every day.",
      "I want to be / a great player."
    ],
    translations: [
      "私は毎日野球をします。",
      "私は毎日一生懸命練習します。",
      "私は素晴らしい選手になりたいです。"
    ],
    question: "How often does the speaker practice?",
    choices: ["Seven days a week.", "Once a week.", "Only on Sunday."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "practice", meaning: "練習する" }, { word: "great", meaning: "素晴らしい、偉大な" }]
  },
  {
    id: "g5-4", grade: "5", icon: "📚", topic: "読書習慣・知識の吸収",
    grammar: ["be動詞", "代名詞", "現在形"],
    sentences: [
      "Books are important.",
      "I read them every day.",
      "I learn new things from them."
    ],
    slashes: [
      "Books are / important.",
      "I read them / every day.",
      "I learn new things / from them."
    ],
    translations: [
      "本は大切です。",
      "私は毎日それら（本）を読みます。",
      "私はそれらから新しいことを学びます。"
    ],
    question: "When does the speaker read books?",
    choices: ["Each day.", "Before bed.", "On weekends."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "important", meaning: "大切な、重要な" }, { word: "learn", meaning: "学ぶ" }]
  },
  {
    id: "g5-5", grade: "5", icon: "⚽", topic: "チーム競技・協力プレイ",
    grammar: ["with", "can", "現在形"],
    sentences: [
      "I play soccer with my team.",
      "We work hard together.",
      "We can win a lot of games."
    ],
    slashes: [
      "I play soccer / with my team.",
      "We work hard / together.",
      "We can win / a lot of games."
    ],
    translations: [
      "私はチームと一緒にサッカーをします。",
      "私たちは一緒に一生懸命努力します。",
      "私たちはたくさんの試合に勝つことができます。"
    ],
    question: "How does the team work?",
    choices: ["They work hard together.", "They work hard alone.", "They work slowly together."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "together", meaning: "一緒に" }, { word: "a lot of ~", meaning: "たくさんの〜" }]
  },
  {
    id: "g5-6", grade: "5", icon: "📈", topic: "長期投資・情報収集",
    grammar: ["現在形", "複数形", "for"],
    sentences: [
      "I read many books.",
      "They teach me new ideas.",
      "Books are important for success."
    ],
    slashes: [
      "I read / many books.",
      "They teach me / new ideas.",
      "Books are important / for success."
    ],
    translations: [
      "私はたくさんの本を読みます。",
      "それらは私に新しい考えを教えてくれます。",
      "本は成功のために大切です。"
    ],
    question: "What is important for success?",
    choices: ["Books.", "New games.", "Teachers."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "teach", meaning: "教える" }, { word: "success", meaning: "成功" }]
  },
  {
    id: "g5-7", grade: "5", icon: "🎹", topic: "楽曲制作・ファンとの交流",
    grammar: ["現在形", "every day", "複数形"],
    sentences: [
      "Music helps people.",
      "I sing every day.",
      "Many fans enjoy my songs."
    ],
    slashes: [
      "Music helps / people.",
      "I sing / every day.",
      "Many fans enjoy / my songs."
    ],
    translations: [
      "音楽は人々を助けます。",
      "私は毎日歌います。",
      "たくさんのファンが私の歌を楽しみます。"
    ],
    question: "Who enjoys the speaker's songs?",
    choices: ["A lot of fans.", "Music teachers.", "Only the people at home."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "enjoy", meaning: "〜を楽しむ" }, { word: "song", meaning: "歌" }]
  },
  {
    id: "g5-8", grade: "5", icon: "🎾", topic: "国際大会・朝練の習慣",
    grammar: ["現在形", "前置詞"],
    sentences: [
      "I play tennis around the world.",
      "I practice hard every morning.",
      "I have a big dream."
    ],
    slashes: [
      "I play tennis / around the world.",
      "I practice hard / every morning.",
      "I have / a big dream."
    ],
    translations: [
      "私は世界中でテニスをします。",
      "私は毎朝一生懸命練習します。",
      "私には大きな夢があります。"
    ],
    question: "Where does the speaker play tennis?",
    choices: ["In many countries.", "Every morning at home.", "In one big city."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "around the world", meaning: "世界中で" }, { word: "dream", meaning: "夢" }]
  },
  {
    id: "g5-9", grade: "5", icon: "🎶", topic: "歌唱表現・音楽の共有",
    grammar: ["like ～ing", "want to", "with"],
    sentences: [
      "I love singing.",
      "Music is fun for me.",
      "I want to share my songs with everyone."
    ],
    slashes: [
      "I love / singing.",
      "Music is fun / for me.",
      "I want to share / my songs / with everyone."
    ],
    translations: [
      "私は歌うことが大好きです。",
      "音楽は私にとって楽しいです。",
      "私はみんなと私の歌を分かち合いたいです。"
    ],
    question: "What does the speaker want to share with everyone?",
    choices: ["Their music.", "Music lessons.", "Fun games."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "share", meaning: "分かち合う、共有する" }, { word: "everyone", meaning: "みんな" }]
  },
  {
    id: "g5-10", grade: "5", icon: "🌐", topic: "情報技術・日常の利便性",
    grammar: ["be動詞", "代名詞", "前置詞"],
    sentences: [
      "Computers are useful tools.",
      "People use them every day.",
      "They help us at work and at school."
    ],
    slashes: [
      "Computers are / useful tools.",
      "People use them / every day.",
      "They help us / at work and at school."
    ],
    translations: [
      "コンピュータは便利な道具です。",
      "人々は毎日それらを使います。",
      "それらは仕事や学校で私たちを助けてくれます。"
    ],
    question: "Where do computers help us?",
    choices: ["At our jobs and in class.", "Only at school at night.", "Only at work on Sunday."],
    answerIndex: 0,
    evidence: [0, 2],
    multiSentence: true,
    keywords: [{ word: "useful", meaning: "便利な、役に立つ" }, { word: "tool", meaning: "道具" }]
  },
  {
    id: "g5-11", grade: "5", icon: "🚀", topic: "新型ロケット設計・宇宙旅行",
    grammar: ["現在進行形", "疑問詞", "can"],
    sentences: [
      "I am designing a new rocket now.",
      "What are people expecting from space travel?",
      "It can help many people."
    ],
    slashes: [
      "I am designing / a new rocket / now.",
      "What are people expecting / from space travel?",
      "It can help / many people."
    ],
    translations: [
      "私は今、新しいロケットを設計しています。",
      "人々は宇宙旅行に何を期待しているのでしょうか。",
      "それは多くの人々の役に立つことができます。"
    ],
    question: "What is the speaker doing now?",
    choices: ["Planning a rocket.", "Traveling to space.", "Buying a new rocket."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "design", meaning: "設計する、デザインする" }, { word: "expect", meaning: "期待する" }]
  },
  {
    id: "g5-12", grade: "5", icon: "🎤", topic: "新曲制作・リスナーとの絆",
    grammar: ["現在進行形", "疑問詞", "現在形"],
    sentences: [
      "I am writing a new song today.",
      "Who is listening to my music now?",
      "I have many fans."
    ],
    slashes: [
      "I am writing / a new song / today.",
      "Who is listening to my music / now?",
      "I have / many fans."
    ],
    translations: [
      "私は今日、新しい曲を書いています。",
      "今、誰が私の音楽を聴いているのでしょうか。",
      "私にはたくさんのファンがいます。"
    ],
    question: "What is the speaker writing today?",
    choices: ["Some new music.", "A letter to fans.", "A list of listeners."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "write", meaning: "書く、作曲する" }, { word: "listen to ~", meaning: "〜を聴く" }]
  },
  {
    id: "g5-13", grade: "5", icon: "⚾", topic: "試合前調整・チーム練習",
    grammar: ["現在進行形", "疑問詞"],
    sentences: [
      "I am practicing on the field now.",
      "Where are my teammates training today?",
      "We are getting ready for the game."
    ],
    slashes: [
      "I am practicing / on the field / now.",
      "Where are my teammates training / today?",
      "We are getting ready / for the game."
    ],
    translations: [
      "私は今、フィールドで練習しています。",
      "チームメイトたちは今日どこでトレーニングしているのかな。",
      "私たちは試合の準備をしています。"
    ],
    question: "What is the speaker doing now?",
    choices: ["Practicing for a game.", "Reading in the classroom.", "Watching a game at home."],
    answerIndex: 0,
    evidence: [0,  2],
    multiSentence: true,
    keywords: [{ word: "field", meaning: "グラウンド、競技場" }, { word: "get ready for ~", meaning: "〜の準備をする" }]
  },
  {
    id: "g5-14", grade: "5", icon: "📚", topic: "愛読書・学びの共有",
    grammar: ["現在進行形", "疑問詞"],
    sentences: [
      "I am reading an interesting book now.",
      "What can we learn from great books?",
      "They can teach us many things."
    ],
    slashes: [
      "I am reading / an interesting book / now.",
      "What can we learn / from great books?",
      "They can teach us / many things."
    ],
    translations: [
      "私は今、面白い本を読んでいます。",
      "素晴らしい本から私たちは何を学べるでしょうか。",
      "それらは私たちに多くのことを教えてくれます。"
    ],
    question: "What can great books do for us?",
    choices: ["Help us learn a lot.", "Give us many friends.", "Tell us about school."],
    answerIndex: 0,
    evidence: [1,  2],
    multiSentence: true,
    keywords: [{ word: "interesting", meaning: "面白い、興味深い" }, { word: "learn from ~", meaning: "〜から学ぶ" }]
  },
  {
    id: "g5-15", grade: "5", icon: "⚽", topic: "公式戦・サポーターの応援",
    grammar: ["現在進行形", "疑問詞"],
    sentences: [
      "I am playing soccer with my team.",
      "Who is cheering for us today?",
      "We are trying our best."
    ],
    slashes: [
      "I am playing soccer / with my team.",
      "Who is cheering for us / today?",
      "We are trying / our best."
    ],
    translations: [
      "私はチームと一緒にサッカーをしています。",
      "今日、誰が私たちを応援してくれているでしょうか。",
      "私たちはベストを尽くしています。"
    ],
    question: "What is the team doing?",
    choices: ["Trying their best.", "Cheering for other teams.", "Watching a soccer game."],
    answerIndex: 0,
    evidence: [0, 2],
    multiSentence: true,
    keywords: [{ word: "cheer for ~", meaning: "〜を応援する" }, { word: "try one's best", meaning: "ベストを尽くす" }]
  },
  {
    id: "g5-16", grade: "5", icon: "🎹", topic: "開演直前・ステージ準備",
    grammar: ["現在進行形", "疑問詞"],
    sentences: [
      "I am preparing for a concert now.",
      "When does the show start?",
      "Many people are waiting for it."
    ],
    slashes: [
      "I am preparing / for a concert / now.",
      "When does the show start?",
      "Many people / are waiting for it."
    ],
    translations: [
      "私は今、コンサートの準備をしています。",
      "ショーはいつ始まるのでしょうか。",
      "多くの人々がそれを待っています。"
    ],
    question: "What are many people waiting for?",
    choices: ["The concert.", "A new song.", "Concert tickets."],
    answerIndex: 0,
    evidence: [0,  1,  2],
    multiSentence: true,
    keywords: [{ word: "prepare for ~", meaning: "〜の準備をする" }, { word: "wait for ~", meaning: "〜を待つ" }]
  },
  {
    id: "g5-17", grade: "5", icon: "📈", topic: "企業分析・投資の仕組み",
    grammar: ["現在進行形", "現在形", "want to"],
    sentences: [
      "I am studying a company now.",
      "Many people invest in businesses.",
      "They want to make more money."
    ],
    slashes: [
      "I am studying / a company / now.",
      "Many people / invest in businesses.",
      "They want to / make more money."
    ],
    translations: [
      "私は今、ある企業について調べています。",
      "多くの人がビジネスに投資しています。",
      "彼らはお金をもっと増やしたいのです。"
    ],
    question: "Why do people invest in businesses?",
    choices: ["They want more money.", "They want to study a company.", "They want to work at a company."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "invest", meaning: "投資する" }, { word: "company", meaning: "会社、企業" }]
  },
  {
    id: "g5-18", grade: "5", icon: "🎨", topic: "色彩表現・アート制作",
    grammar: ["like ～ing", "can", "現在形"],
    sentences: [
      "I like painting pictures.",
      "Colors can show our feelings.",
      "Many people look at my art and smile."
    ],
    slashes: [
      "I like / painting pictures.",
      "Colors can show / our feelings.",
      "Many people look at my art / and smile."
    ],
    translations: [
      "私は絵を描くことが好きです。",
      "色は私たちの気持ちを表すことができます。",
      "多くの人が私のアートを見て笑顔になります。"
    ],
    question: "What can colors show?",
    choices: ["How we feel.", "Our art lessons.", "People's smiles."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "feeling", meaning: "気持ち、感情" }, { word: "smile", meaning: "笑顔になる" }]
  },
  {
    id: "g5-19", grade: "5", icon: "🍳", topic: "料理研究・食の喜び",
    grammar: ["現在形", "for", "三人称単数"],
    sentences: [
      "I cook dinner every evening.",
      "Fresh vegetables are good for our health.",
      "Everyone likes delicious food."
    ],
    slashes: [
      "I cook dinner / every evening.",
      "Fresh vegetables are good / for our health.",
      "Everyone likes / delicious food."
    ],
    translations: [
      "私は毎晩夕食を作ります。",
      "新鮮な野菜は私たちの健康に良いです。",
      "みんなおいしい食べ物が好きです。"
    ],
    question: "What does the speaker do every evening?",
    choices: ["Makes dinner.", "Eats fresh vegetables.", "Buys sweet snacks."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "fresh", meaning: "新鮮な" }, { word: "health", meaning: "健康" }]
  },
  {
    id: "g5-20", grade: "5", icon: "🌱", topic: "自然環境・植林活動",
    grammar: ["現在形", "need", "let's"],
    sentences: [
      "Trees clean the air.",
      "Animals need clean forests.",
      "Let's protect our green planet."
    ],
    slashes: [
      "Trees clean / the air.",
      "Animals need / clean forests.",
      "Let's protect / our green planet."
    ],
    translations: [
      "木々は空気をきれいにします。",
      "動物たちにはきれいな森が必要です。",
      "私たちの緑の惑星を守りましょう。"
    ],
    question: "Who needs clean forests?",
    choices: ["Animals.", "Trees.", "People in cities."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "forest", meaning: "森" }, { word: "protect", meaning: "守る、保護する" }]
  },
  {
    id: "g5-21", grade: "5", icon: "🏃", topic: "陸上競技・毎日の習慣",
    grammar: ["現在形", "現在進行形", "want to"],
    sentences: [
      "I run in the park every morning.",
      "My body is getting strong.",
      "I want to win a big race next year."
    ],
    slashes: [
      "I run / in the park / every morning.",
      "My body / is getting strong.",
      "I want to win a big race / next year."
    ],
    translations: [
      "私は毎朝公園を走ります。",
      "私の体は強くなってきています。",
      "私は来年、大きなレースで勝ちたいです。"
    ],
    question: "When does the speaker run in the park?",
    choices: ["Each morning.", "Every evening.", "Next year."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "body", meaning: "体" }, { word: "race", meaning: "レース、競走" }]
  },
  {
    id: "g5-22", grade: "5", icon: "🔬", topic: "理科実験・自然の不思議",
    grammar: ["be動詞", "疑問詞", "like to"],
    sentences: [
      "Science is very interesting.",
      "Why does the moon change its shape?",
      "I like to find answers in my lab."
    ],
    slashes: [
      "Science is / very interesting.",
      "Why does the moon change / its shape?",
      "I like to find answers / in my lab."
    ],
    translations: [
      "科学はとても面白いです。",
      "なぜ月は形を変えるのでしょうか。",
      "私は研究室で答えを見つけるのが好きです。"
    ],
    question: "Where does the speaker like to find answers?",
    choices: ["In the lab.", "On the moon.", "In science class."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "shape", meaning: "形" }, { word: "answer", meaning: "答え" }]
  },
  {
    id: "g5-23", grade: "5", icon: "📷", topic: "写真撮影・旅の記録",
    grammar: ["現在形", "前置詞", "can"],
    sentences: [
      "I take photos of wild animals.",
      "I travel around the world with my camera.",
      "Pictures can tell wonderful stories."
    ],
    slashes: [
      "I take photos / of wild animals.",
      "I travel around the world / with my camera.",
      "Pictures can tell / wonderful stories."
    ],
    translations: [
      "私は野生動物の写真を撮ります。",
      "私はカメラを持って世界中を旅します。",
      "写真は素晴らしい物語を語ることができます。"
    ],
    question: "What does the speaker take photos of?",
    choices: ["Animals in nature.", "People around the world.", "Wonderful cameras."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "wild", meaning: "野生の" }, { word: "wonderful", meaning: "素晴らしい" }]
  },
  {
    id: "g5-24", grade: "5", icon: "🏥", topic: "医療支援・地域の健康",
    grammar: ["現在形", "前置詞", "want to"],
    sentences: [
      "I work at a small hospital.",
      "Many sick people come to see me.",
      "I want to help everyone."
    ],
    slashes: [
      "I work / at a small hospital.",
      "Many sick people / come to see me.",
      "I want to help / everyone."
    ],
    translations: [
      "私は小さな病院で働いています。",
      "多くの病気の人々が私に会いに来ます。",
      "私はみんなを助けたいです。"
    ],
    question: "What does the speaker want to do?",
    choices: ["Help all the people.", "Work at a big hospital.", "See a doctor."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "hospital", meaning: "病院" }, { word: "sick", meaning: "病気の" }]
  },
  {
    id: "g5-25", grade: "5", icon: "✈️", topic: "空の旅・世界のつながり",
    grammar: ["現在形", "前置詞", "enjoy ～ing"],
    sentences: [
      "I fly big airplanes across the ocean.",
      "The sky above the clouds is always blue.",
      "I enjoy connecting different countries."
    ],
    slashes: [
      "I fly big airplanes / across the ocean.",
      "The sky above the clouds / is always blue.",
      "I enjoy connecting / different countries."
    ],
    translations: [
      "私は海を越えて大きな飛行機を操縦します。",
      "雲の上の空はいつも青いです。",
      "私は異なる国々をつなぐことを楽しんでいます。"
    ],
    question: "What does the speaker fly?",
    choices: ["Large planes.", "Small boats.", "Blue birds."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "ocean", meaning: "海、大洋" }, { word: "cloud", meaning: "雲" }]
  },
  {
    id: "g5-26", grade: "5", icon: "📖", topic: "物語創作・想像の世界",
    grammar: ["現在形", "for", "before"],
    sentences: [
      "I write funny stories for children.",
      "Kids read my books before bed.",
      "A good story brings sweet dreams."
    ],
    slashes: [
      "I write funny stories / for children.",
      "Kids read my books / before bed.",
      "A good story brings / sweet dreams."
    ],
    translations: [
      "私は子供たちのために楽しい物語を書きます。",
      "子供たちは寝る前に私の本を読みます。",
      "良い物語は素敵な夢をもたらします。"
    ],
    question: "When do kids read the speaker's books?",
    choices: ["At bedtime.", "After school.", "In their dreams."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "funny", meaning: "楽しい、面白い" }, { word: "before", meaning: "〜の前に" }]
  },
  {
    id: "g5-27", grade: "5", icon: "🏊", topic: "水泳競技・日々の努力",
    grammar: ["現在形", "every day", "want to"],
    sentences: [
      "I swim in the pool every day.",
      "The water feels cool and nice.",
      "I want to win a gold medal."
    ],
    slashes: [
      "I swim in the pool / every day.",
      "The water feels / cool and nice.",
      "I want to win / a gold medal."
    ],
    translations: [
      "私は毎日プールで泳ぎます。",
      "水は涼しくて気持ちが良いです。",
      "私は金メダルを取りたいです。"
    ],
    question: "What does the speaker want to win?",
    choices: ["First place.", "A new pool.", "A cool drink."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "cool", meaning: "涼しい" }, { word: "medal", meaning: "メダル" }]
  },
  {
    id: "g5-28", grade: "5", icon: "🏛️", topic: "都市建築・快適な空間",
    grammar: ["現在形", "need", "and"],
    sentences: [
      "I design houses and schools.",
      "People need safe and warm places.",
      "Good buildings are beautiful."
    ],
    slashes: [
      "I design / houses and schools.",
      "People need / safe and warm places.",
      "Good buildings / are beautiful."
    ],
    translations: [
      "私は家や学校を設計します。",
      "人々には安全で暖かい場所が必要です。",
      "良い建物は美しいです。"
    ],
    question: "What does the speaker design?",
    choices: ["Homes and schools.", "Parks and schools.", "Houses and hospitals."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "safe", meaning: "安全な" }, { word: "building", meaning: "建物" }]
  },
  {
    id: "g5-29", grade: "5", icon: "🌾", topic: "農業・自然の恵み",
    grammar: ["現在形", "for", "let's"],
    sentences: [
      "I grow rice and vegetables on my farm.",
      "Sun and rain are good for the plants.",
      "Let's thank nature for our food."
    ],
    slashes: [
      "I grow rice and vegetables / on my farm.",
      "Sun and rain are good / for the plants.",
      "Let's thank nature / for our food."
    ],
    translations: [
      "私は農場で米や野菜を育てています。",
      "太陽と雨は植物にとって良いものです。",
      "食べ物について自然に感謝しましょう。"
    ],
    question: "What is good for the plants?",
    choices: ["Sunlight and rain.", "Rice and vegetables.", "Nature and food."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "plant", meaning: "植物" }, { word: "nature", meaning: "自然" }]
  },
  {
    id: "g5-30", grade: "5", icon: "🎻", topic: "クラシック音楽・調和",
    grammar: ["現在形", "前置詞", "and"],
    sentences: [
      "I play the violin in an orchestra.",
      "Many musicians play together on stage.",
      "We listen to each other, and our music sounds great."
    ],
    slashes: [
      "I play the violin / in an orchestra.",
      "Many musicians play together / on stage.",
      "We listen to each other, / and our music sounds great."
    ],
    translations: [
      "私はオーケストラでバイオリンを弾きます。",
      "多くの音楽家がステージで一緒に演奏します。",
      "私たちはお互いの音を聴き、私たちの音楽は素晴らしく響きます。"
    ],
    question: "How does their music sound?",
    choices: ["Very good.", "Very loud.", "Very sad."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "stage", meaning: "舞台、ステージ" }, { word: "each other", meaning: "お互い" }]
  },


  {
    id: "g5-31", grade: "5", icon: "🌱", topic: "学校の花だん・昼食づくり",
    grammar: ["現在形", "複数形", "前置詞"],
    sentences: [
      "Our class has a garden at school.",
      "We grow tomatoes and carrots there.",
      "We put them in our lunch boxes."
    ],
    slashes: [
      "Our class has / a garden at school.",
      "We grow / tomatoes and carrots / there.",
      "We put them / in our lunch boxes."
    ],
    translations: [
      "私たちのクラスには学校に花だんがあります。",
      "私たちはそこでトマトとにんじんを育てています。",
      "私たちはそれらを昼食のお弁当箱に入れます。"
    ],
    question: "What do the students put in their lunch boxes?",
    choices: ["Two kinds of vegetables.", "Apples and oranges.", "Bread and cheese."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "garden", meaning: "庭、花だん" }, { word: "carrot", meaning: "にんじん" }]
  },
  {
    id: "g5-32", grade: "5", icon: "🎹", topic: "音楽クラブ・曜日の予定",
    grammar: ["現在形", "前置詞", "so"],
    sentences: [
      "Ken likes the music club.",
      "It meets on Tuesday and Thursday.",
      "He has a piano lesson on Tuesday, so he cannot go then."
    ],
    slashes: [
      "Ken likes / the music club.",
      "It meets / on Tuesday and Thursday.",
      "He has a piano lesson / on Tuesday, / so he cannot go / then."
    ],
    translations: [
      "ケンは音楽クラブが好きです。",
      "そのクラブは火曜日と木曜日に活動します。",
      "彼は火曜日にピアノのレッスンがあるので、その日は行けません。"
    ],
    question: "When does Ken go to the music club?",
    choices: ["On Thursday.", "On Tuesday.", "On Sunday."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "club", meaning: "クラブ、部" }, { word: "piano", meaning: "ピアノ" }]
  },
  {
    id: "g5-33", grade: "5", icon: "🐕", topic: "ペットの世話・家族の役割",
    grammar: ["現在形", "三人称単数", "every ～"],
    sentences: [
      "Rina's dog is Pochi.",
      "Her brother gives Pochi food every morning.",
      "Rina takes him for a walk after school."
    ],
    slashes: [
      "Rina's dog / is Pochi.",
      "Her brother gives Pochi food / every morning.",
      "Rina takes him / for a walk / after school."
    ],
    translations: [
      "リナの犬はポチです。",
      "彼女のお兄さんは毎朝ポチにえさをあげます。",
      "リナは放課後、ポチを散歩に連れて行きます。"
    ],
    question: "Who gives Pochi food every morning?",
    choices: ["Rina's brother.", "Her father.", "Her friend."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "dog", meaning: "犬" }, { word: "morning", meaning: "朝" }]
  },
  {
    id: "g5-34", grade: "5", icon: "🥞", topic: "日曜日の朝食・家族の時間",
    grammar: ["現在形", "複数形", "前置詞"],
    sentences: [
      "Yuta gets up early on Sunday.",
      "His family loves pancakes.",
      "He makes them before breakfast."
    ],
    slashes: [
      "Yuta gets up early / on Sunday.",
      "His family loves / pancakes.",
      "He makes them / before breakfast."
    ],
    translations: [
      "ユウタは日曜日に早起きします。",
      "彼の家族はパンケーキが大好きです。",
      "彼は朝食の前にそれらを作ります。"
    ],
    question: "What does Yuta make before breakfast?",
    choices: ["Pancakes.", "Sandwiches.", "Rice balls."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "early", meaning: "早く、早い" }, { word: "pancake", meaning: "パンケーキ" }]
  },
  {
    id: "g5-35", grade: "5", icon: "🚶", topic: "祖母への訪問・週末の習慣",
    grammar: ["現在形", "前置詞", "every ～"],
    sentences: [
      "Mai's grandmother lives near the station.",
      "Mai visits her every Saturday.",
      "She walks there with her dog."
    ],
    slashes: [
      "Mai's grandmother lives / near the station.",
      "Mai visits her / every Saturday.",
      "She walks there / with her dog."
    ],
    translations: [
      "マイのおばあさんは駅の近くに住んでいます。",
      "マイは毎週土曜日におばあさんを訪ねます。",
      "彼女は犬と一緒に歩いてそこへ行きます。"
    ],
    question: "How does Mai go to her grandmother's house?",
    choices: ["On foot.", "By bus.", "By train."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "station", meaning: "駅" }, { word: "Saturday", meaning: "土曜日" }]
  },
  {
    id: "g5-36", grade: "5", icon: "📚", topic: "昼休みの会話・好きな物語",
    grammar: ["現在形", "複数形", "前置詞"],
    sentences: [
      "At lunch, Sora sits with his friends.",
      "They talk about their favorite books.",
      "Today, Sora tells them about a story with a cat."
    ],
    slashes: [
      "At lunch, / Sora sits / with his friends.",
      "They talk / about their favorite books.",
      "Today, Sora tells them / about a story / with a cat."
    ],
    translations: [
      "昼食のとき、ソラは友達と一緒に座ります。",
      "彼らはお気に入りの本について話します。",
      "今日、ソラは猫が出てくる物語について友達に話します。"
    ],
    question: "What does Sora tell his friends about?",
    choices: ["A story about a cat.", "A book about sports.", "A song about a dog."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "story", meaning: "物語" }, { word: "cat", meaning: "猫" }]
  },
  {
    id: "g5-37", grade: "5", icon: "✏️", topic: "なくした文ぼう具・友達の助け",
    grammar: ["現在形", "三人称単数", "前置詞"],
    sentences: [
      "Emma cannot find her blue pencil.",
      "Her classmate Leo sees it under the desk.",
      "He gives it back to her."
    ],
    slashes: [
      "Emma cannot find / her blue pencil.",
      "Her classmate Leo sees it / under the desk.",
      "He gives it back / to her."
    ],
    translations: [
      "エマは青いえんぴつを見つけられません。",
      "クラスメートのレオが机の下にあるのを見つけます。",
      "彼はそれをエマに返します。"
    ],
    question: "Who finds Emma's pencil?",
    choices: ["The boy in her class.", "The teacher at school.", "Her brother at home."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "pencil", meaning: "えんぴつ" }, { word: "desk", meaning: "机" }]
  },
  {
    id: "g5-38", grade: "5", icon: "🏊", topic: "町のスポーツセンター・夏の遊び",
    grammar: ["現在形", "can", "前置詞"],
    sentences: [
      "The town has a small sports center.",
      "Children can swim there in summer.",
      "On rainy days, they play basketball inside."
    ],
    slashes: [
      "The town has / a small sports center.",
      "Children can swim there / in summer.",
      "On rainy days, / they play basketball / inside."
    ],
    translations: [
      "町には小さなスポーツセンターがあります。",
      "子どもたちは夏にそこで泳ぐことができます。",
      "雨の日には、子どもたちは中でバスケットボールをします。"
    ],
    question: "Where can children swim in summer?",
    choices: ["At the sports center.", "At the town library.", "At the school gym."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "center", meaning: "施設、中心" }, { word: "summer", meaning: "夏" }]
  },
  {
    id: "g5-39", grade: "5", icon: "📖", topic: "町の図書館・静かな場所",
    grammar: ["現在形", "because", "every ～"],
    sentences: [
      "Our class visits the library every month.",
      "We read books and learn new things there.",
      "We like it because it is quiet."
    ],
    slashes: [
      "Our class visits / the library / every month.",
      "We read books / and learn new things / there.",
      "We like it / because it is quiet."
    ],
    translations: [
      "私たちのクラスは毎月、図書館を訪れます。",
      "私たちはそこで本を読み、新しいことを学びます。",
      "図書館は静かなので、私たちは気に入っています。"
    ],
    question: "Why do the students like the library?",
    choices: ["Because it is not noisy.", "Because it is big.", "Because it has games."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "library", meaning: "図書館" }, { word: "quiet", meaning: "静かな" }]
  },
  {
    id: "g5-40", grade: "5", icon: "🍲", topic: "料理の授業・金曜日の予定",
    grammar: ["現在形", "前置詞", "複数形"],
    sentences: [
      "Mr. Sato has a cooking class for us.",
      "We make vegetable soup in his class.",
      "We have this class on Friday afternoon."
    ],
    slashes: [
      "Mr. Sato has / a cooking class / for us.",
      "We make vegetable soup / in his class.",
      "We have this class / on Friday afternoon."
    ],
    translations: [
      "佐藤先生は私たちのために料理の授業をします。",
      "私たちはその授業で野菜スープを作ります。",
      "この授業は金曜日の午後にあります。"
    ],
    question: "When do students have the cooking class?",
    choices: ["On Friday, in the afternoon.", "On Monday, in the morning.", "On Friday, in the morning."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "cooking", meaning: "料理" }, { word: "soup", meaning: "スープ" }]
  },

  // ==================== 英検4級（50問） ====================
  {
    id: "g5-41", grade: "5", icon: "⛄", topic: "雪の日・きょうだいの遊び",
    grammar: ["現在進行形", "三人称単数"],
    sentences: [
      "It is snowing in my town today.",
      "My brother and I make a snowman in the yard.",
      "Our dad takes photos of us."
    ],
    slashes: [
      "It is snowing / in my town / today.",
      "My brother and I / make a snowman / in the yard.",
      "Our dad takes photos / of us."
    ],
    translations: [
      "今日、私の町では雪がふっています。",
      "弟と私は庭で雪だるまを作ります。",
      "お父さんが私たちの写真をとります。"
    ],
    question: "Who takes photos?",
    choices: ["Their father.", "Their mother.", "Their teacher."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "snowman", meaning: "雪だるま" }, { word: "yard", meaning: "庭" }]
  },
  {
    id: "g5-42", grade: "5", icon: "🚲", topic: "自転車通学・雨の日のバス",
    grammar: ["三人称単数", "前置詞"],
    sentences: [
      "Aya's school is far from her house.",
      "She rides her bike there every morning.",
      "On rainy days, she takes the bus."
    ],
    slashes: [
      "Aya's school is far / from her house.",
      "She rides her bike there / every morning.",
      "On rainy days, / she takes the bus."
    ],
    translations: [
      "アヤの学校は、家から遠いです。",
      "彼女は毎朝、自転車でそこへ行きます。",
      "雨の日には、彼女はバスに乗ります。"
    ],
    question: "How does Aya go to school on rainy days?",
    choices: ["By bus.", "By bike.", "On foot."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "far from", meaning: "〜から遠い" }, { word: "ride", meaning: "（自転車などに）乗る" }]
  },
  {
    id: "g5-43", grade: "5", icon: "🎂", topic: "母の誕生日・家族のじゅんび",
    grammar: ["現在進行形", "for"],
    sentences: [
      "Today is my mother's birthday.",
      "My sister and I are making a cake for her.",
      "Our father is buying flowers at the shop."
    ],
    slashes: [
      "Today is / my mother's birthday.",
      "My sister and I / are making a cake / for her.",
      "Our father is buying flowers / at the shop."
    ],
    translations: [
      "今日は私の母の誕生日です。",
      "姉と私は、母のためにケーキを作っています。",
      "父は店で花を買っています。"
    ],
    question: "Who is the cake for?",
    choices: ["Their mother.", "Their sister.", "Their father."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "birthday", meaning: "誕生日" }, { word: "flower", meaning: "花" }]
  },
  {
    id: "g5-44", grade: "5", icon: "🧹", topic: "公園のごみ拾い・近所の人たち",
    grammar: ["every ～", "三人称単数", "with"],
    sentences: [
      "Every Sunday, Haru cleans the park with his neighbors.",
      "They pick up cans and bottles.",
      "The park is beautiful after that."
    ],
    slashes: [
      "Every Sunday, / Haru cleans the park / with his neighbors.",
      "They pick up / cans and bottles.",
      "The park is beautiful / after that."
    ],
    translations: [
      "毎週日曜日、ハルは近所の人たちと公園をそうじします。",
      "彼らは缶やびんを拾います。",
      "そのあと、公園はきれいになります。"
    ],
    question: "When does Haru clean the park?",
    choices: ["On Sundays.", "On Mondays.", "At night."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "neighbor", meaning: "近所の人" }, { word: "pick up", meaning: "拾う" }]
  },
  {
    id: "g5-45", grade: "5", icon: "💻", topic: "外国の友達・ことばの教え合い",
    grammar: ["teach＋人＋物", "every ～", "and"],
    sentences: [
      "Lisa is my friend in Canada.",
      "We talk on video every Saturday.",
      "She teaches me English, and I teach her Japanese."
    ],
    slashes: [
      "Lisa is my friend / in Canada.",
      "We talk on video / every Saturday.",
      "She teaches me English, / and I teach her Japanese."
    ],
    translations: [
      "リサはカナダにいる私の友達です。",
      "私たちは毎週土曜日にビデオで話します。",
      "彼女は私に英語を教え、私は彼女に日本語を教えます。"
    ],
    question: "What does Lisa teach the speaker?",
    choices: ["English.", "Japanese.", "Music."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "video", meaning: "ビデオ、動画" }, { word: "teach", meaning: "教える" }]
  },
  {
    id: "g5-46", grade: "5", icon: "🔭", topic: "おじの望遠鏡・夜の空",
    grammar: ["can", "前置詞"],
    sentences: [
      "My uncle has a big telescope.",
      "At night, we look at the stars from his roof.",
      "I can see the moon very well."
    ],
    slashes: [
      "My uncle has / a big telescope.",
      "At night, / we look at the stars / from his roof.",
      "I can see the moon / very well."
    ],
    translations: [
      "私のおじは大きな望遠鏡を持っています。",
      "夜、私たちは彼の家の屋根から星を見ます。",
      "私には月がとてもよく見えます。"
    ],
    question: "Where do they look at the stars?",
    choices: ["On top of his house.", "In the big park.", "At their school."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "telescope", meaning: "望遠鏡" }, { word: "roof", meaning: "屋根" }]
  },
  {
    id: "g5-47", grade: "5", icon: "🎆", topic: "夏祭り・夜の花火",
    grammar: ["現在形", "三人称単数"],
    sentences: [
      "Our town has a summer festival in August.",
      "Many people wear yukata.",
      "Kids enjoy fireworks at night."
    ],
    slashes: [
      "Our town has / a summer festival / in August.",
      "Many people / wear yukata.",
      "Kids enjoy fireworks / at night."
    ],
    translations: [
      "私たちの町では8月に夏祭りがあります。",
      "たくさんの人がゆかたを着ます。",
      "子どもたちは夜に花火を楽しみます。"
    ],
    question: "Who enjoys fireworks at night?",
    choices: ["The children.", "The parents.", "The teachers."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "festival", meaning: "祭り" }, { word: "fireworks", meaning: "花火" }]
  },
  {
    id: "g5-48", grade: "5", icon: "🚆", topic: "電車の旅・窓からの景色",
    grammar: ["現在進行形", "be動詞"],
    sentences: [
      "Sho and his grandfather are on a train.",
      "Sho is looking at Mt. Fuji.",
      "It is very beautiful today."
    ],
    slashes: [
      "Sho and his grandfather / are on a train.",
      "Sho is looking / at Mt. Fuji.",
      "It is very beautiful / today."
    ],
    translations: [
      "ショウとおじいさんは電車に乗っています。",
      "ショウは富士山を見ています。",
      "富士山は今日、とても美しいです。"
    ],
    question: "What is Sho looking at?",
    choices: ["A famous mountain.", "A long river.", "A tall tower."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "grandfather", meaning: "祖父、おじいさん" }, { word: "train", meaning: "電車" }]
  },
  {
    id: "g5-49", grade: "5", icon: "🐨", topic: "転校生・好きなもの",
    grammar: ["三人称単数", "be動詞"],
    sentences: [
      "A new student comes to our class today.",
      "Her name is Mia, and she is from Australia.",
      "She likes koalas and soccer."
    ],
    slashes: [
      "A new student comes / to our class / today.",
      "Her name is Mia, / and she is from Australia.",
      "She likes / koalas and soccer."
    ],
    translations: [
      "今日、新しい生徒が私たちのクラスに来ます。",
      "彼女の名前はミアで、オーストラリア出身です。",
      "彼女はコアラとサッカーが好きです。"
    ],
    question: "Who is from Australia?",
    choices: ["The new student.", "The speaker's teacher.", "The speaker's sister."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "student", meaning: "生徒" }, { word: "from", meaning: "〜から、〜出身の" }]
  },
  {
    id: "g5-50", grade: "5", icon: "📐", topic: "算数の宿題・姉の手助け",
    grammar: ["三人称単数", "can"],
    sentences: [
      "Kenta has a lot of math homework.",
      "His big sister helps him every night.",
      "Now he can answer the questions fast."
    ],
    slashes: [
      "Kenta has / a lot of math homework.",
      "His big sister helps him / every night.",
      "Now / he can answer the questions / fast."
    ],
    translations: [
      "ケンタには算数の宿題がたくさんあります。",
      "彼のお姉さんが毎晩彼を手伝います。",
      "今では、彼は問題に速く答えることができます。"
    ],
    question: "What can Kenta do after his sister helps him?",
    choices: ["He can answer quickly.", "He can teach his sister.", "He can sleep early."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "homework", meaning: "宿題" }, { word: "answer", meaning: "答える" }]
  },
  {
    id: "g4-1", grade: "4", icon: "💻", topic: "IT技術・教育機会",
    grammar: ["when", "can", "比較級"],
    sentences: [
      "Technology changes our lives.",
      "When people learn new skills, they can find more opportunities.",
      "That is why education is important."
    ],
    slashes: [
      "Technology changes / our lives.",
      "When people learn new skills, / they can find / more opportunities.",
      "That is why / education is important."
    ],
    translations: [
      "テクノロジーは私たちの生活を変えます。",
      "人々が新しいスキルを学ぶとき、より多くの機会を見つけることができます。",
      "だからこそ、教育は大切なのです。"
    ],
    question: "What happens when people learn new skills?",
    choices: ["They can get more chances.", "They can change technology.", "They need more education."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "opportunity", meaning: "機会、チャンス" }, { word: "education", meaning: "教育" }]
  },
  {
    id: "g4-2", grade: "4", icon: "🧑‍💻", topic: "プログラミング・ものづくり",
    grammar: ["過去形", "when", "接続副詞"],
    sentences: [
      "I started programming when I was young.",
      "It was not easy at first.",
      "However, I enjoyed creating new things."
    ],
    slashes: [
      "I started programming / when I was young.",
      "It was not easy / at first.",
      "However, / I enjoyed creating new things."
    ],
    translations: [
      "私は若いときにプログラミングを始めました。",
      "最初は簡単ではありませんでした。",
      "しかし、私は新しいものを作ることを楽しみました。"
    ],
    question: "How was programming at first for the speaker?",
    choices: ["It was hard.", "It was very easy.", "It was only for young people."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "at first", meaning: "最初は" }, { word: "However", meaning: "しかしながら" }]
  },
  {
    id: "g4-3", grade: "4", icon: "⛸️", topic: "氷上競技・継続する力",
    grammar: ["過去形", "頻度副詞", "never"],
    sentences: [
      "I practiced skating every day when I was a child.",
      "Sometimes I felt tired.",
      "But I never stopped trying."
    ],
    slashes: [
      "I practiced skating every day / when I was a child.",
      "Sometimes / I felt tired.",
      "But / I never stopped trying."
    ],
    translations: [
      "私は子供の頃、毎日スケートの練習をしました。",
      "時々、疲れを感じることもありました。",
      "しかし、私は挑戦することを決してやめませんでした。"
    ],
    question: "What did the speaker never stop doing?",
    choices: ["Trying.", "Sleeping.", "Feeling tired."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "felt (feel)", meaning: "感じた" }, { word: "never", meaning: "決して〜ない" }]
  },
  {
    id: "g4-4", grade: "4", icon: "🎬", topic: "教育支援・学習の権利",
    grammar: ["should", "不定詞"],
    sentences: [
      "Many children cannot go to school.",
      "We should help them.",
      "Everyone deserves a chance to learn."
    ],
    slashes: [
      "Many children / cannot go to school.",
      "We should / help them.",
      "Everyone deserves / a chance to learn."
    ],
    translations: [
      "多くの子供たちが学校へ行くことができません。",
      "私たちは彼らを助けるべきです。",
      "誰もが学ぶチャンスを得るに値します。"
    ],
    question: "What does the speaker say we should do?",
    choices: ["Help children go to school.", "Learn with children at school.", "Stop going to school."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "should", meaning: "〜すべきである" }, { word: "chance", meaning: "機会、チャンス" }]
  },
  {
    id: "g4-5", grade: "4", icon: "🌏", topic: "少年時代の経験・成長",
    grammar: ["過去形", "否定文", "teach＋人＋物"],
    sentences: [
      "I grew up in a small town.",
      "My family did not have many things.",
      "Those experiences taught me a lot."
    ],
    slashes: [
      "I grew up / in a small town.",
      "My family / did not have many things.",
      "Those experiences / taught me a lot."
    ],
    translations: [
      "私は小さな町で育ちました。",
      "私の家族は多くのものを持っていませんでした。",
      "それらの経験が私に多くのことを教えてくれました。"
    ],
    question: "What taught the speaker a lot?",
    choices: ["Experiences growing up.", "The teachers in a small town.", "Many things from the family."],
    answerIndex: 0,
    evidence: [0, 1, 2],
    multiSentence: true,
    keywords: [{ word: "grew up", meaning: "育った" }, { word: "experience", meaning: "経験" }]
  },
  {
    id: "g4-6", grade: "4", icon: "🍿", topic: "映画体験・新規事業",
    grammar: ["過去形", "when", "start"],
    sentences: [
      "I watched many movies when I was young.",
      "They gave me ideas for a business.",
      "Later, I started a streaming service."
    ],
    slashes: [
      "I watched many movies / when I was young.",
      "They gave me ideas / for a business.",
      "Later, / I started a streaming service."
    ],
    translations: [
      "私は若いときにたくさんの映画を見ました。",
      "それらは私にビジネスのアイデアをくれました。",
      "のちに、私は動画配信サービスを始めました。"
    ],
    question: "Why did the speaker start a streaming service?",
    choices: ["Movies gave the speaker business ideas.", "The speaker did not like movies.", "The speaker's friends liked movies."],
    answerIndex: 0,
    evidence: [0, 1, 2],
    multiSentence: true,
    keywords: [{ word: "later", meaning: "のちに、あとで" }, { word: "business", meaning: "ビジネス、事業" }]
  },
  {
    id: "g4-7", grade: "4", icon: "🏆", topic: "敗戦からの学び・精神力",
    grammar: ["過去形", "比較級", "help＋人＋動詞"],
    sentences: [
      "I lost some matches in my career.",
      "However, I learned valuable lessons from them.",
      "Those lessons helped me become stronger."
    ],
    slashes: [
      "I lost some matches / in my career.",
      "However, / I learned valuable lessons / from them.",
      "Those lessons / helped me become stronger."
    ],
    translations: [
      "私は選手生活の中でいくつかの試合に負けました。",
      "しかし、私はそれらから価値ある教訓を学びました。",
      "それらの教訓が私をより強くするのを助けてくれました。"
    ],
    question: "How did losing matches help the speaker?",
    choices: ["It made the speaker stronger.", "It made the speaker win every match.", "It made the speaker stop playing."],
    answerIndex: 0,
    evidence: [0, 1, 2],
    multiSentence: true,
    keywords: [{ word: "valuable", meaning: "価値のある、大切な" }, { word: "lesson", meaning: "教訓、学び" }]
  },
  {
    id: "g4-8", grade: "4", icon: "🎬", topic: "代表作・新たな挑戦",
    grammar: ["because of", "過去形", "enjoy ～ing"],
    sentences: [
      "Many people know me because of a famous movie series.",
      "At first, my success surprised me.",
      "Now I enjoy taking on new challenges."
    ],
    slashes: [
      "Many people know me / because of a famous movie series.",
      "At first, / my success surprised me.",
      "Now / I enjoy taking on new challenges."
    ],
    translations: [
      "有名な映画シリーズのおかげで、多くの人が私を知っています。",
      "最初は、自分の成功に驚きました。",
      "今では、新しい挑戦に取り組むことを楽しんでいます。"
    ],
    question: "What does the speaker enjoy doing now?",
    choices: ["Trying difficult new things.", "Watching the famous movie series.", "Talking about past success."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "because of ~", meaning: "〜のせいで、〜のおかげで" }, { word: "challenge", meaning: "挑戦" }]
  },
  {
    id: "g4-9", grade: "4", icon: "📦", topic: "挫折経験・粘り強さ",
    grammar: ["when", "過去形", "keep ～ing"],
    sentences: [
      "When I was young, I failed many tests.",
      "But I kept studying and trying.",
      "Those experiences made me stronger."
    ],
    slashes: [
      "When I was young, / I failed many tests.",
      "But / I kept studying and trying.",
      "Those experiences / made me stronger."
    ],
    translations: [
      "若い頃、私はたくさんのテストに落ちました。",
      "しかし、私は勉強と挑戦を続けました。",
      "それらの経験が私をより強くしました。"
    ],
    question: "When did the speaker fail many tests?",
    choices: ["When the speaker was young.", "When the speaker became a teacher.", "After the speaker grew up."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "fail", meaning: "失敗する、落ちる" }, { word: "keep ~ing", meaning: "〜し続ける" }]
  },
  {
    id: "g4-10", grade: "4", icon: "⚾", topic: "海外挑戦・異文化交流",
    grammar: ["過去形", "teach＋人＋物", "from"],
    sentences: [
      "Baseball taught me many things.",
      "I met people from different countries.",
      "These experiences changed my life."
    ],
    slashes: [
      "Baseball taught me / many things.",
      "I met people / from different countries.",
      "These experiences / changed my life."
    ],
    translations: [
      "野球は私に多くのことを教えてくれました。",
      "私は異なる国々の人々と出会いました。",
      "これらの経験が私の人生を変えました。"
    ],
    question: "Who did the speaker meet through baseball?",
    choices: ["People from many places in the world.", "Only players from the same country.", "Baseball teachers."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "different", meaning: "異なる、さまざまな" }, { word: "change", meaning: "変える" }]
  },
  {
    id: "g4-11", grade: "4", icon: "💻", topic: "産業の未来・人材育成",
    grammar: ["will", "不定詞", "最上級"],
    sentences: [
      "Technology will change many industries in the future.",
      "I want to help people learn new skills.",
      "Education is one of the most important investments."
    ],
    slashes: [
      "Technology will change / many industries / in the future.",
      "I want to help people / learn new skills.",
      "Education is / one of the most important investments."
    ],
    translations: [
      "テクノロジーは将来、多くの産業を変えるでしょう。",
      "私は人々が新しいスキルを学ぶのを助けたいです。",
      "教育は最も重要な投資の一つです。"
    ],
    question: "What does the speaker want to help people do?",
    choices: ["Learn to do new things.", "Change many industries.", "Make investments."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "industry", meaning: "産業" }, { word: "investment", meaning: "投資" }]
  },
  {
    id: "g4-12", grade: "4", icon: "🧑‍💻", topic: "デジタルツール・世界接続",
    grammar: ["be going to", "不定詞", "最上級"],
    sentences: [
      "We are going to build new digital tools.",
      "I hope to connect more people around the world.",
      "The internet is one of the most powerful inventions."
    ],
    slashes: [
      "We are going to build / new digital tools.",
      "I hope to connect / more people around the world.",
      "The internet is / one of the most powerful inventions."
    ],
    translations: [
      "私たちは新しいデジタルツールを作る予定です。",
      "世界中のより多くの人々をつなぎたいと願っています。",
      "インターネットは最もパワフルな発明の一つです。"
    ],
    question: "What are they going to build?",
    choices: ["New computer tools.", "A new internet.", "Roads around the world."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "connect", meaning: "つなぐ" }, { word: "invention", meaning: "発明" }]
  },
  {
    id: "g4-13", grade: "4", icon: "⛸️", topic: "大舞台の記憶・自己挑戦",
    grammar: ["will", "不定詞", "最上級"],
    sentences: [
      "I will continue to challenge myself.",
      "I want to create unforgettable performances.",
      "Winning a major competition was one of the most exciting moments of my career."
    ],
    slashes: [
      "I will continue / to challenge myself.",
      "I want to create / unforgettable performances.",
      "Winning a major competition was / one of the most exciting moments / of my career."
    ],
    translations: [
      "私はこれからも自分自身に挑戦し続けます。",
      "忘れられない演技を生み出したいです。",
      "大きな大会で優勝したことは、私のキャリアの中で最もワクワクする瞬間の一つでした。"
    ],
    question: "What does the speaker want to create?",
    choices: ["Shows people never forget.", "A major competition.", "A new career."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "continue", meaning: "続ける" }, { word: "competition", meaning: "大会、競技会" }]
  },
  {
    id: "g4-14", grade: "4", icon: "🎬", topic: "若者への支援・知識の価値",
    grammar: ["will", "不定詞", "最上級"],
    sentences: [
      "Many students will face challenges in the future.",
      "I hope to support their education.",
      "Knowledge is one of the most valuable gifts."
    ],
    slashes: [
      "Many students / will face challenges / in the future.",
      "I hope to support / their education.",
      "Knowledge is / one of the most valuable gifts."
    ],
    translations: [
      "多くの学生が将来、困難に直面するでしょう。",
      "私は彼らの教育を支えたいと願っています。",
      "知識は最も価値ある贈り物の一つです。"
    ],
    question: "Who will face challenges in the future?",
    choices: ["A lot of students.", "Many teachers.", "Young parents."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "support", meaning: "支える、支援する" }, { word: "knowledge", meaning: "知識" }]
  },
  {
    id: "g4-15", grade: "4", icon: "🌏", topic: "AIの普及・活用スキル",
    grammar: ["be going to", "need to", "最上級"],
    sentences: [
      "Artificial intelligence is going to become more common.",
      "People need to learn how to use it.",
      "It may become one of the most useful technologies."
    ],
    slashes: [
      "Artificial intelligence / is going to become more common.",
      "People need to learn / how to use it.",
      "It may become / one of the most useful technologies."
    ],
    translations: [
      "人工知能はより一般的になっていくでしょう。",
      "人々はその使い方を学ぶ必要があります。",
      "それは最も便利な技術の一つになるかもしれません。"
    ],
    question: "What do people need to learn?",
    choices: ["How to work with it.", "How to make it.", "Why it is common."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "common", meaning: "一般的な、よくある" }, { word: "need to ~", meaning: "〜する必要がある" }]
  },
  {
    id: "g4-16", grade: "4", icon: "🎾", topic: "継続トレーニング・国際大会",
    grammar: ["will", "不定詞", "最上級"],
    sentences: [
      "I will keep training hard.",
      "I want to improve my skills every year.",
      "Winning a major tournament is one of the greatest experiences."
    ],
    slashes: [
      "I will keep / training hard.",
      "I want to improve / my skills every year.",
      "Winning a major tournament / is one of the greatest experiences."
    ],
    translations: [
      "私は一生懸命トレーニングを続けます。",
      "毎年スキルを高めたいです。",
      "大きな大会で優勝することは最も素晴らしい経験の一つです。"
    ],
    question: "What does the speaker want to improve every year?",
    choices: ["Skills.", "Tournaments.", "Trainers."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "improve", meaning: "向上させる" }, { word: "tournament", meaning: "大会、トーナメント" }]
  },
  {
    id: "g4-17", grade: "4", icon: "🏆", topic: "勝負の心理・自己信頼",
    grammar: ["be going to", "不定詞", "最上級"],
    sentences: [
      "Young athletes are going to face difficult situations.",
      "They need to believe in themselves.",
      "Confidence is one of the most important qualities."
    ],
    slashes: [
      "Young athletes / are going to face difficult situations.",
      "They need to believe / in themselves.",
      "Confidence is / one of the most important qualities."
    ],
    translations: [
      "若いアスリートたちは困難な状況に直面するでしょう。",
      "彼らは自分自身を信じる必要があります。",
      "自信は最も大切な資質の一つです。"
    ],
    question: "What do young athletes need to do?",
    choices: ["Think they can do it.", "Face easy situations.", "Believe in other athletes."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "believe in ~", meaning: "〜を信じる" }, { word: "confidence", meaning: "自信" }]
  },
  {
    id: "g4-18", grade: "4", icon: "🌊", topic: "海の生態系・環境保全",
    grammar: ["過去形", "because", "must"],
    sentences: [
      "I studied ocean animals for twenty years.",
      "Plastic waste is dangerous because sea turtles eat it.",
      "We must keep the ocean clean for future generations."
    ],
    slashes: [
      "I studied ocean animals / for twenty years.",
      "Plastic waste is dangerous / because sea turtles eat it.",
      "We must keep the ocean clean / for future generations."
    ],
    translations: [
      "私は20年間、海の動物を研究しました。",
      "ウミガメが食べてしまうため、プラスチックごみは危険です。",
      "将来の世代のために海をきれいに保たなければなりません。"
    ],
    question: "Why is plastic waste dangerous?",
    choices: ["Because it becomes food for sea turtles.", "Because sea turtles carry it.", "Because people study it for years."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "waste", meaning: "ごみ、廃棄物" }, { word: "generation", meaning: "世代" }]
  },
  {
    id: "g4-19", grade: "4", icon: "🔭", topic: "宇宙観測・未知の発見",
    grammar: ["過去形", "when", "比較級"],
    sentences: [
      "I looked at the stars through a telescope when I was ten.",
      "The universe was much bigger than I thought.",
      "That night inspired me to become a scientist."
    ],
    slashes: [
      "I looked at the stars / through a telescope / when I was ten.",
      "The universe was / much bigger than I thought.",
      "That night inspired me / to become a scientist."
    ],
    translations: [
      "10歳のとき、私は望遠鏡で星を見ました。",
      "宇宙は私が思っていたよりもはるかに大きかったです。",
      "その夜が私に科学者になるきっかけを与えました。"
    ],
    question: "How was the universe compared to what the speaker thought?",
    choices: ["Much bigger than the speaker thought.", "Much smaller than the speaker thought.", "About as big as the speaker thought."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "universe", meaning: "宇宙" }, { word: "scientist", meaning: "科学者" }]
  },
  {
    id: "g4-20", grade: "4", icon: "🤖", topic: "介護ロボット・福祉技術",
    grammar: ["現在進行形", "不定詞", "will"],
    sentences: [
      "We are developing robots to help elderly people.",
      "These machines can carry heavy things safely.",
      "Robots will become friendly partners in the future."
    ],
    slashes: [
      "We are developing robots / to help elderly people.",
      "These machines can carry / heavy things safely.",
      "Robots will become / friendly partners in the future."
    ],
    translations: [
      "私たちは高齢者を助けるためにロボットを開発しています。",
      "これらの機械は重いものを安全に運ぶことができます。",
      "将来、ロボットは親しみやすいパートナーになるでしょう。"
    ],
    question: "Why are they developing robots?",
    choices: ["To make life easier for old people.", "To carry heavy machines.", "To help young people play."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "elderly", meaning: "年配の、高齢の" }, { word: "safely", meaning: "安全に" }]
  },
  {
    id: "g4-21", grade: "4", icon: "🎭", topic: "演劇表現・チームワーク",
    grammar: ["before", "when", "動名詞"],
    sentences: [
      "Before a show starts, I always feel a little nervous.",
      "However, when I step on the stage, I enjoy every moment.",
      "Working with great actors makes the play wonderful."
    ],
    slashes: [
      "Before a show starts, / I always feel a little nervous.",
      "However, / when I step on the stage, / I enjoy every moment.",
      "Working with great actors / makes the play wonderful."
    ],
    translations: [
      "ショーが始まる前、私はいつも少し緊張します。",
      "しかし、舞台に立つと、すべての瞬間を楽しみます。",
      "素晴らしい俳優たちと働くことで、劇は素晴らしいものになります。"
    ],
    question: "How does the speaker feel before a show starts?",
    choices: ["A little tense.", "Bored with the play.", "Ready to enjoy every moment."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "nervous", meaning: "緊張して" }, { word: "moment", meaning: "瞬間" }]
  },
  {
    id: "g4-22", grade: "4", icon: "🚲", topic: "世界一周・異文化体験",
    grammar: ["過去形", "more than", "and"],
    sentences: [
      "I traveled through more than thirty countries by bicycle.",
      "Sometimes the weather was terrible, and the roads were rough.",
      "Yet local people were always kind and helped me."
    ],
    slashes: [
      "I traveled / through more than thirty countries / by bicycle.",
      "Sometimes the weather was terrible, / and the roads were rough.",
      "Yet / local people were always kind / and helped me."
    ],
    translations: [
      "私は自転車で30か国以上を旅しました。",
      "天気がひどく、道が険しいこともありました。",
      "それでも地元の人々はいつも親切で、私を助けてくれました。"
    ],
    question: "How did the speaker travel through more than thirty countries?",
    choices: ["Riding a bike.", "By car on rough roads.", "With local people."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "terrible", meaning: "ひどい、大変な" }, { word: "local", meaning: "地元の" }]
  },
  {
    id: "g4-23", grade: "4", icon: "🔋", topic: "太陽光発電・環境対策",
    grammar: ["比較級", "if", "will"],
    sentences: [
      "Solar energy is cleaner than traditional fuels.",
      "If more houses use solar panels, we can reduce pollution.",
      "Clean energy will protect our environment."
    ],
    slashes: [
      "Solar energy is cleaner / than traditional fuels.",
      "If more houses use solar panels, / we can reduce pollution.",
      "Clean energy will protect / our environment."
    ],
    translations: [
      "太陽エネルギーは従来の燃料よりもクリーンです。",
      "より多くの家が太陽光パネルを使えば、環境汚染を減らせます。",
      "クリーンエネルギーは私たちの環境を守るでしょう。"
    ],
    question: "How can we reduce pollution?",
    choices: ["By using more solar panels on houses.", "By using more traditional fuels.", "By building more houses."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "reduce", meaning: "減らす" }, { word: "environment", meaning: "環境" }]
  },
  {
    id: "g4-24", grade: "4", icon: "🎼", topic: "音楽指導・調和の大切さ",
    grammar: ["have to", "each", "most"],
    sentences: [
      "In an orchestra, every musician has to listen carefully.",
      "Each instrument has a different role.",
      "Harmony is the most important part of a great performance."
    ],
    slashes: [
      "In an orchestra, / every musician has to listen carefully.",
      "Each instrument / has a different role.",
      "Harmony is / the most important part of a great performance."
    ],
    translations: [
      "オーケストラでは、すべての音楽家が注意深く聴かなければなりません。",
      "それぞれの楽器に異なる役割があります。",
      "調和は素晴らしい演奏において最も重要な部分です。"
    ],
    question: "What is the most important part of a great performance?",
    choices: ["Harmony.", "Roles.", "Instruments."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "instrument", meaning: "楽器" }, { word: "performance", meaning: "演奏、演技" }]
  },
  {
    id: "g4-25", grade: "4", icon: "🏔️", topic: "高峰挑戦・目標達成",
    grammar: ["過去形", "when", "最上級"],
    sentences: [
      "Climbing the highest mountain was not easy.",
      "When we reached the top, the view was breathtaking.",
      "That experience taught me never to give up."
    ],
    slashes: [
      "Climbing the highest mountain / was not easy.",
      "When we reached the top, / the view was breathtaking.",
      "That experience taught me / never to give up."
    ],
    translations: [
      "最も高い山に登ることは簡単ではありませんでした。",
      "頂上に着いたとき、その景色は息をのむほどでした。",
      "その経験は決して諦めないことを私に教えてくれました。"
    ],
    question: "What happened when they reached the top?",
    choices: ["They saw a beautiful view.", "They decided to give up.", "Climbing became easy."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "reach", meaning: "〜に到着する" }, { word: "give up", meaning: "諦める" }]
  },
  {
    id: "g4-26", grade: "4", icon: "📚", topic: "読書推進・知識の宝庫",
    grammar: ["can", "for free", "動名詞"],
    sentences: [
      "A library is a wonderful place for everyone.",
      "You can explore history, science, and stories for free.",
      "Reading opens doors to new worlds."
    ],
    slashes: [
      "A library is / a wonderful place for everyone.",
      "You can explore history, science, and stories / for free.",
      "Reading opens doors / to new worlds."
    ],
    translations: [
      "図書館は誰にとっても素晴らしい場所です。",
      "歴史や科学、物語を無料で探求することができます。",
      "読書は新しい世界への扉を開きます。"
    ],
    question: "How much does it cost to explore books at a library?",
    choices: ["It is free for everyone.", "It costs a little for science books.", "It is free only for stories."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "explore", meaning: "探求する、探索する" }, { word: "for free", meaning: "無料で" }]
  },
  {
    id: "g4-27", grade: "4", icon: "🏀", topic: "勝利の秘訣・信頼関係",
    grammar: ["過去形", "because", "比較級"],
    sentences: [
      "Our team won the championship last month.",
      "We succeeded because we trusted each other.",
      "Teamwork is stronger than individual talent."
    ],
    slashes: [
      "Our team won / the championship last month.",
      "We succeeded / because we trusted each other.",
      "Teamwork is stronger / than individual talent."
    ],
    translations: [
      "私たちのチームは先月、優勝を勝ち取りました。",
      "お互いを信頼していたからこそ成功しました。",
      "チームワークは個人の才能よりも強いのです。"
    ],
    question: "Why did the team succeed?",
    choices: ["Because they trusted each other.", "Because they had great individual talent.", "Because they won the championship last month."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "succeed", meaning: "成功する" }, { word: "individual", meaning: "個人の" }]
  },
  {
    id: "g4-28", grade: "4", icon: "🧵", topic: "衣服デザイン・自己表現",
    grammar: ["can", "when", "enjoy ～ing"],
    sentences: [
      "Clothes can show your personality.",
      "When people wear their favorite clothes, they feel confident.",
      "I enjoy designing new clothes for people."
    ],
    slashes: [
      "Clothes can show / your personality.",
      "When people wear their favorite clothes, / they feel confident.",
      "I enjoy designing new clothes / for people."
    ],
    translations: [
      "服はあなたの個性を表すことができます。",
      "お気に入りの服を着ると、人は自信を感じます。",
      "私は人々のために新しい服をデザインすることを楽しんでいます。"
    ],
    question: "How do people feel when they wear their favorite clothes?",
    choices: ["Confident.", "Like designers.", "Shy about their personality."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "personality", meaning: "個性" }, { word: "confident", meaning: "自信がある" }]
  },
  {
    id: "g4-29", grade: "4", icon: "🌍", topic: "言語学習・異文化の架け橋",
    grammar: ["動名詞", "when", "take（時間が）かかる"],
    sentences: [
      "Learning a foreign language takes time and patience.",
      "When you learn a new language, you also understand another culture.",
      "Languages connect people across borders."
    ],
    slashes: [
      "Learning a foreign language / takes time and patience.",
      "When you learn a new language, / you also understand another culture.",
      "Languages connect people / across borders."
    ],
    translations: [
      "外国語を学ぶには時間と忍耐が必要です。",
      "新しい言語を学ぶと、別の文化も理解できるようになります。",
      "言語は国境を越えて人々をつなぎます。"
    ],
    question: "What else do you understand when you learn a new language?",
    choices: ["A different way of life.", "How to cross borders.", "Why learning takes time."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "patience", meaning: "忍耐" }, { word: "culture", meaning: "文化" }]
  },
  {
    id: "g4-30", grade: "4", icon: "💡", topic: "日常の工夫・問題解決",
    grammar: ["過去形", "接続詞that", "so"],
    sentences: [
      "I noticed that my grandmother had trouble opening bottles.",
      "So I invented a simple tool for her.",
      "Small ideas can solve everyday problems."
    ],
    slashes: [
      "I noticed / that my grandmother had trouble opening bottles.",
      "So / I invented a simple tool for her.",
      "Small ideas can solve / everyday problems."
    ],
    translations: [
      "私は祖母がビンのフタを開けるのに苦労していることに気づきました。",
      "そこで私は彼女のためにシンプルな道具を発明しました。",
      "小さなアイデアが日常の問題を解決することができます。"
    ],
    question: "Why did the speaker invent a simple tool?",
    choices: ["To help a family member open bottles.", "To sell simple bottles to people.", "To teach a grandmother about tools."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "notice", meaning: "気づく" }, { word: "solve", meaning: "解決する" }]
  },

    // ==================== 英検4級：追加問題（31〜40） ====================
  {
    id: "g4-31", grade: "4", icon: "📚", topic: "学校の本フェア",
    grammar: ["will", "can", "前置詞"],
    sentences: [
      "Our class will have a small book fair next Friday.",
      "Students can sell their old books there.",
      "The money will help buy new books for the library."
    ],
    slashes: [
      "Our class will have / a small book fair / next Friday.",
      "Students can sell / their old books / there.",
      "The money will help buy / new books / for the library."
    ],
    translations: [
      "私たちのクラスは来週の金曜日に小さな本のフェアを開きます。",
      "生徒たちはそこで古い本を売ることができます。",
      "そのお金は図書館の新しい本を買うために使われます。"
    ],
    question: "When will the book fair take place?",
    choices: ["On Friday next week.", "This Monday.", "After school today."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "book fair", meaning: "本のフェア" }, { word: "library", meaning: "図書館" }]
  },
  {
    id: "g4-32", grade: "4", icon: "🚌", topic: "町を走るバス",
    grammar: ["現在形", "can", "and"],
    sentences: [
      "A new bus stops near the school.",
      "It goes to the city museum and the sports center.",
      "Visitors can get off at either place."
    ],
    slashes: [
      "A new bus / stops near the school.",
      "It goes / to the city museum / and the sports center.",
      "Visitors can get off / at either place."
    ],
    translations: [
      "新しいバスが学校の近くに止まります。",
      "そのバスは市立博物館とスポーツセンターに行きます。",
      "乗客はどちらの場所でも降りることができます。"
    ],
    question: "Where can visitors get off?",
    choices: ["At the museum or the sports center.", "At the school or the station.", "At the library or the park."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "museum", meaning: "博物館" }, { word: "get off", meaning: "乗り物から降りる" }]
  },
  {
    id: "g4-33", grade: "4", icon: "🐼", topic: "動物園のパンダ",
    grammar: ["現在形", "三人称単数", "前置詞"],
    sentences: [
      "The zoo has a new home for two pandas.",
      "Ken is a guide at the zoo.",
      "He talks to visitors about the pandas every day."
    ],
    slashes: [
      "The zoo has / a new home / for two pandas.",
      "Ken is a guide / at the zoo.",
      "He talks to visitors / about the pandas / every day."
    ],
    translations: [
      "動物園に2頭のパンダの新しいすみかができました。",
      "ケンはその動物園のガイドです。",
      "彼は毎日、パンダについて来園者に話します。"
    ],
    question: "Who talks to visitors about the pandas?",
    choices: ["A zoo guide.", "A bus driver.", "A school student."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "zoo", meaning: "動物園" }, { word: "panda", meaning: "パンダ" }]
  },
  {
    id: "g4-34", grade: "4", icon: "🥕", topic: "日曜日の市場",
    grammar: ["現在形", "can", "and", "前置詞"],
    sentences: [
      "Every Sunday, a market opens beside the river.",
      "Local farmers bring fresh vegetables and fruit.",
      "People can buy them there in the morning."
    ],
    slashes: [
      "Every Sunday, / a market opens / beside the river.",
      "Local farmers bring / fresh vegetables and fruit.",
      "People can buy them there / in the morning."
    ],
    translations: [
      "毎週日曜日、川のそばに市場が開きます。",
      "地元の農家の人たちが新鮮な野菜や果物を持ってきます。",
      "人々は午前中にそこでそれらを買うことができます。"
    ],
    question: "Where can people buy fresh vegetables?",
    choices: ["At the Sunday market.", "At the school store.", "At the train station."],
    answerIndex: 0,
    evidence: [0, 1, 2],
    multiSentence: true,
    keywords: [{ word: "market", meaning: "市場" }, { word: "local", meaning: "地元の" }]
  },
  {
    id: "g4-35", grade: "4", icon: "🌟", topic: "科学ショーの時間",
    grammar: ["want to", "現在形", "and", "like ～ing"],
    sentences: [
      "Mina wants to see a science show at the hall.",
      "The morning show is about stars, and the afternoon show is about sea animals.",
      "She likes looking at stars."
    ],
    slashes: [
      "Mina wants to see / a science show / at the hall.",
      "The morning show is about stars, / and the afternoon show / is about sea animals.",
      "She likes / looking at stars."
    ],
    translations: [
      "ミナはホールで科学ショーを見たいと思っています。",
      "午前のショーは星についてで、午後のショーは海の生き物についてです。",
      "彼女は星を見るのが好きです。"
    ],
    question: "Which show will Mina choose?",
    choices: ["The show about stars.", "The afternoon show.", "The evening show."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "science", meaning: "科学" }, { word: "star", meaning: "星" }]
  },
  {
    id: "g4-36", grade: "4", icon: "🧹", topic: "公園の清そう活動",
    grammar: ["過去形", "and"],
    sentences: [
      "A family visited the town park on Sunday.",
      "They saw a sign about a clean-up event.",
      "They picked up paper and empty cans near the pond."
    ],
    slashes: [
      "A family visited / the town park / on Sunday.",
      "They saw a sign / about a clean-up event.",
      "They picked up paper / and empty cans / near the pond."
    ],
    translations: [
      "ある家族は日曜日に町の公園を訪れました。",
      "彼らは清そう活動についての案内を見ました。",
      "彼らは池の近くで紙くずと空き缶を拾いました。"
    ],
    question: "What did the family pick up?",
    choices: ["Some trash by the pond.", "Books and old toys.", "Leaves and small stones."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "pick up", meaning: "拾う" }, { word: "empty", meaning: "空の" }]
  },
  {
    id: "g4-37", grade: "4", icon: "📅", topic: "図書館の返却日",
    grammar: ["過去形", "前置詞"],
    sentences: [
      "Yuna borrowed a book about sea animals.",
      "The librarian said, \"Please bring it back in two weeks.\"",
      "She wrote the return date on her calendar."
    ],
    slashes: [
      "Yuna borrowed / a book about sea animals.",
      "The librarian said, / \"Please bring it back / in two weeks.\"",
      "She wrote the return date / on her calendar."
    ],
    translations: [
      "ユナは海の生き物についての本を借りました。",
      "図書館の人は「2週間後に返してください」と言いました。",
      "彼女は返す日をカレンダーに書きました。"
    ],
    question: "When should Yuna return the book?",
    choices: ["In fourteen days.", "Next Monday.", "At the end of the year."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "borrow", meaning: "借りる" }, { word: "return", meaning: "返す" }]
  },
  {
    id: "g4-38", grade: "4", icon: "🚉", topic: "駅での安全確認",
    grammar: ["過去形", "because", "接続副詞"],
    sentences: [
      "The train stopped because a bag was near the door.",
      "A station worker moved it to a safe place.",
      "Then the train started moving again."
    ],
    slashes: [
      "The train stopped / because a bag was near the door.",
      "A station worker moved it / to a safe place.",
      "Then the train started / moving again."
    ],
    translations: [
      "ドアの近くにかばんがあったため、電車は止まりました。",
      "駅員がそれを安全な場所へ移しました。",
      "それから電車は再び動き始めました。"
    ],
    question: "Why did the train stop?",
    choices: ["Because there was a bag by the door.", "Because the driver saw a bird.", "Because the station was busy."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "station worker", meaning: "駅員" }, { word: "safe", meaning: "安全な" }]
  },
  {
    id: "g4-39", grade: "4", icon: "🎨", topic: "放課後の美術室",
    grammar: ["can", "must", "before"],
    sentences: [
      "The art room is open after school on Tuesdays.",
      "Students can use paints and paper there.",
      "They must clean the tables before they leave."
    ],
    slashes: [
      "The art room is open / after school / on Tuesdays.",
      "Students can use / paints and paper / there.",
      "They must clean the tables / before they leave."
    ],
    translations: [
      "美術室は火曜日の放課後に開いています。",
      "生徒はそこで絵の具と紙を使えます。",
      "生徒は帰る前にテーブルをきれいにしなければなりません。"
    ],
    question: "What must students do before they leave?",
    choices: ["Make the tables clean.", "Buy new paints.", "Close the school gate."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "paint", meaning: "絵の具" }, { word: "clean", meaning: "きれいにする" }]
  },
  {
    id: "g4-40", grade: "4", icon: "🥣", topic: "スープ作りの失敗",
    grammar: ["過去形", "so", "疑問詞"],
    sentences: [
      "Tom wanted to make soup for his family.",
      "He added too much salt, so the soup tasted bad.",
      "His sister showed him how to add water slowly."
    ],
    slashes: [
      "Tom wanted to make / soup for his family.",
      "He added too much salt, / so the soup tasted bad.",
      "His sister showed him / how to add water slowly."
    ],
    translations: [
      "トムは家族のためにスープを作ろうと思いました。",
      "彼は塩を入れすぎたので、スープはおいしくなくなりました。",
      "姉（妹）は水を少しずつ加える方法を彼に教えました。"
    ],
    question: "How did Tom's sister help him?",
    choices: ["She showed him how to add water.", "She bought him a new pot.", "She cooked dinner for him."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "add", meaning: "加える" }, { word: "slowly", meaning: "ゆっくりと" }]
  },
  // ==================== 英検3級（50問） ====================
  {
    id: "g4-41", grade: "4", icon: "🌱", topic: "学校・植物の世話",
    grammar: ["過去形", "be動詞", "will", "前置詞", "代名詞"],
    sentences: [
      "Ken planted some flowers behind his school last week.",
      "It was very hot yesterday, so the ground became dry.",
      "He will water the flowers tomorrow morning."
    ],
    slashes: [
      "Ken planted / some flowers / behind his school / last week.",
      "It was / very hot / yesterday, / so / the ground became dry.",
      "He will water / the flowers / tomorrow morning."
    ],
    translations: [
      "ケンは先週、学校の裏に花を植えました。",
      "昨日はとても暑かったので、地面が乾きました。",
      "彼は明日の朝、その花に水をやるつもりです。"
    ],
    question: "When will Ken give water to the flowers?",
    choices: ["The morning after today.", "Yesterday morning.", "Tomorrow evening."],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "planted", meaning: "植えた" },
      { word: "ground", meaning: "地面" }
    ]
  },
  {
    id: "g4-42", grade: "4", icon: "🎂", topic: "家族・誕生日の準備",
    grammar: ["過去形", "be動詞", "不定詞", "前置詞", "代名詞"],
    sentences: [
      "Lisa wanted to buy a cake for her brother.",
      "The cake shop was closed on Monday.",
      "She went there on Tuesday and bought a chocolate cake."
    ],
    slashes: [
      "Lisa wanted / to buy a cake / for her brother.",
      "The cake shop / was closed / on Monday.",
      "She went there / on Tuesday / and bought / a chocolate cake."
    ],
    translations: [
      "リサは弟のためにケーキを買いたいと思いました。",
      "そのケーキ屋は月曜日に閉まっていました。",
      "彼女は火曜日にそこへ行き、チョコレートケーキを買いました。"
    ],
    question: "Why did Lisa want to buy a cake?",
    choices: [
      "To get a cake for her brother.",
      "To meet her brother at the shop.",
      "To make a cake with her brother."
    ],
    answerIndex: 0,
    evidence: [0],
    keywords: [
      { word: "closed", meaning: "閉まっている" },
      { word: "chocolate", meaning: "チョコレート" }
    ]
  },
  {
    id: "g4-43", grade: "4", icon: "🐕", topic: "ペット・犬の散歩",
    grammar: ["現在形", "三人称単数", "比較級", "過去形", "前置詞", "every ～"],
    sentences: [
      "Tom walks his dog every morning.",
      "His dog is older than his friend's dog.",
      "Yesterday, they walked slowly around the lake near his house."
    ],
    slashes: [
      "Tom walks / his dog / every morning.",
      "His dog / is older than / his friend's dog.",
      "Yesterday, / they walked slowly / around the lake / near his house."
    ],
    translations: [
      "トムは毎朝、犬を散歩させます。",
      "彼の犬は友達の犬より年を取っています。",
      "昨日、彼らは家の近くの湖の周りをゆっくり歩きました。"
    ],
    question: "Which dog is younger?",
    choices: [
      "Tom's friend's dog.",
      "Tom's own dog.",
      "A dog at the lake."
    ],
    answerIndex: 0,
    evidence: [1],
    keywords: [
      { word: "slowly", meaning: "ゆっくりと" },
      { word: "lake", meaning: "湖" }
    ]
  },
  {
    id: "g4-44", grade: "4", icon: "☔", topic: "天気・雨の日の予定",
    grammar: ["be going to", "過去形", "will", "前置詞", "代名詞"],
    sentences: [
      "Yuna was going to play tennis outside.",
      "But it started to rain in the afternoon.",
      "She will practice tennis inside the sports center instead."
    ],
    slashes: [
      "Yuna was going to play / tennis / outside.",
      "But it started to rain / in the afternoon.",
      "She will practice / tennis / inside the sports center / instead."
    ],
    translations: [
      "ユナは外でテニスをする予定でした。",
      "しかし、午後に雨が降り始めました。",
      "彼女は代わりにスポーツセンターの中でテニスを練習するつもりです。"
    ],
    question: "Where will Yuna practice tennis?",
    choices: [
      "In a building for sports.",
      "On a court outside.",
      "In her school classroom."
    ],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "instead", meaning: "代わりに" }
    ]
  },
  {
    id: "g4-45", grade: "4", icon: "🍎", topic: "買い物・果物の値段",
    grammar: ["過去形", "比較級", "be動詞", "前置詞", "代名詞"],
    sentences: [
      "Mika visited a fruit store with her mother.",
      "The apples were cheaper than the oranges.",
      "She bought five apples and took them home."
    ],
    slashes: [
      "Mika visited / a fruit store / with her mother.",
      "The apples / were cheaper than / the oranges.",
      "She bought / five apples / and took them home."
    ],
    translations: [
      "ミカは母親と果物屋を訪れました。",
      "リンゴはオレンジより安かったです。",
      "彼女はリンゴを5個買い、家に持ち帰りました。"
    ],
    question: "What was true about the apples?",
    choices: ["They were not as expensive as the oranges.", "They were more expensive than the oranges.", "They were bigger than the oranges."],
    answerIndex: 0,
    evidence: [1],
    keywords: [
      { word: "cheaper", meaning: "より安い" },
      { word: "fruit", meaning: "果物" }
    ]
  },
  {
    id: "g4-46", grade: "4", icon: "📷", topic: "旅行・写真撮影",
    grammar: ["過去形", "最上級", "be動詞", "前置詞", "代名詞"],
    sentences: [
      "Leo visited a small island with his family.",
      "He took many pictures of the beautiful beach.",
      "The sunset was the best part of his trip."
    ],
    slashes: [
      "Leo visited / a small island / with his family.",
      "He took / many pictures / of the beautiful beach.",
      "The sunset / was the best part / of his trip."
    ],
    translations: [
      "レオは家族と小さな島を訪れました。",
      "彼は美しい浜辺の写真をたくさん撮りました。",
      "夕日が彼の旅行で一番よかったことでした。"
    ],
    question: "What did Leo like most about his trip?",
    choices: [
      "Watching the evening sun.",
      "Taking pictures of the beach.",
      "Visiting the island with family."
    ],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "island", meaning: "島" },
      { word: "sunset", meaning: "夕日" }
    ]
  },
  {
    id: "g4-47", grade: "4", icon: "🎹", topic: "音楽・ピアノの練習",
    grammar: ["現在形", "三人称単数", "過去形", "will", "前置詞", "every day"],
    sentences: [
      "Anna practices the piano for thirty minutes every day.",
      "Last night, she learned a new song.",
      "She will play it for her family on Sunday."
    ],
    slashes: [
      "Anna practices / the piano / for thirty minutes / every day.",
      "Last night, / she learned / a new song.",
      "She will play it / for her family / on Sunday."
    ],
    translations: [
      "アンナは毎日30分ピアノを練習します。",
      "昨夜、彼女は新しい曲を覚えました。",
      "彼女は日曜日に家族のためにその曲を演奏するつもりです。"
    ],
    question: "Who will listen to Anna's new song on Sunday?",
    choices: [
      "People in her family.",
      "Students in her class.",
      "Friends from her school."
    ],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "practice", meaning: "練習する" },
      { word: "learn", meaning: "覚える、習う" }
    ]
  },
  {
    id: "g4-48", grade: "4", icon: "🚲", topic: "自転車・安全な通学",
    grammar: ["現在形", "三人称単数", "must", "when", "頻度副詞", "every ～"],
    sentences: [
      "Ben rides his bicycle to school every morning.",
      "He must stop when the traffic light is red.",
      "He always wears a helmet on his way."
    ],
    slashes: [
      "Ben rides / his bicycle / to school / every morning.",
      "He must stop / when / the traffic light is red.",
      "He always wears / a helmet / on his way."
    ],
    translations: [
      "ベンは毎朝、自転車で学校へ行きます。",
      "信号が赤のとき、彼は止まらなければなりません。",
      "彼は道中、いつもヘルメットをかぶります。"
    ],
    question: "When does Ben have to stop his bicycle?",
    choices: [
      "When the light shows red.",
      "When the light shows green.",
      "When he gets to school."
    ],
    answerIndex: 0,
    evidence: [1],
    keywords: [
      { word: "traffic light", meaning: "信号機" },
      { word: "helmet", meaning: "ヘルメット" }
    ]
  },
  {
    id: "g4-49", grade: "4", icon: "🍪", topic: "料理・クッキー作り",
    grammar: ["過去形", "be動詞", "前置詞", "代名詞"],
    sentences: [
      "Sara made some cookies in the kitchen yesterday.",
      "She used butter, sugar, and flour.",
      "Her father ate two cookies and said they were delicious."
    ],
    slashes: [
      "Sara made / some cookies / in the kitchen / yesterday.",
      "She used / butter, sugar, and flour.",
      "Her father ate / two cookies / and said / they were delicious."
    ],
    translations: [
      "サラは昨日、台所でクッキーを作りました。",
      "彼女はバター、砂糖、小麦粉を使いました。",
      "彼女の父親はクッキーを2枚食べ、おいしいと言いました。"
    ],
    question: "How many cookies did Sara's father eat?",
    choices: ["He ate two.", "Three cookies.", "Four cookies."],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "flour", meaning: "小麦粉" },
      { word: "delicious", meaning: "おいしい" }
    ]
  },
  {
    id: "g4-50", grade: "4", icon: "✉️", topic: "友達・手紙のやり取り",
    grammar: ["現在形", "三人称単数", "過去形", "will", "前置詞", "代名詞"],
    sentences: [
      "Riku has a friend in another city.",
      "He received a letter from her last Friday.",
      "He will write a reply after dinner tonight."
    ],
    slashes: [
      "Riku has / a friend / in another city.",
      "He received / a letter / from her / last Friday.",
      "He will write / a reply / after dinner / tonight."
    ],
    translations: [
      "リクには別の町に友達がいます。",
      "彼は先週の金曜日に彼女から手紙を受け取りました。",
      "彼は今夜、夕食後に返事を書くつもりです。"
    ],
    question: "What will Riku do after dinner?",
    choices: [
      "Write a letter back to his friend.",
      "Read a new letter from his friend.",
      "Visit his friend in another city."
    ],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "received", meaning: "受け取った" },
      { word: "reply", meaning: "返事" }
    ]
  },
  {
    id: "g3-1", grade: "3", icon: "💡", topic: "仕事への情熱・信念",
    grammar: ["関係代名詞who", "if", "will"],
    sentences: [
      "Great work often comes from people who love what they do.",
      "If you enjoy your work, you will continue even when things are difficult.",
      "That attitude can change your future."
    ],
    slashes: [
      "Great work often comes / from people who love what they do.",
      "If you enjoy your work, / you will continue / even when things are difficult.",
      "That attitude / can change your future."
    ],
    translations: [
      "素晴らしい仕事は、しばしば自分のしていることを愛する人から生まれます。",
      "もし仕事を楽しんでいれば、物事が困難なときでさえ続けることができるでしょう。",
      "その姿勢があなたの未来を変えることができます。"
    ],
    question: "According to the passage, where does great work often come from?",
    choices: ["From people who enjoy their jobs.", "From people who find their work easy.", "From people who change their future."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "attitude", meaning: "姿勢、態度" }, { word: "difficult", meaning: "困難な" }]
  },
  {
    id: "g3-2", grade: "3", icon: "📦", topic: "顧客視点・サービス改善",
    grammar: ["最上級", "if", "will"],
    sentences: [
      "Customers are the most important part of a business.",
      "If you listen to them carefully, you can improve your service.",
      "As a result, more people will trust you."
    ],
    slashes: [
      "Customers are / the most important part of a business.",
      "If you listen to them carefully, / you can improve your service.",
      "As a result, / more people will trust you."
    ],
    translations: [
      "顧客はビジネスにおいて最も重要な存在です。",
      "もし彼らの声に注意深く耳を傾ければ、サービスを向上させることができます。",
      "その結果、より多くの人々があなたを信頼するようになるでしょう。"
    ],
    question: "How can a business improve its service?",
    choices: ["By listening to customers carefully.", "By getting more customers first.", "By asking customers to trust it."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "improve", meaning: "向上させる、改善する" }, { word: "As a result", meaning: "その結果" }]
  },
  {
    id: "g3-3", grade: "3", icon: "✨", topic: "片づけ習慣・心の平穏",
    grammar: ["関係代名詞省略", "if", "should"],
    sentences: [
      "Many people keep things they do not need.",
      "If something does not make you happy, you should let it go.",
      "A simple life can bring peace."
    ],
    slashes: [
      "Many people keep things / they do not need.",
      "If something does not make you happy, / you should let it go.",
      "A simple life / can bring peace."
    ],
    translations: [
      "多くの人は自分が必要としていないモノを持ち続けています。",
      "もし何かがあなたを幸せにしないなら、それを手放すべきです。",
      "シンプルな生活は心の平穏をもたらしてくれます。"
    ],
    question: "What should you do if something does not make you happy?",
    choices: ["Do not hold on to it.", "Keep it anyway.", "Make it simple."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "let it go", meaning: "それを手放す" }, { word: "peace", meaning: "平穏、平和" }]
  },
  {
    id: "g3-4", grade: "3", icon: "⚾", topic: "日々の積み重ね・プロ意識",
    grammar: ["although", "比較級", "副詞"],
    sentences: [
      "Although talent is important, daily practice is even more important.",
      "People often focus on results.",
      "However, success comes from small efforts every day."
    ],
    slashes: [
      "Although talent is important, / daily practice is even more important.",
      "People often focus / on results.",
      "However, / success comes from small efforts every day."
    ],
    translations: [
      "才能も大切ですが、日々の練習はそれ以上に大切です。",
      "人々はしばしば結果に注目します。",
      "しかし、成功は毎日の小さな努力から生まれるのです。"
    ],
    question: "Where does success come from, according to the speaker?",
    choices: ["From doing small things each day.", "From talent and results.", "From focusing on important results."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "Although ~", meaning: "〜だけれども" }, { word: "effort", meaning: "努力" }]
  },
  {
    id: "g3-5", grade: "3", icon: "🕊️", topic: "教育の機会・希望の力",
    grammar: ["even if", "should", "不定詞"],
    sentences: [
      "Education can change the world.",
      "Even if someone faces difficulties, learning can give that person hope.",
      "That is why every child should have the chance to study."
    ],
    slashes: [
      "Education / can change the world.",
      "Even if someone faces difficulties, / learning can give that person hope.",
      "That is why / every child should have the chance to study."
    ],
    translations: [
      "教育は世界を変えることができます。",
      "たとえ誰かが困難に直面していても、学びはその人に希望を与えることができます。",
      "だからこそ、すべての子供が勉強する機会を持つべきなのです。"
    ],
    question: "What can learning give to someone facing difficulties?",
    choices: ["Hope.", "Money.", "Study."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "Even if ~", meaning: "たとえ〜だとしても" }, { word: "difficulty", meaning: "困難" }]
  },
  {
    id: "g3-6", grade: "3", icon: "🖥️", topic: "AI進化・継続学習",
    grammar: ["関係代名詞who", "will", "比較級"],
    sentences: [
      "Artificial intelligence is developing quickly.",
      "People who learn new technologies will have more opportunities in the future.",
      "Therefore, continuous learning is important."
    ],
    slashes: [
      "Artificial intelligence / is developing quickly.",
      "People who learn new technologies / will have more opportunities in the future.",
      "Therefore, / continuous learning is important."
    ],
    translations: [
      "人工知能（AI）は急速に発展しています。",
      "新しい技術を学ぶ人々は、将来より多くの機会を得るでしょう。",
      "したがって、学び続けることが重要です。"
    ],
    question: "Who will have more opportunities in the future?",
    choices: ["Those who keep learning about technology.", "People who develop AI quickly.", "People who have finished learning."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "develop", meaning: "発展する、開発する" }, { word: "Therefore", meaning: "したがって、それゆえに" }]
  },
  {
    id: "g3-7", grade: "3", icon: "🤖", topic: "アイデア育成・小さな一歩",
    grammar: ["if", "keep ～ing", "過去形"],
    sentences: [
      "New ideas often begin as small projects.",
      "If you keep improving them, they can become something valuable.",
      "Many successful companies started that way."
    ],
    slashes: [
      "New ideas often begin / as small projects.",
      "If you keep improving them, / they can become something valuable.",
      "Many successful companies / started that way."
    ],
    translations: [
      "新しいアイデアはしばしば小さなプロジェクトとして始まります。",
      "もしそれらを改善し続ければ、価値あるものになることができます。",
      "多くの成功した企業はそのようにして始まりました。"
    ],
    question: "How can small projects become something valuable?",
    choices: ["By making them better again and again.", "By starting them as big projects.", "By selling them to a successful company."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "valuable", meaning: "価値のある" }, { word: "that way", meaning: "そのようにして" }]
  },
  {
    id: "g3-8", grade: "3", icon: "🎾", topic: "試合中のメンタル・前向き思考",
    grammar: ["間接疑問文", "can", "頻度副詞"],
    sentences: [
      "Sometimes people make mistakes during important matches.",
      "The important thing is how they respond to those mistakes.",
      "A positive mindset can help them improve."
    ],
    slashes: [
      "Sometimes / people make mistakes / during important matches.",
      "The important thing is / how they respond to those mistakes.",
      "A positive mindset / can help them improve."
    ],
    translations: [
      "大切な試合中に、人は時々ミスをするものです。",
      "重要なのは、そのミスにどう反応（対応）するかです。",
      "前向きな考え方が、彼らが成長するのを助けてくれます。"
    ],
    question: "What does the speaker say is the important thing during matches?",
    choices: ["How people respond to mistakes.", "How many mistakes people make.", "When people make mistakes."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "mindset", meaning: "考え方、心構え" }, { word: "respond to ~", meaning: "〜に反応する、対応する" }]
  },
  {
    id: "g3-9", grade: "3", icon: "⌚", topic: "製品開発・信頼の構築",
    grammar: ["should", "when", "受動態"],
    sentences: [
      "Technology should help people live better lives.",
      "When companies think about their customers, they can create useful products.",
      "Trust is built over time."
    ],
    slashes: [
      "Technology should help people / live better lives.",
      "When companies think about their customers, / they can create useful products.",
      "Trust is built / over time."
    ],
    translations: [
      "テクノロジーは人々がより良い生活を送るのを助けるべきです。",
      "企業が顧客のことを考えるとき、役に立つ製品を作ることができます。",
      "信頼は時間をかけて築かれるものです。"
    ],
    question: "How is trust built, according to the speaker?",
    choices: ["Little by little over time.", "By thinking about technology.", "By creating many products quickly."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "trust", meaning: "信頼" }, { word: "over time", meaning: "時間をかけて" }]
  },
  {
    id: "g3-10", grade: "3", icon: "⚽", topic: "日々の習慣・着実な成長",
    grammar: ["否定文", "if", "will"],
    sentences: [
      "Success does not happen overnight.",
      "If you work hard every day, your skills will improve little by little.",
      "That habit can make a big difference."
    ],
    slashes: [
      "Success does not happen / overnight.",
      "If you work hard every day, / your skills will improve little by little.",
      "That habit / can make a big difference."
    ],
    translations: [
      "成功は一夜にして起こるものではありません。",
      "もし毎日一生懸命努力すれば、あなたのスキルは少しずつ向上するでしょう。",
      "その習慣が大きな違いを生み出すことができます。"
    ],
    question: "How will your skills improve if you work hard every day?",
    choices: ["A little at a time.", "Very quickly.", "Only overnight."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "overnight", meaning: "一夜にして、急に" }, { word: "little by little", meaning: "少しずつ" }]
  },
  {
    id: "g3-11", grade: "3", icon: "🎮", topic: "遊び心・ゲーム制作哲学",
    grammar: ["関係代名詞who", "when", "That is the reason"],
    sentences: [
      "Games can bring happiness to people who play them.",
      "When I create a new game, I think about fun first.",
      "That is the reason many players enjoy my work."
    ],
    slashes: [
      "Games can bring happiness / to people who play them.",
      "When I create a new game, / I think about fun first.",
      "That is the reason / many players enjoy my work."
    ],
    translations: [
      "ゲームはそれを遊ぶ人々に幸せをもたらすことができます。",
      "新しいゲームを作るとき、私はまず楽しさについて考えます。",
      "それが多くのプレイヤーが私の作品を楽しむ理由です。"
    ],
    question: "Why do many players enjoy the speaker's work?",
    choices: ["The speaker thinks about fun first.", "The games are very cheap.", "The speaker makes many games."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "create", meaning: "創造する、作る" }, { word: "reason", meaning: "理由" }]
  },
  {
    id: "g3-12", grade: "3", icon: "🔍", topic: "好奇心・イノベーション",
    grammar: ["if", "can", "動名詞"],
    sentences: [
      "Great ideas often come from simple questions.",
      "If people remain curious, they can discover new possibilities.",
      "Innovation begins with learning."
    ],
    slashes: [
      "Great ideas often come / from simple questions.",
      "If people remain curious, / they can discover new possibilities.",
      "Innovation begins / with learning."
    ],
    translations: [
      "素晴らしいアイデアはしばしば単純な疑問から生まれます。",
      "もし人々が好奇心を持ち続ければ、新しい可能性を発見することができます。",
      "革新は学びから始まります。"
    ],
    question: "How can people discover new possibilities?",
    choices: ["By remaining curious.", "By finding simple answers.", "By stopping learning."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "curious", meaning: "好奇心が強い" }, { word: "possibility", meaning: "可能性" }]
  },
  {
    id: "g3-13", grade: "3", icon: "🛰️", topic: "技術革新・社会の変化",
    grammar: ["現在完了", "受動態"],
    sentences: [
      "Many technologies have changed the way we live.",
      "Some of them were once considered impossible.",
      "Today, they are used by millions of people."
    ],
    slashes: [
      "Many technologies / have changed the way we live.",
      "Some of them / were once considered impossible.",
      "Today, / they are used by millions of people."
    ],
    translations: [
      "多くの技術が私たちの生き方を変えてきました。",
      "それらの一部は、かつて不可能だと考えられていました。",
      "今日では、それらは何百万人もの人々によって使われています。"
    ],
    question: "How were some technologies once considered?",
    choices: ["Impossible.", "Widely used.", "Very cheap."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "consider", meaning: "〜とみなす、考える" }, { word: "millions of ~", meaning: "何百万もの〜" }]
  },
  {
    id: "g3-14", grade: "3", icon: "🎾", topic: "スポーツマンシップ・自己成長",
    grammar: ["not only A but also", "will"],
    sentences: [
      "Success is not only about winning.",
      "It is also about respecting your opponents and improving yourself.",
      "That attitude will help you throughout your life."
    ],
    slashes: [
      "Success is / not only about winning.",
      "It is also about / respecting your opponents and improving yourself.",
      "That attitude / will help you throughout your life."
    ],
    translations: [
      "成功は勝つことだけではありません。",
      "それは対戦相手を尊重し、自分自身を高めることでもあります。",
      "その姿勢はあなたの人生を通じてあなたを助けるでしょう。"
    ],
    question: "Besides winning, what else is success about?",
    choices: ["Respecting opponents and improving yourself.", "Winning against strong opponents.", "Helping your opponents win."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "opponent", meaning: "対戦相手" }, { word: "throughout", meaning: "〜を通じてずっと" }]
  },
  {
    id: "g3-15", grade: "3", icon: "⚡", topic: "若手への助言・努力の価値",
    grammar: ["比較級", "if", "will"],
    sentences: [
      "Young players often ask me for advice.",
      "I tell them that hard work is more important than talent alone.",
      "If they continue practicing, they will improve steadily."
    ],
    slashes: [
      "Young players often / ask me for advice.",
      "I tell them / that hard work is more important than talent alone.",
      "If they continue practicing, / they will improve steadily."
    ],
    translations: [
      "若い選手たちはよく私にアドバイスを求めてきます。",
      "私は彼らに、努力は才能だけよりも重要だと伝えています。",
      "もし練習を続ければ、彼らは着実に上達するでしょう。"
    ],
    question: "What does the speaker say is more important than talent alone?",
    choices: ["Lots of effort.", "Advice.", "Young talent."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "talent", meaning: "才能" }, { word: "steadily", meaning: "着実に" }]
  },
  {
    id: "g3-16", grade: "3", icon: "▶️", topic: "情報アクセス・社会の成長",
    grammar: ["should", "関係代名詞who", "can"],
    sentences: [
      "Technology should be available to everyone.",
      "People who have access to information can learn faster.",
      "As a result, society can grow together."
    ],
    slashes: [
      "Technology should be / available to everyone.",
      "People who have access to information / can learn faster.",
      "As a result, / society can grow together."
    ],
    translations: [
      "テクノロジーはすべての人に利用可能であるべきです。",
      "情報にアクセスできる人々は、より速く学ぶことができます。",
      "その結果、社会は共に成長することができます。"
    ],
    question: "Why can society grow together?",
    choices: ["People with access to information learn faster.", "Technology is too expensive for many people.", "Everyone has the same skills."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "available", meaning: "利用できる、手に入る" }, { word: "society", meaning: "社会" }]
  },
  {
    id: "g3-17", grade: "3", icon: "📽️", topic: "物語の力・大人の想像力",
    grammar: ["関係代名詞who", "even", "That is why"],
    sentences: [
      "Stories can inspire people in different ways.",
      "Even adults who are busy need time to dream.",
      "That is why imagination is important."
    ],
    slashes: [
      "Stories can inspire people / in different ways.",
      "Even adults who are busy / need time to dream.",
      "That is why / imagination is important."
    ],
    translations: [
      "物語はさまざまな方法で人々にインスピレーションを与えることができます。",
      "忙しい大人でさえ、夢を見る時間が必要です。",
      "だからこそ、想像力が大切なのです。"
    ],
    question: "Why is imagination important?",
    choices: ["Even busy adults need time to dream.", "Stories are only for children.", "Adults have no time to read."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "inspire", meaning: "刺激する、勇気づける" }, { word: "imagination", meaning: "想像力" }]
  },
  {
    id: "g3-18", grade: "3", icon: "🤝", topic: "リーダーシップ・傾聴の姿勢",
    grammar: ["if", "比較級", "help＋人＋動詞"],
    sentences: [
      "Leadership requires both confidence and kindness.",
      "If you listen carefully to others, you can make better decisions.",
      "Strong relationships help organizations succeed."
    ],
    slashes: [
      "Leadership requires / both confidence and kindness.",
      "If you listen carefully to others, / you can make better decisions.",
      "Strong relationships / help organizations succeed."
    ],
    translations: [
      "リーダーシップには自信と優しさの両方が必要です。",
      "もし他人の話に注意深く耳を傾ければ、より良い決断を下すことができます。",
      "強い信頼関係が組織の成功を助けます。"
    ],
    question: "What two things does leadership require?",
    choices: ["Believing in yourself and being kind.", "Decisions and relationships.", "Listening and speaking."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "require", meaning: "必要とする" }, { word: "decision", meaning: "決断" }]
  },
  {
    id: "g3-19", grade: "3", icon: "🖥️", topic: "計算機の進化・変化への適応",
    grammar: ["比較級", "because", "関係代名詞who"],
    sentences: [
      "Computers today are far more powerful than those of the past.",
      "Because technology changes quickly, people must continue learning.",
      "Those who adapt can find many opportunities."
    ],
    slashes: [
      "Computers today are / far more powerful than those of the past.",
      "Because technology changes quickly, / people must continue learning.",
      "Those who adapt / can find many opportunities."
    ],
    translations: [
      "今日のコンピュータは過去のそれよりもはるかに高性能です。",
      "テクノロジーは急速に変化するため、人々は学び続けなければなりません。",
      "変化に適応する人々は、多くの機会を見つけることができます。"
    ],
    question: "Who can find many opportunities?",
    choices: ["Those who change with the times.", "Those who build computers.", "Those who stay the same."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "powerful", meaning: "強力な、高性能な" }, { word: "adapt", meaning: "適応する" }]
  },
  {
    id: "g3-20", grade: "3", icon: "🎮", topic: "創作の過程・小さな構想",
    grammar: ["although", "can", "過去形"],
    sentences: [
      "Creative work often begins with a small idea.",
      "Although the process can be difficult, it is worth the effort.",
      "Many successful projects started from simple concepts."
    ],
    slashes: [
      "Creative work often begins / with a small idea.",
      "Although the process can be difficult, / it is worth the effort.",
      "Many successful projects / started from simple concepts."
    ],
    translations: [
      "創造的な仕事はしばしば小さなアイデアから始まります。",
      "その過程は困難なこともありますが、努力する価値があります。",
      "多くの成功したプロジェクトはシンプルな構想から始まりました。"
    ],
    question: "How did many successful projects start?",
    choices: ["From a simple starting point.", "From difficult processes.", "From large efforts."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "process", meaning: "過程、プロセス" }, { word: "be worth ~", meaning: "〜の価値がある" }]
  },
  {
    id: "g3-21", grade: "3", icon: "💡", topic: "革新的な製品・柔軟な発想",
    grammar: ["目的格関係代名詞", "現在分詞", "形式主語"],
    sentences: [
      "The product that we created changed the industry.",
      "People using it found new possibilities.",
      "It is important to think differently."
    ],
    slashes: [
      "The product / that we created / changed the industry.",
      "People / using it / found new possibilities.",
      "It is important / to think differently."
    ],
    translations: [
      "私たちが作ったその製品は業界を変えました。",
      "それを使っている人々は新しい可能性を見つけました。",
      "異なる視点で考えることが大切です。"
    ],
    question: "Who found new possibilities?",
    choices: ["People using the product.", "The people who created it.", "Workers in other industries."],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [{ word: "differently", meaning: "異なって、違った形で" }, { word: "possibility", meaning: "可能性" }]
  },
  {
    id: "g3-22", grade: "3", icon: "📦", topic: "利便性の追求・読書からの着想",
    grammar: ["目的格関係代名詞", "関係代名詞who", "形式主語"],
    sentences: [
      "The book that I read yesterday gave me a new idea.",
      "Customers who looked for convenience helped shape our business.",
      "It is necessary to listen to customers carefully."
    ],
    slashes: [
      "The book / that I read yesterday / gave me a new idea.",
      "Customers / who looked for convenience / helped shape our business.",
      "It is necessary / to listen to customers carefully."
    ],
    translations: [
      "私が昨日読んだ本は新しいアイデアを与えてくれました。",
      "利便性を求めていた顧客が私たちのビジネスを形作るのを助けました。",
      "顧客の声に注意深く耳を傾けることが必要です。"
    ],
    question: "What is necessary according to the speaker?",
    choices: ["To pay attention to what customers say.", "To read one interesting book every day.", "To look for more useful products."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "convenience", meaning: "利便性、便利さ" }, { word: "necessary", meaning: "必要な" }]
  },
  {
    id: "g3-23", grade: "3", icon: "🖥️", topic: "技術進歩・新しいスキル習得",
    grammar: ["目的格関係代名詞", "過去分詞", "形式主語"],
    sentences: [
      "The technology that engineers developed is changing the world.",
      "People excited by AI are learning new skills.",
      "It is exciting to see this progress."
    ],
    slashes: [
      "The technology / that engineers developed / is changing the world.",
      "People / excited by AI / are learning new skills.",
      "It is exciting / to see this progress."
    ],
    translations: [
      "エンジニアたちが開発した技術は世界を変えています。",
      "AIにワクワクしている人々は新しいスキルを学んでいます。",
      "この進歩を見ることはワクワクします。"
    ],
    question: "What are people excited by AI doing?",
    choices: ["Learning to do new things.", "Developing new technology.", "Watching engineers work."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "engineer", meaning: "技術者、エンジニア" }, { word: "progress", meaning: "進歩、前進" }]
  },
  {
    id: "g3-24", grade: "3", icon: "🤖", topic: "AI学習・技術理解の重要性",
    grammar: ["目的格関係代名詞", "形容詞的分詞", "形式主語"],
    sentences: [
      "The idea that we discussed became a successful project.",
      "Many students interested in AI are studying programming.",
      "It is useful to understand new technologies."
    ],
    slashes: [
      "The idea / that we discussed / became a successful project.",
      "Many students / interested in AI / are studying programming.",
      "It is useful / to understand new technologies."
    ],
    translations: [
      "私たちが話し合ったアイデアは成功したプロジェクトになりました。",
      "AIに興味がある多くの学生がプログラミングを学んでいます。",
      "新しい技術を理解することは役に立ちます。"
    ],
    question: "What are many students interested in AI studying?",
    choices: ["Programming.", "How to discuss ideas.", "Successful projects."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "discuss", meaning: "話し合う、議論する" }, { word: "understand", meaning: "理解する" }]
  },
  {
    id: "g3-25", grade: "3", icon: "⌚", topic: "顧客満足・口コミと信頼",
    grammar: ["目的格関係代名詞", "過去分詞", "形式主語"],
    sentences: [
      "The device that our team designed is used worldwide.",
      "People satisfied with the product often recommend it.",
      "It is difficult to earn trust."
    ],
    slashes: [
      "The device / that our team designed / is used worldwide.",
      "People / satisfied with the product / often recommend it.",
      "It is difficult / to earn trust."
    ],
    translations: [
      "私たちのチームが設計した機器は世界中で使われています。",
      "その製品に満足している人々はよくそれを勧めます。",
      "信頼を得ることは難しいことです。"
    ],
    question: "What do people satisfied with the product often do?",
    choices: ["Tell others it is good.", "Design a new product.", "Use it only at home."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "satisfied with ~", meaning: "〜に満足している" }, { word: "recommend", meaning: "勧める、推薦する" }]
  },
  {
    id: "g3-26", grade: "3", icon: "⚾", topic: "指導者の助言・プロの観察",
    grammar: ["目的格関係代名詞", "現在分詞", "形式主語"],
    sentences: [
      "The advice that my coach gave me was valuable.",
      "Young players watching professionals can learn a lot.",
      "It is important to practice every day."
    ],
    slashes: [
      "The advice / that my coach gave me / was valuable.",
      "Young players / watching professionals / can learn a lot.",
      "It is important / to practice every day."
    ],
    translations: [
      "コーチが私にくれたアドバイスは価値がありました。",
      "プロを見ている若い選手たちは多くのことを学べます。",
      "毎日練習することが大切です。"
    ],
    question: "Who can learn a lot by watching professionals?",
    choices: ["Athletes in their youth.", "The speaker's coach.", "Professionals."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "advice", meaning: "助言、アドバイス" }, { word: "professional", meaning: "プロ、専門家" }]
  },
  {
    id: "g3-27", grade: "3", icon: "🎾", topic: "困難への挑戦・心の健康",
    grammar: ["目的格関係代名詞", "現在分詞", "形式主語"],
    sentences: [
      "The lesson that I learned from competition was simple.",
      "People facing challenges become stronger.",
      "It is healthy to keep a positive mindset."
    ],
    slashes: [
      "The lesson / that I learned from competition / was simple.",
      "People / facing challenges / become stronger.",
      "It is healthy / to keep a positive mindset."
    ],
    translations: [
      "競争から私が学んだ教訓はシンプルでした。",
      "困難や課題に立ち向かう人々はより強くなります。",
      "前向きな考え方を保つことは健全です。"
    ],
    question: "What happens to people facing challenges?",
    choices: ["They become stronger.", "They learn simple lessons.", "They stop competing."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "competition", meaning: "競争、試合" }, { word: "face", meaning: "直面する、立ち向かう" }]
  },
  {
    id: "g3-28", grade: "3", icon: "📽️", topic: "長編映画制作・創造的な成長",
    grammar: ["目的格関係代名詞", "過去分詞", "形式主語"],
    sentences: [
      "The movie that I created took many years to complete.",
      "Children inspired by stories often become creative adults.",
      "It is wonderful to imagine new worlds."
    ],
    slashes: [
      "The movie / that I created / took many years to complete.",
      "Children / inspired by stories / often become creative adults.",
      "It is wonderful / to imagine new worlds."
    ],
    translations: [
      "私が作った映画は完成までに何年もかかりました。",
      "物語に刺激を受けた子供たちはしばしば創造的な大人になります。",
      "新しい世界を想像することは素晴らしいことです。"
    ],
    question: "How long did it take to complete the movie?",
    choices: ["A long time.", "A few weeks.", "One month."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "complete", meaning: "完成させる" }, { word: "imagine", meaning: "想像する" }]
  },
  {
    id: "g3-29", grade: "3", icon: "🎮", topic: "冒険体験・ものづくりの喜び",
    grammar: ["目的格関係代名詞", "現在分詞", "形式主語"],
    sentences: [
      "The game that our team developed became popular worldwide.",
      "Players enjoying adventures often remember the experience.",
      "It is fun to create something new."
    ],
    slashes: [
      "The game / that our team developed / became popular worldwide.",
      "Players / enjoying adventures / often remember the experience.",
      "It is fun / to create something new."
    ],
    translations: [
      "私たちのチームが開発したゲームは世界中で人気になりました。",
      "冒険を楽しんでいるプレイヤーはその体験をよく覚えています。",
      "新しいものを作ることは楽しいことです。"
    ],
    question: "What is fun according to the speaker?",
    choices: ["To make new things.", "To remember the experience.", "To make the game popular."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "popular", meaning: "人気のある" }, { word: "adventure", meaning: "冒険" }]
  },
  {
    id: "g3-30", grade: "3", icon: "✨", topic: "シンプルな暮らし・集中環境",
    grammar: ["目的格関係代名詞", "過去分詞", "形式主語"],
    sentences: [
      "The idea that I shared helped many people.",
      "People surrounded by unnecessary things sometimes feel stressed.",
      "It is easier to focus when life is simple."
    ],
    slashes: [
      "The idea / that I shared / helped many people.",
      "People / surrounded by unnecessary things / sometimes feel stressed.",
      "It is easier / to focus when life is simple."
    ],
    translations: [
      "私が共有したアイデアは多くの人々を助けました。",
      "不要なものに囲まれている人々は時々ストレスを感じます。",
      "生活がシンプルだと集中しやすくなります。"
    ],
    question: "When is it easier to focus?",
    choices: ["When your life is not complicated.", "When people share ideas.", "When you have many things."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "unnecessary", meaning: "不要な" }, { word: "focus", meaning: "集中する" }]
  },
  {
    id: "g3-31", grade: "3", icon: "🌱", topic: "食料問題・サステナブル技術",
    grammar: ["現在完了", "関係代名詞that", "in order to"],
    sentences: [
      "Cities have grown rapidly over the past few decades.",
      "We developed indoor farms that use much less water.",
      "In order to feed the future, we must rethink how we grow food."
    ],
    slashes: [
      "Cities have grown rapidly / over the past few decades.",
      "We developed indoor farms / that use much less water.",
      "In order to feed the future, / we must rethink / how we grow food."
    ],
    translations: [
      "都市は過去数十年間で急速に成長しました。",
      "私たちははるかに少ない水を使う屋内農場を開発しました。",
      "未来に食料を供給するために、食べ物の育て方を再考しなければなりません。"
    ],
    question: "What advantage do the indoor farms have?",
    choices: ["They use much less water.", "They help cities grow rapidly.", "They use much more water."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "rapidly", meaning: "急速に" }, { word: "in order to ~", meaning: "〜するために" }]
  },
  {
    id: "g3-32", grade: "3", icon: "🧠", topic: "睡眠と記憶・学習効率",
    grammar: ["間接疑問文", "while", "形式主語"],
    sentences: [
      "Many students wonder how they can remember what they study.",
      "Research shows that the brain organizes memories while we sleep.",
      "It is clear that getting enough sleep improves learning."
    ],
    slashes: [
      "Many students wonder / how they can remember what they study.",
      "Research shows / that the brain organizes memories / while we sleep.",
      "It is clear / that getting enough sleep improves learning."
    ],
    translations: [
      "多くの学生が、勉強したことをどうすれば覚えられるのか疑問に思っています。",
      "研究によると、私たちが眠っている間に脳は記憶を整理します。",
      "十分な睡眠をとることが学習効率を高めるのは明らかです。"
    ],
    question: "When does the brain organize memories?",
    choices: ["During sleep.", "While we study.", "When we wonder about memory."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "organize", meaning: "整理する" }, { word: "memory", meaning: "記憶" }]
  },
  {
    id: "g3-33", grade: "3", icon: "🌊", topic: "海洋プラスチック・行動変容",
    grammar: ["受動態", "if", "each"],
    sentences: [
      "Millions of tons of plastic are thrown away every year.",
      "If everyone reduces single-use items, the ocean will recover.",
      "Small choices made by each person can protect marine life."
    ],
    slashes: [
      "Millions of tons of plastic / are thrown away every year.",
      "If everyone reduces single-use items, / the ocean will recover.",
      "Small choices / made by each person / can protect marine life."
    ],
    translations: [
      "毎年何百万トンものプラスチックが捨てられています。",
      "もし誰もが使い捨て製品を減らせば、海は回復するでしょう。",
      "一人ひとりによる小さな選択が海の生き物を守ることができます。"
    ],
    question: "How can the ocean recover?",
    choices: ["By reducing single-use items.", "By throwing away more plastic.", "By moving marine life to rivers."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "throw away", meaning: "捨てる" }, { word: "recover", meaning: "回復する" }]
  },
  {
    id: "g3-34", grade: "3", icon: "🏛️", topic: "過去の教訓・未来への視点",
    grammar: ["関係代名詞what", "by ～ing", "so that"],
    sentences: [
      "History is not just a list of dates and names.",
      "By studying what happened in the past, we can avoid repeating mistakes.",
      "We learn history so that we can build a wiser society."
    ],
    slashes: [
      "History is not just / a list of dates and names.",
      "By studying what happened in the past, / we can avoid repeating mistakes.",
      "We learn history / so that we can build a wiser society."
    ],
    translations: [
      "歴史は単なる日付や名前のリストではありません。",
      "過去に起こったことを学ぶことで、過ちを繰り返すのを避けられます。",
      "より賢明な社会を築けるように、私たちは歴史を学ぶのです。"
    ],
    question: "How can we avoid repeating mistakes?",
    choices: ["By looking back at earlier events.", "By building a wiser society first.", "By learning a list of dates and names."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "avoid", meaning: "避ける" }, { word: "so that ~", meaning: "〜するために" }]
  },
  {
    id: "g3-35", grade: "3", icon: "🎨", topic: "ユニバーサル設計・使いやすさ",
    grammar: ["関係代名詞who", "whether", "should"],
    sentences: [
      "Good design should be accessible to people who have different needs.",
      "Whether someone is young or old, a product should be easy to understand.",
      "Empathy is the foundation of great design."
    ],
    slashes: [
      "Good design should be accessible / to people who have different needs.",
      "Whether someone is young or old, / a product should be easy to understand.",
      "Empathy is / the foundation of great design."
    ],
    translations: [
      "良いデザインは、異なるニーズを持つ人々にとっても使いやすいものであるべきです。",
      "若くても年配でも、製品は理解しやすいものであるべきです。",
      "共感こそが素晴らしいデザインの土台です。"
    ],
    question: "What is the foundation of great design?",
    choices: ["Empathy.", "Young users.", "Easy products."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "accessible", meaning: "利用しやすい" }, { word: "empathy", meaning: "共感" }]
  },
  {
    id: "g3-36", grade: "3", icon: "🚀", topic: "地球環境・宇宙からの視点",
    grammar: ["when", "関係代名詞that", "間接疑問文"],
    sentences: [
      "When I looked at Earth from space, I saw no borders.",
      "The thin blue atmosphere that protects us looked very fragile.",
      "I realized how important it is to care for our planet."
    ],
    slashes: [
      "When I looked at Earth from space, / I saw no borders.",
      "The thin blue atmosphere / that protects us / looked very fragile.",
      "I realized / how important it is to care for our planet."
    ],
    translations: [
      "宇宙から地球を見たとき、国境は見えませんでした。",
      "私たちを守っている薄い青い大気はとても壊れやすく見えました。",
      "私たちの惑星を大切にすることがどれほど重要かを実感しました。"
    ],
    question: "Why did the speaker realize the importance of caring for our planet?",
    choices: ["The atmosphere looked very fragile from space.", "Many borders could be seen from space.", "The speaker lived on the moon."],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [{ word: "atmosphere", meaning: "大気" }, { word: "realize", meaning: "実感する、気づく" }]
  },
  {
    id: "g3-37", grade: "3", icon: "🎵", topic: "音楽の普遍性・感情の共有",
    grammar: ["関係代名詞that", "even if", "can"],
    sentences: [
      "Music is a universal language that touches human hearts.",
      "Even if people speak different languages, they can share the same emotion.",
      "A single song can bring strangers together."
    ],
    slashes: [
      "Music is a universal language / that touches human hearts.",
      "Even if people speak different languages, / they can share the same emotion.",
      "A single song / can bring strangers together."
    ],
    translations: [
      "音楽は人の心に触れる世界共通の言語です。",
      "たとえ異なる言語を話していても、同じ感情を分かち合うことができます。",
      "たった一曲の歌が、見知らぬ人々を一つにすることができます。"
    ],
    question: "What can people share through music even if they speak different languages?",
    choices: ["The same feelings.", "The same language.", "The same singer."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "universal", meaning: "世界共通の、普遍的な" }, { word: "emotion", meaning: "感情" }]
  },
  {
    id: "g3-38", grade: "3", icon: "📖", topic: "主体的な学び・好奇心",
    grammar: ["instead of", "encourage", "関係代名詞who"],
    sentences: [
      "Instead of just memorizing facts, students should ask questions.",
      "Teachers who encourage curiosity help students think independently.",
      "True education prepares young people for lifelong learning."
    ],
    slashes: [
      "Instead of just memorizing facts, / students should ask questions.",
      "Teachers who encourage curiosity / help students think independently.",
      "True education prepares young people / for lifelong learning."
    ],
    translations: [
      "単に事実を暗記する代わりに、生徒は質問をすべきです。",
      "好奇心を促す先生は、生徒が自立して考えるのを助けます。",
      "真の教育は若者に生涯学び続ける準備をさせます。"
    ],
    question: "What should students do instead of just memorizing facts?",
    choices: ["Ask things they want to know.", "Teach their teachers.", "Learn facts for life."],
    answerIndex: 0,
    evidence: [0],
    keywords: [{ word: "instead of ~", meaning: "〜の代わりに" }, { word: "encourage", meaning: "促す、励ます" }]
  },
  {
    id: "g3-39", grade: "3", icon: "🏃‍♀️", topic: "自己管理・忍耐力",
    grammar: ["動名詞", "間接疑問文", "形式主語"],
    sentences: [
      "Running a marathon requires both physical strength and mental focus.",
      "During the hardest part of the race, I remind myself why I started.",
      "It is satisfying to cross the finish line after months of training."
    ],
    slashes: [
      "Running a marathon requires / both physical strength and mental focus.",
      "During the hardest part of the race, / I remind myself why I started.",
      "It is satisfying / to cross the finish line after months of training."
    ],
    translations: [
      "マラソンを走るには体力と精神的な集中力の両方が必要です。",
      "レースで最も辛い時間帯には、なぜ始めたのかを自分に思い出させます。",
      "何ヶ月ものトレーニングの後にゴールラインを越えるのは満足感があります。"
    ],
    question: "What does the speaker do during the hardest part of the race?",
    choices: ["Remembers the reason for starting.", "Stops to rest for a while.", "Plans the next months of training."],
    answerIndex: 0,
    evidence: [1],
    keywords: [{ word: "require", meaning: "必要とする" }, { word: "satisfying", meaning: "満足感を与える" }]
  },
  {
    id: "g3-40", grade: "3", icon: "🌐", topic: "協働開発・知識の共有",
    grammar: ["受動態", "when", "比較級"],
    sentences: [
      "Great software is often built by communities working together.",
      "When knowledge is shared openly, anyone can contribute improvements.",
      "Collaboration allows us to solve problems faster than working alone."
    ],
    slashes: [
      "Great software is often built / by communities working together.",
      "When knowledge is shared openly, / anyone can contribute improvements.",
      "Collaboration allows us / to solve problems faster than working alone."
    ],
    translations: [
      "優れたソフトウェアは、しばしば協力し合うコミュニティによって作られます。",
      "知識がオープンに共有されると、誰でも改善に貢献できます。",
      "協働することで、一人で働くよりも速く問題を解決できます。"
    ],
    question: "What does collaboration allow us to do?",
    choices: ["Fix problems more quickly than one person can.", "Work alone more easily.", "Build software without sharing it."],
    answerIndex: 0,
    evidence: [2],
    keywords: [{ word: "contribute", meaning: "貢献する" }, { word: "collaboration", meaning: "協働、協力" }]
  },
  {
    id: "g3-41", grade: "3", icon: "🏡", topic: "引っ越し・新しい近所",
    grammar: ["過去形", "関係代名詞who", "前置詞", "代名詞"],
    sentences: [
      "Mika moved to a new town last month.",
      "A boy who lives next door showed her a small park.",
      "They played there after school yesterday."
    ],
    slashes: [
      "Mika moved / to a new town / last month.",
      "A boy / who lives next door / showed her / a small park.",
      "They played there / after school / yesterday."
    ],
    translations: [
      "ミカは先月、新しい町に引っ越しました。",
      "隣に住んでいる男の子が彼女に小さな公園を案内しました。",
      "彼らは昨日、放課後にそこで遊びました。"
    ],
    question: "Who showed Mika the park?",
    choices: [
      "A boy from the next house.",
      "A teacher from her school.",
      "A friend from her old town."
    ],
    answerIndex: 0,
    evidence: [1],
    keywords: [
      { word: "moved", meaning: "引っ越した" },
      { word: "next door", meaning: "隣に" }
    ]
  },
  {
    id: "g3-42", grade: "3", icon: "🎁", topic: "誕生日・手作りの贈り物",
    grammar: ["過去形", "受動態", "関係代名詞that", "前置詞", "代名詞"],
    sentences: [
      "Ken wanted a special gift for his sister.",
      "He made a small box that could hold her favorite rings.",
      "The box was decorated with blue flowers."
    ],
    slashes: [
      "Ken wanted / a special gift / for his sister.",
      "He made / a small box / that could hold / her favorite rings.",
      "The box was decorated / with blue flowers."
    ],
    translations: [
      "ケンは姉か妹のために特別な贈り物が欲しいと思いました。",
      "彼は彼女のお気に入りの指輪を入れられる小さな箱を作りました。",
      "その箱は青い花で飾られていました。"
    ],
    question: "What did Ken make for his sister?",
    choices: [
      "A case for her jewelry.",
      "A picture of blue flowers.",
      "A bag for her schoolbooks."
    ],
    answerIndex: 0,
    evidence: [0, 1],
    multiSentence: true,
    keywords: [
      { word: "gift", meaning: "贈り物" },
      { word: "rings", meaning: "指輪" },
      { word: "decorated", meaning: "飾られた" }
    ]
  },
  {
    id: "g3-43", grade: "3", icon: "🌧️", topic: "天気・突然の雨",
    grammar: ["過去形", "when", "前置詞", "代名詞"],
    sentences: [
      "Tom forgot his umbrella on a rainy morning.",
      "He waited under a large tree near the station.",
      "His clothes were completely wet when he arrived at school."
    ],
    slashes: [
      "Tom forgot / his umbrella / on a rainy morning.",
      "He waited / under a large tree / near the station.",
      "His clothes were completely wet / when he arrived / at school."
    ],
    translations: [
      "トムは雨の朝に傘を忘れました。",
      "彼は駅の近くの大きな木の下で待ちました。",
      "学校に着いたとき、彼の服は完全にぬれていました。"
    ],
    question: "Where did Tom wait during the rain?",
    choices: [
      "Below a tree by the station.",
      "Inside a shop by the station.",
      "Under a roof at his school."
    ],
    answerIndex: 0,
    evidence: [1],
    keywords: [
      { word: "completely", meaning: "完全に" },
      { word: "wet", meaning: "ぬれた" }
    ]
  },
  {
    id: "g3-44", grade: "3", icon: "🧩", topic: "学校・パズル大会",
    grammar: ["現在完了", "過去形", "be動詞", "比較級", "前置詞", "代名詞"],
    sentences: [
      "Our school has held a puzzle contest three times.",
      "This year's questions were harder than last year's.",
      "Yuna finished every question and won first place."
    ],
    slashes: [
      "Our school has held / a puzzle contest / three times.",
      "This year's questions / were harder than / last year's.",
      "Yuna finished / every question / and won / first place."
    ],
    translations: [
      "私たちの学校はパズル大会を3回開催したことがあります。",
      "今年の問題は去年の問題より難しかったです。",
      "ユナはすべての問題を解き終え、1位になりました。"
    ],
    question: "Which statement about this year's contest is correct?",
    choices: [
      "Its questions were more difficult.",
      "Its questions were much easier.",
      "Its questions were all the same."
    ],
    answerIndex: 0,
    evidence: [1],
    keywords: [
      { word: "held", meaning: "開催した" },
      { word: "contest", meaning: "大会・競技会" }
    ]
  },
  {
    id: "g3-45", grade: "3", icon: "🍞", topic: "職業体験・パン屋の仕事",
    grammar: ["過去形", "受動態", "不定詞", "動名詞", "before", "前置詞", "代名詞"],
    sentences: [
      "Lisa visited a bakery to learn about making bread.",
      "The bread was made early every morning.",
      "She helped put fresh bread on the shelves before the shop opened."
    ],
    slashes: [
      "Lisa visited / a bakery / to learn about / making bread.",
      "The bread was made / early every morning.",
      "She helped put / fresh bread / on the shelves / before the shop opened."
    ],
    translations: [
      "リサはパン作りについて学ぶためにパン屋を訪れました。",
      "パンは毎朝早く作られていました。",
      "彼女は店が開く前に焼きたてのパンを棚に並べるのを手伝いました。"
    ],
    question: "When did Lisa help put bread on the shelves?",
    choices: [
      "Before customers could enter the shop.",
      "After the shop closed for the day.",
      "While customers were buying bread."
    ],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "bakery", meaning: "パン屋" },
      { word: "shelves", meaning: "棚" },
      { word: "fresh", meaning: "新鮮な・できたての" }
    ]
  },
  {
    id: "g3-46", grade: "3", icon: "🦋", topic: "自然観察・チョウの成長",
    grammar: ["現在完了", "過去形", "現在分詞", "前置詞", "代名詞"],
    sentences: [
      "Anna has watched a small butterfly since Monday.",
      "It stayed on a flower for a long time yesterday.",
      "This morning, she saw it flying above the garden."
    ],
    slashes: [
      "Anna has watched / a small butterfly / since Monday.",
      "It stayed / on a flower / for a long time / yesterday.",
      "This morning, / she saw it flying / above the garden."
    ],
    translations: [
      "アンナは月曜日から小さなチョウを観察しています。",
      "昨日、そのチョウは長い間、花の上にとまっていました。",
      "今朝、彼女はそれが庭の上を飛んでいるのを見ました。"
    ],
    question: "When did Anna begin watching the butterfly?",
    choices: [
      "At the start of the week.",
      "At the end of the week.",
      "In the middle of the week."
    ],
    answerIndex: 0,
    evidence: [0],
    keywords: [
      { word: "butterfly", meaning: "チョウ" },
      { word: "above", meaning: "～の上に" }
    ]
  },
  {
    id: "g3-47", grade: "3", icon: "🎭", topic: "学校行事・衣装の準備",
    grammar: ["過去形", "関係代名詞that", "受動態", "before", "前置詞", "代名詞"],
    sentences: [
      "Our class prepared costumes for a school festival.",
      "The hats that we made were too small.",
      "New hats were made by our teacher before the festival began."
    ],
    slashes: [
      "Our class prepared / costumes / for a school festival.",
      "The hats / that we made / were too small.",
      "New hats were made / by our teacher / before the festival began."
    ],
    translations: [
      "私たちのクラスは学校祭のために衣装を準備しました。",
      "私たちが作った帽子は小さすぎました。",
      "学校祭が始まる前に、新しい帽子が先生によって作られました。"
    ],
    question: "Who made the new hats?",
    choices: [
      "Their teacher.",
      "The students' parents.",
      "The festival visitors."
    ],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "costumes", meaning: "衣装" },
      { word: "prepared", meaning: "準備した" }
    ]
  },
  {
    id: "g3-48", grade: "3", icon: "🚉", topic: "交通・忘れ物の発見",
    grammar: ["過去形", "間接疑問文", "動名詞", "before", "代名詞"],
    sentences: [
      "Riku found a wallet on the train yesterday.",
      "He did not know who the owner was.",
      "He gave it to a station worker before going home."
    ],
    slashes: [
      "Riku found / a wallet / on the train / yesterday.",
      "He did not know / who the owner was.",
      "He gave it / to a station worker / before going home."
    ],
    translations: [
      "リクは昨日、電車の中で財布を見つけました。",
      "彼は持ち主が誰なのか知りませんでした。",
      "彼は帰宅する前に、それを駅員に渡しました。"
    ],
    question: "Why did Riku give the wallet to a station worker?",
    choices: [
      "He did not know its owner.",
      "He wanted to buy a ticket.",
      "He needed money for the train."
    ],
    answerIndex: 0,
    evidence: [1, 2],
    multiSentence: true,
    keywords: [
      { word: "wallet", meaning: "財布" },
      { word: "owner", meaning: "持ち主" }
    ]
  },
  {
    id: "g3-49", grade: "3", icon: "🌳", topic: "地域活動・木を植える",
    grammar: ["現在完了", "受動態", "過去形", "前置詞", "代名詞"],
    sentences: [
      "People in our town have planted many trees this year.",
      "Twenty trees were planted near the hospital last Sunday.",
      "Some children helped carry water for the new trees."
    ],
    slashes: [
      "People in our town / have planted / many trees / this year.",
      "Twenty trees were planted / near the hospital / last Sunday.",
      "Some children helped carry / water / for the new trees."
    ],
    translations: [
      "私たちの町の人々は今年、多くの木を植えました。",
      "先週の日曜日、病院の近くに20本の木が植えられました。",
      "何人かの子どもたちは新しい木のために水を運ぶのを手伝いました。"
    ],
    question: "Where were twenty trees planted?",
    choices: [
      "Close to a place for sick people.",
      "Beside a building for students.",
      "Behind a store selling plants."
    ],
    answerIndex: 0,
    evidence: [1],
    keywords: [
      { word: "planted", meaning: "植えた" },
      { word: "hospital", meaning: "病院" }
    ]
  },
  {
    id: "g3-50", grade: "3", icon: "🔭", topic: "科学・月の観察",
    grammar: ["現在完了", "過去形", "間接疑問文", "前置詞", "代名詞"],
    sentences: [
      "Leo has studied the moon for two years.",
      "Last night, he wondered why its shape looked different.",
      "He checked a science website and found an explanation."
    ],
    slashes: [
      "Leo has studied / the moon / for two years.",
      "Last night, / he wondered / why its shape looked different.",
      "He checked / a science website / and found / an explanation."
    ],
    translations: [
      "レオは2年間、月について勉強しています。",
      "昨夜、彼はなぜ月の形が違って見えるのか不思議に思いました。",
      "彼は科学のウェブサイトを調べ、説明を見つけました。"
    ],
    question: "Where did Leo find information about the moon?",
    choices: [
      "On a website about science.",
      "In a book about space.",
      "At a museum about stars."
    ],
    answerIndex: 0,
    evidence: [2],
    keywords: [
      { word: "wondered", meaning: "不思議に思った" },
      { word: "explanation", meaning: "説明" }
    ]
  }
];
