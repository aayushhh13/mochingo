/* Compares Mochingo's kanji data and word classes with EDRDG's current files.
   EDRDG's licence asks projects to keep the data up to date, so run this at
   every content update. It only reports; nothing is changed.

   1. Download into one folder outside the repository:
      https://www.edrdg.org/kanjidic/kanjidic2.xml.gz
      http://ftp.edrdg.org/pub/Nihongo/JMdict_e.gz
   2. Run: node scripts/check-edrdg.mjs <folder> */
import process from 'node:process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { PRAW } from '../src/data/prawRaw.js';
import { NRAW } from '../src/data/nounRaw.js';

const folder = process.argv[2];
if (!folder) throw new Error('Usage: node scripts/check-edrdg.mjs <folder with the EDRDG files>');
const unzip = (f) => gunzipSync(readFileSync(join(folder, f))).toString('utf8');
const json = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const all = (s, re) => [...s.matchAll(re)].map((m) => m[1]);
const hira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const plain = (s) => hira(s).replace(/[()（）\s〜～-]/g, '');

const KANJI = json('src/data/kanji.json');
const { strokes } = json('scripts/dataset-inputs/source-checks.json');
const report = (title, rows) => console.log(`\n${title}: ${rows.length}${rows.length ? '\n  ' + rows.join('\n  ') : ''}`);

/* ---------- KANJIDIC2 ---------- */
const kd = unzip('kanjidic2.xml.gz');
console.log('KANJIDIC2', kd.match(/<date_of_creation>([^<]+)/)?.[1]);
const entries = new Map(
  all(kd, /<character>([\s\S]*?)<\/character>/g).map((c) => [
    c.match(/<literal>(.)<\/literal>/u)?.[1],
    {
      strokes: Number(c.match(/<stroke_count>(\d+)/)[1]),
      readings: all(c, /r_type="ja_(?:on|kun)"[^>]*>([^<]+)/g).map((r) => hira(r).replace(/-/g, '')),
    },
  ])
);
const VOICED = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢじ', つ: 'づず', て: 'で', と: 'ど', は: 'ばぱ', ひ: 'びぴ', ふ: 'ぶぷ', へ: 'べぺ', ほ: 'ぼぽ' };
// A reading may change its first sound (ひと, びと) or end in a small っ (いち, いっ)
const variants = (r) => {
  const forms = [r, ...[...(VOICED[r[0]] || '')].map((v) => v + r.slice(1))];
  return forms.flatMap((f) => (/[つちくき]$/.test(f) ? [f, f.slice(0, -1) + 'っ'] : [f]));
};
const strokeDiffs = [];
const readingDiffs = [];
for (const [ch, , , , , on, kun] of KANJI) {
  const e = entries.get(ch);
  if (!e) {
    readingDiffs.push(ch + ' is not in KANJIDIC2');
    continue;
  }
  if (strokes[ch] !== e.strokes) strokeDiffs.push(`${ch} ${strokes[ch]}, now ${e.strokes}`);
  const known = new Set(
    e.readings.flatMap((r) => {
      const [stem, tail = ''] = r.split('.');
      return [stem, stem + tail].flatMap(variants);
    })
  );
  const missing = [...on, ...kun]
    .map(plain)
    .filter((r) => r && !known.has(r.replace(/[.・]/g, '')) && !known.has(r.replace(/[.・].*/, '')));
  if (missing.length) readingDiffs.push(`${ch} ${missing.join(', ')}`);
}
report('Stroke counts that differ', strokeDiffs);
report('Readings not in KANJIDIC2 (some are conjugated or irregular forms)', readingDiffs);

/* ---------- JMdict ---------- */
const jm = unzip('JMdict_e.gz');
console.log('\nJMdict', jm.match(/JMdict created: ([\d-]+)/)?.[1]);
const POS = {
  noun: /^(n|n-.*|pn|adj-no|num|ctr|adv|exp|vs)$/, // everything Bumpo Bash joins to です
  'adj-na': /^adj-na$/,
  'suru-verb': /^vs/,
  'kuru-verb': /^vk$/,
  'zuru-verb': /^vz$/,
  ある: /^v5r-i$/,
};
const GODAN = { u: 'v5u', bu: 'v5b', ku: 'v5k', gu: 'v5g', su: 'v5s', tsu: 'v5t', nu: 'v5n', mu: 'v5m', ru: 'v5r', aru: 'v5aru', iku: 'v5k-s', 'u(special)': 'v5u-s' };
const fits = (cls, pos) => {
  if (cls.startsWith('adj-') && cls !== 'adj-na') return /^adj-ix?$/.test(pos);
  if (cls.startsWith('godan-')) return pos.startsWith(GODAN[cls.slice(6)]);
  if (cls.startsWith('ichidan')) return /^v1/.test(pos);
  return POS[cls].test(pos);
};
const rows = [...PRAW, ...NRAW];
const wanted = new Set(rows.flatMap((r) => [r[2], r[3]]).filter(Boolean));
const words = new Map();
for (const e of jm.split('<entry>').slice(1)) {
  const kanji = all(e, /<keb>([^<]+)/g);
  const kana = all(e, /<reb>([^<]+)/g);
  const heads = [...kanji, ...kana];
  if (!heads.some((w) => wanted.has(w))) continue;
  const item = { kana: kana.map(hira), pos: all(e, /<pos>&([^;]+);/g) };
  for (const w of new Set(heads)) words.set(w, [...(words.get(w) || []), item]);
}
const classDiffs = [];
let compared = 0;
for (const [, id, kana, kanji, cls] of rows) {
  const found = (words.get(kanji || kana) || []).filter((e) => !kanji || e.kana.includes(hira(kana)));
  if (!found.length) continue;
  compared++;
  const pos = [...new Set(found.flatMap((e) => e.pos))];
  if (!pos.some((p) => fits(cls, p))) classDiffs.push(`${id} ${kanji || kana}: ${cls}, JMdict has ${pos.join(' ')}`);
}
console.log(`\nWord classes compared: ${compared} of ${rows.length}`);
report('Word classes that differ', classDiffs);
