/* The letters to trace: hiragana in cities 1 to 3, katakana in 4 to 6, and one kanji at each stop from city 7 on */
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

/* Kana are shared out over the stops, half in the first lesson and half in the third.
   A kanji is traced in both. Gives [letter, reading, meaning] rows. */
export function lettersFor(city, stop, lesson) {
  if (city >= KANA.length) {
    const [c, r, m] = KANJI[city - KANA.length].slice(stop * 3, stop * 3 + 3);
    return [[c, r, m.replaceAll('_', ' ')]];
  }
  const all = [...KANA[city]];
  const from = (s) => Math.ceil((s * all.length) / 6);
  const here = all.slice(from(stop), from(stop + 1));
  const half = Math.ceil(here.length / 2);
  return (lesson === 2 ? here.slice(half) : here.slice(0, half)).map((c) => [c]);
}
