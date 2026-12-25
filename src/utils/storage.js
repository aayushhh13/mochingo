import { dayOf, learn } from './memory.js';
import { cleanRoad } from './road.js';
import { dayKey as dk, newStreak, practise, streakFromDays, streakView, validStreak } from './streak.js';

/* ---------- storage (falls back to memory if the browser blocks it) ---------- */
let blocked = false; // true once something could not be saved, so the app can say so
const blockedSubs = new Set();
const markBlocked = () => {
  if (blocked) return;
  blocked = true;
  blockedSubs.forEach((f) => f());
};
export const storageBlocked = {
  get: () => blocked,
  subscribe(f) {
    blockedSubs.add(f);
    return () => blockedSubs.delete(f);
  },
};
if (typeof window !== 'undefined') {
  try {
    localStorage.setItem('mc:test', '1');
    localStorage.removeItem('mc:test');
  } catch {
    blocked = true;
  }
}

/* True when this device has no saved Mochingo data at all, apart from the theme */
export const hasProgress = () => ['it', 'fc', 'day', 'rd', 'rk'].some((k) => Object.keys(d[k] || {}).length);

/* True for someone new, also after the one lesson of the tour */
export function isNewcomer({ it, fc, rk, rd } = d) {
  const none = [it, fc, rk].every((x) => !Object.keys(x || {}).length);
  return none && !rd?.at && (rd?.n || 0) <= 1;
}

export function isFirstVisit() {
  try {
    const used = Object.keys(localStorage).some(
      (k) => /^(mc:|jv|jk|jb|mk:|mochingo)/.test(k) && k !== 'mc:theme' && k !== KEY
    );
    // older versions saved an empty progress file on the first visit
    return !used && !hasProgress();
  } catch {
    return true;
  }
}

/* f(key) is called after each save, so an account can pick up the change */
const saveSubs = new Set();
export const onSaved = (f) => {
  saveSubs.add(f);
  return () => saveSubs.delete(f);
};

export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      markBlocked(); // private window, or the device is full
    }
    saveSubs.forEach((f) => f(k));
  },
};

/* ---------- SRS & progress tracker ---------- */
const KEY = 'mc:prog';
export const DAY_MS = 86_400_000;

export function computeNextSrs(prev = {}, ok, now = Date.now()) {
  const prevEase = typeof prev.ease === 'number' ? prev.ease : 2.5;
  if (ok) {
    const reps = (prev.reps || 0) + 1;
    const ease = Math.min(3.0, Math.max(1.3, +(prevEase + 0.05).toFixed(2)));
    const ivl =
      reps === 1
        ? 1
        : reps === 2
        ? 3
        : Math.min(180, Math.round((prev.ivl || 3) * ease));
    return {
      reps,
      ease,
      ivl,
      due: now + ivl * DAY_MS,
    };
  }
  return {
    reps: 0,
    ease: Math.max(1.3, +(prevEase - 0.2).toFixed(2)),
    ivl: 0,
    due: now,
  };
}

function estimateSrsFromBox(r) {
  const b = r.b || 0;
  const ivl = b >= 4 ? 7 : b === 3 ? 3 : b === 2 ? 1 : b === 1 ? 0.5 : 0;
  return {
    reps: b,
    ease: 2.5,
    ivl,
    due: r.t ? r.t + Math.round(ivl * DAY_MS) : 0,
  };
}

export function migrateProgress(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object' || !raw.it) {
    return { v: 2, updatedAt: now, it: {}, fc: {}, day: {}, sub: {}, ses: [] };
  }
  if (raw.v === 2) {
    const rd = cleanRoad(raw.rd);
    return {
      v: 2,
      updatedAt: raw.updatedAt || now,
      it: raw.it || {},
      fc: raw.fc || {},
      day: raw.day || {},
      sub: raw.sub || {},
      ses: Array.isArray(raw.ses) ? raw.ses : [],
      ...(Array.isArray(raw.rk) ? { rk: raw.rk } : {}),
      ...(rd ? { rd } : {}),
      ...(validStreak(raw.st) ? { st: raw.st } : {}),
      ...(raw.rs > 0 ? { rs: raw.rs } : {}),
    };
  }
  if (raw.v === 1) {
    const it = {};
    for (const k of Object.keys(raw.it)) {
      const r = raw.it[k];
      if (!r || typeof r !== 'object') continue;
      it[k] = r.ivl === undefined ? { ...r, ...estimateSrsFromBox(r) } : { ...r };
    }
    return {
      v: 2,
      updatedAt: now,
      it,
      fc: {},
      day: raw.day || {},
      sub: raw.sub || {},
      ses: Array.isArray(raw.ses) ? raw.ses : [],
    };
  }
  return { v: 2, updatedAt: now, it: {}, fc: {}, day: {}, sub: {}, ses: [] };
}

function loadProgress() {
  const raw = store.get(KEY, null);
  const migrated = migrateProgress(raw);
  if (!migrated.st) migrated.st = streakFromDays(migrated.day);
  if (raw && raw.v === 1) {
    store.set(KEY, migrated);
  }
  return migrated;
}

let d = loadProgress();
let timer = 0;

const streakSubs = new Set();

/* Every saved answer passes through here once, to keep the streak up to date */
function touch(now, ranked = false) {
  const day = dk(now);
  const before = d.st;
  d.st = practise(before, day, ranked);
  if (d.st === before) return;
  const change = { before, after: d.st, view: streakView(d.st, day) };
  streakSubs.forEach((f) => f(change));
}

const flush = () => {
  clearTimeout(timer);
  timer = 0;
  store.set(KEY, d);
};

const later = () => {
  if (!timer) timer = setTimeout(flush, 400);
};

if (typeof window !== 'undefined') {
  // only when an answer is still waiting to be saved
  const flushPending = () => timer && flush();
  window.addEventListener('pagehide', flushPending);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushPending();
  });
}

/* a card counts as mastered after 4 right answers in a row without a recent slip */
const tier = (r) => (r.b >= 4 ? 'm' : r.b >= 2 ? 'f' : 'l');

export const progressTracker = {
  schemaVersion() {
    return d.v;
  },

  reload() {
    d = loadProgress();
    return d;
  },

  /* one bash answer. mode: v (vocab bash), k (kanji bash), p (bumpo bash) */
  rec(mode, id, lvl, ok, sub, now = Date.now()) {
    const k = mode + ':' + id;
    const r = d.it[k] || (d.it[k] = { a: 0, c: 0, b: 0, l: lvl, t: 0, reps: 0, ease: 2.5, ivl: 0, due: 0 });
    r.a++;
    if (ok) {
      r.c++;
      r.b = Math.min(5, r.b + 1);
    } else {
      r.b = Math.max(0, r.b - 2);
    }
    Object.assign(r, computeNextSrs(r, ok, now));
    r.t = now;
    d.updatedAt = now;

    const day = dk(now);
    const x = d.day[day] || (d.day[day] = {});
    const y = x[mode] || (x[mode] = [0, 0]);
    y[0]++;
    if (ok) y[1]++;
    if (sub) {
      const s = d.sub[mode + ':' + sub] || (d.sub[mode + ':' + sub] = [0, 0]);
      s[0]++;
      if (ok) s[1]++;
    }
    touch(now);
    const keys = Object.keys(d.day);
    if (keys.length > 400) {
      keys.sort();
      for (const o of keys.slice(0, keys.length - 400)) delete d.day[o];
    }
    later();
  },

  /* one flashcard rating (v = vocab, k = kanji) stored separately for SRS review queues */
  recCard(mode, id, lvl, ok, now = Date.now()) {
    const k = mode + ':' + id;
    const r = d.fc[k] || (d.fc[k] = { a: 0, c: 0, l: lvl, t: 0, reps: 0, ease: 2.5, ivl: 0, due: 0 });
    r.a++;
    if (ok) r.c++;
    Object.assign(r, computeNextSrs(r, ok, now));
    r.t = now;
    d.updatedAt = now;
    later();
  },

  due(mode, now = Date.now(), source = 'it') {
    const map = source === 'fc' ? d.fc : d.it;
    const pre = mode + ':';
    const out = [];
    for (const k in map) {
      if (k.lastIndexOf(pre, 0) !== 0) continue;
      const r = map[k];
      if ((r.due || 0) <= now) {
        out.push({
          id: k.slice(pre.length),
          due: r.due || 0,
          ivl: r.ivl || 0,
          ease: r.ease || 2.5,
          reps: r.reps || 0,
          l: r.l,
          t: r.t,
        });
      }
    }
    out.sort((a, b) => a.due - b.due || a.t - b.t);
    return out;
  },

  dueCount(mode, now = Date.now(), source = 'it') {
    return this.due(mode, now, source).length;
  },

  session(mode, info) {
    if (!info || info.ok + info.no <= 0) return;
    const now = Date.now();
    d.ses.unshift(Object.assign({ m: mode, t: now }, info));
    if (d.ses.length > 40) d.ses.length = 40;
    d.updatedAt = now;
    flush();
  },

  /* one finished ranked attempt. kind: m (mock test) or q (Mochi Quiz).
     got / max are marks, correct / answered / total are question counts. */
  recRanked(kind, entry, now = Date.now()) {
    const list = d.rk || (d.rk = []);
    list.unshift({ ...entry, kind, t: now });
    if (list.length > 300) list.length = 300;
    if (entry.answered > 0) {
      const day = dk(now);
      const x = d.day[day] || (d.day[day] = {});
      const y = x[kind] || (x[kind] = [0, 0]);
      y[0] += entry.answered;
      y[1] += entry.correct;
      touch(now, true);
    }
    d.ses.unshift({ m: kind, t: now, ok: entry.correct, no: entry.total - entry.correct, ms: entry.ms || 0 });
    if (d.ses.length > 40) d.ses.length = 40;
    d.updatedAt = now;
    flush();
  },

  /* the roadmap: the city Mochi is in, and what is finished there (see features/roadmap/data/path.js) */
  road() {
    return { at: d.rd?.at || 0, n: d.rd?.n || 0 };
  },

  setRoad(road, now = Date.now()) {
    d.rd = { v: 3, at: road.at, n: road.n, q: d.rd?.q || [], m: d.rd?.m || {} };
    d.updatedAt = now;
    flush();
  },

  /* souvenirs from the side quests, as city * 3 + quest */
  gifts() {
    return d.rd?.q || [];
  },

  addGift(city, quest, now = Date.now()) {
    const { at, n } = progressTracker.road();
    d.rd = cleanRoad({ v: 3, at, n, q: [...progressTracker.gifts(), city * 3 + quest], m: d.rd?.m });
    d.updatedAt = now;
    flush();
  },

  /* how well each word and grammar point of the roadmap is remembered (see memory.js) */
  memory() {
    return d.rd?.m || {};
  },

  /* results: { item: true when every answer about it was right the first time } */
  recMemory(results, now = Date.now()) {
    const { at, n } = progressTracker.road();
    const m = { ...progressTracker.memory() };
    for (const [k, ok] of Object.entries(results)) m[k] = learn(m[k], ok, dayOf(now));
    d.rd = { v: 3, at, n, q: progressTracker.gifts(), m };
    d.updatedAt = now;
    flush();
  },

  /* answers from one roadmap lesson; they count towards the streak and the daily goal */
  recRoad(answered, correct, now = Date.now()) {
    if (answered <= 0) return;
    const x = d.day[dk(now)] || (d.day[dk(now)] = {});
    const y = x.r || (x.r = [0, 0]);
    y[0] += answered;
    y[1] += correct;
    touch(now);
    d.updatedAt = now;
    flush();
  },

  /* newest first */
  ranked(kind) {
    return (d.rk || []).filter((x) => x.kind === kind);
  },

  get(mode, id) {
    return d.it[mode + ':' + id] || null;
  },

  getCard(mode, id) {
    return d.fc[mode + ':' + id] || null;
  },

  stats(mode) {
    const mk = () => ({ items: 0, a: 0, c: 0, m: 0, f: 0, l: 0 });
    const out = { all: mk(), lv: { 5: mk(), 4: mk(), 3: mk(), 2: mk() } };
    const pre = mode + ':';
    for (const k in d.it) {
      if (k.lastIndexOf(pre, 0) !== 0) continue;
      const r = d.it[k];
      const t = tier(r);
      const tot = [out.all, out.lv[r.l]];
      for (const o of tot) {
        if (o) {
          o.items++;
          o.a += r.a;
          o.c += r.c;
          o[t]++;
        }
      }
    }
    return out;
  },

  weak(mode, n) {
    const pre = mode + ':';
    const out = [];
    for (const k in d.it) {
      if (k.lastIndexOf(pre, 0) !== 0) continue;
      const r = d.it[k];
      if (r.a - r.c >= 1 && r.b <= 1) {
        out.push({ id: k.slice(pre.length), a: r.a, c: r.c, l: r.l, t: r.t });
      }
    }
    out.sort((x, y) => y.a - y.c - (x.a - x.c) || x.c / x.a - y.c / y.a || y.t - x.t);
    return out.slice(0, n);
  },

  subs(mode) {
    const pre = mode + ':';
    const out = [];
    for (const k in d.sub) {
      if (k.lastIndexOf(pre, 0) === 0) {
        out.push({ k: k.slice(pre.length), a: d.sub[k][0], c: d.sub[k][1] });
      }
    }
    return out;
  },

  days(n) {
    const out = [];
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = dk(t.getTime());
      const x = d.day[key] || {};
      let a = 0;
      let c = 0;
      for (const m in x) {
        a += x[m][0];
        c += x[m][1];
      }
      out.push({ key, a, c, dow: t.getDay(), d: t.getDate() });
    }
    return out;
  },

  streak(now = Date.now()) {
    return streakView(d.st, dk(now));
  },

  /* calls f({ before, after, view }) when the streak changes */
  onStreak(f) {
    streakSubs.add(f);
    return () => streakSubs.delete(f);
  },

  total() {
    let a = 0;
    let c = 0;
    let items = 0;
    for (const k in d.it) {
      a += d.it[k].a;
      c += d.it[k].c;
      items++;
    }
    for (const r of d.rk || []) {
      a += r.answered;
      c += r.correct;
    }
    const today = (() => {
      const x = d.day[dk()] || {};
      let n = 0;
      for (const m in x) n += x[m][0];
      return n;
    })();
    return { a, c, items, today };
  },

  sessions(n) {
    return d.ses.slice(0, n);
  },

  exportJson() {
    return JSON.stringify(d);
  },

  /* everything that is saved, for the account */
  data() {
    return d;
  },

  /* puts progress from the account on this device */
  replace(raw) {
    d = migrateProgress(raw);
    if (!d.st) d.st = streakFromDays(d.day);
    flush();
  },

  /* clears ranked progress and the streak; the roadmap trip is kept.
     rs is the time of clearing, so other signed-in devices clear theirs too */
  reset() {
    d = { v: 2, updatedAt: Date.now(), rs: Date.now(), it: {}, fc: {}, day: {}, sub: {}, ses: [], st: newStreak(), ...(d.rd ? { rd: d.rd } : {}) };
    flush();
  },
};

export function downloadJson(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

export const downloadProgressJson = () => downloadJson('mochingo-progress.json', progressTracker.exportJson());
