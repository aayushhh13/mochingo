import { describe, expect, it } from 'vitest';
import { BUMPO_WORDS, FORMS_MAP, bbAdj, bbForms, bbVerb, formExample } from '../data/bumpoData.js';
import { CARDS } from '../data/vocabData.js';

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

describe('noun forms', () => {
  const gakusei = bbForms('がくせい', 'noun', '');

  it('builds the です family with every accepted answer', () => {
    expect(gakusei.n_desu).toEqual(['がくせいです']);
    expect(gakusei.n_deshita).toEqual(['がくせいでした']);
    expect(gakusei.n_janai_desu).toEqual([
      'がくせいじゃないです',
      'がくせいではないです',
      'がくせいじゃありません',
      'がくせいではありません',
    ]);
    expect(gakusei.n_janakatta_desu).toEqual([
      'がくせいじゃなかったです',
      'がくせいではなかったです',
      'がくせいじゃありませんでした',
      'がくせいではありませんでした',
    ]);
    expect(gakusei.n_de).toEqual(['がくせいで']);
  });

  it('builds the plain forms and the extra forms', () => {
    expect(gakusei.n_da).toEqual(['がくせいだ']);
    expect(gakusei.n_janai).toEqual(['がくせいじゃない', 'がくせいではない']);
    expect(gakusei.n_datta).toEqual(['がくせいだった']);
    expect(gakusei.n_janakatta).toEqual(['がくせいじゃなかった', 'がくせいではなかった']);
    expect(gakusei.n_deshou).toEqual(['がくせいでしょう']);
    expect(gakusei.n_nara).toEqual(['がくせいなら', 'がくせいならば']);
    expect(gakusei.cond_tara).toEqual(['がくせいだったら']);
    expect(gakusei.nakereba).toEqual(['がくせいでなければ', 'がくせいじゃなければ']);
    expect(gakusei.dearu).toEqual(['がくせいである']);
    expect(gakusei.contraction_ja).toEqual(['がくせいじゃ']);
  });

  it('works for katakana and one-letter nouns', () => {
    expect(bbForms('テレビ', 'noun', '').n_deshita).toEqual(['テレビでした']);
    expect(bbForms('め', 'noun', '').n_janai_desu[0]).toBe('めじゃないです');
  });

  it('adds nouns to the word list without touching verbs and adjectives', () => {
    const nouns = BUMPO_WORDS.filter((w) => w.kind === 'n');
    expect(nouns.length).toBeGreaterThan(2000);
    expect(new Set(BUMPO_WORDS.map((w) => w.id)).size).toBe(BUMPO_WORDS.length);
    for (const n of nouns) {
      expect(n.f.n_desu).toEqual([n.w + 'です']);
      expect(n.cls).toBe('noun');
    }
    expect(BUMPO_WORDS.find((w) => w.id === '5-55').f.masu).toEqual(['あけます']);
    expect(nouns.some((n) => n.w === 'がくせい')).toBe(true);
    expect(new Set(nouns.map((n) => n.lvl))).toEqual(new Set([2, 3, 4, 5]));
  });

  it('uses real card ids from the vocabulary list', () => {
    const ids = new Set(CARDS.map((c) => c.id));
    for (const n of BUMPO_WORDS.filter((w) => w.kind === 'n')) {
      expect(ids.has(n.id)).toBe(true);
    }
  });

  it('every noun form has a name, a level and an example pattern', () => {
    for (const k of Object.keys(gakusei)) {
      expect(FORMS_MAP.get(k), k).toBeTruthy();
      expect(formExample(k, 'n'), k).toContain('がくせい');
      expect(formExample(k, 'v')).toBe(FORMS_MAP.get(k).ex);
    }
  });
});
