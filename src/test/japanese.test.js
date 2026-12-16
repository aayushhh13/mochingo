import { describe, expect, it } from 'vitest';
import { kata, norm, nv, toKana } from '../utils/japanese.js';

describe('toKana', () => {
  it('converts basic romaji and digraphs to hiragana', () => {
    expect(toKana('nihongo', true)).toBe('にほんご');
    expect(toKana('shinkansen', true)).toBe('しんかんせん');
    expect(toKana('chotto', true)).toBe('ちょっと');
    expect(toKana('tsukue', true)).toBe('つくえ');
    expect(toKana('fuyu', true)).toBe('ふゆ');
  });

  it('handles double consonants (sokuon) and tch', () => {
    expect(toKana('kippu', true)).toBe('きっぷ');
    expect(toKana('zasshi', true)).toBe('ざっし');
    expect(toKana('matcha', true)).toBe('まっちゃ');
  });

  it('handles n before vowels, consonants, apostrophe, and end-of-input', () => {
    expect(toKana('hon', false)).toBe('ほn');
    expect(toKana('hon', true)).toBe('ほん');
    expect(toKana("kan'i", true)).toBe('かんい');
    expect(toKana('kanna', true)).toBe('かんな');
    expect(toKana('konbanwa', true)).toBe('こんばんわ');
  });

  it('supports small kana prefixes x and l', () => {
    expect(toKana('fa', true)).toBe('ふぁ');
    expect(toKana('fuxa', true)).toBe('ふぁ');
    expect(toKana('ltu', true)).toBe('っ');
  });
});

describe('kata, norm, and nv', () => {
  it('converts hiragana to katakana with kata()', () => {
    expect(kata('漢字・ひらがな')).toBe('漢字・ヒラガナ');
  });

  it('normalizes katakana, punctuation, and whitespace with norm()', () => {
    expect(norm('コーヒー・（こーひー）')).toBe('こーひーこーひー');
    expect(norm('いち/よん')).toBe('いちよん');
  });

  it('equates long vowel marks and katakana in nv()', () => {
    expect(nv('コーヒー')).toBe(nv('こおひい'));
    expect(nv('スーパー')).toBe(nv('すうぱあ'));
    expect(nv('きょう！？')).toBe('きょう');
  });
});
