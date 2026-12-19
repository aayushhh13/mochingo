import { describe, expect, it } from 'vitest';
import tests from '../data/mockN5.json';
import {
  PARTS,
  allQuestions,
  bestByTest,
  buildParts,
  formatClock,
  parseInfoRows,
  scoreTest,
  splitCloze,
  splitOrderStem,
  splitTarget,
  summarizeTest,
} from '../utils/mockEngine.js';

describe('N5 mock dataset', () => {
  it('has 5 tests worth 120 marks with 67 questions each', () => {
    expect(tests).toHaveLength(5);
    for (const t of tests) {
      const s = summarizeTest(t);
      expect(s.marks).toBe(120);
      expect(s.total).toBe(67);
    }
  });

  it('has valid answers and 4 options for every question', () => {
    for (const t of tests) {
      for (const q of allQuestions(buildParts(t))) {
        expect(q.options).toHaveLength(4);
        expect(q.answer).toBeGreaterThanOrEqual(1);
        expect(q.answer).toBeLessThanOrEqual(4);
      }
    }
  });

  it('splits into two timed parts totalling 80 minutes', () => {
    expect(PARTS.map((p) => p.minutes)).toEqual([25, 55]);
    const parts = buildParts(tests[0]);
    expect(parts[0].mondai.map((m) => m.label)).toEqual(['問題1', '問題2', '問題3', '問題4']);
    expect(parts[1].mondai.map((m) => m.label)).toEqual([
      '問題1', '問題2', '問題3', '問題4', '問題5', '問題6',
    ]);
  });
});

describe('scoreTest', () => {
  it('scores all-correct as full marks and nothing as zero', () => {
    const parts = buildParts(tests[0]);
    const all = {};
    for (const q of allQuestions(parts)) all[q.id] = q.answer;
    const full = scoreTest(parts, all);
    expect(full.got).toBe(120);
    expect(full.correct).toBe(67);
    const none = scoreTest(parts, {});
    expect(none.got).toBe(0);
    expect(none.answered).toBe(0);
  });

  it('counts weights per part and category', () => {
    const parts = buildParts(tests[0]);
    const first = parts[0].mondai[0].questions[0];
    const r = scoreTest(parts, { [first.id]: first.answer });
    expect(r.got).toBe(1);
    expect(r.byCategory.kanji.got).toBe(1);
    expect(r.byPart.p1.max).toBe(35);
    expect(r.byPart.p2.max).toBe(85);
  });
});

describe('text helpers', () => {
  it('splits the underlined target', () => {
    expect(splitTarget({ type: 'kanji_reading', stem: 'ちちは 医者です。', target: '医者' })).toEqual([
      'ちちは ', '医者', 'です。',
    ]);
  });
  it('parses cloze blanks', () => {
    expect(splitCloze('a [22] b')).toEqual([{ t: 'a ' }, { n: 22 }, { t: ' b' }]);
  });
  it('parses sentence-order slots', () => {
    const s = splitOrderStem('わたしは ＿＿ ＿＿ ★ ＿＿ よみます。');
    expect(s.filter((x) => x.slot)).toHaveLength(4);
    expect(s.filter((x) => x.slot === 'star')).toHaveLength(1);
  });
  it('parses flyer rows', () => {
    expect(parseInfoRows('① A　月　1,000円\n② B　火　2,000円')).toHaveLength(2);
    expect(parseInfoRows('ただの ぶんしょう')).toBeNull();
  });
  it('formats the clock', () => {
    expect(formatClock(25 * 60000)).toBe('25:00');
    expect(formatClock(-5)).toBe('00:00');
  });
  it('keeps the best attempt per test', () => {
    const best = bestByTest([
      { testId: 'a', score: 40 },
      { testId: 'a', score: 70 },
    ]);
    expect(best.a.score).toBe(70);
  });
});
