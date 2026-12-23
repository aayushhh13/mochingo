import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARDS } from '../data/vocabData.js';
import { KCARDS } from '../data/kanjiData.js';
import { audioFile, spokenText } from '../utils/audioFile.js';
import { CHARS, glyph } from '../utils/kanaEngine.js';
import { KANJI_BASH_BANK } from '../utils/kanjiBank.js';

describe('word audio', () => {
  it('has a sound file for everything the speaker buttons can say', () => {
    const sounds = [
      ...CARDS.map((c) => [c.kana, c.kanji]),
      ...KCARDS.flatMap((c) => c.words.map((w) => [w[1], w[0]])),
      ...KANJI_BASH_BANK.map((e) => [e.defs[0].r, e.w]),
      ...CHARS.flatMap((c) => ['h', 'k'].map((s) => [glyph(c, s) || glyph(c, 'k'), ''])),
    ];
    const missing = sounds.filter(([kana, kanji]) => !existsSync(`public/${audioFile(kana, kanji)}`));
    // If this fails, run scripts/build-audio.mjs
    expect(missing.map((m) => m.join(' '))).toEqual([]);
  });

  it('gives different words different names', () => {
    const names = new Map();
    for (const c of CARDS) {
      const key = `${spokenText(c.kana)}|${spokenText(c.kanji || '')}`;
      const file = audioFile(c.kana, c.kanji);
      expect(names.get(file) ?? key).toBe(key);
      names.set(file, key);
    }
  });
});
