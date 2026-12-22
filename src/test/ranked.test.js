import { describe, expect, it } from 'vitest';
import { RANKED_TOTALS } from '../data/rankedTotals.js';
import quizData from '../features/mochi-quiz/quizData.json';
import n5 from '../data/mockN5.json';
import n4 from '../data/mockN4.json';
import n3 from '../data/mockN3.json';
import n2 from '../data/mockN2.json';
import { allQuestions, buildParts, shuffleParts } from '../utils/mockEngine.js';
import { migrateProgress, progressTracker } from '../utils/storage.js';

const tests = [...n5, ...n4, ...n3, ...n2];

describe('ranked totals', () => {
  it('match the question banks', () => {
    for (const lvl of [5, 4, 3, 2]) {
      expect(RANKED_TOTALS.m[lvl]).toBe(tests.filter((t) => t.level === `N${lvl}`).length);
      expect(RANKED_TOTALS.q[lvl]).toBe(quizData.quizzes.filter((q) => q.level === `N${lvl}`).length);
    }
  });
});

describe('shuffleParts', () => {
  it('reorders inside each mondai and keeps the format', () => {
    for (const test of tests) {
      const base = buildParts(test);
      const mixed = shuffleParts(base);
      base.forEach((part, p) =>
        part.mondai.forEach((m, i) => {
          const after = mixed[p].mondai[i];
          expect(after.key).toBe(m.key);
          expect(after.questions.map((q) => q.number)).toEqual(m.questions.map((q) => q.number));
          expect(after.questions.map((q) => q.id).sort()).toEqual(m.questions.map((q) => q.id).sort());
          // questions on one passage stay next to each other
          const seen = after.questions.map((q) => q.passage_id).filter(Boolean);
          expect(seen.filter((x, j) => x !== seen[j - 1]).length).toBe(new Set(seen).size);
          if (m.questions.some((q) => q.type === 'passage_cloze')) expect(after).toBe(m);
        })
      );
      expect(allQuestions(mixed).map((q) => q.id)).not.toEqual(allQuestions(base).map((q) => q.id));
    }
  });
});

describe('ranked records', () => {
  it('count in totals, survive a reload and are cleared by reset', () => {
    progressTracker.reset();
    progressTracker.recRanked('q', { id: 'x', lvl: 'N5', got: 7, max: 10, correct: 7, answered: 10, total: 10 });
    expect(progressTracker.ranked('q')).toHaveLength(1);
    expect(progressTracker.ranked('m')).toHaveLength(0);
    expect(progressTracker.total()).toMatchObject({ a: 10, c: 7, today: 10 });
    expect(migrateProgress(JSON.parse(progressTracker.exportJson())).rk).toHaveLength(1);
    progressTracker.reset();
    expect(progressTracker.ranked('q')).toHaveLength(0);
  });
});
