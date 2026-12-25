/* What each stop teaches. The texts are in ./text, written like this:

   # Wakkanai                       one text for each city, and a line with only # between its stops
   W かな/漢字=meaning; …            eight new words
   N title; explanation; tip        the grammar note, also kept in Mochi Memo
   E sentence=English; …            examples for the note, also used for listening
   F before [answer] after=English; wrong; wrong
   B piece|piece|piece=English      sentences to build: the first one in lesson 2, the second in lesson 3
   T what they say=English > what to do: right / wrong / wrong      the chat, two lines

   Words are separated by spaces, so roman letters and line breaks fall in the right place. */
import a from './text/a.js';
import b from './text/b.js';
import c from './text/c.js';
import d from './text/d.js';
import { CITIES } from './cities.js';
import { lettersFor } from './letters.js';

export const KINDS = ['Words', 'Grammar', 'Use it'];

/* は and へ as particles are read wa and e. は can also be a tooth (は を みがく), which keeps its sound. */
export const say = (text) =>
  text
    .replace(/(こんにち|こんばん|わたし|〜て?|じつ|(?<=^|\s)(?:で|それ|まえ))は/g, '$1{は|wa}')
    .replace(/(^|[\s。、])は(?=$|\s(?!を)|[？,.])/g, '$1{は|wa}')
    .replace(/(^|\s)へ(?=$|[\s,])/g, '$1{へ|e}');

const cut = (s, by) => s.split(by).map((x) => x.trim());
/* 'これ です。=It is this.' -> ['これ です。', 'It is this.'] */
const pair = (s) => {
  const i = s.indexOf('=');
  return [say(s.slice(0, i).trim()), s.slice(i + 1).trim()];
};
const bare = (en) => en.replace(/\s*\([^)]*\)$/, '');

/* 'line=English > task: right / wrong / wrong' */
export function readAsk(line) {
  const [first, rest] = cut(line, ' > ');
  const [ja, en] = pair(first);
  const i = rest.indexOf(': ');
  return { ja, en, task: rest.slice(0, i), answer: rest.slice(i + 2).trim() };
}
export const readAnswers = (text) => cut(text, ' / ').map(say);

const FACES = 'かおさくらほけばゆとれりねきまわがすそもたうみはこ'; // letters that StartScene can draw as people

function parse(text, city, stop) {
  const rows = { W: [], N: [], E: [], F: [], B: [], T: [] };
  for (const line of text.split('\n')) if (rows[line[0]] && line[1] === ' ') rows[line[0]].push(line.slice(2));
  const words = cut(rows.W[0], ';').map((w) => {
    const i = w.lastIndexOf('=');
    const [kana, kanji = ''] = w.slice(0, i).split('/');
    return [/^こん(にち|ばん)は$/.test(kana) ? say(kana) : kana, w.slice(i + 1), kanji];
  });
  const [title, plain, ...tip] = cut(rows.N[0], ';');
  const examples = cut(rows.E[0], '; ').map(pair);
  const [, before, answer, after, end] = rows.F[0].match(/^(.*?)\[(.+?)\](.*?)=(.*)$/);
  const [fillEn, ...fillWrong] = cut(end, '; ');
  const builds = rows.B.map((line) => {
    const [ja, en] = line.split(/=(?=[^=]*$)/);
    return [cut(ja, '|').map(say), en.trim()];
  });
  const lines = [...examples, ...builds.map(([p, en]) => [p.join(' '), en])].map(([ja, en]) => [ja, bare(en)]);
  const who = FACES[(city * CITIES[0].circles.length + stop) % FACES.length];
  return {
    words,
    note: { title, pattern: say(CITIES[city].points[stop]), plain: say(plain), examples, tip: say(tip.join('; ')) },
    fill: [say(before.trim()), say(answer), say(after.trim()), fillEn, fillWrong.map(say)],
    builds,
    lines,
    talk: rows.T.flatMap((line) => {
      const { ja, en, task, answer: text } = readAsk(line);
      return [{ who, ja, en }, { ask: readAnswers(text), en: task }];
    }),
  };
}

const TEXTS = [...a, ...b, ...c, ...d].map((text) => text.split(/\n#\n/));
const ready = new Map();
const stopOf = (city, stop) => {
  const key = city * 10 + stop;
  if (!ready.has(key)) ready.set(key, parse(TEXTS[city][stop], city, stop));
  return ready.get(key);
};

export const lessonTitle = (city, stop, lesson) => ['Eight new words', CITIES[city].points[stop], 'A short chat'][lesson];
export const noteFor = (city, stop) => stopOf(city, stop).note;
export const wordsFor = (city, stop) => stopOf(city, stop).words;

/* Lesson 1 listens to single words. Later ones use whole sentences, which need the grammar. */
export function lessonContent(city, stop, lesson) {
  const { words, note, fill, builds, lines, talk } = stopOf(city, stop);
  const pick = lesson ? lines[1] : [words[stop % 8][0], words[stop % 8][1]];
  const others = [...new Set((lesson ? lines : words).map((x) => x[1]))].filter((en) => en !== pick[1]);
  const from = (stop + lesson) % others.length;
  return {
    words,
    note,
    fill,
    build: builds[lesson === 1 ? 0 : 1],
    listen: [...pick, [0, 1, 2].map((i) => others[(from + i) % others.length])],
    word: lesson ? null : words[stop % 8],
    talk,
    letters: lettersFor(city, stop, lesson),
  };
}
