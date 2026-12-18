import React, { useRef } from 'react';
import { useInert } from '../hooks/useInert.js';
import { AppHeader } from './SharedControls.jsx';
import { MochiUse } from './Icons.jsx';

const COPY = {
  quiz: { logo: '?', title: 'Mochi Quizz', sub: 'Short quizzes that mix vocab and kanji.' },
  mock: { logo: 'N', title: 'JLPT Mock tests', sub: 'Timed practice papers in the real exam format.' },
};

export function ComingSoonPage({ kind, active, onGoMenu }) {
  const ref = useRef(null);
  useInert(ref, !active);
  const copy = COPY[kind] || COPY.quiz;

  return (
    <main className="app soon-app" id={`${kind}app`} ref={ref} hidden={!active}>
      <AppHeader logo={copy.logo} sub={copy.title} onMenu={onGoMenu} menuBtnId={`${kind}MenuBtn`} />
      <section className="panel soon-card">
        <div className="soon-mochi" aria-hidden="true">
          <MochiUse />
        </div>
        <h2 className="soon-title">{copy.title}</h2>
        <p className="soon-msg">This feature will be available soon.</p>
        <p className="soon-sub">{copy.sub}</p>
        <button className="d-btn dark soon-back" onClick={onGoMenu}>
          Back to home
        </button>
      </section>
    </main>
  );
}
