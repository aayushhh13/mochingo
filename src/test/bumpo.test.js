import { describe, expect, it } from 'vitest';
import { BUMPO_WORDS, bbAdj, bbForms, bbVerb } from '../data/bumpoData.js';

describe('bbVerb conjugation rules', () => {
  it('conjugates ichidan verbs', () => {
    const f = bbVerb('たべる', 'ichidan', '');
    expect(f.masu).toEqual(['たべます']);
    expect(f.nai).toEqual(['たべない']);
    expect(f.te).toEqual(['たべて']);
    expect(f.imperative).toEqual(['たべろ']);
    expect(f.potential).toEqual(['たべられる']);
  });

  it('conjugates godan verbs including iku and u-stems', () => {
    const nomu = bbVerb('のむ', 'godan-mu', '');
    expect(nomu.masu).toEqual(['のみます']);
    expect(nomu.te).toEqual(['のんで']);
    expect(nomu.ta).toEqual(['のんだ']);
    expect(nomu.nai).toEqual(['のまない']);

    const iku = bbVerb('いく', 'godan-iku', 'modest=まいる');
    expect(iku.te).toEqual(['いって']);
    expect(iku.ta).toEqual(['いった']);
    expect(iku.modest).toEqual(['まいる']);

    const kau = bbVerb('かう', 'godan-u', '');
    expect(kau.nai).toEqual(['かわない']);
    expect(kau.te).toEqual(['かって']);
  });

  it('conjugates kuru, suru, and aru irregulars', () => {
    const kuru = bbVerb('くる', 'kuru-verb', '');
    expect(kuru.masu).toEqual(['きます']);
    expect(kuru.nai).toEqual(['こない']);
    expect(kuru.imperative).toEqual(['こい']);

    const suru = bbVerb('べんきょうする', 'suru-verb', 'modest=べんきょういたす');
    expect(suru.masu).toEqual(['べんきょうします']);
    expect(suru.te).toEqual(['べんきょうして']);
    expect(suru.potential).toEqual(['べんきょうできる']);
    expect(suru.modest).toEqual(['べんきょういたす']);

    const aru = bbVerb('ある', 'ある', 'stat');
    expect(aru.masu).toEqual(['あります']);
    expect(aru.nai).toEqual(['ない']);
    expect(aru.potential).toBeUndefined();
  });
});

describe('bbAdj & bbForms', () => {
  it('conjugates i-adjectives, irregular ii/yoi, and na-adjectives', () => {
    const takai = bbAdj('たかい', 'adj-i');
    expect(takai.adj_neg).toEqual(['たかくない']);
    expect(takai.adj_past).toEqual(['たかかった']);
    expect(takai.cond_ba).toEqual(['たかければ']);

    const ii = bbForms('いい', 'adj-ix', '');
    expect(ii.adj_neg).toEqual(['よくない']);
    expect(ii.adj_past).toEqual(['よかった']);

    const shizuka = bbForms('しずか', 'adj-na', '');
    expect(shizuka.adj_neg).toEqual(['しずかじゃない', 'しずかではない']);
    expect(shizuka.adj_adv).toEqual(['しずかに']);
  });

  it('builds non-empty form maps for all BUMPO_WORDS entries', () => {
    expect(BUMPO_WORDS.length).toBeGreaterThan(1000);
    for (const w of BUMPO_WORDS) {
      expect(Object.keys(w.f).length).toBeGreaterThan(0);
    }
  });
});
