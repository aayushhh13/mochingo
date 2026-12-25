/* How well a learner remembers each word and grammar point of the roadmap.

   One note per item: [box, day, seen, missed]
     box     0 to 6. A right answer moves it up, a wrong one moves it down two
     day     the day it was last practised
     seen    lessons it came up in        missed  how many of those had a slip
   After HALF[box] days there is an even chance that it is forgotten. */
const DAY = 86_400_000;
export const HALF = [0.5, 1, 2.5, 6, 14, 30, 60];
const TOP = HALF.length - 1;
const MAX = 4000; // more than the roadmap has

export const dayOf = (now = Date.now()) => Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / DAY);
export const recall = ([box, day], today) => 2 ** (-Math.max(0, today - day) / HALF[box]);

/* How much an item needs practice: nearly forgotten, often wrong, or met only once or twice.
   An item that was learned before this was kept (an older trip) counts as half forgotten. */
export const need = (note, today) => {
  if (!note) return 0.7;
  const [box, , seen, missed] = note;
  return 1 - recall(note, today) + missed / (seen + 1) + (box === 0 ? 0.4 : 0) + (seen < 3 ? 0.6 / seen : 0);
};

/* The note after a lesson. ok: every answer about it was right the first time.
   Practising five times in one day is not the same as remembering it for five days,
   so on one day an item only climbs to the second box. */
export function learn(note, ok, today) {
  if (!note) return ok ? [1, today, 1, 0] : [0, today, 1, 1];
  const [box, day, seen, missed] = note;
  if (!ok) return [Math.max(0, box - 2), today, seen + 1, missed + 1];
  return [today > day || box < 1 ? Math.min(TOP, box + 1) : box, today, seen + 1, missed];
}

export const isWeak = (note) => Boolean(note) && note[3] > 0 && note[0] <= 1;

const good = (n) => Array.isArray(n) && n.length === 4 && n.every((x) => Number.isInteger(x) && x >= 0) && n[0] <= TOP;
export function cleanMemory(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
  return Object.fromEntries(Object.entries(m).filter(([, n]) => good(n)).slice(0, MAX));
}

/* Two devices: for each item, the note that was used last */
export function mergeMemory(a, b) {
  const out = { ...a };
  for (const [k, n] of Object.entries(b)) {
    const old = out[k];
    if (!old) out[k] = n;
    else {
      const i = [1, 2, 3, 0].find((x) => old[x] !== n[x]);
      if (i !== undefined && n[i] > old[i]) out[k] = n;
    }
  }
  return out;
}
