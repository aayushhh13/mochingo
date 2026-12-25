/* The way through a city: ten stops with four or five short lessons each.

   stops   1 2 (3) 4 5 (6) 7 8 (9) ★
   Six stops teach something new, the topics in cities.js. Every third stop only practises, and
   the tenth is the city review. What a lesson asks is decided in practice.js.

   The trip is saved as { at, n }: the city Mochi is in, and how many of its lessons are finished.
   Every earlier city is finished. */
import { CITIES } from './cities.js';

export const TOPICS = 6;
export const STOPS = 10;
export const REVIEW = STOPS - 1;
/* The side quests open when Mochi reaches the practice stops: by then their words are known */
export const QUEST_AT = [2, 5, 8];
const TOPIC_AT = [0, 1, 3, 4, 6, 7]; // the stop of each topic
export const GENTLE = 4; // the first cities teach two or three new words at a time, later ones four

const topicLessons = (gentle, point) =>
  gentle
    ? [
        { kind: 'words', from: 0, to: 3, name: 'New words', about: 'Three words' },
        { kind: 'words', from: 3, to: 6, name: 'More words', about: 'Three words' },
        { kind: 'grammar', known: 6, name: 'Grammar', about: point, ja: true },
        { kind: 'words', from: 6, to: 8, name: 'Last words', about: 'Two words' },
        { kind: 'use', name: 'Use it', about: 'A short chat' },
      ]
    : [
        { kind: 'words', from: 0, to: 4, name: 'New words', about: 'Four words' },
        { kind: 'grammar', known: 4, name: 'Grammar', about: point, ja: true },
        { kind: 'words', from: 4, to: 8, name: 'More words', about: 'Four words' },
        { kind: 'use', name: 'Use it', about: 'A short chat' },
      ];
const PRACTICE = [
  { kind: 'again', name: 'Words again', about: 'From the last stops' },
  { kind: 'lines', name: 'Sentences again', about: 'Grammar you know' },
  { kind: 'write', name: 'Writing', about: 'Trace the letters' },
  { kind: 'kana', name: 'Kana', about: 'Opens Learn Kana' },
  { kind: 'weak', name: 'Your weak spots', about: 'Picked from your mistakes' },
];
const FINAL = [
  { kind: 'cityWords', name: 'City words', about: 'Everything from this city' },
  { kind: 'cityLines', name: 'City sentences', about: 'All six grammar points' },
  { kind: 'weak', name: 'Your weak spots', about: 'Picked from your mistakes' },
  { kind: 'test', name: 'Stamp test', about: 'Finish it to earn the stamp' },
];

/* [{ title, topic, lessons, start }], start is how many lessons come before the stop */
const CITY_STOPS = CITIES.map((c, city) => {
  let start = 0;
  return Array.from({ length: STOPS }, (_, i) => {
    const topic = TOPIC_AT.indexOf(i);
    const stop =
      i === REVIEW
        ? { title: 'City review', lessons: FINAL }
        : topic < 0
          ? { title: `Practise stops ${i - 1} and ${i}`, lessons: PRACTICE, round: (i - 2) / 3 }
          : { title: c.circles[topic], topic, lessons: topicLessons(city < GENTLE, c.points[topic]) };
    stop.start = start;
    start += stop.lessons.length;
    return stop;
  });
});

export const stopsOf = (city) => CITY_STOPS[city];
export const cityLength = (city) => CITY_STOPS[city][REVIEW].start + FINAL.length;
export const stopOfTopic = (topic) => TOPIC_AT[topic];

/* Lessons finished in city c */
export const doneIn = (road, c) => (c < road.at ? cityLength(c) : c === road.at ? Math.min(road.n, cityLength(c)) : 0);
export const cityDone = (road, c) => doneIn(road, c) >= cityLength(c);
/* The stop with the next lesson */
export function stopAt(city, n) {
  const i = CITY_STOPS[city].findIndex((s) => n < s.start + s.lessons.length);
  return i < 0 ? REVIEW : i;
}
/* Lessons finished at one stop */
export const doneAt = (city, stop, n) => Math.min(CITY_STOPS[city][stop].lessons.length, Math.max(0, n - CITY_STOPS[city][stop].start));
export const questOpen = (city, n, i) => n >= CITY_STOPS[city][QUEST_AT[i]].start;
