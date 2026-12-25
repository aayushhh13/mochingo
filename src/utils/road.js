/* The roadmap trip as it is saved: { v: 3, at, n, q, m }
   at  the city Mochi is in (0 to 23)      n  lessons finished there
   q   souvenirs from the side quests, as city * 3 + quest
   m   how well each word and grammar point is remembered (see memory.js)

   Older trips are turned into this one, and always land where nothing has to be learned twice:
   v 2         24 cities, six stops of three lessons and a review (0 to 19)
   without v   12 cities, 54 lessons and a review */
import { cityLength, stopOfTopic, stopsOf } from '../features/roadmap/data/path.js';
import { cleanMemory, mergeMemory } from './memory.js';

const CITIES = 24;
const V2 = { done: 19, lessons: 3, stops: 6 };
const OLD = { cities: 12, done: 55, circle: 6 };

const whole = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
const gifts = (q) => [...new Set(Array.isArray(q) ? q : [])].filter((x) => whole(x, CITIES * 3 - 1)).sort((a, b) => a - b);

/* n of the second roadmap: its stops taught the same six topics */
function fromV2(at, n) {
  if (n >= V2.done) return cityLength(at);
  const topics = Math.floor(n / V2.lessons);
  if (topics >= V2.stops) return stopsOf(at)[stopOfTopic(V2.stops - 1) + 1].start;
  // after every second topic there is a practice stop, which comes next
  const stop = topics ? stopOfTopic(topics - 1) + 1 : 0;
  const extra = stop === stopOfTopic(topics) ? n % V2.lessons : 0;
  return stopsOf(at)[stop].start + extra;
}

/* The trip in today's form, or null when it makes no sense */
export function cleanRoad(r) {
  if (!r || typeof r !== 'object') return null;
  if (r.v === 3 || r.v === 2) {
    if (!whole(r.at, CITIES - 1) || !whole(r.n, r.v === 3 ? cityLength(r.at) : V2.done)) return null;
    return { v: 3, at: r.at, n: r.v === 3 ? r.n : fromV2(r.at, r.n), q: gifts(r.q), m: cleanMemory(r.m) };
  }
  if (!whole(r.at, OLD.cities - 1) || !whole(r.n, OLD.done)) return null;
  const stops = Math.floor((Math.floor(r.n / OLD.circle) * V2.stops) / 9);
  return { v: 3, at: r.at, n: fromV2(r.at, r.n === OLD.done ? V2.done : stops * V2.lessons), q: [], m: {} };
}

/* Two devices: the trip that got further, with the souvenirs and the memory of both */
export function mergeRoad(a, b) {
  const x = cleanRoad(a);
  const y = cleanRoad(b);
  if (!x || !y) return x || y || {};
  const far = x.at !== y.at ? (x.at > y.at ? x : y) : x.n >= y.n ? x : y;
  return { ...far, q: gifts([...x.q, ...y.q]), m: mergeMemory(x.m, y.m) };
}
