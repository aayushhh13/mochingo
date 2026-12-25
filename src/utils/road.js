/* The roadmap trip as it is saved: { v: 2, at, n, q }
   at  the city Mochi is in (0 to 23)      n  what is finished there (0 to 19)
   q   souvenirs from the side quests, as city * 3 + quest
   Trips without `v` are from the first roadmap: 12 cities with 54 lessons and a review each. */
const CITIES = 24;
const DONE = 19; // six stops with three lessons, and the city review
const OLD = { cities: 12, done: 55, circle: 6 };

const whole = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
const gifts = (q) => [...new Set(Array.isArray(q) ? q : [])].filter((x) => whole(x, CITIES * 3 - 1)).sort((a, b) => a - b);

/* The trip in today's form, or null when it makes no sense. An old trip keeps its stamps, and
   the finished part of its city is rounded down to whole stops. */
export function cleanRoad(r) {
  if (!r || typeof r !== 'object') return null;
  if (r.v === 2) return whole(r.at, CITIES - 1) && whole(r.n, DONE) ? { v: 2, at: r.at, n: r.n, q: gifts(r.q) } : null;
  if (!whole(r.at, OLD.cities - 1) || !whole(r.n, OLD.done)) return null;
  const stops = Math.floor((Math.floor(r.n / OLD.circle) * 6) / 9);
  return { v: 2, at: r.at, n: r.n === OLD.done ? DONE : stops * 3, q: [] };
}

/* Two devices: the trip that got further, with the souvenirs of both */
export function mergeRoad(a, b) {
  const x = cleanRoad(a);
  const y = cleanRoad(b);
  if (!x || !y) return x || y || {};
  const far = x.at !== y.at ? (x.at > y.at ? x : y) : x.n >= y.n ? x : y;
  return { ...far, q: gifts([...x.q, ...y.q]) };
}
