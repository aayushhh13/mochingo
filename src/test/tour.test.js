import { describe, expect, it } from 'vitest';
import { isNewcomer } from '../utils/storage.js';
import { FIRST_PLAY, READY, TOUR, stopAt } from '../utils/tour.js';

describe('the tour before signing up', () => {
  it('shows the pages in order and ends with the first lesson', () => {
    expect(TOUR.map((s) => s.id)).toEqual(['trip', 'jlpt', 'kana', 'profile', 'ready', 'ticket', 'city', 'lesson']);
    expect(TOUR[READY].id).toBe('ready');
    expect(TOUR.slice(0, FIRST_PLAY).some((s) => s.play)).toBe(false);
  });

  it('follows the visitor on the roadmap only once they play', () => {
    expect(stopAt(0, 'city')).toBe(0);
    expect(TOUR[stopAt(FIRST_PLAY, 'map')].id).toBe('ticket');
    expect(TOUR[stopAt(FIRST_PLAY, 'city')].id).toBe('city');
    expect(TOUR[stopAt(FIRST_PLAY, 'lesson')].id).toBe('lesson');
  });

  it('still counts someone as new after the tour lesson, but not after more', () => {
    expect(isNewcomer({ it: {}, fc: {}, day: { x: { r: [7, 6] } }, rd: { at: 0, n: 1 } })).toBe(true);
    expect(isNewcomer({ it: {}, fc: {}, rd: { at: 0, n: 2 } })).toBe(false);
    expect(isNewcomer({ it: {}, fc: {}, rd: { at: 1, n: 0 } })).toBe(false);
    expect(isNewcomer({ it: { 'v:1': {} }, fc: {} })).toBe(false);
  });
});
