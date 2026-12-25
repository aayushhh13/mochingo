import { describe, expect, it } from 'vitest';
import { canonical, fingerprint, mergeAll, mergeKnown } from '../utils/syncMerge.js';
import { syncOnce } from '../utils/sync.js';
import { newStreak, practise, streakFromDays } from '../utils/streak.js';
import { local as realLocal } from '../utils/syncLocal.js';
import { progressTracker } from '../utils/storage.js';
import { getLevel } from '../utils/level.js';

const copy = (v) => JSON.parse(JSON.stringify(v));
const blank = () => ({
  answers: {}, cards: {}, days: {}, forms: {}, sessions: [], ranked: [], streak: { st: newStreak(), rs: 0 },
  roadmap: {}, known_vocab: [], known_kanji: [], kana: {}, mock_tests: [], best_scores: {},
});
const T = new Date(2026, 5, 10, 12).getTime();
const DAY = 86_400_000;
const D = (n) => `2026-06-${String(10 + n).padStart(2, '0')}`;

/* an account on the server; keys come back in another order, as jsonb does */
function server() {
  const users = {};
  const user = (uid) => (users[uid] ||= { rows: {}, profile: { level: 2, goal: 20, touched: false } });
  let clock = 0;
  const flip = (v) =>
    Array.isArray(v) ? v.map(flip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, flip(x)])) : v;
  return {
    user,
    writes: 0,
    reads: 0,
    down: false,
    as(uid) {
      const u = user(uid);
      return {
        stamps: async () => {
          if (this.down) throw new Error('offline');
          return Object.fromEntries(Object.entries(u.rows).map(([k, r]) => [k, r.stamp]));
        },
        profile: async () => ({ ...u.profile }),
        read: async (kinds) => {
          this.reads += kinds.length;
          return kinds.map((kind) => ({ kind, data: flip(copy(u.rows[kind].data)), stamp: u.rows[kind].stamp }));
        },
        write: async (rows) => {
          this.writes += rows.length;
          for (const r of rows) u.rows[r.kind] = { data: copy(r.data), stamp: `s${++clock}` };
          return Object.fromEntries(rows.map((r) => [r.kind, u.rows[r.kind].stamp]));
        },
        saveProfile: async (p) => void Object.assign(u.profile, p, { touched: true }),
      };
    },
  };
}

function device() {
  const d = { data: blank(), level: 2, goal: 20, note: null };
  d.local = {
    meta: () => ({ stamps: {}, prints: {}, ...copy(d.note || {}) }),
    setMeta: (m) => (d.note = copy(m)),
    read: () => ({ data: d.data, level: d.level, goal: d.goal }),
    write: (data, s) => Object.assign(d, copy({ data }), s),
    wipe: () => Object.assign(d, { data: blank(), level: 2, goal: 20, note: null }),
  };
  d.sync = (srv, uid = 'a', canApply) => syncOnce({ db: srv.as(uid), local: d.local, uid, canApply });
  d.answer = (id, t, day) => {
    const r = d.data.answers[id] || { a: 0, c: 0, t: 0 };
    d.data.answers[id] = { ...r, a: r.a + 1, c: r.c + 1, t };
    const [a, c] = d.data.days[day]?.v || [0, 0];
    d.data.days[day] = { ...d.data.days[day], v: [a + 1, c + 1] };
    d.data.streak.st = practise(d.data.streak.st, day);
  };
  return d;
}

describe('account saving', () => {
  it('moves progress to a second device, then goes quiet', async () => {
    const s = server();
    const [a, b] = [device(), device()];
    a.answer('v:1', T, D(0));
    a.data.known_vocab = ['5-1'];
    a.level = 4;
    await a.sync(s);
    await b.sync(s);
    expect(canonical(b.data)).toBe(canonical(a.data));
    expect(b.level).toBe(4);
    s.writes = s.reads = 0;
    for (let i = 0; i < 3; i++) for (const d of [a, b]) expect((await d.sync(s)).applied).toBe(false);
    expect([s.writes, s.reads]).toEqual([0, 0]);
  });

  it('sends only the kinds that changed', async () => {
    const s = server();
    const a = device();
    a.answer('v:1', T, D(0));
    await a.sync(s);
    s.writes = 0;
    a.data.known_kanji = ['k-1'];
    await a.sync(s);
    expect(s.writes).toBe(1);
  });

  it('joins practice done offline on two devices, and both settle on the same result', async () => {
    const s = server();
    const [a, b] = [device(), device()];
    a.answer('v:1', T, D(0));
    await a.sync(s);
    await b.sync(s);
    a.answer('v:1', T + DAY, D(1));
    b.answer('v:2', T + 2 * DAY, D(2));
    await a.sync(s);
    await b.sync(s);
    await a.sync(s);
    expect(canonical(a.data)).toBe(canonical(b.data));
    expect(Object.keys(a.data.answers).sort()).toEqual(['v:1', 'v:2']);
    expect(a.data.streak.st.n).toBe(3);
    s.writes = 0;
    await b.sync(s);
    await a.sync(s);
    expect(s.writes).toBe(0);
  });

  it('keeps a removed "known" mark removed', async () => {
    expect(mergeKnown(['1', '3'], ['1', '2'], ['1', '2'])).toEqual(['1', '3']);
    const s = server();
    const [a, b] = [device(), device()];
    a.data.known_vocab = ['1', '2'];
    await a.sync(s);
    await b.sync(s);
    b.data.known_vocab = ['1'];
    await b.sync(s);
    await a.sync(s);
    expect(a.data.known_vocab).toEqual(['1']);
  });

  it('clearing ranked progress clears it on every device', async () => {
    const s = server();
    const [a, b] = [device(), device()];
    a.answer('v:1', T, D(0));
    await a.sync(s);
    await b.sync(s);
    b.answer('v:3', T + DAY, D(1)); // unsaved, and older than the clearing
    Object.assign(a.data, { answers: {}, days: {}, streak: { st: newStreak(), rs: T + 2 * DAY } });
    await a.sync(s);
    await b.sync(s);
    await a.sync(s);
    for (const d of [a, b]) {
      expect(d.data.answers).toEqual({});
      expect(d.data.days).toEqual({});
      expect(d.data.streak.st).toMatchObject({ n: 0, best: 0 });
    }
    b.answer('v:4', T + 3 * DAY, D(3));
    await b.sync(s);
    await a.sync(s);
    expect(Object.keys(a.data.answers)).toEqual(['v:4']);
  });

  it('never mixes two learners who share a device', async () => {
    const s = server();
    const d = device();
    d.answer('v:1', T, D(0));
    await d.sync(s, 'a');
    await d.sync(s, 'b');
    expect(d.data.answers).toEqual({});
    expect(s.user('b').rows).toEqual({});
    await d.sync(s, 'a');
    expect(Object.keys(d.data.answers)).toEqual(['v:1']);
  });

  it('does not touch or overwrite anything while a round is open', async () => {
    const s = server();
    const [a, b] = [device(), device()];
    a.answer('v:1', T, D(0));
    await a.sync(s);
    b.answer('v:2', T, D(0));
    expect(await b.sync(s, 'a', () => false)).toEqual({ waiting: true, applied: false });
    expect(Object.keys(s.user('a').rows.answers.data)).toEqual(['v:1']);
    await b.sync(s);
    a.answer('v:3', T + 1, D(0)); // a is in a round while b's save is newer
    const r = await a.sync(s, 'a', () => false);
    expect(r).toEqual({ waiting: true, applied: false });
    expect(Object.keys(s.user('a').rows.answers.data).sort()).toEqual(['v:1', 'v:2']);
    await a.sync(s);
    expect(Object.keys(s.user('a').rows.answers.data).sort()).toEqual(['v:1', 'v:2', 'v:3']);
  });

  it('keeps an answer given while the save is on its way', async () => {
    const s = server();
    const a = device();
    a.answer('v:1', T, D(0));
    const db = s.as('a');
    const slow = { ...db, write: async (rows) => (a.answer('v:2', T + 1, D(0)), db.write(rows)) };
    await syncOnce({ db: slow, local: a.local, uid: 'a' });
    await a.sync(s);
    expect(Object.keys(s.user('a').rows.answers.data).sort()).toEqual(['v:1', 'v:2']);
  });

  it('loses nothing when a save fails', async () => {
    const s = server();
    const a = device();
    a.answer('v:1', T, D(0));
    s.down = true;
    await expect(a.sync(s)).rejects.toThrow();
    const db = s.as('a');
    s.down = false;
    await expect(syncOnce({ db: { ...db, write: async () => { throw new Error('x'); } }, local: a.local, uid: 'a' })).rejects.toThrow();
    await a.sync(s);
    expect(Object.keys(s.user('a').rows.answers.data)).toEqual(['v:1']);
  });
});

describe('merge rules', () => {
  it('gives the same answer from both sides, and changes nothing the second time', () => {
    const x = { ...blank(), kana: { v: 1, it: { a: { t: 1, b: 2 } }, conf: { q: 2 }, unlocked: 3, xp: 5 }, roadmap: { at: 1, n: 2 }, best_scores: { bash: { correct: 9, streak: 1 } }, sessions: [{ t: 5, m: 'v' }], days: { [D(0)]: { v: [3, 2] } } };
    const y = { ...blank(), kana: { v: 1, it: { a: { t: 1, b: 4 } }, conf: { q: 1 }, unlocked: 1, xp: 9 }, roadmap: { at: 0, n: 40 }, best_scores: { bash: { correct: 2, streak: 6 } }, sessions: [{ t: 5, m: 'k' }], days: { [D(0)]: { v: [3, 1], k: [1, 1] } } };
    for (const z of [x, y]) z.streak = { st: streakFromDays(z.days), rs: 0 };
    const m = mergeAll(x, y);
    expect(canonical(mergeAll(y, x))).toBe(canonical(m));
    expect(canonical(mergeAll(m, y))).toBe(canonical(m));
    expect(m.best_scores.bash).toEqual({ correct: 9, streak: 6 });
    expect(m.roadmap).toEqual({ v: 3, at: 1, n: 0, q: [], m: {} });
    expect(m.sessions).toHaveLength(2);
    expect(m.days[D(0)]).toEqual({ v: [3, 2], k: [1, 1] });
  });

  it('keeps a streak longer than the saved history', () => {
    const x = { ...blank(), streak: { st: { ...newStreak(), n: 700, best: 800, last: D(0) }, rs: 0 } };
    expect(mergeAll(x, blank()).streak.st).toMatchObject({ n: 700, best: 800 });
  });

  it('fingerprints do not depend on key order', () => {
    expect(fingerprint({ a: 1, b: [{ c: 2, d: 3 }] })).toBe(fingerprint({ b: [{ d: 3, c: 2 }], a: 1 }));
    expect(fingerprint({ a: 1 })).not.toBe(fingerprint({ a: 2 }));
  });
});

describe('this device', () => {
  it('reads, clears and restores the real saved progress', () => {
    progressTracker.reset();
    progressTracker.rec('v', '5-1', 5, true, 'r');
    progressTracker.setRoad({ at: 2, n: 3 });
    const before = copy(realLocal.read());
    realLocal.wipe();
    expect(progressTracker.total().a).toBe(0);
    expect(progressTracker.road()).toEqual({ at: 0, n: 0 });
    realLocal.write(before.data, { level: 4, goal: 30 });
    expect(canonical(realLocal.read().data)).toBe(canonical(before.data));
    expect(getLevel()).toBe(4);
    expect(progressTracker.streak().days).toBe(1);
  });
});
