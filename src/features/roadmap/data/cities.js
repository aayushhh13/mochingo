/* The road trip: 24 cities from north to south. Each city has six stops, each stop has three
   short lessons, and the seventh stop is the city review.

   stops   [title, what it teaches]
   quests  [building, title, souvenir, shop sign, figure on the roof]: small extras inside the
           shops, never needed to move on. The building is a stall, house, tower, station, light
           (house), mark (the landmark itself) or the number of a certain house.
   look    theme: colours of the town · shape: the stepping stones · mark: the landmark
   mo      where the landmark stands on the map: [dx, dz, size] */

export const CIRCLES = 6;
export const LESSONS = 3; // at each stop
export const REVIEW = CIRCLES;
export const CITY_LESSONS = CIRCLES * LESSONS; // 18
export const CITY_DONE = CITY_LESSONS + 1;
/* The side quests open one by one, when Mochi reaches the first, third and fifth stop */
export const QUEST_AT = [0, 2, 4];
export const questOpen = (done, i) => done >= QUEST_AT[i] * LESSONS;
export const WORDS = 48; // new words in each city

const city = (name, kanji, lon, lat, theme, shape, mark, mo, goal, letters, stops, quests) => ({
  name, kanji, lon, lat, theme, shape, mark, mo, goal, letters, words: WORDS, quests,
  circles: stops.map((s) => s[0]),
  points: stops.map((s) => s[1]),
});

export const CITIES = [
  city('Wakkanai', '稚内', 141.75, 45.28, 'snow', 'snow', 'cape', [1.5, 1.5, 0.2], 'Say hello', 'Hiragana あ to そ',
    [['Hello!', 'こんにちは'], ['Yes and no', 'はい・いいえ'], ['Thank you', 'ありがとう'], ['This is Mochi', '〜です'], ['Is it a cat?', '〜ですか'], ['See you!', 'またね']],
    [['station', 'Japan’s last station', 'Old ticket', '駅', ''], ['stall', 'The crab stall', 'Paper crab', 'かに', 'crab'], ['light', 'The lighthouse keeper', 'Little lamp', 'とうだい', '']]),
  city('Asahikawa', '旭川', 142.5, 43.85, 'snow', 'paw', 'penguin', [1.9, -0.7, 0.24], 'Name things', 'Hiragana た to ほ',
    [['What is this?', 'これは〜です'], ['That one', 'それ・あれ'], ['It’s not a dog', '〜じゃないです'], ['My hat', '〜の〜'], ['Me too', '〜も'], ['At the zoo', 'なん・だれ']],
    [['stall', 'Zoo ticket booth', 'Penguin pin', '動物園', 'penguin'], ['house', 'The hat shop', 'Woolly hat', 'ぼうし', 'hat'], ['house', 'Ramen village', 'Tiny bowl', 'ラーメン', 'bowl']]),
  city('Kushiro', '釧路', 144.2, 43.15, 'snow', 'koban', 'crane', [-0.6, -1.9, 0.24], 'Count and tell your age', 'Hiragana ま to ん',
    [['One to ten', 'いち〜じゅう'], ['How old are you?', '〜さい'], ['Phone numbers', 'でんわばんごう'], ['One, two, three things', 'ひとつ・ふたつ'], ['Up to 100', 'ひゃく'], ['Count the cranes', 'いくつ']],
    [['stall', 'The fish market', 'Glass float', 'さかな', 'fish'], ['house', 'The marsh guide', 'Crane feather', 'つる', 'crane'], ['house', 'Birthday cake', 'Paper crane', 'ケーキ', 'cake']]),
  city('Sapporo', '札幌', 141.4, 43.0, 'snow', 'hex', 'clock', [1.9, 0.9, 0.25], 'Order food', 'Katakana ア to ソ',
    [['Read the menu', 'カタカナ'], ['One ramen, please', '〜をください'], ['And a drink', '〜と〜'], ['Hot or cold?', '〜か〜か'], ['It’s delicious', 'おいしいです'], ['The bill, please', 'おねがいします']],
    [['stall', 'Butter ramen', 'Corn magnet', 'ラーメン', 'bowl'], ['house', 'The snow festival', 'Snow globe', '雪まつり', 'snowman'], ['mark', 'Clock tower keeper', 'Pocket watch', 'とけい', '']]),
  city('Hakodate', '函館', 140.55, 41.95, 'snow', 'star', 'brick', [-1.7, 0.4, 0.21], 'Introduce yourself', 'Katakana タ to ホ',
    [['My name is', 'わたしは〜です'], ['Where I’m from', '〜からきました'], ['My job', 'しごと'], ['My family', 'かぞく'], ['Is this yours?', 'だれの'], ['Nice to meet you', 'よろしく']],
    [['stall', 'Squid seller', 'Squid keyring', 'いか', 'squid'], ['house', 'The star fort', 'Star badge', 'ほし', 'star'], ['mark', 'The brick warehouse', 'Music box', '赤レンガ', '']]),
  city('Aomori', '青森', 140.85, 40.65, 'fall', 'apple', 'apple', [1.9, 0.6, 0.24], 'Go shopping', 'Katakana マ to ン',
    [['How much is it?', 'いくらですか'], ['This apple', 'この・その・あの'], ['Hundreds and thousands', 'ひゃく・せん'], ['Cheap or expensive', 'やすい・たかい'], ['Big and small', '〜い words'], ['I’ll take it', 'これにします']],
    [['stall', 'The apple stall', 'Red apple', 'りんご', 'apple'], ['house', 'Lantern workshop', 'Nebuta lantern', 'ねぶた', 'lantern'], ['house', 'The post office', 'Postcard', 'ゆうびん', 'post']]),
  city('Akita', '秋田', 140.2, 39.75, 'fall', 'paw', 'kanto', [-0.4, -1.8, 0.22], 'Describe things', 'First kanji 一 二 三 人 大 小',
    [['Pretty and quiet', '〜な words'], ['Not so big', '〜くないです'], ['Very, a little', 'とても・ちょっと'], ['I like it', '〜がすきです'], ['What’s it like?', 'どんな'], ['My dog', 'Mix it all']],
    [['house', 'The Akita dog house', 'Dog collar', 'いぬ', 'dog'], ['stall', 'Rice stick grill', 'Kiritanpo', 'きりたんぽ', 'skewer'], ['mark', 'Lantern festival', 'Mini lantern', 'まつり', '']]),
  city('Morioka', '盛岡', 141.25, 39.35, 'fall', 'circle', 'kettle', [1.9, 0.6, 0.23], 'Talk about what you eat', 'Kanji 食 飲 水 肉 魚 米',
    [['I eat, I drink', '〜を〜ます'], ['I don’t eat meat', '〜ません'], ['With chopsticks', '〜で (with)'], ['At a restaurant', '〜で (place)'], ['What do you eat?', 'なにを'], ['One more bowl!', 'もう〜']],
    [['stall', 'Noodle challenge', 'Wanko bowl', 'そば', 'bowl'], ['house', 'Grandma’s kitchen', 'Recipe card', 'ごはん', 'rice'], ['mark', 'The iron maker', 'Iron kettle', 'てつびん', '']]),
  city('Sendai', '仙台', 140.8, 38.25, 'fall', 'star', 'tanabata', [-1.9, 0.2, 0.21], 'Talk about your day', 'Kanji 日 月 火 時 分 今',
    [['What time is it?', '〜じ・〜ふん'], ['I get up at seven', '〜に〜ます'], ['From nine to five', '〜から〜まで'], ['Days of the week', '〜ようび'], ['I go to work', '〜にいきます'], ['My whole day', 'それから']],
    [[3, 'The music shop', 'Little drum', '音楽', 'note'], ['stall', 'Festival snacks', 'Paper star', 'だんご', 'dango'], [1, 'The school bell', 'Hand bell', '学校', 'bell']]),
  city('Niigata', '新潟', 139.0, 37.75, 'green', 'koban', 'rice', [1.6, 1.0, 0.24], 'Say where things are', 'Kanji 上 下 中 右 左 山',
    [['There is, there are', 'あります・います'], ['On, under, inside', 'うえ・した・なか'], ['Where is the cat?', 'どこに'], ['Count people and things', '〜にん・〜まい'], ['This and that', '〜や〜など'], ['My room', 'Mix it all']],
    [['house', 'The sake brewery', 'Sake cup', 'さけ', 'bottle'], ['stall', 'Rice ball stand', 'Onigiri charm', 'おにぎり', 'onigiri'], ['house', 'Lost cat', 'Cat bell', 'ねこ', 'cat']]),
  city('Nikko', '日光', 139.75, 36.95, 'fall', 'wide', 'bridge', [1.3, -1.4, 0.24], 'Talk about yesterday', 'Kanji 木 川 花 見 行 来',
    [['I went, I saw', '〜ました'], ['I didn’t go', '〜ませんでした'], ['It was a holiday', '〜でした'], ['It was fun', '〜かったです'], ['When?', 'いつ・きのう'], ['A travel diary', 'Mix it all']],
    [['house', 'Three wise monkeys', 'Monkey carving', 'さる', 'monkey'], ['stall', 'Tofu skin shop', 'Yuba box', 'ゆば', 'tofu'], [2, 'The tea house', 'Tea whisk', 'お茶', 'cup']]),
  city('Tokyo', '東京', 139.7, 35.75, 'green', 'square', 'tower', [1.7, 0.5, 0.23], 'Find your way', 'Kanji 駅 電 車 東 西 口',
    [['Where is the station?', '〜はどこですか'], ['Turn right', '〜てください'], ['By train, by bus', '〜で (by)'], ['Change trains', '〜て、〜て'], ['Near and far', 'ちかい・とおい'], ['Ask a stranger', 'すみませんが']],
    [['tower', 'Hotel front desk', 'Room key', 'ホテル', ''], ['house', 'The lost umbrella', 'Clear umbrella', 'かさ', 'umbrella'], ['stall', 'Conveyor belt sushi', 'Sushi magnet', 'すし', 'sushi']]),
  city('Nagano', '長野', 138.15, 36.6, 'snow', 'stone', 'onsen', [-0.2, -1.6, 0.24], 'Weather and seasons', 'Kanji 雨 雪 春 夏 秋 冬',
    [['It’s snowing', '〜ています'], ['Because it’s cold', '〜から'], ['Cold, but fun', '〜が、〜'], ['Four seasons', 'はる・なつ・あき・ふゆ'], ['What are you doing?', 'なにをしていますか'], ['Bath with monkeys', 'Mix it all']],
    [['stall', 'Soba noodles', 'Soba bowl', 'そば', 'bowl'], ['house', 'The ski rental', 'Lift pass', 'スキー', 'skis'], ['mark', 'The hot spring inn', 'Bath bucket', 'ゆ', '']]),
  city('Shizuoka', '静岡', 138.2, 34.98, 'green', 'leaf', 'fuji', [-1.7, -0.3, 0.24], 'Invite a friend', 'Kanji 茶 友 会 休 高 白',
    [['Shall we go?', '〜ませんか'], ['Let’s eat!', '〜ましょう'], ['I want to climb', '〜たいです'], ['I went to see it', '〜にいきます'], ['Sorry, I can’t', 'ちょっと…'], ['A day at Mt Fuji', 'Mix it all']],
    [['stall', 'Wasabi stall', 'Wasabi grater', 'わさび', 'leaf'], [2, 'The tea farm', 'Tea tin', 'お茶', 'cup'], ['house', 'Plastic model shop', 'Model train', 'もけい', 'train']]),
  city('Nagoya', '名古屋', 136.95, 35.2, 'green', 'square', 'castle', [0.9, -1.5, 0.23], 'Compare things', 'Kanji 多 少 新 古 長 円',
    [['Faster than a bus', '〜より'], ['Which do you like?', 'どちらが'], ['The best one', 'いちばん'], ['As big as', 'おなじ'], ['I’ll have that', '〜にします'], ['Choose a present', 'Mix it all']],
    [['stall', 'Chicken wing shop', 'Golden fish', '手羽先', 'wing'], ['house', 'The train museum', 'Train badge', '電車', 'train'], ['mark', 'The castle guard', 'Paper helmet', '城', '']]),
  city('Kanazawa', '金沢', 136.6, 36.5, 'green', 'hex', 'lantern', [-0.5, -1.4, 0.24], 'Rules and permission', 'Kanji 入 出 立 名 前 後',
    [['May I take a photo?', '〜てもいいですか'], ['Please don’t', '〜ないでください'], ['You mustn’t', '〜てはいけません'], ['You have to', '〜なければなりません'], ['You don’t have to', '〜なくてもいい'], ['In the garden', 'N5 finished!']],
    [['house', 'Gold leaf studio', 'Gold leaf', '金', 'gold'], ['stall', 'Sweet shop', 'Wagashi', 'おかし', 'dango'], ['house', 'The samurai house', 'Paper fan', 'さむらい', 'helmet']]),
  city('Kyoto', '京都', 135.8, 35.05, 'pink', 'flower', 'pagoda', [-1.5, -0.8, 0.21], 'Things you have done', 'Kanji 寺 神 本 読 書 聞',
    [['The plain form', 'いく・たべる'], ['Have you ever?', '〜たことがあります'], ['I like walking', '〜のがすき'], ['Before and after', '〜まえに・〜あとで'], ['Things like that', '〜たり〜たり'], ['A day in Kyoto', 'Mix it all']],
    [['house', 'The kimono shop', 'Hair pin', 'きもの', 'kimono'], ['stall', 'Matcha sweets', 'Matcha bowl', 'まっちゃ', 'cup'], [4, 'The bookshop', 'Bookmark', '本', 'book']]),
  city('Osaka', '大阪', 135.45, 34.5, 'pink', 'circle', 'osaka', [1.6, 0.8, 0.21], 'Chat with friends', 'Kanji 言 話 語 何 思 知',
    [['Relax your Japanese', 'Casual speech'], ['Really?', '〜の？'], ['I think so', '〜とおもう'], ['She said', '〜といっていた'], ['The thing is…', '〜んです'], ['Five-minute chat', 'Mix it all']],
    [['stall', 'Takoyaki stand', 'Octopus ball', 'たこやき', 'octopus'], ['house', 'The comedy stage', 'Big paper fan', 'おわらい', 'fan'], ['tower', 'Capsule hotel', 'Slippers', 'ホテル', '']]),
  city('Takamatsu', '高松', 134.1, 34.25, 'green', 'koban', 'udon', [1.6, 1.0, 0.22], 'Say what you can do', 'Kanji 手 足 目 口 耳 力',
    [['I can swim', '〜ことができる'], ['Can you read it?', '〜られる'], ['While listening', '〜ながら'], ['Too much udon', '〜すぎる'], ['Easy to use', '〜やすい・〜にくい'], ['My skills', 'Mix it all']],
    [['stall', 'Udon school', 'Rolling pin', 'うどん', 'bowl'], ['house', 'The island ferry', 'Boat ticket', 'ふね', 'boat'], ['house', 'Garden boat ride', 'Pine cone', 'にわ', 'pine']]),
  city('Matsuyama', '松山', 132.85, 33.75, 'palm', 'flower', 'dogo', [1.6, 0.9, 0.22], 'Give and receive', 'Kanji 父 母 兄 姉 弟 妹',
    [['I gave, I got', 'あげる・もらう'], ['She gave me', 'くれる'], ['He helped me', '〜てくれる'], ['Could you?', '〜てもらえますか'], ['Try it on', '〜てみる'], ['A thank-you gift', 'Mix it all']],
    [['stall', 'Mikan juice', 'Mikan', 'みかん', 'orange'], [4, 'The poem box', 'Haiku card', 'はいく', 'scroll'], ['mark', 'The old bathhouse', 'Bath towel', 'ゆ', '']]),
  city('Hiroshima', '広島', 132.4, 34.5, 'green', 'maple', 'torii', [-0.9, 1.75, 0.2], 'Tell a story', 'Kanji 学 校 生 先 毎 朝',
    [['When I was small', '〜とき'], ['After eating', '〜てから'], ['So I was late', '〜ので'], ['The cake I made', 'Describing with verbs'], ['Oh no, I forgot', '〜てしまった'], ['Tell your story', 'Mix it all']],
    [['stall', 'Okonomiyaki grill', 'Little spatula', 'お好み焼き', 'pancake'], ['house', 'The deer', 'Deer cracker', 'しか', 'deer'], ['house', 'Thousand cranes', 'Crane string', 'おりがみ', 'crane']]),
  city('Fukuoka', '福岡', 130.55, 33.5, 'green', 'lantern', 'gate', [1.5, 1.1, 0.24], 'Sort out problems', 'Kanji 体 病 院 薬 医 者',
    [['I feel ill', '〜がいたい'], ['You should rest', '〜ほうがいい'], ['Maybe', '〜かもしれない'], ['If it rains', '〜たら'], ['I lost it', 'なくしました'], ['Call for help', 'Mix it all']],
    [['house', 'The police box', 'Lost wallet', '交番', 'badge'], ['stall', 'Night food stalls', 'Red lantern', 'やたい', 'lantern'], ['house', 'The chemist', 'First aid kit', 'くすり', 'cross']]),
  city('Kagoshima', '鹿児島', 130.6, 31.75, 'palm', 'stone', 'volcano', [1.7, 0.5, 0.26], 'Plans and changes', 'Kanji 明 旅 空 海 道 持',
    [['I plan to', '〜つもり'], ['I’m thinking of', '〜ようとおもう'], ['It became warm', '〜くなる・〜になる'], ['I’ve got better at it', '〜ようになる'], ['Get ready', '〜ておく'], ['Next year', 'Mix it all']],
    [['stall', 'Sweet potato stand', 'Purple potato', 'いも', 'potato'], ['house', 'The ash umbrella', 'Yellow bag', 'かさ', 'umbrella'], ['house', 'Sand bath', 'Yukata belt', 'すなゆ', 'bath']]),
  city('Naha', '那覇', 128.95, 29.55, 'palm', 'flower', 'shuri', [1.9, -0.4, 0.27], 'Live your day in Japanese', 'Kanji review',
    [['It looks tasty', '〜そう'], ['I heard that', '〜そうです'], ['If you push this', '〜と'], ['Do your best', '〜てください、〜て'], ['Small talk', 'Everything so far'], ['One whole day', 'Trip finished!']],
    [['stall', 'Night market', 'Shisa lion', '市場', 'lion'], [3, 'The sanshin player', 'Sanshin', '三線', 'sanshin'], ['house', 'Glass workshop', 'Ryukyu glass', 'ガラス', 'vase']]),
];

/* Progress is { at, n }: the city Mochi is in, and what is finished there (0 to CITY_DONE).
   Every earlier city is finished. */
export const doneIn = (road, c) => (c < road.at ? CITY_DONE : c === road.at ? road.n : 0);

export const circleOf = (done) => Math.min(REVIEW, Math.floor(done / LESSONS));
