import { CARDS } from '../data/vocabData.js';
import { nv } from './japanese.js';

export const variants = (c) => c.kana.split('/').map(nv).filter(Boolean);

/* short, clean English prompt for Meaning questions (the raw gloss is sometimes a note or a sentence pattern) */
const MANUAL = {
  '5-9': 'someone else wants to … (third person)',
  '5-67': 'over there (polite)',
  '5-496': 'which one, which way (polite)',
  '5-498': 'who (polite)',
  '5-630': 'area, vicinity',
  '5-634': 'the "B is more … than A" pattern word',
  '5-697': 'to take (something) along',
  '5-337': 'dictionary (older word)',
  '5-768': 'Oh! (surprise)',
  '5-771': 'Oh! (surprise)',
  '5-570': 'the twentieth day of the month',
  '5-598': 'one month (older word)',
  '5-623': 'bath',
  '2-1926': "one's own home",
  '3-1949': 'to succeed (take over a business or inheritance)',
};

const JPC = /[ぁ-んァ-ヶ一-龯]/;

function buildPrompt(c) {
  if (MANUAL[c.id]) return MANUAL[c.id];
  let t = c.en
    .replace(/\s*[=＝].*$/, '')
    .replace(/「[^」]*」.*$/, '')
    .replace(/[[［].*$/, '');
  if (JPC.test(t)) {
    t = t
      .replace(/[（(][^）)]*[ぁ-んァ-ヶ一-龯][^）)]*[）)]/g, '')
      .replace(/[ぁ-んァ-ヶ一-龯ー]+/g, '')
      .replace(/\s+/g, ' ');
  }
  t = t.trim().replace(/[\s,;。]+$/, '');
  if (t.length > 60) {
    t = t
      .replace(/\s*\([^)]*\)?/g, '')
      .split(', ')
      .slice(0, 3)
      .join(', ');
  }
  return t || c.en;
}

export const meanOk = (c) =>
  c.tag !== 'prefix/suffix' &&
  c.kana.replace(/[～〜]/g, '').length > 1 &&
  !/^[～〜]/.test(c.kana);

export const PROMPT = new Map(CARDS.map((c) => [c.id, buildPrompt(c)]));

export const byMean = new Map();
for (const c of CARDS) {
  if (!meanOk(c)) continue;
  const k = PROMPT.get(c.id).toLowerCase();
  const s = byMean.get(k) || new Set();
  variants(c).forEach((v) => s.add(v));
  byMean.set(k, s);
}

export const hasK = (c) => !!c.kanji && /[一-龯]/.test(c.kanji);

export function acceptedVocabAnswers(c, t) {
  const set = new Set(variants(c));
  if (t === 'm') {
    const o = byMean.get(PROMPT.get(c.id).toLowerCase());
    if (o) o.forEach((v) => set.add(v));
  }
  return set;
}
