import { describe, expect, it } from 'vitest';
import { CITIES } from '../features/roadmap/data/cities.js';
import { noteFor, say, topicOf } from '../features/roadmap/data/lessons.js';
import { QUEST_AT, REVIEW, STOPS, TOPICS, cityDone, cityLength, doneAt, doneIn, questOpen, stopAt, stopOfTopic, stopsOf } from '../features/roadmap/data/path.js';
import { questFor } from '../features/roadmap/data/quests.js';
import { FACES } from '../components/StartScene.jsx';
import { ITEM_NAMES } from '../features/roadmap/ItemArt.jsx';
import { plain, split } from '../features/roadmap/romaji.jsx';
import { judge } from '../features/roadmap/trace.js';
import { cleanRoad, mergeRoad } from '../utils/road.js';
import { migrateProgress, progressTracker } from '../utils/storage.js';

const topics = CITIES.flatMap((_, city) => Array.from({ length: TOPICS }, (__, topic) => [city, topic]));
const different = (list) => new Set(list).size === list.length;

describe('roadmap', () => {
  it('has 24 cities with six topics and three side quests', () => {
    expect(CITIES).toHaveLength(24);
    expect(CITIES.every((c) => c.circles.length === TOPICS && c.points.length === TOPICS)).toBe(true);
    expect(CITIES.every((c) => c.quests.length === 3)).toBe(true);
    expect(different(CITIES.map((c) => c.name))).toBe(true);
  });

  it('knows which stop comes next', () => {
    expect(stopAt(0, 0)).toBe(0);
    expect(stopAt(0, 4)).toBe(0);
    expect(stopAt(0, 5)).toBe(1);
    expect(stopAt(0, cityLength(0) - 1)).toBe(REVIEW);
    expect(stopAt(0, cityLength(0))).toBe(REVIEW);
    expect([0, 1, 2].map((s) => doneAt(0, s, 7))).toEqual([5, 2, 0]);
  });

  it('counts earlier cities as finished and later ones as untouched', () => {
    const road = { at: 3, n: 10 };
    expect([2, 3, 4].map((c) => doneIn(road, c))).toEqual([cityLength(2), 10, 0]);
    expect([2, 3, 4].map((c) => cityDone(road, c))).toEqual([true, false, false]);
  });

  it('opens the side quests one by one', () => {
    const at = QUEST_AT.map((s) => stopsOf(5)[s].start);
    expect([0, ...at].map((n) => [0, 1, 2].filter((i) => questOpen(5, n, i)).length)).toEqual([0, 1, 2, 3]);
    expect(QUEST_AT.every((s) => s < STOPS)).toBe(true);
  });

  it.each(topics)('has a full text for city %i, topic %i', (city, topic) => {
    const c = topicOf(city, topic);
    expect(c.words).toHaveLength(8);
    expect(different(c.words.map((w) => w[0])) && different(c.words.map((w) => w[1]))).toBe(true);
    expect(c.lines.length).toBeGreaterThan(2);
    expect(c.fill[4]).toHaveLength(2);
    expect(different([c.fill[1], ...c.fill[4]])).toBe(true);
    expect(c.builds).toHaveLength(2);
    for (const [pieces, en] of c.builds) expect(pieces.length > 1 && en).toBeTruthy();
    expect(c.talk).toHaveLength(4);
    for (const line of c.talk) expect(line.en && (line.ask ? line.ask.length === 3 && different(line.ask) : line.ja)).toBeTruthy();
    expect(FACES).toContain(c.talk[0].who);
    const note = noteFor(city, topic);
    expect(note.title && note.plain && note.tip && note.examples.length === 3).toBe(true);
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

  it('turns older trips into one of today, without a topic to learn twice', () => {
    const start = (city, stop) => stopsOf(city)[stop].start;
    // the first roadmap: 12 cities
    expect(cleanRoad({ at: 2, n: 7 })).toEqual({ v: 3, at: 2, n: 0, q: [], m: {} });
    expect(cleanRoad({ at: 0, n: 27 })).toEqual({ v: 3, at: 0, n: start(0, 2), q: [], m: {} });
    expect(cleanRoad({ at: 11, n: 54 }).n).toBe(start(11, 8));
    expect(cleanRoad({ at: 11, n: 55 }).n).toBe(cityLength(11));
    expect(cleanRoad({ at: 12, n: 0 })).toBeNull();
    // the second one: 24 cities with 19 lessons
    const v2 = (at, n) => cleanRoad({ v: 2, at, n, q: [3] });
    expect(v2(1, 0)).toEqual({ v: 3, at: 1, n: 0, q: [3], m: {} });
    expect(v2(1, 2).n).toBe(2);
    expect(v2(1, 3).n).toBe(start(1, stopOfTopic(1)));
    expect(v2(1, 5).n).toBe(start(1, stopOfTopic(1)) + 2);
    expect(v2(1, 6).n).toBe(start(1, 2));
    expect(v2(7, 18).n).toBe(start(7, 8));
    expect(v2(7, 19).n).toBe(cityLength(7));
    for (let at = 0; at < 24; at++) {
      const all = Array.from({ length: 20 }, (_, n) => v2(at, n).n);
      expect(all).toEqual([...all].sort((a, b) => a - b)); // further then is further now
      all.forEach((n, old) => {
        const topicsThen = Math.min(TOPICS, Math.floor(old / 3));
        for (let k = 0; k < topicsThen; k++) expect(doneAt(at, stopOfTopic(k), n)).toBe(stopsOf(at)[stopOfTopic(k)].lessons.length);
      });
    }
    // today's
    const now = { v: 3, at: 23, n: cityLength(23), q: [0, 71], m: { 'いぬ|犬': [2, 20000, 3, 1] } };
    expect(cleanRoad(now)).toEqual(now);
    expect(cleanRoad({ v: 3, at: 24, n: 0 })).toBeNull();
    expect(cleanRoad({ v: 3, at: 1, n: 99 })).toBeNull();
    expect(cleanRoad({ v: 3, at: 1, n: 1, q: [5, 5, 72, 'x', 2] }).q).toEqual([2, 5]);
  });

  it('joins two trips: the further one, with the souvenirs and the memory of both', () => {
    const a = { v: 3, at: 1, n: 2, q: [0, 3], m: { x: [1, 5, 1, 0] } };
    const b = { v: 3, at: 0, n: 19, q: [1], m: { x: [2, 7, 2, 0], y: [0, 4, 1, 1] } };
    expect(mergeRoad(a, b)).toEqual({ v: 3, at: 1, n: 2, q: [0, 1, 3], m: { x: [2, 7, 2, 0], y: [0, 4, 1, 1] } });
    expect(mergeRoad(b, a)).toEqual(mergeRoad(a, b));
    expect(mergeRoad({}, a)).toEqual(a);
    expect(mergeRoad({}, {})).toEqual({});
  });

  it('keeps the trip and souvenirs when ranked progress is cleared', () => {
    expect(migrateProgress({ v: 2, it: {}, rd: { at: 'x' } }).rd).toBeUndefined();
    progressTracker.setRoad({ at: 1, n: 4 });
    progressTracker.addGift(0, 2);
    progressTracker.addGift(0, 2);
    progressTracker.recMemory({ 'いぬ|犬': true, '#1.0': false });
    progressTracker.setRoad({ at: 1, n: 5 });
    progressTracker.reset();
    expect(progressTracker.road()).toEqual({ at: 1, n: 5 });
    expect(progressTracker.gifts()).toEqual([2]);
    expect(Object.values(progressTracker.memory()).map((x) => x[0])).toEqual([1, 0]);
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
