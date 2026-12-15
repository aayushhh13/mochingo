import { KCARDS } from '../data/kanjiData.js';
import { KAN, norm } from './japanese.js';

export const byCh = new Map();
for (const c of KCARDS) {
  if (!byCh.has(c.ch)) byCh.set(c.ch, c);
}

/* ---- word bank, built from the example words of every kanji ---- */
export const KANJI_BASH_BANK = (() => {
  const m = new Map();
  for (const c of KCARDS) {
    for (const w of c.words) {
      let e = m.get(w[0]);
      if (!e) {
        e = { w: w[0], defs: [], src: c.lvl };
        m.set(w[0], e);
      }
      if (c.lvl < e.src && e.defs.some((x) => x.r === w[1])) continue;
      const d = e.defs.find((x) => x.r === w[1] && x.m === w[2]);
      if (d) {
        if (w[3]) d.irr = true;
      } else {
        e.defs.push({ r: w[1], m: w[2], irr: !!w[3] });
      }
    }
  }
  const out = [];
  for (const e of m.values()) {
    const chars = [...e.w].filter((ch) => KAN.test(ch));
    if (!chars.length) continue;
    const lv = chars
      .map((ch) => byCh.get(ch))
      .filter((c) => c && c.lvl >= 4)
      .map((c) => c.lvl);
    e.lvl = e.src <= 3 ? e.src : lv.length ? Math.min(...lv) : e.src;
    e.kc = chars.length;
    e.ok = new Set(e.defs.flatMap((d) => d.r.split('/').map(norm)).filter(Boolean));
    out.push(e);
  }
  return out;
})();

export function findKanjiBashWord(w) {
  return KANJI_BASH_BANK.find((e) => e.w === w);
}

export function countKanjiBashByLevel(l) {
  return KANJI_BASH_BANK.filter((e) => e.lvl === l).length;
}
