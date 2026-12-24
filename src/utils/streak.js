/* The day streak, kept as one small record that changes at most once or twice a day,
   so nothing has to scan the practice history.

   - One answer in Kana, Mochi Bash, a ranked test or quiz, or a Roadmap lesson keeps the day.
   - Each practised day fills the rest day meter by 1, and the first ranked Mock Test or
     Mochi Quiz of a day fills it by 1 more. A full meter earns a rest day.
   - A missed day uses up a rest day instead of ending the streak. */
export const REST_COST = 7;
export const REST_MAX = 2;
export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365, 500, 1000];

const DAY_MS = 86_400_000;
const pad = (n) => String(n).padStart(2, '0');

export const dayKey = (t = Date.now()) => {
  const x = new Date(t);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

// Calendar days, so daylight saving changes cannot add or drop one
const dayNo = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
};
const keyOf = (no) => new Date(no * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (a, b) => dayNo(b) - dayNo(a);

export const newStreak = () => ({ n: 0, best: 0, last: '', rest: 0, pts: 0, rk: '', off: [] });

const KEY = /^\d{4}-\d{2}-\d{2}$/;
const count = (v) => Number.isInteger(v) && v >= 0;
export const validStreak = (s) =>
  Boolean(s) &&
  [s.n, s.best, s.rest, s.pts].every(count) &&
  (s.last === '' || KEY.test(s.last)) &&
  typeof s.rk === 'string' &&
  Array.isArray(s.off);

function addPoint(s) {
  if (s.rest >= REST_MAX) return;
  s.pts += 1;
  if (s.pts >= REST_COST) {
    s.pts = 0;
    s.rest += 1;
  }
}

/* Records practice on a day and returns the new streak. The same object comes back when
   nothing changed, which is the case for nearly every answer. */
export function practise(prev, day, ranked = false) {
  // A day before the last one means the device clock was moved back: keep what is there
  const gap = prev.last ? daysBetween(prev.last, day) : null;
  const newDay = gap === null || gap > 0;
  const bonus = ranked && prev.rk !== day && (newDay || gap === 0);
  if (!newDay && !bonus) return prev;

  const s = { ...prev };
  if (newDay) {
    const missed = gap === null ? 0 : gap - 1;
    if (s.n && missed <= s.rest) {
      s.rest -= missed;
      const used = Array.from({ length: missed }, (_, i) => keyOf(dayNo(prev.last) + 1 + i));
      s.off = [...s.off, ...used].slice(-30);
      s.n += 1;
    } else {
      s.n = 1;
      s.pts = 0;
    }
    s.best = Math.max(s.best, s.n);
    s.last = day;
    addPoint(s);
  }
  if (bonus) {
    s.rk = day;
    addPoint(s);
  }
  return s;
}

/* Builds the record from the practice history, for progress saved before it existed */
export function streakFromDays(days) {
  let s = newStreak();
  for (const key of Object.keys(days).filter((k) => KEY.test(k)).sort()) {
    const modes = Object.keys(days[key] || {});
    if (modes.length) s = practise(s, key, modes.includes('m') || modes.includes('q'));
  }
  return s;
}

/* What to show today */
export function streakView(s, today) {
  const gap = s.last ? daysBetween(s.last, today) : Infinity;
  const done = gap <= 0;
  const missed = Math.max(0, gap - 1); // full days without practice since the last one
  const alive = s.n > 0 && missed <= s.rest;
  const days = alive ? s.n : 0;
  const pending = alive ? missed : 0;
  const next = MILESTONES.find((m) => m > days) ?? null;
  return {
    days,
    best: s.best,
    done,
    // the streak ends tonight unless there is a rest day left to cover today
    atRisk: alive && !done && s.rest - pending === 0,
    lost: !alive && s.n > 1 ? s.n : 0,
    rest: s.rest - pending,
    points: alive ? s.pts : 0,
    rankedToday: s.rk === today,
    restDays: new Set([...s.off, ...Array.from({ length: pending }, (_, i) => keyOf(dayNo(s.last) + 1 + i))]),
    next,
    from: [...MILESTONES].reverse().find((m) => m <= days) ?? 0,
  };
}

export const dayWord = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;

/* One sentence about today, the same everywhere */
export function streakNote(s) {
  if (s.done) {
    return s.next ? `Done for today. ${dayWord(s.next - s.days)} to your ${s.next}-day mark.` : 'Done for today. Amazing run!';
  }
  if (s.atRisk) return `One answer today keeps your ${s.days}-day streak.`;
  if (s.days) return 'One answer today adds a day. A rest day covers you if you miss it.';
  if (s.lost) return `Your ${s.lost}-day streak ended. One answer starts a new one.`;
  return 'One answer today starts a streak.';
}
