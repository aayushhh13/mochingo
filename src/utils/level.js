import { useSyncExternalStore } from 'react';
import { DECK_STATS } from '../data/deckStats.js';
import { store } from './storage.js';

/* The one JLPT level setting, saved on this device under mc:level.
   It is the hardest level to practise: 4 means N4 and everything easier (N5). */
export const LEVEL_KEY = 'mc:level';
export const ALL_LEVELS = [5, 4, 3, 2];
export const LEVEL_CHOICES = [
  { v: 5, label: 'N5', note: 'N5 only' },
  { v: 4, label: 'N4+', note: 'N5 and N4' },
  { v: 3, label: 'N3+', note: 'N5, N4 and N3' },
  { v: 2, label: 'N2+', note: 'N5, N4, N3 and N2' },
  { v: 1, label: 'N1+', note: 'Coming soon', soon: true },
];
const EVERYTHING = 2; // nothing is hidden until the learner picks a level

export const normalizeLevel = (v) => (ALL_LEVELS.includes(v) ? v : EVERYTHING);

let cache = normalizeLevel(store.get(LEVEL_KEY, null));
const subs = new Set();

export const getLevel = () => cache;

export function setLevel(v) {
  cache = normalizeLevel(v);
  store.set(LEVEL_KEY, cache);
  subs.forEach((f) => f());
}

const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};

export const useLevel = () => useSyncExternalStore(subscribe, getLevel, getLevel);

export const levelLabel = (scope) => LEVEL_CHOICES.find((c) => c.v === scope).label;
export const levelsIn = (scope) => ALL_LEVELS.filter((l) => l >= scope);
export const sumLevels = (byLevel, scope) => levelsIn(scope).reduce((n, l) => n + (byLevel[l] || 0), 0);

/* A page can still narrow down to one level inside the chosen range. `pick` is 'all' or '4'. */
export const inLevel = (lvl, pick, scope = EVERYTHING) => lvl >= scope && (pick === 'all' || String(lvl) === pick);

/* Page settings that fit the chosen range: a level outside it goes back to "all" */
export function fitScope(settings, scope) {
  const out = { ...settings, scope };
  for (const key of ['level', 'deck', 'flv']) {
    if (key in out && out[key] !== 'all' && Number(out[key]) < scope) out[key] = 'all';
  }
  if (out.lesson && out.lesson !== 'all' && Number(out.lesson.split('-')[0]) < scope) out.lesson = 'all';
  return out;
}

/* Buttons for narrowing down, only the levels in range */
export const levelOptions = (scope) => [
  { v: 'all', label: 'All' },
  ...levelsIn(scope).map((l) => ({ v: String(l), label: `N${l}` })),
];

const { n5, n4, n3, n2, kanjiByLevel, bashByLevel, bumpoByLevel, kanjiIn, vocabMoved } = DECK_STATS;
const vocabByLevel = { 5: n5, 4: n4, 3: n3, 2: n2 };

/* How much there is to practise in the chosen range */
export const deckTotals = (scope) => ({
  vocab: sumLevels(vocabByLevel, scope),
  kanji: sumLevels(kanjiByLevel, scope),
  bash: sumLevels(bashByLevel, scope),
  bumpo: sumLevels(bumpoByLevel, scope),
});

const vocabLevel = (id) => vocabMoved[id] ?? Number(id[0]);
// 'k-水' is found by its character; a kanji listed again in another level has that level in its id ('k4-水')
const kanjiLevel = (id) => (id[1] === '-' ? ALL_LEVELS.find((l) => kanjiIn[l].includes(id.slice(2))) : Number(id[1]));
const countIn = (set, levelOf, scope) => {
  let n = 0;
  for (const id of set) if (levelOf(id) >= scope) n++;
  return n;
};
export const knownVocab = (set, scope) => countIn(set, vocabLevel, scope);
export const knownKanji = (set, scope) => countIn(set, kanjiLevel, scope);
