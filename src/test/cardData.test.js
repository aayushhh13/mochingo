import { describe, expect, it } from 'vitest';
import { CARDS } from '../data/vocabData.js';
import { KCARDS } from '../data/kanjiData.js';

// Saved progress points at these ids, so they must stay stable when the data moves or grows.
describe('card data (vocab.json / kanji.json)', () => {
  it('has unique, well-formed vocab ids', () => {
    const ids = CARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of CARDS) {
      expect(c.id).toMatch(/^[2-5]-\d+$/);
    }
  });

  it('keeps well-known vocab ids in place', () => {
    const byId = new Map(CARDS.map((c) => [c.id, c]));
    expect(byId.get('5-1')?.kana).toBe('～えき');
    expect(byId.get('5-44')).toBeTruthy();
    expect(byId.get('2-1984')?.kana).toBe('さっさ');
  });

  it('gives every example a valid highlight range', () => {
    for (const c of CARDS) {
      if (!c.exj) continue;
      expect(Array.isArray(c.hl) && c.hl.length === 2, c.id).toBe(true);
      expect(c.hl[0] >= 0 && c.hl[0] < c.hl[1] && c.hl[1] <= c.exj.length, c.id).toBe(true);
    }
  });

  it('has unique kanji ids with at least one word each', () => {
    const ids = KCARDS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of KCARDS) {
      expect(c.id).toMatch(/^k(\d-|-)/);
      expect(c.words.length, c.id).toBeGreaterThan(0);
    }
    expect(KCARDS.find((c) => c.ch === '一')?.id).toBe('k-一');
  });
});
