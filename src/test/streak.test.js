import { describe, expect, it } from 'vitest';
import { REST_COST, REST_MAX, newStreak, practise, streakFromDays, streakView, validStreak } from '../utils/streak.js';
import { migrateProgress, progressTracker } from '../utils/storage.js';

const day = (n) => new Date(Date.UTC(2026, 1, 1 + n)).toISOString().slice(0, 10); // from 1 February 2026
const run = (days, ranked = []) => days.reduce((s, n) => practise(s, day(n), ranked.includes(n)), newStreak());
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i);

describe('streak', () => {
  it('grows once a day and does nothing for later answers that day', () => {
    const s = run([0, 1, 2]);
    expect(s).toMatchObject({ n: 3, best: 3, last: day(2) });
    expect(practise(s, day(2))).toBe(s);
  });

  it('counts across month ends, leap days and daylight saving changes', () => {
    expect(run(range(120)).n).toBe(120);
    const leap = ['2028-02-28', '2028-02-29', '2028-03-01'].reduce((s, d) => practise(s, d), newStreak());
    expect(leap.n).toBe(3);
  });

  it('ends after a missed day without a rest day, and remembers the best run', () => {
    const s = run([0, 1, 2]);
    expect(streakView(s, day(3))).toMatchObject({ days: 3, done: false, atRisk: true, lost: 0 });
    expect(streakView(s, day(4))).toMatchObject({ days: 0, best: 3, lost: 3 });
    expect(practise(s, day(4))).toMatchObject({ n: 1, best: 3 });
  });

  it('earns a rest day with a full meter and spends it on a missed day', () => {
    const s = run(range(REST_COST));
    expect(s).toMatchObject({ rest: 1, pts: 0 });
    const missed = streakView(s, day(REST_COST + 1));
    expect(missed).toMatchObject({ days: REST_COST, rest: 0, atRisk: true });
    expect(missed.restDays.has(day(REST_COST))).toBe(true);
    const back = practise(s, day(REST_COST + 1));
    expect(back).toMatchObject({ n: REST_COST + 1, rest: 0, off: [day(REST_COST)] });
    // two missed days with one rest day is too many, and the rest day is kept
    expect(practise(s, day(REST_COST + 2))).toMatchObject({ n: 1, rest: 1, pts: 1 });
  });

  it('gives one bonus point a day for a ranked test or quiz', () => {
    let s = practise(newStreak(), day(0));
    s = practise(s, day(0), true);
    expect(s).toMatchObject({ n: 1, pts: 2 });
    expect(practise(s, day(0), true)).toBe(s);
    expect(run(range(4), range(4))).toMatchObject({ n: 4, rest: 1, pts: 1 });
  });

  it('never holds more than the most rest days', () => {
    expect(run(range(60)).rest).toBe(REST_MAX);
  });

  it('survives a device clock that was moved back', () => {
    const s = run([0, 1, 5].slice(0, 2));
    expect(practise(s, day(0), true)).toBe(s);
    expect(streakView(s, day(0))).toMatchObject({ days: 2, done: true });
  });

  it('is built from the history of progress saved before it existed', () => {
    const s = streakFromDays({ [day(1)]: { v: [3, 2] }, [day(0)]: { q: [10, 8] }, [day(2)]: {}, bad: { v: [1, 1] } });
    expect(s).toMatchObject({ n: 2, last: day(1), pts: 3 });
  });

  it('drops a damaged record when loading', () => {
    expect(validStreak(newStreak())).toBe(true);
    const raw = { v: 2, it: {}, st: { n: 'x' } };
    expect(migrateProgress(raw, 1).st).toBeUndefined();
  });

  it('follows saved answers, ranked tests and Roadmap lessons', () => {
    progressTracker.reset();
    const t = new Date(2026, 4, 4, 12).getTime();
    const DAY = 86_400_000;
    const changes = [];
    const stop = progressTracker.onStreak((c) => changes.push(c.after.n));
    progressTracker.rec('v', '5-1', 5, true, 'r', t);
    progressTracker.rec('v', '5-2', 5, true, 'r', t + 1000);
    progressTracker.recRoad(5, 4, t + DAY);
    progressTracker.recRanked('q', { id: 'q1', lvl: 'N5', got: 8, max: 10, correct: 8, answered: 10, total: 10 }, t + 2 * DAY);
    stop();
    expect(changes).toEqual([1, 2, 3]);
    expect(progressTracker.streak(t + 2 * DAY)).toMatchObject({ days: 3, done: true, points: 4, rankedToday: true });
    progressTracker.reset();
    expect(progressTracker.streak(t + 2 * DAY).days).toBe(0);
  });
});
