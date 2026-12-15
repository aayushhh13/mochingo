import React, { useRef } from 'react';
import { useInert } from '../hooks/useInert.js';
import { AppHeader, ProfileSections } from './SharedControls.jsx';
import { MochiUse } from './Icons.jsx';

export function ProfilePage({ active, theme, onToggleTheme }) {
  const ref = useRef(null);
  useInert(ref, !active);

  return (
    <main className="app" id="abapp" ref={ref} hidden={!active}>
      <AppHeader logo="私" sub="Profile and about" />
      <section className="panel ab-card ab-me">
        <div className="ab-av" aria-hidden="true">
          <MochiUse />
        </div>
        <div>
          <h2 className="jp">Guest learner</h2>
          <p>Your progress is saved on this device.</p>
        </div>
      </section>
      <ProfileSections
        theme={theme}
        onToggleTheme={onToggleTheme}
        themeBtnId="abTheme"
        exportBtnId="abExport"
        vocabCountId="abV"
        kanjiCountId="abK"
      />
    </main>
  );
}
