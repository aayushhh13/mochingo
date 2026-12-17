/* Kana practice engine: dataset indexing, spaced repetition, lesson unlocks,
   question building and answer checking. No React in here. */
import raw from '../data/kanaDataset.json';
import { store } from './storage.js';
import { canSpeak, shuffle, speak, toKana } from './japanese.js';

/* ---------- dataset ---------- */
export const LESSONS = raw.lessons;
export const CHARS = raw.characters;
export const SPECIAL_RULES = raw.special_rules;
export const BY_ID = new Map(CHARS.map((c) => [c.id, c]));
export const SCRIPT_KEY = { h: 'hiragana', k: 'katakana' };
export const SPECIAL_LESSON = 9;

export const glyph = (c, s) => (c && SCRIPT_KEY[s] ? c[SCRIPT_KEY[s]] || null : null);
export const scriptsFor = (sel) => (sel === 'b' ? ['h', 'k'] : [sel]);
export const lessonInfo = (n) => LESSONS.find((l) => l.lesson === n);
export const lessonChars = (n) => CHARS.filter((c) => c.lesson === n);

/* rule cards shown on the lesson screen */
export const LESSON_RULES = {
  5: ['dakuten_handakuten', 'di_du'],
  7: ['yoon_rule'],
  9: ['sokuon', 'long_vowel_hiragana', 'long_vowel_katakana', 'n_sound', 'particles'],
  10: ['extended_katakana'],
};
export const ruleById = (id) => SPECIAL_RULES.find((r) => r.id === id);

/* lesson 9 practice words come from the special rules */
export const SPECIAL = [];
for (const id of LESSON_RULES[SPECIAL_LESSON]) {
  const r = ruleById(id);
  (r.examples || []).forEach((ex, i) => {
    if (!ex.romaji) return;
    SPECIAL.push({
      id: `${id}.${i}`,
      rule: id,
      kana: ex.kana,
      romaji: ex.romaji,
      meaning: ex.meaning || '',
      sentence: /\s/.test(ex.kana),
    });
  });
}
const SPECIAL_BY_ID = new Map(SPECIAL.map((w) => [w.id, w]));

export const lessonAvailable = (n, sel) => !(n === 10 && sel === 'h');

/* all (character, script) pairs for the given lessons */
export function poolFor(lessons, sel) {
  const out = [];
  for (const l of lessons) {
    for (const c of lessonChars(l)) {
      for (const s of scriptsFor(sel)) if (glyph(c, s)) out.push({ c, s });
    }
  }
  return out;
}

export function lessonPreview(n, sel, count = 6) {
  if (n === SPECIAL_LESSON) return ['っ', 'ッ', 'ー', 'ん', 'は'].slice(0, count);
  const s = sel === 'k' ? 'k' : 'h';
  const list = lessonChars(n)
    .map((c) => glyph(c, s) || glyph(c, 'k'))
    .filter(Boolean);
  return list.slice(0, count);
}

/* ---------- spaced repetition store ---------- */
const KEY = 'mk:kana';
const DAY = 86400000;
const INTERVALS = [0, 1, 3, 7, 14, 30]; /* days per Leitner box */

const fresh = () => ({
  v: 1,
  it: {},
  conf: {},
  unlocked: 1,
  xp: 0,
  cfg: { s: 'h', len: 15, mode: 'mix' },
});

function load() {
  const d = store.get(KEY, null);
  if (!d || d.v !== 1 || !d.it) return fresh();
  return { ...fresh(), ...d, cfg: { ...fresh().cfg, ...(d.cfg || {}) } };
}

let S = load();
const save = () => store.set(KEY, S);
const ik = (id, s, d) => `${id}|${s}|${d}`;
const boxOf = (id, s, d) => {
  const r = S.it[ik(id, s, d)];
  return r ? r.b : -1;
};

export const kana = {
  cfg: () => S.cfg,
  setCfg(patch) {
    S.cfg = { ...S.cfg, ...patch };
    save();
  },
  unlocked: () => S.unlocked,
  unlockTo(n) {
    if (n > S.unlocked) {
      S.unlocked = Math.min(LESSONS.length, n);
      save();
    }
  },
  xp: () => S.xp,
  addXp(n) {
    S.xp += n;
    save();
  },
  item: (id, s, d) => S.it[ik(id, s, d)] || null,
  /* one answer. d: r = kana to sound, p = sound to kana, w = whole words */
  rec(id, s, d, ok) {
    const r = S.it[ik(id, s, d)] || (S.it[ik(id, s, d)] = { b: 0, c: 0, w: 0, st: 0, t: 0, d: 0 });
    const now = Date.now();
    if (ok) {
      r.c++;
      r.st++;
      r.b = Math.min(5, r.b + 1);
    } else {
      r.w++;
      r.st = 0;
      r.b = Math.max(0, r.b - 2);
    }
    r.t = now;
    r.d = now + INTERVALS[r.b] * DAY;
    save();
  },
  logConfusion(shownId, chosenId, s) {
    if (!shownId || !chosenId || shownId === chosenId) return;
    const k = `${shownId}>${chosenId}|${s}`;
    S.conf[k] = (S.conf[k] || 0) + 1;
    save();
  },
  /* most frequent mix-ups, optionally only for one shown kana */
  topConfusions(n, shownId) {
    const out = [];
    for (const k in S.conf) {
      const [pair, s] = k.split('|');
      const [shown, chosen] = pair.split('>');
      if (shownId && shown !== shownId) continue;
      out.push({ shown, chosen, s, n: S.conf[k] });
    }
    out.sort((a, b) => b.n - a.n);
    return out.slice(0, n);
  },
  reset() {
    S = fresh();
    save();
  },
};

/* ---------- mastery and unlocks ---------- */
const mastered = (id, s) => boxOf(id, s, 'r') >= 3 && boxOf(id, s, 'p') >= 3;

/* partial credit: each direction counts up to 3 boxes, so progress moves from the first answer */
const credit = (id, s, d) => Math.min(3, Math.max(0, boxOf(id, s, d))) / 3;

/* m = fully mastered, seen = tried at all, pct = overall progress used for unlocking */
export function lessonProgress(n, sel) {
  if (n === SPECIAL_LESSON) {
    const m = SPECIAL.filter((w) => boxOf(w.id, 'w', 'w') >= 3).length;
    const seen = SPECIAL.filter((w) => boxOf(w.id, 'w', 'w') >= 0).length;
    const sum = SPECIAL.reduce((a, w) => a + credit(w.id, 'w', 'w'), 0);
    return { m, seen, total: SPECIAL.length, pct: SPECIAL.length ? sum / SPECIAL.length : 0 };
  }
  const pool = poolFor([n], sel);
  const m = pool.filter((p) => mastered(p.c.id, p.s)).length;
  const seen = pool.filter((p) => boxOf(p.c.id, p.s, 'r') >= 0 || boxOf(p.c.id, p.s, 'p') >= 0).length;
  const sum = pool.reduce((a, p) => a + (credit(p.c.id, p.s, 'r') + credit(p.c.id, p.s, 'p')) / 2, 0);
  return { m, seen, total: pool.length, pct: pool.length ? sum / pool.length : 0 };
}

/* a lesson opens once the one before it is 80% mastered (or the learner skips) */
export function refreshUnlocks(sel) {
  const before = S.unlocked;
  while (S.unlocked < LESSONS.length) {
    const p = lessonProgress(S.unlocked, sel);
    if (p.total && p.pct >= 0.8) S.unlocked++;
    else break;
  }
  if (S.unlocked !== before) save();
  return S.unlocked;
}

/* chart tile tier for one kana */
export function entryTier(c, sel) {
  let seen = false;
  let min = 9;
  for (const s of scriptsFor(sel)) {
    if (!glyph(c, s)) continue;
    const r = boxOf(c.id, s, 'r');
    const p = boxOf(c.id, s, 'p');
    if (r >= 0 || p >= 0) seen = true;
    min = Math.min(min, Math.max(r, 0), Math.max(p, 0));
  }
  if (!seen) return 'new';
  return min >= 3 ? 'mast' : min >= 1 ? 'fam' : 'learn';
}

export function dueSpecs(sel, now = Date.now()) {
  const out = [];
  for (let l = 1; l <= Math.min(S.unlocked, LESSONS.length); l++) {
    if (l === SPECIAL_LESSON || !lessonAvailable(l, sel)) continue;
    for (const { c, s } of poolFor([l], sel)) {
      for (const d of ['r', 'p']) {
        const it = S.it[ik(c.id, s, d)];
        if (it && it.d <= now) out.push({ id: c.id, s, d, due: it.d, b: it.b });
      }
    }
  }
  return out;
}

/* ---------- picking questions ---------- */
export const MODES = [
  { v: 'mix', label: 'Mixed', note: 'A bit of everything, shaped by what you find hard' },
  { v: 'recognition', label: 'Kana to sound', note: 'See a kana, pick its sound' },
  { v: 'reverse', label: 'Sound to kana', note: 'See the romaji, pick the kana' },
  { v: 'listening', label: 'Listening', note: 'Hear it, pick the kana' },
  { v: 'typing', label: 'Typing', note: 'See a kana, type its romaji' },
  { v: 'match', label: 'Matching', note: 'Pair kana with their sounds' },
  { v: 'switch', label: 'Script switch', note: 'Hiragana to katakana and back' },
  { v: 'words', label: 'Words', note: 'Read example words' },
];
const DIR_OF = { recognition: 'r', typing: 'r', switch: 'r', reverse: 'p', listening: 'p' };

const rand = (a) => a[Math.floor(Math.random() * a.length)];

function weight(id, s, d, now) {
  const it = S.it[ik(id, s, d)];
  if (!it) return 6;
  const due = it.d <= now;
  return (6 - it.b) * (due ? 2 : 0.6) + (it.w && !it.st ? 2 : 0);
}

function pickWeighted(items, n, wfn) {
  const out = [];
  let bag = [];
  while (out.length < n && items.length) {
    if (!bag.length) bag = items.map((it) => ({ it, w: wfn(it) }));
    const total = bag.reduce((a, b) => a + b.w, 0);
    let r = Math.random() * total;
    let i = 0;
    for (; i < bag.length - 1; i++) {
      r -= bag[i].w;
      if (r <= 0) break;
    }
    out.push(bag[i].it);
    bag.splice(i, 1);
  }
  return out;
}

/* nudge neighbours apart so the same kana does not appear twice in a row */
function separate(list, key) {
  for (let i = 1; i < list.length; i++) {
    if (key(list[i]) !== key(list[i - 1])) continue;
    const next = list[i + 1] ? key(list[i + 1]) : null;
    for (let j = i + 1; j < list.length; j++) {
      if (key(list[j]) !== key(list[i]) && key(list[j]) !== next) {
        [list[i], list[j]] = [list[j], list[i]];
        break;
      }
    }
  }
  return list;
}

const accepts = (c) => new Set([c.romaji, ...(c.alt_romaji || [])]);
const clash = (a, b) => {
  const x = accepts(a);
  for (const r of accepts(b)) if (x.has(r)) return true;
  return false;
};

const wordsFor = (maxLesson, s) =>
  CHARS.filter((c) => {
    const w = c.example_words && c.example_words[SCRIPT_KEY[s]];
    return c.lesson <= maxLesson && w && !w.reading.startsWith('(');
  });

export const hasWords = (maxLesson, sel) => scriptsFor(sel).some((s) => wordsFor(maxLesson, s).length >= 4);

function specFor(c, s, d, mode, sel) {
  let m = mode;
  if (mode === 'mix') {
    if (d === 'r') {
      const opts = ['recognition', 'recognition', 'typing'];
      if (sel === 'b' && c.hiragana && c.katakana) opts.push('switch');
      m = rand(opts);
    } else {
      m = canSpeak && Math.random() < 0.4 ? 'listening' : 'reverse';
    }
  }
  return { m, id: c.id, s, d: DIR_OF[m] || d };
}

function matchSpec(main, fill, size = 6) {
  const items = [];
  for (const p of [...shuffle(main.slice()), ...shuffle(fill.slice())]) {
    if (items.length >= size) break;
    if (items.some((x) => x.id === p.c.id || clash(BY_ID.get(x.id), p.c))) continue;
    if (items.some((x) => glyph(BY_ID.get(x.id), x.s) === glyph(p.c, p.s))) continue;
    items.push({ id: p.c.id, s: p.s });
  }
  return items.length >= 4 ? { m: 'match', d: 'r', items } : null;
}

/* the session queue for one lesson (plus a share of earlier ones) */
export function buildQueue({ focus, sel, len, mode }) {
  const now = Date.now();
  if (focus === SPECIAL_LESSON) {
    const list = pickWeighted(SPECIAL, len, (w) => weight(w.id, 'w', 'w', now));
    return separate(
      list.map((w) => ({
        m: w.sentence || Math.random() < 0.5 ? 'sp-type' : 'sp-mc',
        id: w.id,
        s: 'w',
        d: 'w',
      })),
      (q) => q.id
    );
  }

  const earlierLessons = [];
  for (let l = 1; l < focus; l++) if (l !== SPECIAL_LESSON && lessonAvailable(l, sel)) earlierLessons.push(l);
  let main = poolFor([focus], sel);
  let earlier = poolFor(earlierLessons, sel);
  if (mode === 'switch') {
    main = main.filter((p) => p.c.hiragana && p.c.katakana);
    earlier = earlier.filter((p) => p.c.hiragana && p.c.katakana);
  }
  if (mode === 'words') {
    const has = (p) => {
      const w = p.c.example_words && p.c.example_words[SCRIPT_KEY[p.s]];
      return w && !w.reading.startsWith('(');
    };
    main = main.filter(has);
    earlier = earlier.filter(has);
    if (!main.length) {
      main = earlier;
      earlier = [];
    }
  }
  if (mode === 'match') {
    const n = Math.max(1, Math.round(len / 6));
    const out = [];
    for (let i = 0; i < n; i++) {
      const ms = matchSpec(main, earlier);
      if (ms) out.push(ms);
    }
    if (out.length) return out;
    mode = 'recognition';
  }

  const dirs = mode === 'mix' ? ['r', 'p'] : mode === 'words' ? ['w'] : [DIR_OF[mode]];
  const tri = (pool) => pool.flatMap((p) => dirs.map((d) => ({ c: p.c, s: p.s, d })));
  const wf = (t) => weight(t.c.id, t.s, t.d, now);
  if (mode !== 'mix' && !tri(main).length && !tri(earlier).length) {
    return buildQueue({ focus, sel, len, mode: 'mix' });
  }
  const seenEarlier = tri(earlier).filter((t) => S.it[ik(t.c.id, t.s, t.d)]);
  const nRev = mode === 'mix' && seenEarlier.length ? Math.round(len * 0.3) : 0;
  const picks = [
    ...pickWeighted(tri(main), len - nRev, wf),
    ...pickWeighted(seenEarlier, nRev, wf),
  ];
  shuffle(picks);
  separate(picks, (t) => t.c.id);

  const maxLesson = focus;
  const queue = picks.map((t) => {
    if (mode === 'words') return { m: 'word', id: t.c.id, s: t.s, d: 'w' };
    const sp = specFor(t.c, t.s, t.d, mode, sel);
    const wl = wordsFor(maxLesson, t.s);
    const ex = t.c.example_words && t.c.example_words[SCRIPT_KEY[t.s]];
    const hasWord = ex && !ex.reading.startsWith('(');
    if (mode === 'mix' && sp.m === 'recognition' && hasWord && wl.length >= 4 && Math.random() < 0.12) {
      return { m: 'word', id: t.c.id, s: t.s, d: 'w' };
    }
    return sp;
  });

  if (mode === 'mix' && len >= 10) {
    const ms = matchSpec(main, earlier);
    if (ms) queue.splice(Math.floor(queue.length / 2), 1, ms);
  }
  return queue;
}

/* quick review of everything due (weakest first), topped up from weak kana */
export function buildReviewQueue({ sel, len }) {
  const due = dueSpecs(sel).sort((a, b) => a.b - b.b || a.due - b.due);
  const picks = due.slice(0, len);
  const queue = picks.map((t) => specFor(BY_ID.get(t.id), t.s, t.d, 'mix', sel));
  return shuffle(queue);
}

/* ---------- building one question ---------- */
function trapFor(c) {
  if (!c.type || !c.type.startsWith('yoon')) return null;
  const small = { ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ' };
  const rom = c.romaji.replace(/^(sh|ch|j)([auo])$/, '$1iy$2').replace(/^([a-z]+?)y([auo])$/, '$1iy$2');
  const fix = (g) => (g ? g.replace(/[ゃゅょャュョ]/g, (x) => small[x]) : null);
  return { hiragana: fix(c.hiragana), katakana: fix(c.katakana), romaji: rom };
}

function distractors(c, s, maxLesson, need) {
  const cand = CHARS.filter(
    (e) => e.lesson <= maxLesson && e.id !== c.id && glyph(e, s) && (!need || glyph(e, need)) && !clash(c, e)
  );
  const conf = new Set((c.confusable_with && c.confusable_with[SCRIPT_KEY[s]]) || []);
  const buckets = [[], [], [], []];
  for (const e of cand) {
    buckets[conf.has(e.id) ? 0 : e.group === c.group ? 1 : e.lesson === c.lesson ? 2 : 3].push(e);
  }
  const out = [];
  const seen = new Set([c.romaji]);
  for (const b of buckets) {
    for (const e of shuffle(b)) {
      if (out.length >= 3) break;
      if (seen.has(e.romaji)) continue;
      seen.add(e.romaji);
      out.push(e);
    }
  }
  return out;
}

function buildMc(c, s, maxLesson, labelOf, need) {
  const ds = distractors(c, s, maxLesson, need);
  const opts = [c, ...ds].map((e) => ({ id: e.id, label: labelOf(e), ok: e.id === c.id }));
  const trap = trapFor(c);
  if (trap && ds.length >= 3 && Math.random() < 0.5) {
    const label = labelOf({ ...trap, __trap: true });
    if (label && !opts.some((o) => o.label === label)) {
      opts.pop();
      opts.push({ id: null, label, ok: false, trap: true });
    }
  }
  return shuffle(opts);
}

export function makeQuestion(spec, ctx) {
  const maxLesson = ctx.maxLesson;
  const key = `${spec.m}:${spec.id || ''}:${Math.random().toString(36).slice(2, 7)}`;
  if (spec.m === 'match') return makeMatch(spec, key);
  if (spec.m === 'sp-mc' || spec.m === 'sp-type') return makeSpecial(spec, key);
  if (spec.m === 'word') return makeWord(spec, key, maxLesson);

  const c = BY_ID.get(spec.id);
  const s = spec.s;
  const g = glyph(c, s);
  const base = { key, spec, c, s, mode: spec.m, d: spec.d };
  const romOf = (e) => e.romaji;
  const glyphOf = (sc) => (e) => (e.__trap ? e[SCRIPT_KEY[sc]] : glyph(e, sc));

  switch (spec.m) {
    case 'typing':
      return {
        ...base,
        kind: 'type',
        ask: 'Type the sound',
        prompt: { type: 'glyph', text: g },
        accepted: [...accepts(c), ...(c.id === 'n' ? ['nn'] : [])],
        answer: c.romaji,
      };
    case 'reverse':
      return {
        ...base,
        kind: 'mc',
        ask: 'Which kana is this?',
        prompt: { type: 'romaji', text: c.romaji },
        options: buildMc(c, s, maxLesson, glyphOf(s)),
        answer: g,
        optionsJp: true,
      };
    case 'listening':
      return {
        ...base,
        kind: 'mc',
        ask: 'Listen, then pick the kana',
        prompt: { type: 'audio', text: g },
        options: buildMc(c, s, maxLesson, glyphOf(s)),
        answer: g,
        optionsJp: true,
      };
    case 'switch': {
      const o = s === 'h' ? 'k' : 'h';
      return {
        ...base,
        kind: 'mc',
        ask: `Find the ${SCRIPT_KEY[o]} twin`,
        prompt: { type: 'glyph', text: g },
        options: buildMc(c, s, maxLesson, glyphOf(o), o),
        answer: glyph(c, o),
        optionsJp: true,
      };
    }
    default:
      return {
        ...base,
        mode: 'recognition',
        kind: 'mc',
        ask: 'What sound is this?',
        prompt: { type: 'glyph', text: g },
        options: buildMc(c, s, maxLesson, (e) => romOf(e)),
        answer: c.romaji,
      };
  }
}

function makeWord(spec, key, maxLesson) {
  const c = BY_ID.get(spec.id);
  const sk = SCRIPT_KEY[spec.s];
  const w = c.example_words[sk];
  const others = shuffle(wordsFor(maxLesson, spec.s).filter((e) => e.id !== c.id)).filter(
    (e) => e.example_words[sk].reading !== w.reading
  );
  const seen = new Set([w.reading]);
  const ds = [];
  for (const e of others) {
    const r = e.example_words[sk].reading;
    if (seen.has(r)) continue;
    seen.add(r);
    ds.push(r);
    if (ds.length >= 3) break;
  }
  const opts = shuffle([{ id: c.id, label: w.reading, ok: true }, ...ds.map((r) => ({ id: null, label: r, ok: false }))]);
  return {
    key,
    spec,
    c,
    s: spec.s,
    mode: 'word',
    d: 'w',
    kind: 'mc',
    ask: 'How do you read this word?',
    prompt: { type: 'word', text: w.word },
    options: opts,
    answer: w.reading,
    word: { kana: w.word, romaji: w.reading, meaning: w.meaning },
  };
}

function makeSpecial(spec, key) {
  const w = SPECIAL_BY_ID.get(spec.id);
  const base = {
    key,
    spec,
    c: null,
    s: 'w',
    mode: 'special',
    d: 'w',
    ask: w.sentence ? 'Read this sentence (particles sound different)' : 'How do you read this?',
    prompt: { type: 'word', text: w.kana },
    answer: w.romaji,
    word: { kana: w.kana, romaji: w.romaji, meaning: w.meaning, rule: w.rule },
  };
  if (spec.m === 'sp-type') return { ...base, kind: 'type', accepted: [w.romaji], isWord: true };
  const pool = shuffle(SPECIAL.filter((x) => x.id !== w.id && !x.sentence && x.romaji !== w.romaji));
  const same = pool.filter((x) => x.rule === w.rule);
  const ds = [...same, ...pool.filter((x) => x.rule !== w.rule)].slice(0, 3);
  return {
    ...base,
    kind: 'mc',
    options: shuffle([{ id: w.id, label: w.romaji, ok: true }, ...ds.map((x) => ({ id: null, label: x.romaji, ok: false }))]),
  };
}

function makeMatch(spec, key) {
  const pairs = spec.items.map(({ id, s }) => {
    const c = BY_ID.get(id);
    return { id, s, c, left: glyph(c, s), right: c.romaji };
  });
  return {
    key,
    spec,
    kind: 'match',
    mode: 'match',
    d: 'r',
    ask: 'Match each kana with its sound',
    pairs,
    lefts: shuffle(pairs.slice()),
    rights: shuffle(pairs.slice()),
  };
}

/* ---------- checking typed answers ---------- */
export const normRomaji = (s) =>
  s
    .toLowerCase()
    .replace(/[āâ]/g, 'aa')
    .replace(/[īî]/g, 'ii')
    .replace(/[ūû]/g, 'uu')
    .replace(/[ēê]/g, 'ee')
    .replace(/[ōô]/g, 'oo')
    .replace(/['’`-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/* words: long o written oo or ou both count, and si / tu / zi style spellings are fine */
const wordCanon = (s) => toKana(normRomaji(s).replace(/ou/g, 'oo').replace(/\s/g, ''), true);

export function checkTyped(q, typed) {
  const t = normRomaji(typed || '');
  if (!t) return false;
  if (q.isWord) return wordCanon(t) === wordCanon(q.answer);
  return q.accepted.some((a) => normRomaji(a).replace(/\s/g, '') === t.replace(/\s/g, ''));
}

/* ---------- scoring ---------- */
export function xpFor(streak, typed) {
  const bonus = streak > 0 && streak % 5 === 0 ? 10 : 0;
  return Math.round((10 + bonus) * (typed ? 1.5 : 1));
}

/* ---------- sound ---------- */
/* The dataset names mp3 files per kana. They are not in the project yet, so the
   device voice is used. Flip this on once audio/kana/*.mp3 sits in /public. */
const USE_AUDIO_FILES = false;
let audioEl = null;
export function playKana(c, s = 'h') {
  if (!c) return;
  if (USE_AUDIO_FILES && c.audio) {
    try {
      if (audioEl) audioEl.pause();
      audioEl = new Audio(`${import.meta.env.BASE_URL}${c.audio}`);
      audioEl.play().catch(() => speak(glyph(c, s) || glyph(c, 'k')));
      return;
    } catch {
      /* fall through to speech */
    }
  }
  speak(glyph(c, s) || glyph(c, 'k'));
}
export const playText = (t) => speak(t);
export { canSpeak as canListen };
