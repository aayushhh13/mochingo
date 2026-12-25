import { describe, expect, it } from 'vitest';
import { CITIES } from '../features/roadmap/data/cities.js';
import { kanaFor, lettersFor } from '../features/roadmap/data/letters.js';
import { noteKey, topicOf, wordKey } from '../features/roadmap/data/lessons.js';
import { REVIEW, STOPS, TOPICS, cityLength, stopsOf } from '../features/roadmap/data/path.js';
import { lessonTasks, taughtOn } from '../features/roadmap/data/practice.js';
import { RW, streets } from '../features/roadmap/world/streets.js';
import { cleanMemory, dayOf, isWeak, learn, mergeMemory, need } from '../utils/memory.js';

const different = (list) => new Set(list).size === list.length;
/* The same "random" numbers every time */
const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const all = CITIES.flatMap((_, c) => stopsOf(c).flatMap((s, stop) => s.lessons.map((l, i) => [c, stop, i, l.kind])));

/* Plays the whole trip. right(key) says whether an item is answered correctly. */
function play(right, perDay = 4, cities = 24) {
  const rand = dice(7);
  let memory = {};
  const log = [];
  all.filter(([c]) => c < cities).forEach(([c, stop, lesson, kind], n) => {
    const today = 100 + Math.floor(n / perDay);
    const tasks = lessonTasks(c, stop, lesson, { memory, today, rand });
    log.push({ c, stop, lesson, kind, tasks, today });
    for (const k of new Set(tasks.flatMap((t) => t.keys))) memory = { ...memory, [k]: learn(memory[k], right(k, rand), today) };
  });
  return { log, memory };
}
const trip = play((k, rand) => rand() < 0.85);

describe('the way through a city', () => {
  it('has ten stops with four or five lessons in all 24 cities', () => {
    CITIES.forEach((_, c) => {
      const stops = stopsOf(c);
      expect(stops).toHaveLength(STOPS);
      for (const s of stops) expect([4, 5]).toContain(s.lessons.length);
      expect(stops.filter((s) => s.topic !== undefined).map((s) => s.topic)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(cityLength(c)).toBe(stops.reduce((n, s) => n + s.lessons.length, 0));
      expect(different(stops.map((s) => s.title))).toBe(true);
    });
  });

  it('teaches every word of a stop once, two to four at a time', () => {
    CITIES.forEach((_, c) =>
      stopsOf(c).filter((s) => s.topic !== undefined).forEach((s) => {
        const parts = s.lessons.filter((l) => l.kind === 'words');
        expect(parts.flatMap((l) => topicOf(c, s.topic).words.slice(l.from, l.to))).toHaveLength(8);
        for (const l of parts) expect(l.to - l.from).toBeLessThanOrEqual(c < 4 ? 3 : 4);
      })
    );
  });

  it('starts gently: the very first lesson has three words and nothing else', () => {
    const { tasks } = trip.log[0];
    expect(tasks.filter((t) => t.type === 'see')).toHaveLength(3);
    expect(tasks.length).toBeLessThanOrEqual(11);
    expect(tasks[0].type).toBe('see');
    expect(tasks.every((t) => ['see', 'meaning', 'hear', 'pick', 'match'].includes(t.type))).toBe(true);
  });

  it('gives kana their own lesson, and every letter one place', () => {
    const traced = [0, 1, 2, 3, 4, 5].flatMap((c) => [0, 1, 2].flatMap((r) => lettersFor(c, r).map((x) => x[0])));
    expect(traced).toHaveLength(92);
    expect(different(traced)).toBe(true);
    for (let c = 0; c < 24; c++) for (let r = 0; r < 3; r++) {
      const t = kanaFor(c, r);
      expect(['main', 'marks', 'pairs']).toContain(t.part);
      if (t.letters) expect(t.letters.length).toBeGreaterThan(3);
      if (c > 5) expect(lettersFor(c, r)).toHaveLength(2);
    }
    expect(trip.log.filter((l) => l.tasks.some((t) => t.type === 'write')).every((l) => l.kind === 'write')).toBe(true);
  });
});

describe('what a lesson asks', () => {
  it('fills every lesson of the trip with tasks that can be answered', () => {
    for (const { kind, tasks } of trip.log) {
      if (kind === 'kana') {
        expect(tasks).toEqual([]);
        continue;
      }
      expect(tasks.length, kind).toBeGreaterThanOrEqual(5);
      expect(tasks.length, kind).toBeLessThanOrEqual(18);
      for (const t of tasks) {
        if (['meaning', 'hear', 'pick'].includes(t.type)) {
          expect(t.options).toContain(t.word);
          expect(t.options.length).toBeGreaterThan(1);
          expect(different(t.options.map((w) => w[0])) && different(t.options.map((w) => w[1]))).toBe(true);
        }
        if (t.type === 'spell') {
          expect(t.answer.join('')).toBe(t.word[0]);
          for (const k of t.answer) expect(t.tiles).toContain(k);
        }
        if (t.type === 'match') {
          expect(t.words.length).toBeGreaterThan(1);
          expect(different(t.words.map((w) => w[0])) && different(t.words.map((w) => w[1]))).toBe(true);
          expect(t.keys).toHaveLength(t.words.length);
        }
        if (['read', 'hearLine', 'choose'].includes(t.type)) {
          expect(t.options).toContain(t.line);
          expect(t.options.length).toBeGreaterThan(1);
          expect(different(t.options.map((l) => l[0])) && different(t.options.map((l) => l[1]))).toBe(true);
        }
        if (t.type === 'build') expect(t.build[0].length).toBeGreaterThan(1);
      }
    }
  });

  it('never asks for a word before it was shown', () => {
    const shown = new Set();
    for (const { tasks } of trip.log)
      for (const t of tasks) {
        if (t.type === 'see') shown.add(wordKey(t.word));
        else for (const k of t.keys) if (k[0] !== '#') expect(shown.has(k), k).toBe(true);
      }
    expect(shown.size).toBe(taughtOn({ at: 23, n: cityLength(23) }).words.length);
  });

  it('brings every word and grammar point back in at least three lessons', () => {
    const met = new Map();
    trip.log.forEach(({ c, tasks }) => {
      for (const k of new Set(tasks.flatMap((t) => t.keys))) met.set(k, { n: (met.get(k)?.n || 0) + 1, c: met.get(k)?.c ?? c });
    });
    const few = [...met].filter(([, x]) => x.n < 3 && x.c < 23);
    expect(few).toEqual([]);
    for (let c = 0; c < 24; c++) for (let s = 0; s < TOPICS; s++) expect(met.has(noteKey(c, s))).toBe(true);
  });

  it('asks more often for what goes wrong', () => {
    const bad = new Set(topicOf(0, 0).words.slice(0, 2).map(wordKey));
    const { log } = play((k) => !bad.has(k), 4, 3);
    const times = (k) => log.filter((l) => l.tasks.some((t) => t.keys.includes(k))).length;
    const others = topicOf(0, 0).words.slice(2).map(wordKey).map(times);
    for (const k of bad) expect(times(k)).toBeGreaterThan(1.5 * Math.max(...others));
  });

  it('makes questions harder as a word is known better', () => {
    const word = topicOf(0, 5).words[0];
    const at = (box) => {
      const memory = { [wordKey(word)]: [box, 0, 6, 6] };
      const tasks = lessonTasks(0, REVIEW, 0, { memory, today: 50, rand: dice(3) });
      return tasks.find((t) => t.word === word)?.type;
    };
    expect([0, 1, 2].map(at)).toEqual(['meaning', 'hear', 'pick']);
  });
});

describe('the memory', () => {
  it('climbs with right answers on new days and falls with a slip', () => {
    let m = learn(undefined, true, 10);
    expect(m).toEqual([1, 10, 1, 0]);
    m = learn(m, true, 10);
    expect(m).toEqual([1, 10, 2, 0]);
    m = learn(learn(m, true, 11), true, 14);
    expect(m).toEqual([3, 14, 4, 0]);
    expect(learn(m, false, 15)).toEqual([1, 15, 5, 1]);
    expect(isWeak([1, 15, 5, 1])).toBe(true);
  });

  it('needs an item more the longer it was not seen', () => {
    expect(need([2, 0, 3, 0], 10)).toBeGreaterThan(need([2, 0, 3, 0], 1));
    expect(need([5, 0, 3, 0], 5)).toBeLessThan(need([1, 0, 3, 0], 5));
    expect(need(undefined, 5)).toBeGreaterThan(need([2, 5, 3, 0], 5));
  });

  it('joins two devices and drops broken notes', () => {
    const a = { x: [1, 5, 2, 0], y: [3, 9, 4, 1] };
    const b = { x: [2, 6, 3, 0], z: [1, 1, 1, 0] };
    expect(mergeMemory(a, b)).toEqual({ x: [2, 6, 3, 0], y: [3, 9, 4, 1], z: [1, 1, 1, 0] });
    expect(mergeMemory(b, a)).toEqual(mergeMemory(a, b));
    expect(cleanMemory({ a: [1, 2, 3, 0], b: [9, 1, 1, 0], c: 'x', d: [1, 2] })).toEqual({ a: [1, 2, 3, 0] });
    expect(dayOf(new Date(2026, 11, 25, 23, 59).getTime())).toBe(dayOf(new Date(2026, 11, 25, 0, 1).getTime()));
  });
});

describe('the towns', () => {
  it.each(CITIES.map((c, i) => [c.name, i]))('%s keeps its buildings off the road and apart', (_, c) => {
    const { placed, road, homes, stops } = streets(c);
    expect(homes.filter(Boolean)).toHaveLength(3);
    expect(stops).toHaveLength(STOPS);
    const gap = (box, [x, z]) => Math.hypot(Math.max(box[0] - x, 0, x - box[1]), Math.max(box[2] - z, 0, z - box[3]));
    for (const b of placed) {
      for (let i = 1; i < road.length; i++)
        for (let k = 0; k <= 4; k++) {
          const p = [0, 1].map((j) => road[i - 1][j] + ((road[i][j] - road[i - 1][j]) * k) / 4);
          expect(gap(b.box, p)).toBeGreaterThan(RW);
        }
      for (const o of placed) if (o !== b) expect(b.box[0] < o.box[1] && b.box[1] > o.box[0] && b.box[2] < o.box[3] && b.box[3] > o.box[2]).toBe(false);
    }
  });
});
