import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { DECK_STATS } from '../src/data/deckStats.js';
import { CARDS } from '../src/data/vocabData.js';
import { KCARDS } from '../src/data/kanjiData.js';
import { BUMPO_WORDS } from '../src/data/bumpoData.js';
import { KANJI_BASH_BANK } from '../src/utils/kanjiBank.js';

const LEVELS = [5, 4, 3, 2];
const perLevel = (list) =>
  Object.fromEntries(LEVELS.map((l) => [l, list.filter((x) => x.lvl === l).length]));

const expected = {
  n5: CARDS.filter((c) => c.lvl === 5).length,
  n4: CARDS.filter((c) => c.lvl === 4).length,
  n3: CARDS.filter((c) => c.lvl === 3).length,
  n2: CARDS.filter((c) => c.lvl === 2).length,
  vocab: CARDS.length,
  kanji: KCARDS.length,
  kanjiByLevel: {
    5: KCARDS.filter((c) => c.lvl === 5).length,
    4: KCARDS.filter((c) => c.lvl === 4).length,
    3: KCARDS.filter((c) => c.lvl === 3).length,
    2: KCARDS.filter((c) => c.lvl === 2).length,
  },
  bash: KANJI_BASH_BANK.length,
  bumpo: BUMPO_WORDS.length,
  bashByLevel: perLevel(KANJI_BASH_BANK),
  bumpoByLevel: perLevel(BUMPO_WORDS),
  // which kanji are in each level, to count known kanji without the full dataset
  kanjiIn: Object.fromEntries(
    LEVELS.map((l) => [l, KCARDS.filter((c) => c.lvl === l && c.id.startsWith('k-')).map((c) => c.id.slice(2)).join('')])
  ),
  // words whose id starts with a different level than the one they are in now
  vocabMoved: Object.fromEntries(CARDS.filter((c) => c.id[0] !== String(c.lvl)).map((c) => [c.id, c.lvl])),
};

const mismatches = [];
for (const key of ['n5', 'n4', 'n3', 'n2', 'vocab', 'kanji', 'bash', 'bumpo']) {
  if (DECK_STATS[key] !== expected[key]) {
    mismatches.push(`${key}: deckStats=${DECK_STATS[key]}, actual=${expected[key]}`);
  }
}
for (const lvl of [5, 4, 3, 2]) {
  const actual = expected.kanjiByLevel[lvl];
  const current = DECK_STATS.kanjiByLevel?.[lvl];
  if (current !== actual) {
    mismatches.push(`kanjiByLevel[${lvl}]: deckStats=${current}, actual=${actual}`);
  }
}

for (const key of ['bashByLevel', 'bumpoByLevel', 'kanjiIn', 'vocabMoved']) {
  if (JSON.stringify(DECK_STATS[key]) !== JSON.stringify(expected[key])) mismatches.push(`${key} is out of date`);
}

if (process.argv.includes('--write')) {
  const here = dirname(fileURLToPath(import.meta.url));
  const target = resolve(here, '../src/data/deckStats.js');
  const content =
    `/* Precomputed dataset totals so the home/intro shell boots without parsing\n` +
    `   the full vocab, kanji, and conjugation datasets upfront. */\n` +
    `export const DECK_STATS = ${JSON.stringify(expected, null, 2)};\n`;
  writeFileSync(target, content, 'utf8');
  console.log('Updated src/data/deckStats.js:', expected);
  process.exit(0);
}

if (mismatches.length > 0) {
  console.error('src/data/deckStats.js is out of sync:\n- ' + mismatches.join('\n- '));
  console.error('Run "npm run check:stats -- --write" to update it.');
  process.exit(1);
}

console.log(
  `deckStats.js verified (${expected.vocab} vocab, ${expected.kanji} kanji, ${expected.bash} bash, ${expected.bumpo} bumpo).`
);
