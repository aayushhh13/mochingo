import { describe, expect, it } from 'vitest';
import {
  CIRCLES,
  CITIES,
  CITY_DONE,
  CITY_LESSONS,
  LESSONS,
  REVIEW,
  circleOf,
  doneIn,
} from '../features/roadmap/data/cities.js';
import { lessonContent, lessonTitle } from '../features/roadmap/data/lessons.js';
import { judge } from '../features/roadmap/trace.js';
import { migrateProgress, progressTracker } from '../utils/storage.js';

describe('roadmap', () => {
  it('has twelve cities with nine circles of six lessons', () => {
    expect(CITIES).toHaveLength(12);
    expect(CITIES.every((c) => c.circles.length === CIRCLES)).toBe(true);
    expect(CITY_LESSONS).toBe(CIRCLES * LESSONS);
  });

  it('knows which circle comes next', () => {
    expect(circleOf(0)).toBe(0);
    expect(circleOf(5)).toBe(0);
    expect(circleOf(6)).toBe(1);
    expect(circleOf(CITY_LESSONS)).toBe(REVIEW);
    expect(circleOf(CITY_DONE)).toBe(REVIEW);
  });

  it('counts earlier cities as finished and later ones as untouched', () => {
    const road = { at: 3, n: 10 };
    expect([2, 3, 4].map((c) => doneIn(road, c))).toEqual([CITY_DONE, 10, 0]);
  });

  it('has usable content for every lesson', () => {
    CITIES.forEach((_, city) => {
      for (let circle = 0; circle < CIRCLES; circle++) {
        for (let lesson = 0; lesson < LESSONS; lesson++) {
          const c = lessonContent(city, circle, lesson);
          expect(lessonTitle(city, circle, lesson)).toBeTruthy();
          expect(new Set(c.words.map((w) => w[1])).size).toBe(4);
          expect(c.sentence.length).toBeGreaterThan(2);
          expect(c.gap[0]).toBe(c.sentence[1]);
          expect(new Set(c.gap).size).toBe(c.gap.length);
          expect(new Set(c.replies).size).toBe(c.replies.length);
          expect(c.meaning && c.write && c.question.length === 2).toBeTruthy();
        }
      }
    });
  });

  it('keeps the trip when progress is loaded or ranked progress is cleared', () => {
    expect(migrateProgress({ v: 2, it: {}, rd: { at: 2, n: 7 } }).rd).toEqual({ at: 2, n: 7 });
    expect(migrateProgress({ v: 2, it: {}, rd: { at: 'x' } }).rd).toBeUndefined();
    expect(migrateProgress({ v: 2, it: {}, rd: { at: 12, n: 0 } }).rd).toBeUndefined();
    progressTracker.setRoad({ at: 1, n: 4 });
    progressTracker.reset();
    expect(progressTracker.road()).toEqual({ at: 1, n: 4 });
  });

  it('checks tracing: covered, unfinished and off the shape', () => {
    const on = { shape: true, near: true, ink: true };
    const bare = { shape: true, near: true, ink: false };
    const off = { shape: false, near: false, ink: true };
    const some = (n, c) => Array(n).fill(c);
    expect(judge([...some(8, on), ...some(2, bare)])).toBe('good');
    expect(judge([...some(3, on), ...some(7, bare)])).toBe('more');
    expect(judge([...some(6, on), ...some(4, off)])).toBe('messy');
    expect(judge(some(5, bare))).toBe('more');
  });
});
