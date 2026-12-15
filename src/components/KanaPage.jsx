import React, { useRef } from 'react';
import { useInert } from '../hooks/useInert.js';
import { AppHeader } from './SharedControls.jsx';
import { MochiUse } from './Icons.jsx';

export function KanaPage({ active, onGoMenu }) {
  const ref = useRef(null);
  useInert(ref, !active);

  return (
    <main className="app" id="kaapp" ref={ref} hidden={!active}>
      <AppHeader logo="あ" sub="Hiragana and Katakana" />
      <section className="soon">
        <div className="soon-mochi" aria-hidden="true">
          <MochiUse />
        </div>
        <span className="d-pill">Coming soon</span>
        <h2 className="jp">ひらがな・カタカナ</h2>
        <p>
          Hiragana and katakana practice is on its way: stroke order, sound matching and quick
          drills to get every kana sorted before you start on words.
        </p>
        <button className="cta" id="kaHome" onClick={onGoMenu}>
          Back to home
        </button>
      </section>
    </main>
  );
}
