/* The kanji rows live in kanji.json (one kanji per line), in this column order:
   [kanji, level, lessonNo, lessonName, meaning, [on-yomi], [kun-yomi], [[word, reading, meaning, special?]]]
   Card ids are built from the kanji itself and saved in learners' progress: never change them. */
import KRAW from './kanji.json' with { type: 'json' };

export { KRAW };

const seenKanji = new Set();
export const KCARDS = KRAW.map((a) => ({
  id: (seenKanji.has(a[0]) ? 'k' + a[1] + '-' : (seenKanji.add(a[0]), 'k-')) + a[0],
  ch: a[0],
  lvl: a[1],
  ln: a[2],
  lname: a[3],
  en: a[4],
  on: a[5],
  kun: a[6],
  words: a[7],
}));

/* Flashcard examples only (Kanji Bash still uses every word). Per card, hide:
   - words that need a kanji from a harder level, or one outside these lists
   - words already shown on an easier level
   At least 2 examples are kept on each card. */
(() => {
  const MIN = 2;
  const easiest = new Map();
  const taught = new Set();
  for (const c of KCARDS) easiest.set(c.ch, Math.max(c.lvl, easiest.get(c.ch) || 0));
  const tooHard = (w, c) =>
    [...w].some((ch) => ch !== c.ch && /[\u4e00-\u9fff]/.test(ch) && !(easiest.get(ch) >= c.lvl));
  for (const L of [5, 4, 3, 2]) {
    const cards = KCARDS.filter((c) => c.lvl === L);
    for (const c of cards) {
      const keep = new Set(c.words.filter((w) => !tooHard(w[0], c) && !taught.has(w[0])));
      const backup = [...c.words.filter((w) => !tooHard(w[0], c)), ...c.words];
      for (const w of backup) {
        if (keep.size >= MIN) break;
        keep.add(w);
      }
      c.show = c.words.filter((w) => keep.has(w));
    }
    for (const c of cards) for (const w of c.show) taught.add(w[0]);
  }
})();