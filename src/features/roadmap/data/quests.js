/* Side quests: one minute inside a shop. The texts are in ./text/quests.js, three for each city:

   か sea crab fish tea apple        who is behind the counter, the colours of the room, what is on the counter
   line=English > task: @crab        tap the thing they talk about (@bag:ふくろ=bag names it differently here)
   line=English > task: right / wrong / wrong      choose what to answer */
import { CITIES } from './cities.js';
import { readAnswers, readAsk } from './lessons.js';
import text from './text/quests.js';

const NAMES = `ticket きっぷ ticket|bento べんとう lunch box|tea おちゃ tea|book ほん book|crab かに crab|fish さかな fish|apple りんご apple|lamp ランプ lamp
penguin ペンギン penguin|bear くま bear|rabbit うさぎ rabbit|hat ぼうし hat|glove てぶくろ gloves|shoe くつ shoes|bag かばん bag|ramen ラーメン ramen
soba そば soba|udon うどん udon|egg たまご egg|rice ごはん rice|water みず water|squid いか squid|shrimp えび prawn|crane つる crane|camera カメラ camera
map ちず map|cake ケーキ cake|strawberry いちご strawberry|candle ろうそく candles|present プレゼント present|corn とうもろこし corn|snowman ゆきだるま snowman
coffee コーヒー coffee|clock とけい clock|key かぎ key|star ほし star|music オルゴール music box|glass グラス glass|orange みかん mandarin|juice ジュース juice
lantern ちょうちん lantern|fan おうぎ fan|paint えのぐ paint|letter てがみ letter|stamp きって stamp|postcard はがき postcard|pen ペン pen|dog いぬ dog
cat ねこ cat|ball ボール ball|bone ほね bone|collar くびわ collar|skewer きりたんぽ rice stick|salt しお salt|drum たいこ drum|chopsticks はし chopsticks
pot なべ pot|kettle てつびん iron kettle|cup コップ cup|guitar ギター guitar|dango だんご dango|bell すず bell|sake おさけ sake|onigiri おにぎり rice ball
box はこ box|bed ベッド bed|monkey さる monkey|banana バナナ banana|tofu とうふ tofu|phone けいたい phone|umbrella かさ umbrella|sushi すし sushi
ski スキー skis|towel タオル towel|bucket おけ bath bucket|slippers スリッパ slippers|wasabi わさび wasabi|teatin おちゃの かん tea tin|leaves はっぱ tea leaves
train でんしゃ train|car くるま car|boat ふね boat|plane ひこうき plane|chicken てばさき chicken wing|miso みそ miso|beer ビール beer|helmet かぶと helmet
castle おしろ castle|gold きんぱく gold leaf|sweets おかし sweets|scroll はいく haiku|kimono きもの kimono|hairpin かんざし hairpin|matcha まっちゃ matcha
takoyaki たこやき takoyaki|sauce ソース sauce|mic マイク microphone|glasses めがね glasses|rollingpin ぼう rolling pin|pinecone まつぼっくり pine cone
brush ふで brush|pancake おこのみやき okonomiyaki|deer しか deer|cracker せんべい cracker|paper かみ paper|scissors はさみ scissors|wallet さいふ wallet
mask マスク mask|medicine くすり medicine|thermometer たいおんけい thermometer|potato さつまいも sweet potato|lion シーサー shisa|mango マンゴー mango
sanshin さんしん sanshin|vase かびん vase`;
const NAMED = new Map(
  NAMES.split(/[|\n]/).map((row) => {
    const [, art, ja, en] = row.match(/^(\w+) (.+?) ([a-z].*)$/);
    return [art, [art, ja, en]];
  })
);

const TEXTS = text.split(/^# .*\n/m).slice(1).map((t) => t.trim().split('\n'));

export function questFor(city, i) {
  const [building, title, gift, sign] = CITIES[city].quests[i];
  const [head, ...lines] = TEXTS[city].slice(i * 4, i * 4 + 4);
  const [keeper, room, ...arts] = head.split(' ');
  const names = new Map();
  const rounds = lines.map((line) => {
    const { ja, en, task, answer } = readAsk(line);
    if (answer[0] !== '@') return { say: ja, en, task, ask: readAnswers(answer) };
    const [pick, name] = answer.slice(1).split(':');
    if (name) names.set(pick, name.split('='));
    return { say: ja, en, task, pick };
  });
  const items = arts.map((a) => a.split(':').pop()).map((art) => (names.has(art) ? [art, ...names.get(art)] : NAMED.get(art)));
  return { keeper, room, items, rounds, building, title, gift, sign };
}
