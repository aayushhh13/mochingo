/* What each topic teaches: six in every city. The texts are in ./text, written like this:

   # Wakkanai                       one text for each city, and a line with only # between its topics
   W かな/漢字=meaning; …            eight new words
   N title; explanation; tip        the grammar note, also kept in Mochi Memo
   E sentence=English; …            examples for the note, also used for listening
   F before [answer] after=English; wrong; wrong
   B piece|piece|piece=English      sentences to build: the first one is easier
   T what they say=English > what to do: right / wrong / wrong      the chat, two lines

   Words are separated by spaces, so roman letters and line breaks fall in the right place. */
import a from './text/a.js';
import b from './text/b.js';
import c from './text/c.js';
import d from './text/d.js';
import { CITIES } from './cities.js';
import { TOPICS } from './path.js';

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

/* The words that the grammar note uses are taught first */
const tidy = (ja) => ja.replace(/\{([^|}]+)\|[^}]+\}/g, '$1').replace(/[。、！？,.!?「」]/g, ' ');
export const uses = (ja, [kana]) => {
  const word = tidy(kana).trim();
  const line = ` ${tidy(ja).replace(/\s+/g, ' ')} `;
  return word.length > 2 ? line.includes(word) : line.includes(` ${word} `);
};
const inOrder = (words, lines) =>
  words
    .map((w, i) => {
      const at = lines.findIndex(([ja]) => uses(ja, w));
      return [at < 0 ? 99 : at, i, w];
    })
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(([, , w]) => w);

function parse(text, city, topic) {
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
  const who = FACES[(city * TOPICS + topic) % FACES.length];
  return {
    words: inOrder(words, [...examples, ...builds.map(([p]) => [p.join(' ')])]),
    note: { title, pattern: say(CITIES[city].points[topic]), plain: say(plain), examples, tip: say(tip.join('; ')) },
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
/* { words: [[kana, meaning, kanji]], note, fill, builds, lines, talk } */
export const topicOf = (city, topic) => {
  const key = city * 10 + topic;
  if (!ready.has(key)) ready.set(key, parse(TEXTS[city][topic], city, topic));
  return ready.get(key);
};
export const noteFor = (city, topic) => topicOf(city, topic).note;

/* The names under which memory.js keeps a word and a grammar point */
export const wordKey = ([kana, , kanji]) => `${kana.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')}|${kanji}`;
export const noteKey = (city, topic) => `#${city}.${topic}`;
