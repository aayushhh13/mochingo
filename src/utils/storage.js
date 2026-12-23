/* ---------- storage (falls back to memory if the browser blocks it) ---------- */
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
      // ignore storage errors (e.g., private browsing quota)
    }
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

// 12 cities, and 55 steps in each (54 lessons and the city review)
const validRoad = (r) =>
  Boolean(r) && Number.isInteger(r.at) && Number.isInteger(r.n) && r.at >= 0 && r.at < 12 && r.n >= 0 && r.n <= 55;

export function migrateProgress(raw, now = Date.now()) {
  if (!raw || typeof raw !== 'object' || !raw.it) {
    return { v: 2, updatedAt: now, it: {}, fc: {}, day: {}, sub: {}, ses: [] };
  }
  if (raw.v === 2) {
    return {
      v: 2,
      updatedAt: raw.updatedAt || now,
      it: raw.it || {},
      fc: raw.fc || {},
      day: raw.day || {},
      sub: raw.sub || {},
      ses: Array.isArray(raw.ses) ? raw.ses : [],
      ...(Array.isArray(raw.rk) ? { rk: raw.rk } : {}),
      ...(validRoad(raw.rd) ? { rd: raw.rd } : {}),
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
  if (raw && raw.v === 1) {
    store.set(KEY, migrated);
  }
  return migrated;
}

let d = loadProgress();
let timer = 0;

const dk = (t) => {
  const x = new Date(t || Date.now());
  return (
    x.getFullYear() +
    '-' +
    String(x.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(x.getDate()).padStart(2, '0')
  );
};

const flush = () => {
  clearTimeout(timer);
  timer = 0;
  store.set(KEY, d);
};

const later = () => {
  if (!timer) timer = setTimeout(flush, 400);
};

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush();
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
    }
    d.ses.unshift({ m: kind, t: now, ok: entry.correct, no: entry.total - entry.correct, ms: entry.ms || 0 });
    if (d.ses.length > 40) d.ses.length = 40;
    d.updatedAt = now;
    flush();
  },

  /* the roadmap: the city Mochi is in, and what is finished there (see features/roadmap/data/cities.js) */
  road() {
    return d.rd || { at: 0, n: 0 };
  },

  setRoad(road, now = Date.now()) {
    d.rd = { at: road.at, n: road.n };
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

  streak() {
    const now = new Date();
    let n = 0;
    let i = 0;
    const has = (o) => {
      const x = d.day[dk(new Date(now.getFullYear(), now.getMonth(), now.getDate() - o).getTime())];
      return !!x && Object.keys(x).length > 0;
    };
    if (!has(0)) i = 1;
    while (has(i)) {
      n++;
      i++;
    }
    return n;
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

  /* clears ranked progress; the roadmap trip is kept */
  reset() {
    d = { v: 2, updatedAt: Date.now(), it: {}, fc: {}, day: {}, sub: {}, ses: [], ...(d.rd ? { rd: d.rd } : {}) };
    flush();
  },
};

export function downloadProgressJson() {
  const blob = new Blob([progressTracker.exportJson()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'mochingo-progress.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
