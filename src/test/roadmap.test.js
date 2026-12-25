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
  questOpen,
} from '../features/roadmap/data/cities.js';
import { lessonContent, lessonTitle, noteFor, say } from '../features/roadmap/data/lessons.js';
import { questFor } from '../features/roadmap/data/quests.js';
import { FACES } from '../components/StartScene.jsx';
import { ITEM_NAMES } from '../features/roadmap/ItemArt.jsx';
import { plain, split } from '../features/roadmap/romaji.jsx';
import { judge } from '../features/roadmap/trace.js';
import { cleanRoad, mergeRoad } from '../utils/road.js';
import { migrateProgress, progressTracker } from '../utils/storage.js';

const stops = CITIES.flatMap((_, city) => Array.from({ length: CIRCLES }, (__, stop) => [city, stop]));
const different = (list) => new Set(list).size === list.length;

describe('roadmap', () => {
  it('has 24 cities with six stops of three lessons', () => {
    expect(CITIES).toHaveLength(24);
    expect(CITIES.every((c) => c.circles.length === CIRCLES && c.points.length === CIRCLES)).toBe(true);
    expect(CITIES.every((c) => c.quests.length === 3)).toBe(true);
    expect(CITY_LESSONS).toBe(18);
    expect(different(CITIES.map((c) => c.name))).toBe(true);
  });

  it('knows which stop comes next', () => {
    expect(circleOf(0)).toBe(0);
    expect(circleOf(LESSONS - 1)).toBe(0);
    expect(circleOf(LESSONS)).toBe(1);
    expect(circleOf(CITY_LESSONS)).toBe(REVIEW);
    expect(circleOf(CITY_DONE)).toBe(REVIEW);
  });

  it('counts earlier cities as finished and later ones as untouched', () => {
    const road = { at: 3, n: 10 };
    expect([2, 3, 4].map((c) => doneIn(road, c))).toEqual([CITY_DONE, 10, 0]);
  });

  it('opens the side quests one by one', () => {
    expect([0, 6, 12].map((n) => [0, 1, 2].filter((i) => questOpen(n, i)).length)).toEqual([1, 2, 3]);
  });

  it.each(stops)('has full lessons for city %i, stop %i', (city, stop) => {
    for (let lesson = 0; lesson < LESSONS; lesson++) {
      const c = lessonContent(city, stop, lesson);
      expect(lessonTitle(city, stop, lesson)).toBeTruthy();
      expect(c.words).toHaveLength(8);
      expect(different(c.words.map((w) => w[0])) && different(c.words.map((w) => w[1]))).toBe(true);
      expect(c.listen[2]).toHaveLength(3);
      expect(different([c.listen[1], ...c.listen[2]])).toBe(true);
      expect(c.fill[4]).toHaveLength(2);
      expect(different([c.fill[1], ...c.fill[4]])).toBe(true);
      expect(c.build[0].length).toBeGreaterThan(1);
      expect(c.build[1]).toBeTruthy();
      expect(c.talk).toHaveLength(4);
      for (const line of c.talk) expect(line.en && (line.ask ? line.ask.length === 3 && different(line.ask) : line.ja)).toBeTruthy();
      expect(FACES).toContain(c.talk[0].who);
      if (lesson !== 1) expect(c.letters.length).toBeGreaterThan(0);
    }
    const note = noteFor(city, stop);
    expect(note.title && note.plain && note.tip && note.examples.length === 3).toBe(true);
  });

  it('teaches every kana once', () => {
    const traced = stops.filter(([c]) => c < 6).flatMap(([c, s]) => [0, 2].flatMap((l) => lessonContent(c, s, l).letters.map((x) => x[0])));
    expect(traced).toHaveLength(92);
    expect(different(traced)).toBe(true);
  });

  it('has a playable side quest behind every quest door', () => {
    const drawn = ['crab', 'fish', 'tea', 'apple', 'lamp', 'book', 'ticket', 'bento', ...ITEM_NAMES];
    CITIES.forEach((_, city) => {
      for (let i = 0; i < 3; i++) {
        const q = questFor(city, i);
        expect(FACES).toContain(q.keeper);
        expect(q.rounds).toHaveLength(3);
        expect(q.items).toHaveLength(4);
        expect(different(q.items.map((x) => x[1]))).toBe(true);
        for (const [art] of q.items) expect(drawn).toContain(art);
        for (const r of q.rounds) {
          expect(r.say && r.en && r.task).toBeTruthy();
          if (r.pick) expect(q.items.map((x) => x[0])).toContain(r.pick);
          else expect(r.ask.length === 3 && different(r.ask)).toBe(true);
        }
      }
    });
  });

  it('reads particles and long sounds the way they are said', () => {
    expect(say('わたし は もち です。')).toBe('わたし {は|wa} もち です。');
    expect(say('こんにちは。はい、はな です。')).toBe('こんにち{は|wa}。はい、はな です。');
    expect(say('は を みがきます。')).toBe('は を みがきます。');
    expect(plain(say('これ は なん です か。'))).toBe('これ は なん です か。');
    expect(split('きって').map((x) => x[1]).join('')).toBe('kitte');
    expect(split('しゃしん').map((x) => x[1]).join('')).toBe('shashin');
  });

  it('turns a trip from the first roadmap into one of today', () => {
    expect(cleanRoad({ at: 2, n: 7 })).toEqual({ v: 2, at: 2, n: 0, q: [] });
    expect(cleanRoad({ at: 0, n: 27 })).toEqual({ v: 2, at: 0, n: 6, q: [] });
    expect(cleanRoad({ at: 11, n: 54 })).toEqual({ v: 2, at: 11, n: CITY_LESSONS, q: [] });
    expect(cleanRoad({ at: 11, n: 55 })).toEqual({ v: 2, at: 11, n: CITY_DONE, q: [] });
    expect(cleanRoad({ at: 12, n: 0 })).toBeNull();
    const now = { v: 2, at: 23, n: 19, q: [0, 71] };
    expect(cleanRoad(now)).toEqual(now);
    expect(cleanRoad({ v: 2, at: 24, n: 0 })).toBeNull();
    expect(cleanRoad({ v: 2, at: 1, n: 1, q: [5, 5, 72, 'x', 2] }).q).toEqual([2, 5]);
  });

  it('joins two trips: the further one, with all souvenirs', () => {
    const a = { v: 2, at: 1, n: 2, q: [0, 3] };
    const b = { v: 2, at: 0, n: 19, q: [1] };
    expect(mergeRoad(a, b)).toEqual({ v: 2, at: 1, n: 2, q: [0, 1, 3] });
    expect(mergeRoad(b, a)).toEqual(mergeRoad(a, b));
    expect(mergeRoad({}, a)).toEqual(a);
    expect(mergeRoad({}, {})).toEqual({});
  });

  it('keeps the trip and souvenirs when ranked progress is cleared', () => {
    expect(migrateProgress({ v: 2, it: {}, rd: { at: 'x' } }).rd).toBeUndefined();
    progressTracker.setRoad({ at: 1, n: 4 });
    progressTracker.addGift(0, 2);
    progressTracker.addGift(0, 2);
    progressTracker.setRoad({ at: 1, n: 5 });
    progressTracker.reset();
    expect(progressTracker.road()).toEqual({ at: 1, n: 5 });
    expect(progressTracker.gifts()).toEqual([2]);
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
