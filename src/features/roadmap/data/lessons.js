/* What each lesson teaches.

   Only sample content so far. To add a real lesson, put it in LESSON_CONTENT under
   'city-circle-lesson' (all counted from 1): '5-3-2' is Sendai, circle 3, lesson 2.
   Any lesson that is not in the list uses a sample and is marked "Sample" on screen.

   words     four [kana, English, kanji] rows. Leave the kanji out when there is no
             recording in public/audio, then the device's own voice reads the word.
             Use '' when the word is recorded without kanji.
   sentence  the pieces of the sentence, in order
   meaning   the sentence in English
   gap       choices for the second piece, the right one first
   question  [Japanese, English]
   replies   answers to the question, the right one first
   write     one character to trace */

export const LESSON_CONTENT = {};

/* Lesson names, by city and circle (counted from 0). Others show "Lesson 1" and so on. */
const TITLES = {
  4: [
    [
      'Up at seven',
      'Wash and get dressed',
      'Open the curtains',
      'Greet the family',
      'Early bird, night owl',
      'Tell us your morning',
    ],
    [
      'Count the hours',
      'Half past',
      'Morning, afternoon',
      'From nine to five',
      'Set an alarm',
      'Are you late?',
    ],
    [
      'Bread or rice?',
      'One egg, please',
      'Coffee or tea',
      'What do you eat?',
      'No time to eat',
      'Cook with Mochi',
    ],
    [
      'Walk to the station',
      'Take the train',
      'By bus, by bike',
      'How long is it?',
      'The crowded train',
      'On time for work',
    ],
    [
      'Monday again',
      'Which day is free?',
      'Yesterday, tomorrow',
      'Always, sometimes',
      'Read a calendar',
      'Pick a day to meet',
    ],
    ['Finish at six', 'Head home', 'Dinner time', 'Into the bath', 'What’s on TV?', 'Good night'],
    [
      'Streamers everywhere',
      'Meet at the gate',
      'Snacks from a stall',
      'Look, fireworks!',
      'Talk to a stranger',
      'The last train home',
    ],
    ['Sleep in', 'Go shopping', 'See a friend', 'A day at home', 'Rain on Sunday', 'Share your plan'],
    [
      'Morning to noon',
      'Noon to night',
      'First, then, after that',
      'Ask about a friend’s day',
      'Write a diary page',
      'A day in Sendai',
    ],
  ],
};

/* One sample for each city; Sendai has one for each circle. */
const CITY_SAMPLES = [
  {
    words: [
      ['おはよう', 'good morning', ''],
      ['ありがとう', 'thank you', ''],
      ['はい', 'yes', ''],
      ['いいえ', 'no', ''],
    ],
    sentence: ['はじめまして。', 'マヤ', 'です。'],
    meaning: 'Nice to meet you. I’m Maya.',
    gap: ['マヤ', 'おはよう', 'はい'],
    question: ['おはよう！', 'Good morning!'],
    replies: ['おはよう！', 'いいえ。', 'ありがとう。'],
    write: 'あ',
  },
  {
    words: [
      ['ラーメン', 'ramen', ''],
      ['バター', 'butter', ''],
      ['メニュー', 'menu', ''],
      ['みず', 'water', ''],
    ],
    sentence: ['ラーメンを', 'ひとつ', 'ください。'],
    meaning: 'One ramen, please.',
    gap: ['ひとつ', 'メニュー', 'はい'],
    question: ['なにに しますか。', 'What would you like?'],
    replies: ['ラーメンを ください。', 'おはよう！', 'マヤです。'],
    write: 'ラ',
  },
  {
    words: [
      ['なまえ', 'name', '名前'],
      ['しごと', 'job', '仕事'],
      ['くに', 'country', '国'],
      ['わたし', 'I, me', '私'],
    ],
    sentence: ['わたしは', 'マヤ', 'です。'],
    meaning: 'I’m Maya.',
    gap: ['マヤ', 'ください', 'いくら'],
    question: ['おなまえは？', 'What is your name?'],
    replies: ['マヤです。', 'みずを ください。', 'おはよう！'],
    write: '人',
  },
  {
    words: [
      ['りんご', 'apple', ''],
      ['いくら', 'how much', ''],
      ['たかい', 'expensive', '高い'],
      ['やすい', 'cheap', '安い'],
    ],
    sentence: ['この', 'りんごは', 'いくらですか。'],
    meaning: 'How much is this apple?',
    gap: ['りんごは', 'たかい', 'ひとつ'],
    question: ['いくつ ですか。', 'How many?'],
    replies: ['みっつ ください。', 'はじめまして。', 'マヤです。'],
    write: '円',
  },
  null,
  {
    words: [
      ['えき', 'station', ''],
      ['ちかてつ', 'subway', '地下鉄'],
      ['みぎ', 'right', '右'],
      ['ひだり', 'left', '左'],
    ],
    sentence: ['すみません、', 'えきは', 'どこですか。'],
    meaning: 'Excuse me, where is the station?',
    gap: ['えきは', 'えきを', 'えきへ'],
    question: ['えきは どこですか。', 'Where is the station?'],
    replies: ['みぎに あります。', 'パンを たべます。', 'マヤです。'],
    write: '駅',
  },
  {
    words: [
      ['さむい', 'cold', '寒い'],
      ['きれい', 'pretty', ''],
      ['しずか', 'quiet', '静か'],
      ['ふるい', 'old', '古い'],
    ],
    sentence: ['きのうは', 'とても', 'さむかったです。'],
    meaning: 'It was very cold yesterday.',
    gap: ['とても', 'あした', 'きれい'],
    question: ['きのうは どうでしたか。', 'How was yesterday?'],
    replies: ['さむかったです。', 'あした いきます。', 'みぎです。'],
    write: '寒',
  },
  {
    words: [
      ['りょこう', 'trip'],
      ['しゃしん', 'photo', '写真'],
      ['おてら', 'temple'],
      ['やくそく', 'promise', '約束'],
    ],
    sentence: ['いっしょに', 'おてらに', '行きませんか。'],
    meaning: 'Shall we go to a temple together?',
    gap: ['おてらに', 'おてらを', 'おてらが'],
    question: ['いっしょに 行きませんか。', 'Would you like to go together?'],
    replies: ['いいですね！', 'いくらですか。', 'さむかったです。'],
    write: '花',
  },
  {
    words: [
      ['ともだち', 'friend', '友達'],
      ['ほんとう', 'really', '本当'],
      ['たぶん', 'maybe', ''],
      ['うまい', 'tasty (casual)', ''],
    ],
    sentence: ['きょう、', 'なに', '食べる？'],
    meaning: 'What are you eating today?',
    gap: ['なに', 'どこ', 'だれ'],
    question: ['なに 食べる？', 'What shall we eat?'],
    replies: ['たこやき！', '7じ。', 'ほんとう？'],
    write: '食',
  },
  {
    words: [
      ['おくれる', 'be late', '遅れる'],
      ['りゆう', 'reason', '理由'],
      ['ふね', 'ship', ''],
      ['しま', 'island', '島'],
    ],
    sentence: ['電車が', 'おくれたので、', 'タクシーで 来ました。'],
    meaning: 'The train was late, so I came by taxi.',
    gap: ['おくれたので、', 'おいしいので、', 'ねむいので、'],
    question: ['どうして おくれましたか。', 'Why were you late?'],
    replies: ['電車が おくれました。', '船で 行きます。', 'いただきます。'],
    write: '電',
  },
  {
    words: [
      ['さいふ', 'wallet', '財布'],
      ['びょういん', 'hospital', '病院'],
      ['くすり', 'medicine', '薬'],
      ['こまる', 'be in trouble'],
    ],
    sentence: ['さいふを', 'なくしたんですが、', 'どうしたら いいですか。'],
    meaning: 'I’ve lost my wallet. What should I do?',
    gap: ['なくしたんですが、', '食べたんですが、', '寝たんですが、'],
    question: ['どうしましたか。', 'What happened?'],
    replies: ['さいふを なくしました。', 'いい天気ですね。', 'いただきます。'],
    write: '薬',
  },
  {
    words: [
      ['てつだう', 'help out', '手伝う'],
      ['せつめい', 'explanation', '説明'],
      ['しょうかい', 'introduction', '紹介'],
      ['ニュース', 'news', ''],
    ],
    sentence: ['もう一度', 'ゆっくり', '言って もらえますか。'],
    meaning: 'Could you say that again slowly?',
    gap: ['ゆっくり', 'おいしく', '高く'],
    question: ['わかりましたか。', 'Did you understand?'],
    replies: ['もう一度 おねがいします。', 'いただきます。', '電車で 来ました。'],
    write: '言',
  },
];

const SENDAI = 4;
const SENDAI_SAMPLES = [
  {
    words: [
      ['おきます', 'get up', '起きます'],
      ['あさ', 'morning', '朝'],
      ['はやい', 'early', '早い'],
      ['ねます', 'go to bed', '寝ます'],
    ],
    sentence: ['まいあさ', '7じに', 'おきます。'],
    meaning: 'I get up at 7 every morning.',
    gap: ['7じに', '7じを', '7じが'],
    question: ['なんじに おきますか。', 'What time do you get up?'],
    replies: ['7じに おきます。', 'パンを たべます。', 'どようびです。'],
    write: '朝',
  },
  {
    words: [
      ['いま', 'now', '今'],
      ['なんじ', 'what time', '何時'],
      ['はん', 'half past', '半'],
      ['ごご', 'afternoon, p.m.', '午後'],
    ],
    sentence: ['いま', 'なんじ', 'ですか。'],
    meaning: 'What time is it now?',
    gap: ['なんじ', 'たべます', 'おきます'],
    question: ['いま なんじですか。', 'What time is it now?'],
    replies: ['3じはんです。', 'げつようびです。', 'うちに かえります。'],
    write: '時',
  },
  {
    words: [
      ['ごはん', 'rice, meal', 'ご飯'],
      ['パン', 'bread', ''],
      ['たまご', 'egg', ''],
      ['たべます', 'eat', '食べます'],
    ],
    sentence: ['あさごはんに', 'パンを', 'たべます。'],
    meaning: 'I eat bread for breakfast.',
    gap: ['パンを', 'パンに', 'パンへ'],
    question: ['あさごはんに なにを たべますか。', 'What do you eat for breakfast?'],
    replies: ['パンを たべます。', '7じに おきます。', 'でんしゃで いきます。'],
    write: '食',
  },
  {
    words: [
      ['でんしゃ', 'train', '電車'],
      ['かいしゃ', 'company', '会社'],
      ['いきます', 'go', '行きます'],
      ['あるきます', 'walk', '歩きます'],
    ],
    sentence: ['でんしゃで', 'かいしゃに', 'いきます。'],
    meaning: 'I go to work by train.',
    gap: ['かいしゃに', 'かいしゃを', 'かいしゃが'],
    question: ['どうやって いきますか。', 'How do you get there?'],
    replies: ['でんしゃで いきます。', '3じはんです。', 'たまごを たべます。'],
    write: '車',
  },
  {
    words: [
      ['げつようび', 'Monday', '月曜日'],
      ['どようび', 'Saturday', '土曜日'],
      ['きょう', 'today', '今日'],
      ['あした', 'tomorrow', '明日'],
    ],
    sentence: ['あしたは', 'どようび', 'です。'],
    meaning: 'Tomorrow is Saturday.',
    gap: ['どようび', 'たべます', 'いきます'],
    question: ['あしたは なんようびですか。', 'What day is it tomorrow?'],
    replies: ['どようびです。', 'パンを たべます。', '7じに おきます。'],
    write: '曜',
  },
  {
    words: [
      ['かえります', 'go home', '帰ります'],
      ['うち', 'home', ''],
      ['おふろ', 'bath'],
      ['テレビ', 'TV', ''],
    ],
    sentence: ['6じに', 'うちに', 'かえります。'],
    meaning: 'I go home at 6.',
    gap: ['うちに', 'うちを', 'うちが'],
    question: ['なんじに かえりますか。', 'What time do you go home?'],
    replies: ['6じに かえります。', 'どようびです。', 'パンを たべます。'],
    write: '家',
  },
  {
    words: [
      ['まつり', 'festival', '祭'],
      ['こんばん', 'tonight', '今晩'],
      ['はなび', 'fireworks', '花火'],
      ['ひと', 'person', ''],
    ],
    sentence: ['こんばん', 'まつりに', 'いきます。'],
    meaning: 'I’m going to the festival tonight.',
    gap: ['まつりに', 'まつりを', 'まつりが'],
    question: ['こんばん どこに いきますか。', 'Where are you going tonight?'],
    replies: ['まつりに いきます。', '6じに かえります。', 'たまごを たべます。'],
    write: '花',
  },
  {
    words: [
      ['しゅうまつ', 'weekend', '週末'],
      ['ともだち', 'friend', '友達'],
      ['あいます', 'meet', '会います'],
      ['かいもの', 'shopping', '買い物'],
    ],
    sentence: ['しゅうまつ', 'ともだちに', 'あいます。'],
    meaning: 'I’m meeting a friend this weekend.',
    gap: ['ともだちに', 'ともだちを', 'ともだちで'],
    question: ['しゅうまつ なにを しますか。', 'What are you doing this weekend?'],
    replies: ['ともだちに あいます。', '3じはんです。', 'でんしゃです。'],
    write: '友',
  },
  {
    words: [
      ['まいにち', 'every day', '毎日'],
      ['しごと', 'work', '仕事'],
      ['べんきょう', 'study', '勉強'],
      ['それから', 'after that', ''],
    ],
    sentence: ['まいにち', 'にほんごを', 'べんきょうします。'],
    meaning: 'I study Japanese every day.',
    gap: ['にほんごを', 'にほんごに', 'にほんごへ'],
    question: ['なにを べんきょうしますか。', 'What do you study?'],
    replies: ['にほんごを べんきょうします。', 'うちに かえります。', 'どようびです。'],
    write: '毎',
  },
];

export const lessonTitle = (city, circle, lesson) =>
  LESSON_CONTENT[lessonKey(city, circle, lesson)]?.title ||
  TITLES[city]?.[circle]?.[lesson] ||
  `Lesson ${lesson + 1}`;

const lessonKey = (city, circle, lesson) => `${city + 1}-${circle + 1}-${lesson + 1}`;

export function lessonContent(city, circle, lesson) {
  const real = LESSON_CONTENT[lessonKey(city, circle, lesson)];
  if (real) return { ...real, sample: false };
  const sample = city === SENDAI ? SENDAI_SAMPLES[circle % SENDAI_SAMPLES.length] : CITY_SAMPLES[city];
  return { ...sample, sample: true };
}
