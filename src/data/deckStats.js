/* Precomputed dataset totals so the home/intro shell boots without parsing
   the full vocab, kanji, and conjugation datasets upfront. */
export const DECK_STATS = {
  n5: 847,
  n4: 672,
  n3: 2017,
  n2: 1984,
  vocab: 5520,
  kanji: 1016,
  kanjiByLevel: {
    5: 104,
    4: 178,
    3: 367,
    2: 367,
  },
  bash: 4613,
  bumpo: 4746,
};
