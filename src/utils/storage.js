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

/* ---------- progress tracker (all bash modes write here) ---------- */
const KEY = 'mc:prog';

function loadProgress() {
  const d = store.get(KEY, null);
  if (!d || d.v !== 1 || !d.it) return { v: 1, it: {}, day: {}, sub: {}, ses: [] };
  return d;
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
  /* one answer. mode: v (vocab bash), k (kanji bash), p (bumpo bash) */
  rec(mode, id, lvl, ok, sub) {
    const k = mode + ':' + id;
    const r = d.it[k] || (d.it[k] = { a: 0, c: 0, b: 0, l: lvl, t: 0 });
    r.a++;
    if (ok) {
      r.c++;
      r.b = Math.min(5, r.b + 1);
    } else {
      r.b = Math.max(0, r.b - 2);
    }
    r.t = Date.now();
    const day = dk();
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

  session(mode, info) {
    if (!info || info.ok + info.no <= 0) return;
    d.ses.unshift(Object.assign({ m: mode, t: Date.now() }, info));
    if (d.ses.length > 40) d.ses.length = 40;
    flush();
  },

  get(mode, id) {
    return d.it[mode + ':' + id] || null;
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

  reset() {
    d = { v: 1, it: {}, day: {}, sub: {}, ses: [] };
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
