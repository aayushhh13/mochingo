/* Mock test helpers: structure, scoring, text parsing and history.
   Pure functions only, so they can be unit tested without the DOM. */
import { store } from './storage.js';

export const MOCK_KEY = 'mc:mock';

/* Exam parts. Timings are per part and each part is locked once handed in. */
export const PARTS = [
  {
    key: 'p1',
    ja: '言語知識（文字・語彙）',
    en: 'Kanji and Vocabulary',
    minutes: 25,
    groups: ['vocab'],
  },
  {
    key: 'p2',
    ja: '言語知識（文法）・読解',
    en: 'Grammar and Reading',
    minutes: 55,
    groups: ['grammar', 'reading'],
  },
];

export const TOTAL_MINUTES = PARTS.reduce((n, p) => n + p.minutes, 0);

export const PARTS_BY_LEVEL = {
  N5: PARTS,
  N4: PARTS,
  N3: [
    {
      key: 'p1',
      ja: '言語知識（文字・語彙）',
      en: 'Kanji and Vocabulary',
      minutes: 30,
      groups: ['vocab'],
    },
    {
      key: 'p2',
      ja: '言語知識（文法）・読解',
      en: 'Grammar and Reading',
      minutes: 70,
      groups: ['grammar', 'reading'],
    },
  ],
  N2: [
    {
      key: 'p1',
      ja: '言語知識（文字・語彙・文法）・読解',
      en: 'Kanji, Vocabulary, Grammar and Reading',
      minutes: 105,
      groups: ['vocab', 'grammar', 'reading'],
    },
  ],
};

export function partsForTest(test) {
  return PARTS_BY_LEVEL[test?.level] || PARTS;
}

/* Kanji = mondai 1-2 of the vocab part, Vocabulary = mondai 3+. */
export function categoryOf(section) {
  if (section.part === 'vocab') return Number(section.mondai) <= 2 ? 'kanji' : 'vocab';
  return section.part;
}

export const CATEGORY_LABEL = {
  kanji: 'Kanji',
  vocab: 'Vocabulary',
  grammar: 'Grammar',
  reading: 'Reading',
};

/* Split a test into its timed parts, each with its mondai (question groups). */
export function buildParts(test) {
  const passages = new Map((test.passages || []).map((p) => [p.id, p]));
  return partsForTest(test).map((part) => ({
    ...part,
    mondai: test.sections
      .filter((s) => part.groups.includes(s.part))
      .map((s) => ({
        key: s.key,
        label: `問題${s.mondai}`,
        category: categoryOf(s),
        type: s.type,
        ja: s.instruction_ja,
        en: s.instruction_en,
        questions: s.questions.map((q) => ({
          ...q,
          category: categoryOf(s),
          passage: q.passage_id ? passages.get(q.passage_id) || null : null,
        })),
      })),
  }));
}

function shuffle(list, rnd) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* Reorder questions inside each mondai for a new attempt. The sections keep
   their order, questions sharing a passage stay together, and the question
   numbers still run in sequence. Cloze blanks are numbered inside the passage
   text, so those sections are left as written. */
export function shuffleParts(parts, rnd = Math.random) {
  const mix = (m) => {
    if (m.questions.some((q) => q.type === 'passage_cloze')) return m;
    const groups = new Map();
    for (const q of m.questions) {
      const key = q.passage_id || q.id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(q);
    }
    const mixed = shuffle([...groups.values()], rnd).flatMap((g) => shuffle(g, rnd));
    return { ...m, questions: mixed.map((q, i) => ({ ...q, number: m.questions[i].number })) };
  };
  return parts.map((p) => ({ ...p, mondai: p.mondai.map(mix) }));
}

export function allQuestions(parts) {
  return parts.flatMap((p) => p.mondai.flatMap((m) => m.questions));
}

/* Counts used by the test card: questions per category, total marks and timing. */
export function summarizeTest(test) {
  const counts = { kanji: 0, vocab: 0, grammar: 0, reading: 0 };
  let marks = 0;
  let total = 0;
  for (const s of test.sections) {
    const c = categoryOf(s);
    counts[c] += s.questions.length;
    total += s.questions.length;
    for (const q of s.questions) marks += q.weight;
  }
  const parts = partsForTest(test);
  const minutes = parts.reduce((n, p) => n + p.minutes, 0);
  return { counts, marks, total, parts, minutes };
}

export function scoreTest(parts, answers) {
  const byCategory = {};
  const byPart = {};
  let got = 0;
  let max = 0;
  let correct = 0;
  let answered = 0;
  let total = 0;
  for (const part of parts) {
    byPart[part.key] = { got: 0, max: 0 };
    for (const m of part.mondai) {
      for (const q of m.questions) {
        total += 1;
        max += q.weight;
        byPart[part.key].max += q.weight;
        const cat = (byCategory[q.category] ||= { got: 0, max: 0, right: 0, count: 0 });
        cat.max += q.weight;
        cat.count += 1;
        const a = answers[q.id];
        if (a) answered += 1;
        if (a === q.answer) {
          got += q.weight;
          correct += 1;
          cat.got += q.weight;
          cat.right += 1;
          byPart[part.key].got += q.weight;
        }
      }
    }
  }
  return { got, max, correct, answered, total, byCategory, byPart };
}

export function formatClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/* ---------- text helpers ---------- */

/* [before, underlined, after]. Paraphrase items underline the whole sentence. */
export function splitTarget(q) {
  if (q.type === 'paraphrase') return ['', q.stem, ''];
  if (!q.target) return [q.stem, '', ''];
  const i = q.stem.indexOf(q.target);
  if (i < 0) return [q.stem, '', ''];
  return [q.stem.slice(0, i), q.target, q.stem.slice(i + q.target.length)];
}

/* "text [22] text" -> [{t:'text'}, {n:22}, ...] */
export function splitCloze(text) {
  const out = [];
  const re = /\[(\d+)\]/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: text.slice(last, m.index) });
    out.push({ n: Number(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}

/* "わたしは ＿＿ ＿＿ ★ ＿＿ よみます。" -> text and slot tokens */
export function splitOrderStem(stem) {
  return stem
    .split(/(＿＿|★)/)
    .filter((s) => s !== '' && s.trim() !== '')
    .map((s) => (s === '＿＿' ? { slot: 'blank' } : s === '★' ? { slot: 'star' } : { t: s.trim() }));
}

/* Rows of a flyer/table passage, split on full-width spaces. Null if not tabular. */
export function parseInfoRows(text) {
  const rows = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split('\u3000').map((c) => c.trim()).filter(Boolean));
  return rows.length && rows.every((r) => r.length >= 2) ? rows : null;
}

/* Markup used in test text: {漢字|よみ} for furigana, <u>..</u> for underline. */
export function parseRich(text) {
  return String(text)
    .split(/(<u>[\s\S]*?<\/u>|\{[^{}|]+\|[^{}|]+\})/)
    .filter(Boolean)
    .map((s) => {
      if (s.startsWith('<u>')) return { u: parseRich(s.slice(3, -4)) };
      const m = s.match(/^\{([^|]+)\|([^}]+)\}$/);
      return m ? { r: m[1], y: m[2] } : { t: s };
    });
}

/* Visible characters only, without markup or readings. */
export function plainText(text) {
  return String(text).replace(/<\/?u>/g, '').replace(/\{([^{}|]+)\|[^{}|]+\}/g, '$1');
}

/* ---------- history (localStorage) ---------- */

export function loadAttempts() {
  const v = store.get(MOCK_KEY, { attempts: [] });
  return Array.isArray(v?.attempts) ? v.attempts : [];
}

export function saveAttempt(attempt) {
  const next = [attempt, ...loadAttempts()].slice(0, 60);
  store.set(MOCK_KEY, { attempts: next });
  return next;
}

export function bestByTest(attempts) {
  const best = {};
  for (const a of attempts) {
    if (!best[a.testId] || a.score > best[a.testId].score) best[a.testId] = a;
  }
  return best;
}
