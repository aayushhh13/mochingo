/* The card rows live in vocab.json (one card per line), in this column order:
   [level, id, kana, romaji, english, kanji, tag, exampleJp, exampleEn, highlightRange]
   Card ids such as "5-44" are saved in learners' progress: never change or reuse them. */
import RAW from './vocab.json' with { type: 'json' };

export { RAW };

export const CARDS = RAW.map((a) => ({
  lvl: a[0],
  id: a[1],
  kana: a[2],
  ro: a[3],
  en: a[4],
  kanji: a[5],
  tag: a[6],
  exj: a[7],
  exe: a[8],
  hl: a[9],
}));

export const TAGS = {
  'i-adj': 'i-adjective',
  'na-adj': 'na-adjective',
  adv: 'adverb',
  noun: 'noun',
  'noun-modifier': 'noun modifier',
  existence: 'existence',
  possession: 'possession',
  'polite prefix': 'polite prefix',
  respect: 'respectful',
  'name of city': 'city name',
};