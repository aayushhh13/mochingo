/* Makes the recorded-voice files in public/audio with VOICEVOX (voice: Shikoku
   Metan). Only missing files are made, so run it again after adding words.

   1. Download the VOICEVOX engine from
      https://github.com/VOICEVOX/voicevox_engine/releases and start it
      (run.exe); it listens on http://127.0.0.1:50021
   2. npm install --no-save @breezystack/lamejs
   3. node scripts/build-audio.mjs --check   lists readings that needed a fix
      node scripts/build-audio.mjs           makes the files

   The voice's terms ask for the credit "VOICEVOX:四国めたん", which the app
   shows on the page Copyright and data sources. */
import process from 'node:process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { audioFile, spokenText } from '../src/utils/audioFile.js';

// Several engines can share the work: VOICEVOX_URL=http://127.0.0.1:50021,http://127.0.0.1:50022
const ENGINES = (process.env.VOICEVOX_URL || 'http://127.0.0.1:50021').split(',');
let turn = 0;
const SPEAKER = 2; // Shikoku Metan, normal style
const root = new URL('../', import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const checkOnly = process.argv.includes('--check');

/* ---------- every word the speaker buttons can say ---------- */
const jobs = new Map();
const add = (kana, kanji = '') => {
  if (spokenText(kana)) jobs.set(audioFile(kana, kanji), [spokenText(kana), spokenText(kanji)]);
};
for (const [, , kana, , , kanji] of json('src/data/vocab.json')) add(kana, kanji);
for (const [, , , , , , , words] of json('src/data/kanji.json'))
  for (const [word, reading] of words) for (const r of reading.split('/')) add(r, word);
for (const c of json('src/data/kanaDataset.json').characters) {
  for (const script of ['hiragana', 'katakana']) {
    if (c[script]) add(c[script]);
    const word = c.example_words?.[script]?.word;
    if (word) add(word);
  }
}

/* ---------- check that the engine reads the word as the card does ---------- */
const O_ROW = 'オコゴソゾトドノホボポモヨョロヲ';
const E_ROW = 'エケゲセゼテデネヘベペメレェ';
const ROWS = ['アカガサザタダナハバパマヤャラワァ', 'イキギシジチヂニヒビピミリィ', 'ウクグスズツヅヌフブプムユュルゥヴ', E_ROW, O_ROW + 'ォ'];
const kata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
// Writes long vowels and same-sounding kana one way: ガッコウ, ガッコー and ガッコオ match
function sounds(text) {
  let out = '';
  for (const c of kata(text).replace(/[_'/、？]/g, '')) {
    const last = out.at(-1) || ' ';
    const row = ROWS.findIndex((r) => r.includes(last));
    if (c === 'ー') out += 'アイウエオ'[row] ?? '';
    else if (c === 'ウ' && row === 4) out += 'オ';
    else if (c === 'イ' && row === 3) out += 'エ';
    else out += { ヂ: 'ジ', ヅ: 'ズ', ヲ: 'オ' }[c] || c;
  }
  return out;
}
// Words that contain the particle は, which is said 'wa'
const WA = Object.fromEntries(
  ['こんにちは', 'こんばんは', 'それでは', 'ではまた', 'では', 'または', 'あるいは', 'じつは', 'それはいけませんね'].map((w) => [
    w,
    kata(w).replace('ハ', 'ワ'),
  ])
);

const post = async (path, params, body) => {
  const r = await fetch(`${ENGINES[turn++ % ENGINES.length]}/${path}?${new URLSearchParams({ speaker: SPEAKER, ...params })}`, {
    method: 'POST',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${path} ${r.status} ${await r.text()}`);
  return r;
};
const ask = async (text) => (await post('audio_query', { text })).json();

const fixed = [];
async function query([kana, kanji]) {
  const want = WA[kana] || kata(kana);
  let q;
  for (const text of [kanji, kana].filter(Boolean)) {
    q = await ask(text);
    if (sounds(q.kana) === sounds(want)) return q;
  }
  // Neither reading fits, so spell it out, with a flat pitch
  const moras = sounds(want).match(/.[ャュョァィゥェォ]?/g);
  const spelled = moras.join('') + "'";
  fixed.push(`${kana} ${kanji} ${q.kana} -> ${spelled}`);
  q.accent_phrases = await (await post('accent_phrases', { text: spelled, is_kana: true })).json();
  return q;
}

/* ---------- make the files ---------- */
async function run(items, size, work) {
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await work(items[next++]);
    })
  );
}

const todo = [...jobs].filter(([file]) => checkOnly || !existsSync(new URL('public/' + file, root)));
console.log(`${jobs.size} sounds, ${todo.length} to ${checkOnly ? 'check' : 'make'}`);
if (checkOnly) {
  await run(todo, 8, async ([, job]) => query(job));
} else {
  const { Mp3Encoder } = await import(process.env.LAMEJS || '@breezystack/lamejs');
  await run(todo, ENGINES.length * 2, async ([file, job]) => {
    const q = await query(job);
    Object.assign(q, { speedScale: 0.95, prePhonemeLength: 0.05, postPhonemeLength: 0.12, outputSamplingRate: 24000, outputStereo: false });
    const wav = Buffer.from(await (await post('synthesis', {}, q)).arrayBuffer());
    const pcm = new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + wav.length));
    const mp3 = new Mp3Encoder(1, 24000, 48);
    const url = new URL('public/' + file, root);
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, Buffer.concat([Buffer.from(mp3.encodeBuffer(pcm)), Buffer.from(mp3.flush())]));
  });
}
console.log(`Spelled out: ${fixed.length}\n${fixed.join('\n')}`);
