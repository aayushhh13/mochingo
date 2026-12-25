/* Roman letters over kana, for learners who can't read them yet.
   In lesson texts, {は|wa} gives a reading by hand (particles), and spaces separate words. */
import React, { useSyncExternalStore } from 'react';
import { store } from '../../utils/storage.js';

const ROWS = {
  a: 'あいうえお', k: 'かきくけこ', s: 'さしすせそ', t: 'たちつてと', n: 'なにぬねの', h: 'はひふへほ', m: 'まみむめも',
  r: 'らりるれろ', g: 'がぎぐげご', z: 'ざじずぜぞ', d: 'だぢづでど', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ',
};
const MAP = { や: 'ya', ゆ: 'yu', よ: 'yo', わ: 'wa', を: 'o', ん: 'n', ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o' };
for (const [c, row] of Object.entries(ROWS)) [...row].forEach((k, i) => (MAP[k] = (c === 'a' ? '' : c) + 'aiueo'[i]));
Object.assign(MAP, { し: 'shi', ち: 'chi', つ: 'tsu', ふ: 'fu', じ: 'ji', ぢ: 'ji', づ: 'zu' });
const SMALL = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
const hira = (c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 96) : c);

/* 'きって' -> [['き','ki'],['っ','t'],['て','te']] */
export function split(text) {
  const out = [];
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const c = hira(chars[i]);
    const next = SMALL[hira(chars[i + 1] || '')];
    const base = MAP[c];
    if (base && next) {
      const stem = base.slice(0, -1);
      out.push([chars[i] + chars[++i], (/^(sh|ch|j)$/.test(stem) ? stem : stem + 'y') + next]);
    } else if (c === 'っ') out.push([chars[i], (MAP[hira(chars[i + 1] || '')] || '')[0] || '']);
    else if (c === 'ー') out.push([chars[i], out.length ? out.at(-1)[1].slice(-1) : '']);
    else out.push([chars[i], base || '']);
  }
  return out;
}
const TOKEN = /\{([^|}]+)\|([^}]+)\}/g;
export const plain = (text) => text.replace(TOKEN, '$1');

const KEY = 'mc:romaji';
const subs = new Set();
let on = store.get(KEY, true);
export const romaji = {
  get: () => on,
  set(v) {
    on = v;
    store.set(KEY, v);
    subs.forEach((f) => f());
  },
};
export const useRomaji = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    romaji.get
  );

/* Japanese text with roman letters on top while the switch is on */
export function J({ children: text, always }) {
  const show = useRomaji() || always;
  if (!show) return plain(text);
  const parts = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    parts.push(...split(text.slice(at, m.index)), [m[1], m[2]]);
    at = m.index + m[0].length;
  }
  parts.push(...split(text.slice(at)));
  // letters without a reading stay together, so lines break between words
  for (let i = parts.length - 1; i > 0; i--)
    if (!parts[i][1] && !parts[i - 1][1]) {
      parts[i - 1] = [parts[i - 1][0] + parts[i][0], ''];
      parts.splice(i, 1);
    }
  return (
    <span className="rj">
      {parts.map(([k, r], i) =>
        r ? (
          <ruby key={i}>
            {k}
            <rt aria-hidden="true">{r}</rt>
          </ruby>
        ) : (
          <span key={i}>{k}</span>
        )
      )}
    </span>
  );
}

export function RomajiSwitch() {
  const show = useRomaji();
  return (
    <button className={`rj-switch${show ? ' on' : ''}`} role="switch" aria-checked={show} onClick={() => romaji.set(!show)}>
      <span className="jp" lang="ja" aria-hidden="true">
        {show && <small>a</small>}あ
      </span>
      Romaji
      <i aria-hidden="true" />
    </button>
  );
}
