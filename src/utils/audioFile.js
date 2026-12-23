/* Names the recorded-voice files in public/audio. The app and
   scripts/build-audio.mjs both use this, so change it only if you also
   rebuild every file. */

/** The part of a card's text that is read aloud: first variant, no notes or "～". */
export const spokenText = (text) =>
  text
    .split('/')[0]
    .replace(/[（(].*?[）)]/g, '')
    .replace(/[～〜・。、…？！?!\s]/g, '');

/** Path of a word's sound. The kanji is part of the name, because words with the
    same kana can differ in pitch: 橋 (bridge) and 箸 (chopsticks). */
export function audioFile(kana, kanji = '') {
  const key = `${spokenText(kana)}|${spokenText(kanji)}`;
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  const hash = (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, '0');
  return `audio/${hash.slice(-2)}/${hash}.mp3`;
}
