// GroupBundle のなかま（テーマ）と、パズルの作り方
//
// 単語は shared/words.js（StudyDesk 共通の単語リスト）から取る。ここには単語の「なかま分け」だけを書く。
// 変えたら、リポジトリのルートで node tools/check-words.mjs を実行して確かめる
// （単語が共通の単語リストにあるか、どの級でもパズルが作れて答えが1つに決まるか）。
//
// テーマの書き方
//   id     テーマの名前（英小文字。変えない）
//   name   解けたときに見せる、なかまの名前（中学生が読みやすい日本語）
//   core   このなかまとして出してよい単語
//   maybe  このなかまとは言い切れないが、そう思う子もいる単語。出題はしないが、
//          ほかのなかまの単語として出すと答えが2つになるので、同じパズルには入れない
//   pairs  同じ意味・反対の意味など、関係のある語を2語ずつ組にする。出題時は完全な組を2組選ぶ
//   maybe  ペアに近い意味や関係があり、ほかのなかまに入れるとまぎらわしい語
//   test   つづりで決まるなかま（word を受け取って true / false）。core と maybe は書かない
//
// 答えが1つに決まるように、パズルの16語は、どれも「選んだ4つのなかまのうち1つだけ」に当てはまる語にする。
// 意味のなかまで、そうとも言える単語を思いついたら core か maybe に足す（入れ忘れると、答えが2つになる）。
const BUNDLE = (function () {
  "use strict";

  const THEMES = [
    // ---- 意味のなかま ----
    { id: "animal", name: "動物", core: ["bear", "bird", "cat", "dog", "fish", "horse", "lion", "monkey", "rabbit", "tiger", "chicken", "turtle", "panda", "koala", "cow", "pig", "sheep", "duck", "mouse", "elephant", "giraffe", "zebra", "snake", "frog", "whale", "dolphin", "penguin", "goat", "deer", "fox", "owl", "wolf", "kangaroo", "camel", "squirrel", "shark", "octopus", "crab", "parrot"], maybe: ["animal", "zoo", "butterfly", "feed", "bee", "ant", "insect", "pet", "tail", "wing", "nest", "shell", "bat", "spider", "feather"] , rate: 1},
    { id: "fruit", name: "くだもの", core: ["apple", "banana", "grape", "lemon", "peach", "strawberry", "melon"], maybe: ["orange", "juice", "fruit"] , rate: 1},
    { id: "food", name: "食べ物", core: ["bread", "cake", "egg", "meat", "rice", "cheese", "cookie", "candy", "salad", "soup", "vegetable", "sandwich", "snack", "tomato", "carrot", "fruit", "sugar", "butter", "flour", "chocolate", "pancake", "potato", "onion", "corn", "pie", "noodle", "curry", "hamburger", "cabbage", "lettuce", "bean", "beef", "pork", "cream", "jam", "honey"], maybe: ["chicken", "fish", "apple", "banana", "grape", "lemon", "peach", "orange", "ice", "breakfast", "lunch", "dinner", "dish", "pizza", "salt", "salty", "bake", "sweet", "fresh", "cook", "food", "strawberry", "melon", "tea", "meal", "powder"] , rate: 1},
    { id: "drink", name: "飲み物", core: ["milk", "juice", "water", "coffee", "tea"], maybe: ["drink", "soup", "ice", "cup", "bottle", "cream", "glass", "straw"] , rate: 1},
    { id: "color", name: "色", core: ["black", "blue", "brown", "green", "pink", "white", "yellow", "purple", "red", "gray"], maybe: ["orange", "peach", "lemon", "color", "colorful", "paint", "painting", "gold", "silver"] , rate: 1},
    { id: "family", name: "家族", core: ["brother", "father", "mother", "sister", "uncle", "cousin", "dad", "grandmother", "grandfather", "parent", "grandpa", "grandma", "aunt", "son", "daughter", "husband", "wife", "grandson", "granddaughter", "nephew", "niece"], maybe: ["family", "child", "childhood", "kid", "adult", "partner", "baby", "marry"] , rate: 1},
    { id: "job", name: "仕事・人を表すことば", core: ["teacher", "doctor", "nurse", "singer", "artist", "author", "scientist", "judge", "writer", "swimmer", "runner", "musician", "pianist", "speaker", "traveler", "reader", "listener", "gardener", "reporter", "photographer", "helper", "actor", "inventor", "designer", "librarian", "painter", "farmer", "baker", "dancer", "driver", "winner", "owner", "worker", "user", "coach", "athlete", "engineer", "chef", "captain", "manager", "dentist"], maybe: ["player", "leader", "guide", "volunteer", "king", "queen", "job", "student", "work", "lead", "care", "adult", "partner", "kid", "robot", "role", "skill", "cook", "buy", "sell", "hero", "person", "human", "business", "company", "classmate", "earn", "talent", "trainer", "teammate", "opponent", "stranger", "fan", "someone", "everyone", "anyone", "generation", "elderly", "baby", "lady", "police", "prince", "princess", "president", "chief", "host"] , rate: 1},
    { id: "guest", name: "お客さん・見に来た人", core: ["customer", "guest", "visitor", "passenger", "audience"], maybe: ["member", "citizen", "neighbor", "people", "friend", "volunteer", "friendship", "adult", "kid", "partner", "person", "human", "classmate", "fan", "stranger", "someone", "everyone", "anyone", "elderly", "crowd", "lady", "host"] , rate: 1},
    { id: "season", name: "季節", core: ["spring", "summer", "autumn", "winter"], maybe: ["season", "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december", "month", "year", "fall"] , rate: 1},
    { id: "daytime", name: "1日の時間帯", core: ["morning", "evening", "night", "day", "afternoon", "noon"], maybe: ["today", "yesterday", "time", "week", "breakfast", "lunch", "dinner", "moment", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "tomorrow", "tonight", "later", "minute", "date", "calendar", "now", "after", "before", "first", "last", "daily", "sunset", "sunlight", "once", "sometimes", "past", "during", "hour", "second", "ago", "soon", "still", "just", "meal", "century", "period"] , rate: 1},
    { id: "weather", name: "天気", core: ["rain", "snow", "wind", "sunny", "cloudy", "rainy", "cloud", "storm", "typhoon", "fog"], maybe: ["sun", "sky", "cold", "hot", "warm", "weather", "heat", "windy", "snowy", "dark", "clear", "darkness", "air", "cool", "dry", "snowman", "wet", "sunlight", "atmosphere", "rainbow", "fine", "shine", "temperature", "degree"] , rate: 1},
    { id: "play", name: "play のあとに来ることば（〜をする・〜をひく）", core: ["baseball", "soccer", "tennis", "guitar", "piano", "violin", "basketball", "volleyball", "badminton", "golf", "rugby", "drum", "flute", "trumpet"], maybe: ["game", "music", "sport", "puzzle", "pianist", "musician", "ball", "toy", "concert", "instrument", "band", "doll", "hobby"] , rate: 1},
    { id: "subject", name: "学校の教科", core: ["english", "science", "history", "music", "art", "math"], maybe: ["subject", "language", "cultural", "musical", "musician", "gym", "homework", "instrument", "test", "lab", "experiment"] , rate: 1},
    { id: "house", name: "家の部分", core: ["door", "window", "kitchen", "room", "roof", "bathroom", "bedroom", "wall", "floor"], maybe: ["house", "garden", "table", "chair", "desk", "corner", "gardener", "home", "yard", "shelf", "classroom", "bed", "clock", "sofa", "key", "phone", "television", "radio", "mirror", "candle", "furniture", "bath", "seat", "bell", "towel", "soap", "pillow", "blanket", "ladder", "bucket", "basket", "stair", "glass", "toothbrush", "shampoo", "chest", "brick"] , rate: 1},
    { id: "place", name: "町にある場所（建物・しせつ）", core: ["library", "hospital", "museum", "station", "airport", "restaurant", "theater", "office", "school", "zoo", "market", "store", "bakery", "tower", "pool", "gym", "hall", "court", "bank", "supermarket", "hotel", "temple", "stadium", "church", "castle", "factory", "shrine", "cafe", "aquarium", "bookstore", "clinic", "pharmacy"], maybe: ["park", "shop", "college", "bridge", "house", "garden", "beach", "city", "town", "village", "country", "place", "room", "kitchen", "neighborhood", "gardener", "home", "yard", "field", "gate", "company", "business", "classroom", "road", "lab", "center", "access", "street", "palace", "exit", "area", "police", "nation", "playground", "entrance", "statue"] , rate: 1},
    { id: "nature", name: "自然の地形（山・川・海など）", core: ["mountain", "river", "ocean", "forest", "island", "beach", "lake", "pond", "field", "hill", "valley", "desert", "coast"], maybe: ["nature", "tree", "park", "garden", "sky", "environment", "air", "space", "world", "universe", "cloud", "ground", "wild", "stone", "earth", "planet", "atmosphere", "border", "plant", "bottom", "bank", "rock", "sand", "wood", "leaf", "path", "wave", "shell", "seed", "root", "soil", "surface", "brick"] , rate: 1},
    { id: "feeling", name: "気持ち・体のようす", core: ["happy", "hungry", "thirsty", "tired", "excited", "surprised", "nervous", "proud", "afraid", "interested", "angry", "sleepy", "glad", "lonely", "worried", "tense"], maybe: ["kind", "busy", "alone", "good", "great", "nice", "quiet", "love", "feeling", "worry", "sleep", "healthy", "cold", "hot", "warm", "wonderful", "amazing", "excellent", "fantastic", "lazy", "crazy", "kindness", "unkind", "friendly", "happily", "kindly", "quietly", "patience", "enjoyable", "unhappy", "happiness", "sad", "sadness", "bored", "boring", "exciting", "excitement", "pain", "ill", "sick", "sickness", "weak", "weakness", "comfort", "comfortable", "hope", "hopeful", "hopeless", "thankful", "surprising", "surprise", "luck", "lucky", "unlucky", "peace", "peaceful", "successful", "useless", "careful", "careless", "seriously", "proudly", "bad", "fun", "cool", "shy", "terrible", "ready", "sweet", "wild", "smile", "funny", "curious", "positive", "rest", "confident", "confidence", "curiosity", "emotion", "mental", "physical", "thin", "attitude", "sorry", "full", "poor", "calm", "upset", "brave", "asleep", "awake", "alive", "fear", "mood", "fever", "silly", "strange", "scary", "sure", "honest", "gentle", "anger", "hunger", "courage", "pleasant", "lovely", "tough", "mind", "spirit", "illness"] , rate: 1},
    { id: "size", name: "大きさ・長さ・高さ", core: ["large", "small", "long", "short", "tall", "big", "little", "high", "low", "tiny"], maybe: ["size", "great", "length", "heavy", "light", "far", "top", "middle", "shape", "thin", "less", "few", "deep", "bottom", "thick", "wide", "narrow", "weight", "distance", "round", "whole", "mile", "degree", "edge", "surface"] , rate: 1},
    { id: "move", name: "体を動かす動作", core: ["run", "swim", "jump", "walk", "climb", "throw", "kick"], maybe: ["go", "come", "play", "travel", "carry", "exercise", "sport", "arrive", "movement", "arrival", "slowly", "swimmer", "runner", "traveler", "dance", "sing", "drive", "act", "lead", "action", "dancer", "painting", "fly", "grow", "live", "meet", "stay", "stop", "cross", "leave", "lose", "explore", "connect", "step", "put", "sit", "ride", "move", "wait", "try", "pick", "hold", "enter", "rest", "reach", "feed", "cheer", "decorate", "plant", "taste", "off", "race", "catch", "push", "pull", "turn", "wash", "stand", "wake", "hurry", "shake", "raise", "rise", "fall", "drop", "cut", "draw", "knock", "hang", "follow", "cry", "laugh", "relax", "smell", "fill", "point"] , rate: 1},
    { id: "word", name: "ことばを使う動作（話す・聞く・読む・書く）", core: ["speak", "listen", "read", "write", "hear", "shout", "whisper"], maybe: ["talk", "tell", "see", "study", "learn", "teach", "explain", "describe", "answer", "introduce", "announce", "report", "send", "speech", "explanation", "introduction", "writer", "reader", "speaker", "listener", "reporter", "sing", "silence", "agree", "disagree", "thank", "interest", "interested", "interesting", "politely", "correctly", "show", "reply", "name", "sign", "sound", "say", "ask", "discuss", "respond", "recommend", "remind", "share", "cheer", "repeat", "call", "phone", "email", "communicate", "suggest", "mean", "lie", "vote", "print", "joke", "cry", "laugh", "offer", "word", "hello", "goodbye", "yes", "type"] , rate: 1},
    { id: "mind", name: "頭や心でする動作（知る・思う）", core: ["believe", "forget", "remember", "know", "imagine", "understand", "decide", "wonder", "think"], maybe: ["worry", "learn", "choose", "dream", "like", "love", "compare", "study", "idea", "memory", "thought", "realize", "choice", "imagination", "agree", "disagree", "interest", "possible", "possibility", "real", "reality", "certain", "exact", "able", "unable", "usual", "unusual", "value", "lead", "improvement", "achievement", "agreement", "feel", "want", "need", "find", "notice", "lose", "solve", "trust", "remind", "focus", "avoid", "brain", "fact", "order", "plan", "expect", "fail", "adapt", "recover", "allow", "begin", "process", "access", "wish", "guess", "seem", "prefer", "mean", "hate", "belong", "search", "check", "miss", "mind", "belief", "image"] , rate: 1},
    { id: "reading", name: "読むもの", core: ["book", "magazine", "newspaper", "letter", "dictionary", "diary", "comic", "novel"], maybe: ["story", "article", "message", "notebook", "report", "picture", "text", "video", "calendar", "paper", "website", "line", "card", "email", "map", "textbook", "news", "cartoon", "record", "print", "title", "chart", "form", "survey"] , rate: 1},
    { id: "body", name: "体の部分", core: ["head", "hand", "eye", "ear", "nose", "mouth", "face", "foot", "leg", "arm", "hair", "tooth", "finger", "neck", "knee", "shoulder", "stomach"], maybe: ["body", "back", "heart", "brain", "tail", "wing", "blood", "bone", "skin", "chest", "feather"] , rate: 1},
    { id: "clothes", name: "身につけるもの（服・ぼうし）", core: ["shirt", "cap", "hat", "jacket", "coat", "skirt", "dress", "sweater", "uniform", "shoe", "sock", "pants", "jeans", "glove", "scarf", "boot", "glasses"], maybe: ["bag", "umbrella", "button", "pocket", "wear", "helmet", "clothes", "costume", "jewelry", "wallet", "wool", "fashion"] , rate: 1},
    { id: "vehicle", name: "乗り物", core: ["bus", "car", "bike", "bicycle", "train", "taxi", "plane", "ship", "boat", "truck", "subway", "motorcycle"], maybe: ["engine", "machine", "travel", "station", "airport", "passenger", "drive", "driver", "traffic", "rocket", "coach", "street", "wheel", "flight", "passport"] , rate: 1},
    { id: "tableware", name: "食器（食べるときに使うもの）", core: ["cup", "dish", "fork", "knife", "spoon", "plate", "bowl", "glass"], maybe: ["bottle", "table", "kitchen", "pot", "napkin", "straw", "basket"] , rate: 1},
    { id: "stationery", name: "筆箱に入れるもの（文ぼう具）", core: ["pen", "pencil", "eraser", "ruler"], maybe: ["notebook", "book", "bag", "calendar", "tool", "paper", "chalk"] , rate: 1},
    { id: "number", name: "数（0〜100）", core: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety", "hundred"], maybe: ["dozen", "quarter", "minute", "lot", "enough", "hour", "second", "many", "much", "more", "most", "only", "thousand", "million", "third", "fourth", "fifth", "first"] , rate: 1},
    { id: "weekday", name: "曜日", core: ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"], maybe: ["week", "weekend", "holiday", "today", "yesterday", "day", "calendar", "date", "tomorrow", "tonight"] , rate: 1},
    { id: "month", name: "月の名前", core: ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"], maybe: ["month", "year", "holiday", "birthday", "calendar", "date"] , rate: 1},
    { id: "wonderful", name: "「すばらしい」という意味のことば", core: ["wonderful", "excellent", "amazing", "fantastic", "great"], maybe: ["nice", "good", "perfect", "special", "interesting", "popular", "famous", "delicious", "crazy", "unique", "perfectly", "beautiful", "beauty", "colorful", "successful", "lucky", "powerful", "peaceful", "hopeful", "helpful", "useful", "valuable", "beautifully", "luckily", "fun", "cool", "sweet", "fresh", "wild", "funny", "positive", "major", "cute", "pretty", "fine", "wise", "clever", "smart", "dear", "lovely", "handsome", "precious", "pleasant"] , rate: 1},
    { id: "safety", name: "安全と危険", core: ["danger", "dangerous", "safe", "safety", "helmet"], maybe: ["protect", "trouble", "problem", "protection", "careful", "careless", "safely", "useless", "unable", "carefully", "sign", "traffic", "tool", "cross", "gate", "storm", "typhoon", "accident", "fire", "smoke", "police", "exit", "damage", "hurt", "save"] , rate: 1},
    // 反対語は2組ずつ選ぶ。1つの4語グループが「2組の反対語」になる。
    { id: "opposites", name: "反対の意味の形容詞（2組）", pairs: [["hot", "cold"], ["large", "small"], ["long", "short"], ["new", "old"], ["fast", "slow"], ["easy", "difficult"], ["clean", "dirty"], ["early", "late"], ["same", "different"], ["open", "close"], ["safe", "dangerous"], ["ancient", "modern"], ["big", "little"], ["heavy", "light"], ["bad", "good"], ["far", "near"], ["cheap", "expensive"], ["wet", "dry"], ["true", "false"], ["high", "low"], ["right", "wrong"], ["rich", "poor"], ["full", "empty"], ["thick", "thin"], ["wide", "narrow"], ["asleep", "awake"], ["rare", "common"], ["smooth", "rough"], ["simple", "complicated"]], maybe: ["young", "tall", "warm", "traditional", "local", "international", "foreign", "quick", "impossible", "slowly", "easily", "heat", "loud", "loudly", "real", "correct", "incorrect", "fair", "unfair", "weak", "usual", "unusual", "able", "unable", "possible", "possibly", "certain", "certainly", "exact", "exactly", "nearly", "difference", "careful", "careless", "safely", "correctly", "fairly", "impolite", "simply", "clearly", "really", "sadly", "free", "fresh", "terrible", "shy", "ready", "wild", "sweet", "top", "well", "back", "never", "lose", "cool", "hard", "indoor", "unnecessary", "soft", "deep", "cute", "pretty", "left", "front", "glad", "sorry", "angry", "lonely", "worried", "sleepy", "brave", "calm", "clever", "gentle", "honest", "round", "scary", "sharp", "silly", "smart", "strange", "tiny", "upset", "wise", "sure", "basic", "electric", "familiar", "global", "main", "normal", "ordinary", "public", "recent", "rude", "strict", "whole", "fine", "dear", "alive", "wooden", "extra", "mild", "official", "pure", "raw", "regular", "responsible", "social", "tough", "typical", "various", "handsome", "lovely", "pleasant", "precious"] , rate: 1},
    // 似た意味の名詞を2語ずつ組にする。出題時は完全な組を2組選ぶ。
    { id: "synonyms", name: "似た意味の名詞（2組）", pairs: [["gift", "present"], ["shop", "store"], ["holiday", "vacation"], ["problem", "trouble"], ["picture", "photo"], ["sea", "ocean"], ["movie", "film"], ["trip", "travel"], ["idea", "thought"], ["chance", "opportunity"], ["trash", "garbage"]], maybe: ["opinion", "market", "customer", "product", "price", "money", "restaurant", "prize", "weekend", "festival", "camera", "beach", "river", "island", "theater", "story", "audience", "ticket", "journey", "passenger", "airport", "advice", "view", "reply", "talent", "skill", "item", "individual", "device"] , rate: 1},
    // 同じ場面で使う語をまとめる。関係が深い語は maybe に置き、別のなかまとの重なりを防ぐ。
    { id: "event", name: "イベント・大会に関係する語", core: ["event", "contest", "competition", "tournament", "performance", "ceremony", "stage", "concert", "marathon", "race"], maybe: ["soccer", "tennis", "baseball", "sport", "music", "song", "team", "practice", "club", "game", "player", "ticket", "visitor", "audience", "singer", "artist", "theater", "guide", "volunteer", "program", "prize", "challenge", "announce", "festival", "invitation", "preparation", "surprise", "surprising", "achievement", "agreement", "action", "creation", "final", "end", "winner", "excitement", "painting", "suddenly", "basketball", "ball", "video", "robot", "role", "instrument", "show", "court", "match", "toy", "skill", "medal", "firework", "orchestra", "fan", "athlete", "opponent", "teammate", "teamwork", "cheer", "decorate", "series", "situation", "generation", "band", "stadium", "volleyball", "badminton", "golf", "rugby", "tour", "score", "captain", "crowd", "record", "flag", "host", "point"] , rate: 0.5},
    { id: "environment", name: "環境を守る活動に関係する語", core: ["environment", "recycle", "reduce", "waste", "resource", "pollution", "reuse", "protect"], maybe: ["clean", "dirty", "tree", "forest", "river", "ocean", "sea", "water", "nature", "natural", "community", "activity", "behavior", "research", "technology", "park", "beach", "island", "garden", "mountain", "volunteer", "development", "protection", "noise", "noisy", "silence", "peace", "peaceful", "darkness", "building", "air", "cloud", "field", "ground", "stone", "energy", "traffic", "wild", "world", "universe", "space", "sound", "earth", "solar", "plastic", "planet", "process", "situation", "generation", "factory", "storm", "typhoon", "trash", "garbage", "smoke", "damage", "metal", "electric", "global", "effect", "fuel", "soil", "seed", "population"] , rate: 0.5},

    // ---- つづりのなかま（1つのパズルに1つまで） ----
    { id: "two", name: "2文字の単語", test: w => w.length === 2 , rate: 1},
    { id: "double", name: "同じ文字が2つ続く単語", test: w => /(.)\1/.test(w) , rate: 1},
    { id: "tion", name: "tion で終わる単語", test: w => /tion$/.test(w) , rate: 1},
    { id: "ly", name: "ly で終わる単語", test: w => /ly$/.test(w) , rate: 1},
  ];

  // 級ごとに使う単語（その級までの単語。むずかしい級の単語を先に選ぶ）
  const LEVELS = { "5": ["5"], "4": ["5", "4"], "3": ["5", "4", "3"] };
  // その級の単語を、16語のうち少なくともこれだけ入れる
  const MIN_OWN = { "5": 16, "4": 5, "3": 4 };

  const sets = new Map(THEMES.filter(t => !t.test).map(t => [t.id, { core: new Set(t.pairs ? t.pairs.flat() : t.core), maybe: new Set(t.maybe || []) }]));
  const fits = (t, word) => (t.test ? t.test(word) : sets.get(t.id).core.has(word) || sets.get(t.id).maybe.has(word));

  // パズルを1つ作る。level は "5" | "4" | "3"、rnd は乱数（Rand.seeded など）、words は共通の単語リスト
  // 作れなかったら null（データがおかしいとき。tools/check-words.mjs が止める）
  function make(level, rnd, words, shuffle, mode = "standard", priorityWords = []) {
    const priority = new Set(Array.isArray(priorityWords) ? priorityWords : []);
    const grades = mode === "mix" ? ["5", "4", "3"] : LEVELS[level];
    if (!grades) return null;
    const pool = words.filter(w => grades.includes(w.grade));
    const byWord = new Map(pool.map(w => [w.word, w]));
    const members = t => (t.test ? pool.filter(w => t.test(w.word)) : t.pairs ? t.pairs.flat().filter(x => byWord.has(x)).map(x => byWord.get(x)) : t.core.filter(x => byWord.has(x)).map(x => byWord.get(x)));
    // ほかのなかまにも当てはまる単語は使わない（答えが2つにならないように）。
    // ペア形式のなかまは、pairs と maybe の関連語が別グループに入らないようにする。
    const blocksFromPairTheme = (theme, word) => !!theme.pairs && [...theme.pairs.flat(), ...(theme.maybe || [])].includes(word);
    const eligiblePairs = (t, chosen) => (t.pairs || []).filter(pair => pair.every(word => byWord.has(word) && chosen.every(o => o === t || (!fits(o, word) && !blocksFromPairTheme(o, word)))));
    const eligible = (t, chosen) => t.pairs
      ? eligiblePairs(t, chosen).flat().map(word => byWord.get(word))
      : members(t).filter(w => chosen.every(o => o === t || (!fits(o, w.word) && !blocksFromPairTheme(o, w.word))));

    for (let attempt = 0; attempt < 60; attempt++) {
      const chosen = [];
      for (const t of shuffle(THEMES, rnd)) {
        // 出題率はテーマごとに設定する。通常は1、新しい場面テーマは0.5。
        if (t.rate < 1 && rnd() < 1 - t.rate) continue;
        if (t.test && chosen.some(c => c.test)) continue;
        const next = [...chosen, t];
        if (next.every(c => eligible(c, next).length >= 4)) chosen.push(t);
        if (chosen.length === 4) break;
      }
      if (chosen.length < 4) continue;
      // 要復習語を含められる組み合わせになるまで作り直す。
      if (priority.size && !chosen.some(t => eligible(t, chosen).some(w => priority.has(w.word)))) continue;
      const groups = chosen.map(t => {
        let list;
        if (t.pairs) {
          const available = eligiblePairs(t, chosen);
          const targetPair = available.find(pair => pair.some(word => priority.has(word)));
          const pairs = targetPair
            ? [targetPair, ...shuffle(available.filter(pair => pair !== targetPair), rnd).slice(0, 1)]
            : shuffle(available, rnd).slice(0, 2);
          if (pairs.length < 2) return null;
          list = pairs.flat().map(word => byWord.get(word));
        } else {
          const available = eligible(t, chosen);
          const target = available.find(w => priority.has(w.word));
          list = target
            ? [target, ...shuffle(available.filter(w => w.word !== target.word), rnd).slice(0, 3)]
            : shuffle(available, rnd).slice(0, 4);
        }
        // 標準・チャレンジは選んだ級の単語を先に。全級ミックスは級を混ぜたままにする
        if (mode !== "mix") list.sort((a, b) => (a.grade === level ? 0 : 1) - (b.grade === level ? 0 : 1));
        return { id: t.id, name: t.name, spelling: !!t.test, words: list };
      });
      if (groups.some(g => !g)) continue;
      const own = groups.reduce((n, g) => n + g.words.filter(w => w.grade === level).length, 0);
      if (mode === "mix" && new Set(groups.flatMap(g => g.words.map(w => w.grade))).size !== 3) continue;
      if (mode !== "mix" && own < MIN_OWN[level]) continue;
      return { level, mode, groups };
    }
    return null;
  }

  return { THEMES, LEVELS, fits, make };
})();
