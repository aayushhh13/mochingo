import { PRAW } from './prawRaw.js';
import { NRAW } from './nounRaw.js';

export { PRAW };

export const BB_FORMS = [
  ['masu', 'Polite (ます) form', 5, 'v', 'たべる → たべます'],
  ['masen', 'Polite negative (ません) form', 5, 'v', 'たべる → たべません'],
  ['mashita', 'Polite past (ました) form', 5, 'v', 'たべる → たべました'],
  ['masen_deshita', 'Polite past negative (ませんでした) form', 5, 'v', 'たべる → たべませんでした'],
  ['nai', 'Plain negative (ない) form', 5, 'v', 'のむ → のまない'],
  ['ta', 'Plain past (た) form', 5, 'v', 'のむ → のんだ'],
  ['nakatta', 'Plain past negative (なかった) form', 5, 'v', 'のむ → のまなかった'],
  ['te', 'て-form', 5, 'v', 'かく → かいて'],
  ['tai', 'Desire (たい) form', 5, 'v', 'のむ → のみたい'],
  ['mashou', 'Polite volitional (ましょう) form', 5, 'v', 'のむ → のみましょう'],
  ['adj_neg', 'Adjective negative form', 5, 'a', 'たかい → たかくない · しずか → しずかじゃない'],
  ['adj_past', 'Adjective past form', 5, 'a', 'たかい → たかかった · しずか → しずかだった'],
  ['adj_te', 'Adjective て-form', 5, 'a', 'たかい → たかくて · しずか → しずかで'],
  ['adj_adv', 'Adjective adverbial form', 5, 'a', 'たかい → たかく · しずか → しずかに'],
  ['n_desu', 'Polite (です) form', 5, 'n', 'がくせい → がくせいです'],
  ['n_janai_desu', 'Polite negative (じゃないです) form', 5, 'n', 'がくせい → がくせいじゃないです'],
  ['n_deshita', 'Polite past (でした) form', 5, 'n', 'がくせい → がくせいでした'],
  ['n_janakatta_desu', 'Polite past negative (じゃなかったです) form', 5, 'n', 'がくせい → がくせいじゃなかったです'],
  ['n_de', 'で-form (noun)', 5, 'n', 'がくせい → がくせいで'],
  ['potential', 'Potential form', 4, 'v', 'のむ → のめる'],
  ['volitional', 'Volitional form', 4, 'v', 'のむ → のもう'],
  ['imperative', 'Imperative form', 4, 'v', 'のむ → のめ'],
  ['prohibitive', 'Prohibitive (な) form', 4, 'v', 'のむ → のむな'],
  ['passive', 'Passive form', 4, 'v', 'のむ → のまれる'],
  ['causative', 'Causative form', 4, 'v', 'のむ → のませる'],
  ['causative_passive', 'Causative-passive form', 4, 'v', 'のむ → のませられる / のまされる'],
  ['cond_ba', 'Conditional ば-form', 4, 'va', 'のむ → のめば · たかい → たかければ'],
  ['cond_tara', 'Conditional たら-form', 4, 'vaa', 'のむ → のんだら'],
  ['n_da', 'Plain (だ) form', 4, 'n', 'がくせい → がくせいだ'],
  ['n_janai', 'Plain negative (じゃない) form', 4, 'n', 'がくせい → がくせいじゃない'],
  ['n_datta', 'Plain past (だった) form', 4, 'n', 'がくせい → がくせいだった'],
  ['n_janakatta', 'Plain past negative (じゃなかった) form', 4, 'n', 'がくせい → がくせいじゃなかった'],
  ['n_deshou', 'Polite probable (でしょう) form', 4, 'n', 'がくせい → がくせいでしょう'],
  ['n_nara', 'Conditional なら form', 4, 'n', 'がくせい → がくせいなら'],
  ['zu', 'ず-form (ずに)', 3, 'v', 'のむ → のまずに'],
  ['nakereba', 'Negative conditional (なければ) form', 3, 'vaa', 'のむ → のまなければ'],
  ['masu_stem', 'Masu-stem (連用形)', 3, 'v', 'のむ → のみ'],
  ['honorific_passive', 'Honorific passive form', 3, 'v', 'くる → こられる'],
  ['modest', 'Modest (丁重語) form', 3, 'v', 'する → いたす'],
  ['mai', 'まい-form', 2, 'v', 'いく → いくまい'],
  ['beki', 'べき-form', 2, 'v', 'いく → いくべき'],
  ['zaru', 'ざる-form', 2, 'v', 'いく → いかざる'],
  ['dearu', 'である style', 2, 'n', 'がくせい → がくせいである'],
  ['n_neg', 'Colloquial ん-negative', 2, 'v', 'しる → しらん'],
  ['contraction_kerya', 'Colloquial contraction (けりゃ)', 2, 'va', 'いく → いかなけりゃ · たかい → たかけりゃ'],
  ['contraction_ja', 'Colloquial contraction (じゃ)', 2, 'n', 'がくせい → がくせいじゃ'],
  ['contraction_cha', 'Colloquial contraction (ちゃ)', 2, 'v', 'たべる → たべちゃ · のむ → のんじゃ'],
];

/* hint examples for the forms that nouns share with verbs and adjectives */
const BB_NOUN_EX = {
  cond_tara: 'がくせい → がくせいだったら',
  nakereba: 'がくせい → がくせいでなければ',
};
export const formExample = (key, kind, forms = FORMS_MAP) =>
  (kind === 'n' && BB_NOUN_EX[key]) || forms.get(key).ex;

export const BB_ROWS = {
  u: 'わいえお',
  ku: 'かきけこ',
  gu: 'がぎげご',
  su: 'さしせそ',
  tsu: 'たちてと',
  nu: 'なにねの',
  bu: 'ばびべぼ',
  mu: 'まみめも',
  ru: 'らりれろ',
};

export const BB_END = {
  u: 'う',
  ku: 'く',
  gu: 'ぐ',
  su: 'す',
  tsu: 'つ',
  nu: 'ぬ',
  bu: 'ぶ',
  mu: 'む',
  ru: 'る',
};

export const BB_STAT = [
  'potential',
  'volitional',
  'imperative',
  'prohibitive',
  'passive',
  'causative',
  'causative_passive',
  'tai',
  'mashou',
  'honorific_passive',
];

export const BB_HON = [
  'potential',
  'passive',
  'causative',
  'causative_passive',
  'honorific_passive',
  'tai',
  'volitional',
  'mashou',
];

export const BB_HUM = [
  'potential',
  'passive',
  'causative',
  'causative_passive',
  'honorific_passive',
  'imperative',
  'prohibitive',
];

export const BB_ARU_X = ['zu', 'zaru', 'n_neg', 'mai'];

export function bbVerb(w, cls, note) {
  const o = {};
  const W = w;
  if (cls === 'suru-verb') {
    const s = W.slice(0, -2);
    Object.assign(o, {
      masu: [s + 'します'],
      masen: [s + 'しません'],
      mashita: [s + 'しました'],
      masen_deshita: [s + 'しませんでした'],
      nai: [s + 'しない'],
      ta: [s + 'した'],
      nakatta: [s + 'しなかった'],
      te: [s + 'して'],
      tai: [s + 'したい'],
      mashou: [s + 'しましょう'],
      potential: [s + 'できる'],
      volitional: [s + 'しよう'],
      imperative: [s + 'しろ', s + 'せよ'],
      prohibitive: [s + 'するな'],
      passive: [s + 'される'],
      causative: [s + 'させる'],
      causative_passive: [s + 'させられる'],
      cond_ba: [s + 'すれば'],
      cond_tara: [s + 'したら'],
      zu: [s + 'せずに', s + 'せず'],
      nakereba: [s + 'しなければ'],
      masu_stem: [s + 'し'],
      honorific_passive: [s + 'される'],
      mai: [s + 'しまい', s + 'すまい', s + 'するまい'],
      beki: [s + 'するべき', s + 'すべき'],
      zaru: [s + 'せざる'],
      n_neg: [s + 'せん'],
      contraction_kerya: [s + 'しなけりゃ'],
      contraction_cha: [s + 'しちゃ'],
    });
  } else if (cls === 'kuru-verb') {
    Object.assign(o, {
      masu: ['きます'],
      masen: ['きません'],
      mashita: ['きました'],
      masen_deshita: ['きませんでした'],
      nai: ['こない'],
      ta: ['きた'],
      nakatta: ['こなかった'],
      te: ['きて'],
      tai: ['きたい'],
      mashou: ['きましょう'],
      potential: ['こられる'],
      volitional: ['こよう'],
      imperative: ['こい'],
      prohibitive: ['くるな'],
      passive: ['こられる'],
      causative: ['こさせる'],
      causative_passive: ['こさせられる'],
      cond_ba: ['くれば'],
      cond_tara: ['きたら'],
      zu: ['こずに', 'こず'],
      nakereba: ['こなければ'],
      masu_stem: ['き'],
      honorific_passive: ['こられる'],
      mai: ['こまい', 'くるまい'],
      beki: ['くるべき'],
      zaru: ['こざる'],
      n_neg: ['こん'],
      contraction_kerya: ['こなけりゃ'],
      contraction_cha: ['きちゃ'],
    });
  } else if (cls === 'ichidan' || cls === 'zuru-verb' || cls === 'ichidan-kureru') {
    const s = cls === 'zuru-verb' ? W.slice(0, -2) + 'じ' : W.slice(0, -1);
    Object.assign(o, {
      masu: [s + 'ます'],
      masen: [s + 'ません'],
      mashita: [s + 'ました'],
      masen_deshita: [s + 'ませんでした'],
      nai: [s + 'ない'],
      ta: [s + 'た'],
      nakatta: [s + 'なかった'],
      te: [s + 'て'],
      tai: [s + 'たい'],
      mashou: [s + 'ましょう'],
      potential: [s + 'られる'],
      volitional: [s + 'よう'],
      imperative: [cls === 'ichidan-kureru' ? s : s + 'ろ'],
      prohibitive: [W + 'な'],
      passive: [s + 'られる'],
      causative: [s + 'させる'],
      causative_passive: [s + 'させられる'],
      cond_ba: [s + 'れば'],
      cond_tara: [s + 'たら'],
      zu: [s + 'ずに', s + 'ず'],
      nakereba: [s + 'なければ'],
      masu_stem: [s],
      honorific_passive: [s + 'られる'],
      mai: [s + 'まい', W + 'まい'],
      beki: [W + 'べき'],
      zaru: [s + 'ざる'],
      n_neg: [s + 'ん'],
      contraction_kerya: [s + 'なけりゃ'],
      contraction_cha: [s + 'ちゃ'],
    });
    if (cls === 'ichidan-kureru') o.imperative = [W.slice(0, -1)];
    if (cls === 'zuru-verb') {
      o.prohibitive = [W + 'な'];
      o.mai = [s + 'まい', W + 'まい'];
      o.beki = [W + 'べき'];
    }
  } else if (cls === 'ある') {
    const s = W.slice(0, -2);
    Object.assign(o, {
      masu: [s + 'あります'],
      masen: [s + 'ありません'],
      mashita: [s + 'ありました'],
      masen_deshita: [s + 'ありませんでした'],
      nai: [s + 'ない'],
      ta: [s + 'あった'],
      nakatta: [s + 'なかった'],
      te: [s + 'あって'],
      cond_ba: [s + 'あれば'],
      cond_tara: [s + 'あったら'],
      nakereba: [s + 'なければ'],
      masu_stem: [s + 'あり'],
      beki: [s + 'あるべき'],
      contraction_kerya: [s + 'なけりゃ'],
      contraction_cha: [s + 'あっちゃ'],
    });
  } else {
    let k = cls.replace('godan-', '').replace('(special)', '');
    const special = cls === 'godan-u(special)';
    const iku = k === 'iku';
    const aru = k === 'aru';
    if (iku) k = 'ku';
    if (aru) k = 'ru';
    const r = BB_ROWS[k];
    const s = W.slice(0, -1);
    const A = s + r[0];
    const I = s + r[1];
    const E = s + r[2];
    const O = s + r[3];
    let teF;
    if (special) teF = s + 'うて';
    else if (iku) teF = s + 'って';
    else if (k === 'u' || k === 'tsu' || k === 'ru') teF = s + 'って';
    else if (k === 'ku') teF = s + 'いて';
    else if (k === 'gu') teF = s + 'いで';
    else if (k === 'su') teF = s + 'して';
    else teF = s + 'んで';
    const taF = teF.slice(0, -1) + (teF.endsWith('で') ? 'だ' : 'た');
    const chaF = teF.endsWith('で') ? teF.slice(0, -1) + 'じゃ' : teF.slice(0, -1) + 'ちゃ';
    Object.assign(o, {
      masu: [I + 'ます'],
      masen: [I + 'ません'],
      mashita: [I + 'ました'],
      masen_deshita: [I + 'ませんでした'],
      nai: [A + 'ない'],
      ta: [taF],
      nakatta: [A + 'なかった'],
      te: [teF],
      tai: [I + 'たい'],
      mashou: [I + 'ましょう'],
      potential: [E + 'る'],
      volitional: [O + 'う'],
      imperative: [E],
      prohibitive: [W + 'な'],
      passive: [A + 'れる'],
      causative: [A + 'せる'],
      causative_passive: k === 'su' ? [A + 'せられる'] : [A + 'せられる', A + 'される'],
      cond_ba: [E + 'ば'],
      cond_tara: [taF + 'ら'],
      zu: [A + 'ずに', A + 'ず'],
      nakereba: [A + 'なければ'],
      masu_stem: [I],
      honorific_passive: [A + 'れる'],
      mai: [W + 'まい'],
      beki: [W + 'べき'],
      zaru: [A + 'ざる'],
      n_neg: [A + 'ん'],
      contraction_kerya: [A + 'なけりゃ'],
      contraction_cha: [chaF],
    });
    if (special) {
      o.ta = [s + 'うた'];
      o.cond_tara = [s + 'うたら'];
      o.contraction_cha = [s + 'うちゃ'];
    }
    if (aru) {
      o.masu = [s + 'います'];
      o.masen = [s + 'いません'];
      o.mashita = [s + 'いました'];
      o.masen_deshita = [s + 'いませんでした'];
      o.imperative = [s + 'い'];
      o.masu_stem = [s + 'い'];
      o.tai = [s + 'いたい'];
      o.mashou = [s + 'いましょう'];
    }
  }
  const drop = (keys) => {
    for (const x of keys) delete o[x];
  };
  if (note === 'stat') drop(BB_STAT);
  if (note === 'hon') drop(BB_HON);
  if (note === 'hum') drop(BB_HUM);
  const m = /^modest=(.+)$/.exec(note || '');
  if (m) o.modest = [m[1]];
  return o;
}

export function bbAdj(w, cls) {
  const o = {};
  if (cls === 'adj-na') {
    Object.assign(o, {
      adj_neg: [w + 'じゃない', w + 'ではない'],
      adj_past: [w + 'だった'],
      adj_te: [w + 'で'],
      adj_adv: [w + 'に'],
      cond_tara: [w + 'だったら'],
      nakereba: [w + 'でなければ', w + 'じゃなければ'],
      dearu: [w + 'である'],
      contraction_ja: [w + 'じゃ'],
    });
  } else {
    const s = cls === 'adj-ix' ? w.replace(/いい$|よい$/, 'よ') : w.slice(0, -1);
    Object.assign(o, {
      adj_neg: [s + 'くない'],
      adj_past: [s + 'かった'],
      adj_te: [s + 'くて'],
      adj_adv: [s + 'く'],
      cond_ba: [s + 'ければ'],
      cond_tara: [s + 'かったら'],
      nakereba: [s + 'くなければ'],
      contraction_kerya: [s + 'けりゃ'],
    });
  }
  return o;
}

/* Nouns (and pronouns) before the copula. Each form lists every accepted answer:
   じゃ and では are both fine, and the 〜ありません style is accepted for the negatives. */
export function bbNoun(w) {
  return {
    n_desu: [w + 'です'],
    n_janai_desu: [w + 'じゃないです', w + 'ではないです', w + 'じゃありません', w + 'ではありません'],
    n_deshita: [w + 'でした'],
    n_janakatta_desu: [
      w + 'じゃなかったです',
      w + 'ではなかったです',
      w + 'じゃありませんでした',
      w + 'ではありませんでした',
    ],
    n_de: [w + 'で'],
    n_da: [w + 'だ'],
    n_janai: [w + 'じゃない', w + 'ではない'],
    n_datta: [w + 'だった'],
    n_janakatta: [w + 'じゃなかった', w + 'ではなかった'],
    n_deshou: [w + 'でしょう'],
    n_nara: [w + 'なら', w + 'ならば'],
    cond_tara: [w + 'だったら'],
    nakereba: [w + 'でなければ', w + 'じゃなければ'],
    dearu: [w + 'である'],
    contraction_ja: [w + 'じゃ'],
  };
}

export function bbForms(w, cls, note) {
  if (cls === 'noun') return bbNoun(w);
  return /^adj-/.test(cls) ? bbAdj(w, cls) : bbVerb(w, cls, note);
}

export const FORMS_MAP = new Map(
  BB_FORMS.map((f) => [f[0], { k: f[0], name: f[1], lvl: f[2], ex: f[4] }])
);

export const BUMPO_WORDS = [...PRAW, ...NRAW].map((r) => ({
  lvl: r[0],
  id: r[1],
  w: r[2],
  kj: r[3],
  cls: r[4],
  m: r[5],
  kind: r[4] === 'noun' ? 'n' : r[4] === 'adj-na' ? 'na' : /^adj-/.test(r[4]) ? 'i' : 'v',
  f: bbForms(r[2], r[4], r[6]),
}));
