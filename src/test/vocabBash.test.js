import { describe, expect, it } from 'vitest';
import { CARDS } from '../data/vocabData.js';
import { PROMPT, acceptedVocabAnswers, hasK, meanOk } from '../utils/vocabBashUtils.js';

describe('vocabBashUtils', () => {
  it('detects kanji-bearing words and valid meaning prompts', () => {
    expect(hasK({ kanji: '食べる' })).toBe(true);
    expect(hasK({ kanji: '' })).toBe(false);
    expect(hasK({ kanji: 'コーヒー' })).toBe(false);

    expect(meanOk({ tag: 'prefix/suffix', kana: '～さん' })).toBe(false);
    expect(meanOk({ tag: '', kana: 'あ' })).toBe(false);
    expect(meanOk({ tag: '', kana: 'たべる' })).toBe(true);
  });

  it('builds clean prompts for every vocab card', () => {
    for (const c of CARDS) {
      const p = PROMPT.get(c.id);
      expect(typeof p).toBe('string');
      expect(p.length).toBeGreaterThan(0);
    }
  });

  it('accepts slash reading variants and matching-meaning synonyms', () => {
    const sample = CARDS.find((c) => c.kana.includes('/'));
    expect(sample).toBeTruthy();
    const accepted = acceptedVocabAnswers(sample, 'r');
    expect(accepted.size).toBeGreaterThan(0);
  });
});
