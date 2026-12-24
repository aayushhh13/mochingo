/* Joins the progress on this device with the progress in the account. Pure functions.
   Every rule gives the same answer whichever device runs it, so two devices always settle. */
import { dayKey, newStreak, streakFromDays, validStreak } from './streak.js';

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v) => (Array.isArray(v) ? v : []);
const num = (v) => (Number.isFinite(v) ? v : 0);

/* The same text for the same data, whatever order its keys are in (the database reorders them) */
export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x ?? null)).join()}]`;
  if (v && typeof v === 'object') {
    const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join()}}`;
  }
  return JSON.stringify(v ?? null);
}

/* A short fingerprint, to see whether something changed since it was last saved (cyrb53) */
export function fingerprint(v) {
  const s = canonical(v);
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `${(b >>> 0).toString(36)}-${(a >>> 0).toString(36)}`;
}

export const isEmpty = (v) => !v || (typeof v === 'object' && !Object.keys(v).length);

/* The higher score wins. `scores` lists numbers to compare in order; a full tie is settled by the text. */
function better(a, b, scores) {
  const x = scores(a);
  const y = scores(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i] ? a : b;
  return canonical(a) >= canonical(b) ? a : b;
}

function mergeMaps(a, b, pick) {
  const out = { ...obj(a) };
  for (const [k, v] of Object.entries(obj(b))) out[k] = k in out ? pick(out[k], v) : v;
  return out;
}

const newest = (a, b) => better(a, b, (r) => [num(r?.t), num(r?.a)]);
const mostAnswers = (a, b) => better(a, b, (p) => [num(p?.[0]), num(p?.[1])]);
const mostDays = (a, b) => mergeMaps(a, b, mostAnswers);
const highest = (a, b) => Math.max(num(a), num(b));

function union(a, b, time, cap) {
  const all = new Map();
  for (const x of [...arr(a), ...arr(b)]) all.set(canonical(x), x);
  return [...all]
    .sort(([ka, x], [kb, y]) => num(y[time]) - num(x[time]) || (ka < kb ? 1 : -1))
    .slice(0, cap)
    .map(([, x]) => x);
}

/* `base` is the list both sides had at the last save, so a mark removed on one side stays removed */
export function mergeKnown(local, remote, base) {
  const here = new Set(arr(local));
  const there = new Set(arr(remote));
  const before = new Set(arr(base));
  return [...new Set([...here, ...there])]
    .filter((id) => (before.has(id) ? here.has(id) && there.has(id) : true))
    .sort();
}

function mergeKana(a, b) {
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) ? b : a;
  return {
    v: 1,
    it: mergeMaps(a.it, b.it, newest),
    conf: mergeMaps(a.conf, b.conf, highest),
    unlocked: highest(a.unlocked, b.unlocked),
    xp: highest(a.xp, b.xp),
  };
}

function mergeStreaks(streaks, days) {
  const list = streaks.filter(validStreak);
  // practice on two devices can join up into a longer streak than either one knew about
  const rebuilt = streakFromDays(days);
  const order = (s) => [s.last ? Number(s.last.replaceAll('-', '')) : 0, s.n];
  let top = list.length ? list.reduce((a, b) => better(a, b, (s) => [...order(s), s.rest, s.pts])) : newStreak();
  const [day, n] = order(rebuilt);
  const [topDay, topN] = order(top);
  if (day > topDay || (day === topDay && n > topN)) top = rebuilt;
  const best = Math.max(top.best, ...list.map((s) => s.best));
  return best === top.best ? top : { ...top, best };
}

/* here / there: { kind: data }. A kind missing from `there` has not changed since the last save.
   base: { known_vocab, known_kanji, rs }, what both sides had then. */
export function mergeAll(here, there, base = {}) {
  const get = (kind, f) => (kind in there ? f(here[kind], there[kind]) : here[kind]);

  // Ranked progress can be cleared. The latest clearing wins, and anything older is dropped.
  const rsHere = num(here.streak?.rs);
  const rsThere = 'streak' in there ? num(there.streak?.rs) : num(base.rs);
  const rs = Math.max(rsHere, rsThere);
  const recent = (map) => (rs ? Object.fromEntries(Object.entries(obj(map)).filter(([, r]) => num(r?.t) > rs)) : obj(map));
  const recentList = (list) => (rs ? arr(list).filter((x) => num(x?.t) > rs) : arr(list));
  const keep = (side) => (side === 'here' ? rsHere : rsThere) === rs;
  const recentDays = (map, side) =>
    keep(side) ? obj(map) : Object.fromEntries(Object.entries(obj(map)).filter(([k]) => k > dayKey(rs)));

  const days = mergeMaps(recentDays(here.days, 'here'), recentDays(there.days, 'there'), mostDays);
  return {
    answers: mergeMaps(recent(here.answers), recent(there.answers), newest),
    cards: mergeMaps(recent(here.cards), recent(there.cards), newest),
    days,
    forms: mergeMaps(keep('here') ? here.forms : {}, keep('there') ? there.forms : {}, mostAnswers),
    sessions: union(recentList(here.sessions), recentList(there.sessions), 't', 40),
    ranked: union(recentList(here.ranked), recentList(there.ranked), 't', 300),
    streak: {
      st: mergeStreaks([keep('here') && here.streak?.st, keep('there') && there.streak?.st], days),
      rs,
    },
    roadmap: get('roadmap', (a, b) => better(obj(a), obj(b), (r) => [num(r.at), num(r.n)])),
    known_vocab: get('known_vocab', (a, b) => mergeKnown(a, b, base.known_vocab)),
    known_kanji: get('known_kanji', (a, b) => mergeKnown(a, b, base.known_kanji)),
    kana: get('kana', mergeKana),
    mock_tests: get('mock_tests', (a, b) => union(a, b, 'at', 60)),
    best_scores: get('best_scores', (a, b) => mergeMaps(a, b, (x, y) => mergeMaps(x, y, highest))),
  };
}
