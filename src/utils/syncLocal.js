/* This device's side of an account save: reads, writes and clears everything that is synced. */
import { getGoal, setGoal } from './dailyGoal.js';
import { kana } from './kanaEngine.js';
import { getLevel, setLevel } from './level.js';
import { MOCK_KEY, loadAttempts } from './mockEngine.js';
import { progressTracker, store } from './storage.js';

const META = 'mc:sync';
const KANA = 'mk:kana';
const LISTS = { known_vocab: 'jv:known', known_kanji: 'jk:known' };
const BEST = { bash: 'jb:best', bumpo: 'jbp:best', vbash: 'jvb:best', quiz: 'mochingo.mochiQuiz.best' };

export const SYNCED_KEYS = new Set([
  'mc:prog',
  'mc:goal',
  'mc:level',
  MOCK_KEY,
  KANA,
  ...Object.values(LISTS),
  ...Object.values(BEST),
]);

const remove = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // storage is blocked, so there is nothing to remove
  }
};

export const local = {
  meta: () => ({ stamps: {}, prints: {}, ...store.get(META, {}) }),
  setMeta: (m) => store.set(META, m),

  read() {
    const d = progressTracker.data();
    const { v, it, conf, unlocked, xp } = store.get(KANA, null) || {};
    const best = Object.entries(BEST).map(([name, key]) => [name, store.get(key, null)]);
    return {
      level: getLevel(),
      goal: Math.min(500, getGoal().target),
      data: {
        answers: d.it,
        cards: d.fc,
        days: d.day,
        forms: d.sub,
        sessions: d.ses,
        ranked: d.rk || [],
        streak: { st: d.st, rs: d.rs || 0 },
        roadmap: d.rd || {},
        known_vocab: [...store.get(LISTS.known_vocab, [])].sort(),
        known_kanji: [...store.get(LISTS.known_kanji, [])].sort(),
        kana: it ? { v, it, conf, unlocked, xp } : {}, // its page settings stay on the device
        mock_tests: loadAttempts(),
        best_scores: Object.fromEntries(best.filter(([, x]) => x)),
      },
    };
  },

  write(data, { level, goal }) {
    progressTracker.replace({
      v: 2,
      it: data.answers,
      fc: data.cards,
      day: data.days,
      sub: data.forms,
      ses: data.sessions,
      rk: data.ranked,
      st: data.streak.st,
      rs: data.streak.rs,
      rd: data.roadmap,
    });
    for (const [kind, key] of Object.entries(LISTS)) store.set(key, data[kind]);
    if (data.kana?.it) store.set(KANA, { ...data.kana, cfg: store.get(KANA, null)?.cfg });
    kana.reload();
    if (data.mock_tests.length) store.set(MOCK_KEY, { attempts: data.mock_tests });
    for (const [name, key] of Object.entries(BEST)) if (data.best_scores?.[name]) store.set(key, data.best_scores[name]);
    if (level !== getLevel()) setLevel(level);
    if (goal !== getGoal().target) setGoal({ target: goal });
  },

  /* Takes one learner's progress off this device. The theme stays. */
  wipe() {
    progressTracker.replace(null);
    for (const key of [META, KANA, MOCK_KEY, ...Object.values(LISTS), ...Object.values(BEST)]) remove(key);
    kana.reload();
    setLevel(null);
    setGoal({ target: 20 });
  },
};
