/* Decides what a lesson asks. This is how Mochingo teaches:

   1. A few new things at a time: two or three words, later four. A word is shown, then the next
      one, and then both are asked for straight away.
   2. Remembering is what makes it stick, so every lesson also asks for older words. Which ones
      depends on the learner: those that are nearly forgotten or were often wrong (memory.js).
   3. The better a word is known, the harder the question: read it, hear it, find it, spell it.
   4. A wrong answer comes back at the end of the same lesson, until it is right (LessonPlayer).
   5. Every third stop has nothing new. The learner's weak spots are asked for there.

   lessonTasks() gives a list of { type, keys, ... }, where keys name what memory.js should note. */
import { need } from '../../../utils/memory.js';
import { lettersFor } from './letters.js';
import { noteKey, topicOf, uses, wordKey } from './lessons.js';
import { split } from '../romaji-text.js';
import { TOPICS, stopsOf } from './path.js';

/* ---------- what has been taught ---------- */

/* Every word and grammar point taught before a lesson, oldest first. A word that is met in two
   cities is listed once. */
export function taughtBefore(city, stop, lesson) {
  const words = new Map();
  const notes = [];
  for (let c = 0; c <= city; c++) {
    for (const [i, s] of stopsOf(c).entries()) {
      if (s.topic === undefined) continue;
      for (const [k, l] of s.lessons.entries()) {
        if (c === city && (i > stop || (i === stop && k >= lesson))) return { words: [...words.values()], notes };
        if (l.kind === 'words')
          for (const w of topicOf(c, s.topic).words.slice(l.from, l.to)) {
            const key = wordKey(w);
            if (!words.has(key)) words.set(key, { word: w, key, city: c, topic: s.topic });
          }
        if (l.kind === 'grammar') notes.push({ key: noteKey(c, s.topic), city: c, topic: s.topic });
      }
    }
  }
  return { words: [...words.values()], notes };
}
/* The same for a trip: { at, n } */
export function taughtOn({ at, n }) {
  const stops = stopsOf(at);
  let stop = stops.findIndex((s) => n < s.start + s.lessons.length);
  if (stop < 0) stop = stops.length;
  return taughtBefore(at, stop, n - (stops[stop]?.start ?? n));
}

/* The items that need practice most come first */
export const byNeed = (items, memory, today) =>
  items.map((x) => [need(memory[x.key], today), x]).sort((a, b) => b[0] - a[0]).map(([, x]) => x);

/* ---------- questions ---------- */

const SMALL = new Set(['the', 'and', 'for', 'you', 'are', 'with', 'very', 'something', 'someone', 'one', 'not', 'good', 'polite', 'that', 'this', 'way']);
const meanings = (en) => en.toLowerCase().split(/[^a-z’]+/).filter((x) => x.length > 2 && !SMALL.has(x));
/* Two words that a learner could honestly mix up are never offered together */
const alike = (a, b) => {
  if (a[0] === b[0] || a[1] === b[1]) return true;
  const m = meanings(a[1]);
  return meanings(b[1]).some((x) => m.includes(x));
};

/* The question for a word, by how well it is known. The two take turns. */
const WORD_TYPES = [['meaning'], ['hear', 'meaning'], ['pick', 'hear'], ['spell', 'pick']];
const canSpell = ([kana]) => !/[{\s〜（(]/.test(kana) && split(kana).length > 1 && split(kana).length < 7;

export function createTasks(memory, today, rand = Math.random) {
  const shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const box = (key) => memory[key]?.[0] ?? 1;

  /* wrong answers come from words that were already taught; `pool` has the nearest ones first */
  const others = (word, pool, n) => {
    const out = [];
    for (const { word: w } of shuffle(pool.slice(-40))) if (out.length < n && !alike(word, w) && out.every((o) => !alike(o, w))) out.push(w);
    return out;
  };
  const askWord = (item, pool, level) => {
    const kinds = WORD_TYPES[Math.min(3, level ?? box(item.key))];
    let type = kinds[level === undefined ? (memory[item.key]?.[2] || 0) % kinds.length : 0];
    if (type === 'spell' && !canSpell(item.word)) type = 'pick';
    const task = { type, word: item.word, keys: [item.key] };
    if (type === 'spell') {
      const kana = split(item.word[0]).map((x) => x[0]);
      const extra = shuffle([...new Set(pool.flatMap((x) => (canSpell(x.word) ? split(x.word[0]).map((y) => y[0]) : [])))].filter((x) => !kana.includes(x)));
      return { ...task, tiles: shuffle([...kana, ...extra.slice(0, 2)]), answer: kana };
    }
    const wrong = others(item.word, pool, 3);
    return { ...task, options: [item.word, ...wrong] };
  };
  const match = (items) => {
    const pairs = [];
    for (const x of items) if (pairs.length < 4 && pairs.every((p) => !alike(p.word, x.word))) pairs.push(x);
    return { type: 'match', words: pairs.map((x) => x.word), keys: pairs.map((x) => x.key) };
  };

  /* All of these words, in rounds of four pairs. A word that fits in no round is asked alone. */
  const rounds = (items, pool) => {
    const out = [];
    let left = items;
    while (left.length > 1) {
      const task = match(left);
      if (task.words.length < 3) break;
      out.push(task);
      left = left.filter((x) => !task.keys.includes(x.key));
    }
    return [...out, ...left.map((x) => askWord(x, pool))];
  };

  /* One question about a grammar point. `nth` moves on to another sentence each time, and
     `skip` are words the learner has not met yet. */
  const LINE_TYPES = [['read', 'fill'], ['fill', 'hearLine', 'build'], ['build', 'choose', 'hearLine'], ['build', 'choose', 'build']];
  const askNote = (note, nth = 0, { level, skip = [], type } = {}) => {
    const t = topicOf(note.city, note.topic);
    const kinds = LINE_TYPES[Math.min(3, level ?? box(note.key))];
    const turn = (memory[note.key]?.[2] || 0) + nth;
    const kind = type || kinds[turn % kinds.length];
    const known = (ja) => !skip.some((w) => uses(ja, w));
    const keys = [note.key];
    if (kind === 'fill') return { type: 'fill', fill: t.fill, keys };
    if (kind === 'build') {
      const order = turn % 2 ? [1, 0] : [0, 1];
      const at = order.find((i) => known(t.builds[i][0].join(' '))) ?? order[0];
      return { type: 'build', build: t.builds[at], keys };
    }
    const fine = t.lines.filter(([ja]) => known(ja));
    const from = fine.length > 1 ? fine : t.lines;
    const line = from[turn % from.length];
    const rest = shuffle(t.lines.filter(([ja, en]) => ja !== line[0] && en !== line[1]));
    const wrong = [];
    for (const x of rest) if (wrong.length < 2 && wrong.every((w) => w[1] !== x[1] && w[0] !== x[0])) wrong.push(x);
    return { type: kind, line, options: [line, ...wrong], keys };
  };
  return { shuffle, box, askWord, askNote, match, rounds };
}

/* Puts the short list between the entries of the long one */
function weave(long, short) {
  const out = [...long];
  short.forEach((x, i) => out.splice(Math.round(((i + 1) * long.length) / (short.length + 1)) + i, 0, x));
  return out;
}

/* ---------- lessons ---------- */

export function lessonTasks(city, stop, lesson, options) {
  // at the very start there may be too few words for a round of pairs
  return plan(city, stop, lesson, options).filter((t) => (t.type === 'match' ? t.words.length > 1 : !t.options || t.options.length > 1));
}

function plan(city, stop, lesson, { memory = {}, today = 0, rand = Math.random } = {}) {
  const here = stopsOf(city)[stop];
  const { kind, from, to } = here.lessons[lesson];
  const { words, notes } = taughtBefore(city, stop, lesson);
  const T = createTasks(memory, today, rand);
  const top = (items, n) => byNeed(items, memory, today).slice(0, n);
  const mine = (x) => x.city === city && x.topic === here.topic;
  const topic = here.topic === undefined ? null : topicOf(city, here.topic);
  const note = { key: noteKey(city, here.topic), city, topic: here.topic };
  const step = words.filter(mine);
  const old = words.filter((x) => !mine(x));
  const oldNotes = notes.filter((x) => !mine(x));
  const ask = (x) => T.askWord(x, words);

  if (kind === 'words') {
    const all = topic.words.slice(from, to).map((word) => ({ word, key: wordKey(word), city, topic: here.topic }));
    const met = new Set(words.map((x) => x.key));
    const pool = [...words, ...all.filter((x) => !met.has(x.key))];
    const show = (x) => (met.has(x.key) ? [] : [{ type: 'see', word: x.word, keys: [] }]);
    const quiz = (x, level) => T.askWord(x, pool, Math.max(level, met.has(x.key) ? T.box(x.key) : 0));
    const [a, b, c, d] = all;
    const out = [...top(old, 2).map(ask), ...show(a), ...show(b), quiz(a, 0)];
    if (c) out.push(...show(c));
    out.push(quiz(b, 1));
    if (d) out.push(...show(d), quiz(c, 0));
    out.push(T.match([...all, ...T.shuffle(top(step, 3)), ...T.shuffle(top(old, 3))]), quiz(all.at(-1), 1));
    out.push(...top(step, 2).map(ask));
    out.push(...T.shuffle(all.slice(0, 3)).map((x) => quiz(x, 2)));
    // the grammar is known: use the new words in a sentence
    if (notes.some(mine)) out.push(T.askNote(note, lesson, { type: 'build' }));
    return out;
  }

  if (kind === 'grammar') {
    const skip = topic.words.slice(here.lessons[lesson].known);
    const warm = top(step, 3);
    return [
      ...warm.slice(0, 2).map(ask),
      { type: 'note', note: topic.note, keys: [] },
      T.askNote(note, 0, { skip, type: 'read' }),
      T.askNote(note, 0, { skip, type: 'fill' }),
      T.askNote(note, 0, { skip, type: 'build' }),
      ...top(oldNotes, 1).map((x) => T.askNote(x)),
      T.askNote(note, 2, { skip, type: 'hearLine' }),
      ...warm.slice(2).map(ask),
      { type: 'say', build: topic.builds[0], keys: [] },
    ];
  }

  if (kind === 'use') {
    const warm = top(step, 4);
    return [
      ...warm.slice(0, 2).map(ask),
      T.askNote(note, 1, { type: 'hearLine' }),
      T.askNote(note, 1, { type: 'build' }),
      { type: 'chat', talk: topic.talk, keys: [] },
      ...top(oldNotes, 1).map((x) => T.askNote(x)),
      ...warm.slice(2).map(ask),
      T.askNote(note, 3, { type: 'choose' }),
      ...top(old, 1).map(ask),
      { type: 'say', build: topic.builds[1], keys: [] },
    ];
  }

  const cityWords = words.filter((x) => x.city === city);
  const cityNotes = notes.filter((x) => x.city === city);
  /* a grammar point that went wrong is explained once more before it is asked for */
  const explain = (x) => (memory[x.key]?.[0] === 0 ? [{ type: 'note', note: topicOf(x.city, x.topic).note, again: true, keys: [] }] : []);

  if (kind === 'again') {
    // the words of the two stops before this one: the shaky half one by one, the rest in pairs
    const last = byNeed(cityWords.filter((x) => x.topic >= here.round * 2), memory, today);
    const older = top(words.filter((x) => !last.includes(x)), 3);
    return [...weave(last.slice(0, 7).map(ask), T.rounds(last.slice(7), words)), ...older.map(ask)];
  }
  if (kind === 'lines') {
    const last = cityNotes.filter((x) => x.topic >= here.round * 2);
    const older = top(notes.filter((x) => !last.includes(x)), 2);
    return [
      ...byNeed(last, memory, today).flatMap((x) => [...explain(x), T.askNote(x, 0)]),
      ...older.flatMap((x) => [...explain(x), T.askNote(x, 0)]),
      ...last.flatMap((x) => [T.askNote(x, 1, { level: 1 }), T.askNote(x, 2, { level: 2 })]),
    ];
  }
  if (kind === 'write') {
    return weave(lettersFor(city, here.round).map((letter) => ({ type: 'write', letter, keys: [] })), top(words, 3).map(ask));
  }
  if (kind === 'weak') {
    return weave(top(words, 9).map(ask), top(notes, 3).flatMap((x) => [...explain(x), T.askNote(x, 1)]));
  }
  if (kind === 'cityWords') {
    const all = byNeed(cityWords, memory, today);
    return weave(all.slice(0, 8).map(ask), T.rounds(all.slice(8, 24), words));
  }
  if (kind === 'cityLines') return T.shuffle(cityNotes).flatMap((x) => [...explain(x), T.askNote(x, 0)]).concat(top(cityNotes, 2).map((x) => T.askNote(x, 1)));
  if (kind === 'test') {
    // a level harder than what the learner is used to, and one chat to end the city with
    const pick = T.shuffle(cityWords).slice(0, 8).map((x) => T.askWord(x, words, T.box(x.key) + 1));
    const lines = T.shuffle(cityNotes).slice(0, 4).map((x) => T.askNote(x, 2, { level: Math.min(3, T.box(x.key) + 1) }));
    return [...weave(pick, lines), { type: 'chat', talk: topicOf(city, Math.floor(rand() * TOPICS)).talk, keys: [] }];
  }
  return []; // the kana lesson happens on the Learn Kana page
}

