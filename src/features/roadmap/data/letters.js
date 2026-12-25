/* The letters to trace: hiragana in cities 1 to 3, katakana in 4 to 6, and six kanji in each city from 7 on */
const HIRA = ['あいうえおかきくけこさしすせそ', 'たちつてとなにぬねのはひふへほ', 'まみむめもやゆよらりるれろわをん'];
const kata = (s) => s.replace(/[ぁ-ん]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96));
const KANA = [...HIRA, ...HIRA.map(kata)];

/* kanji, reading, meaning: six for each city */
const KANJI = `一 いち one 二 に two 三 さん three 人 ひと person 大 おお big 小 ちい small
食 た eat 飲 の drink 水 みず water 肉 にく meat 魚 さかな fish 米 こめ rice
日 ひ day,_sun 月 つき moon,_month 火 ひ fire 時 とき time 分 ふん minute 今 いま now
上 うえ above 下 した below 中 なか inside 右 みぎ right 左 ひだり left 山 やま mountain
木 き tree 川 かわ river 花 はな flower 見 み see 行 い go 来 く come
駅 えき station 電 でん electricity 車 くるま car 東 ひがし east 西 にし west 口 くち mouth
雨 あめ rain 雪 ゆき snow 春 はる spring 夏 なつ summer 秋 あき autumn 冬 ふゆ winter
茶 ちゃ tea 友 とも friend 会 あ meet 休 やす rest 高 たか high 白 しろ white
多 おお many 少 すく few 新 あたら new 古 ふる old 長 なが long 円 えん yen
入 はい enter 出 で go_out 立 た stand 名 な name 前 まえ before 後 あと after
寺 てら temple 神 かみ god 本 ほん book 読 よ read 書 か write 聞 き listen
言 い say 話 はな speak 語 ご language 何 なに what 思 おも think 知 し know
手 て hand 足 あし foot 目 め eye 口 くち mouth 耳 みみ ear 力 ちから power
父 ちち father 母 はは mother 兄 あに older_brother 姉 あね older_sister 弟 おとうと younger_brother 妹 いもうと younger_sister
学 まな learn 校 こう school 生 い live,_birth 先 さき ahead 毎 まい every 朝 あさ morning
体 からだ body 病 びょう illness 院 いん institution 薬 くすり medicine 医 い medical 者 もの person
明 あか bright 旅 たび journey 空 そら sky 海 うみ sea 道 みち road 持 も hold
駅 えき station 食 た eat 語 ご language 旅 たび journey 友 とも friend 海 うみ sea`
  .split('\n')
  .map((row) => row.split(' '));

const part = (list, round) => list.slice(Math.floor((round * list.length) / 3), Math.floor(((round + 1) * list.length) / 3));

/* What is traced at the practice stops of a city (round 0, 1 and 2): five kana, or two kanji.
   Gives [letter, reading, meaning] rows. */
export function lettersFor(city, round) {
  if (city < KANA.length) return part([...KANA[city]], round).map((c) => [c]);
  return part(KANJI[city - KANA.length].reduce((out, x, i) => (i % 3 ? out.at(-1).push(x) : out.push([x]), out), []), round).map(([c, r, m]) => [
    c,
    r,
    m.replaceAll('_', ' '),
  ]);
}

/* What the kana lesson of a practice stop asks for on the Learn Kana page: the letters just
   traced, then letters with marks (が) and pairs (きゃ), and after those whatever is shaky.
   { s: 'h' or 'k', part: which table, letters: the ones to practise, or null for any } */
const EXTRA = [
  ['marks', 'がぎぐげござじずぜぞだぢづでど'],
  ['marks', 'ばびぶべぼぱぴぷぺぽ'],
  ['pairs', 'きゃ きゅ きょ しゃ しゅ しょ ちゃ ちゅ ちょ にゃ にゅ にょ'],
  ['pairs', 'ひゃ ひゅ ひょ みゃ みゅ みょ りゃ りゅ りょ'],
  ['pairs', 'ぎゃ ぎゅ ぎょ じゃ じゅ じょ びゃ びゅ びょ ぴゃ ぴゅ ぴょ'],
];
export function kanaFor(city, round) {
  if (city < KANA.length) return { s: city < 3 ? 'h' : 'k', part: 'main', letters: part([...KANA[city]], round) };
  const i = (city - KANA.length) * 3 + round;
  const s = i % 2 ? 'k' : 'h';
  const extra = EXTRA[Math.floor(i / 2)];
  if (!extra) return { s, part: ['main', 'marks', 'pairs'][Math.floor(i / 2) % 3], letters: null };
  const letters = extra[1].includes(' ') ? extra[1].split(' ') : [...extra[1]];
  return { s, part: extra[0], letters: s === 'k' ? letters.map(kata) : letters };
}
