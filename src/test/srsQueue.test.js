import { describe, expect, it } from 'vitest';
import { reinsertSoon, spreadSameId, srsCounts, srsOrder } from '../utils/srsQueue.js';
import { computeNextSrs, DAY_MS } from '../utils/storage.js';

const NOW = 1_000_000_000_000;
const recs = {
  late: { due: NOW - 3 * DAY_MS },
  justDue: { due: NOW - 1000 },
  later: { due: NOW + 5 * DAY_MS },
  soon: { due: NOW + 1 * DAY_MS },
};
const getRec = (id) => recs[id] || null;

describe('spaced repetition order', () => {
  it('shows due words (longest overdue first), then new words, then the soonest waiting', () => {
    const out = srsOrder(['later', 'new1', 'justDue', 'soon', 'late', 'new2'], getRec, NOW);
    expect(out.slice(0, 2)).toEqual(['late', 'justDue']);
    expect(new Set(out.slice(2, 4))).toEqual(new Set(['new1', 'new2']));
    expect(out.slice(4)).toEqual(['soon', 'later']);
  });

  it('counts due and new words once per card', () => {
    const items = [['late', 'r'], ['late', 'm'], ['later', 'r'], ['new1', 'r']];
    expect(srsCounts(items, (x) => getRec(x[0]), (x) => x[0], NOW)).toEqual({ due: 1, fresh: 1 });
  });

  it('never leaves the same word twice in a row when avoidable', () => {
    const list = [['a', 'r'], ['a', 'm'], ['b', 'r'], ['c', 'r']];
    const out = spreadSameId(list, (x) => x[0]);
    for (let i = 1; i < out.length; i++) expect(out[i][0]).not.toBe(out[i - 1][0]);
  });

  it('puts a missed word back a few cards ahead, once', () => {
    const q = ['a', 'b', 'c', 'd', 'e', 'f'];
    reinsertSoon(q, 1, 'a'); // 'a' was just shown, the next card is index 1
    expect(q).toEqual(['a', 'b', 'c', 'd', 'a', 'e', 'f']);
    reinsertSoon(q, 2, 'f');
    expect(q.filter((x) => x === 'f')).toHaveLength(1);
  });

  it('gaps grow after right answers and a miss makes the word due again now', () => {
    let r = {};
    const gaps = [];
    for (let i = 0; i < 5; i++) {
      r = computeNextSrs(r, true, NOW);
      gaps.push(r.ivl);
    }
    expect(gaps).toEqual([...gaps].sort((a, b) => a - b));
    expect(gaps[4]).toBeGreaterThan(gaps[1]);
    const miss = computeNextSrs(r, false, NOW);
    expect(miss.due).toBe(NOW);
    expect(miss.ivl).toBe(0);
  });
});
