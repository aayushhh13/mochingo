/* Roman letters over kana, for learners who can't read them yet.
   In lesson texts, {は|wa} gives a reading by hand (particles), and spaces separate words. */
import React, { useSyncExternalStore } from 'react';
import { store } from '../../utils/storage.js';
import { split } from './romaji-text.js';

export { split };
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
    romaji.get,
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
  // a line only breaks at a space, never inside a word
  const words = [[]];
  for (const [k, r] of parts) {
    const gap = r ? -1 : k.search(/\s/);
    if (gap < 0) words.at(-1).push([k, r]);
    else {
      if (gap) words.at(-1).push([k.slice(0, gap), '']);
      words.push(k.slice(gap), []);
    }
  }
  return (
    <span className="rj">
      {words.map((word, i) =>
        typeof word === 'string' ? (
          <span key={i}>{word}</span>
        ) : (
          word.length > 0 && (
            <span key={i} className="rj-w">
              {word.map(([k, r], j) =>
                r ? (
                  <ruby key={j}>
                    {k}
                    <rt aria-hidden="true">{r}</rt>
                  </ruby>
                ) : (
                  <span key={j}>{k}</span>
                )
              )}
            </span>
          )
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
