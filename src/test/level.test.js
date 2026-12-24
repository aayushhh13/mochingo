import { describe, expect, it } from 'vitest';
import { DECK_STATS } from '../data/deckStats.js';
import { CARDS } from '../data/vocabData.js';
import { KCARDS } from '../data/kanjiData.js';
import { deckTotals, fitScope, inLevel, knownKanji, knownVocab, levelOptions, levelsIn, normalizeLevel } from '../utils/level.js';
import { isLoadError } from '../utils/loadError.js';

describe('JLPT level menu', () => {
  it('includes every easier level', () => {
    expect(levelsIn(5)).toEqual([5]);
    expect(levelsIn(4)).toEqual([5, 4]);
    expect(levelsIn(3)).toEqual([5, 4, 3]);
    expect(levelsIn(2)).toEqual([5, 4, 3, 2]);
    expect(levelOptions(4).map((o) => o.v)).toEqual(['all', '5', '4']);
  });

  it('shows everything until a level is picked, and for bad saved data', () => {
    for (const bad of [null, undefined, 1, 6, '4', {}]) expect(normalizeLevel(bad)).toBe(2);
  });

  it('keeps page settings inside the range', () => {
    expect(fitScope({ level: '2', flv: '3', form: 'te' }, 4)).toEqual({ level: 'all', flv: 'all', form: 'te', scope: 4 });
    expect(fitScope({ deck: '4', lesson: '4-3' }, 4)).toMatchObject({ deck: '4', lesson: '4-3' });
    expect(fitScope({ deck: 'all', lesson: '2-1' }, 3)).toMatchObject({ lesson: 'all' });
    expect(inLevel(3, 'all', 4)).toBe(false);
    expect(inLevel(5, 'all', 4)).toBe(true);
    expect(inLevel(5, '4', 4)).toBe(false);
  });

  it('counts cards and known cards the same way as the full data', () => {
    const v = new Set(CARDS.map((c) => c.id));
    const k = new Set(KCARDS.map((c) => c.id));
    for (const scope of [5, 4, 3, 2]) {
      const vocab = CARDS.filter((c) => c.lvl >= scope).length;
      const kanji = KCARDS.filter((c) => c.lvl >= scope).length;
      expect(deckTotals(scope)).toMatchObject({ vocab, kanji });
      expect(knownVocab(v, scope)).toBe(vocab);
      expect(knownKanji(k, scope)).toBe(kanji);
    }
    expect(deckTotals(2)).toEqual({ vocab: DECK_STATS.vocab, kanji: DECK_STATS.kanji, bash: DECK_STATS.bash, bumpo: DECK_STATS.bumpo });
  });
});

describe('error pages', () => {
  it('tells a missing file from a bug', () => {
    expect(isLoadError(new TypeError('Failed to fetch dynamically imported module: x.js'))).toBe(true);
    expect(isLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isLoadError(new TypeError("Cannot read properties of undefined (reading 'x')"))).toBe(false);
  });
});
