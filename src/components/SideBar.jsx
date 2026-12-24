import React from 'react';
import { DeskNavIcon } from './DeskHub.jsx';
import { MochiUse } from './Icons.jsx';
import { prefetchOn } from '../utils/prefetch.js';
import { ThemeButton } from './SharedControls.jsx';

const ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'roadmap', label: 'Roadmap', load: 'roadmap' },
  { id: 'jlpt', label: 'JLPT' },
  { id: 'kana', label: 'Kana Bash', load: 'kana' },
  { id: 'progress', label: 'Ranked Progress', load: 'progress' },
  { id: 'profile', label: 'Profile' },
];

/* The desktop menu. `fixed` is for pages outside the home shell, like Kana Bash. */
export function SideBar({ current, onPick, onPrefetch, onToggleTheme, inert, fixed }) {
  return (
    <aside className={`d-side${fixed ? ' fixed' : ''}`} inert={inert ? '' : undefined}>
      <div className="d-logo">
        <MochiUse />
        <span className="jp">Mochingo</span>
      </div>
      <nav className="d-nav" aria-label="Main">
        {ITEMS.map(({ id, label, load }) => (
          <button
            key={id}
            className={`dn${id === current ? ' on' : ''}`}
            aria-current={id === current ? 'page' : undefined}
            {...(load ? prefetchOn(onPrefetch, load) : {})}
            onClick={(e) => {
              e.stopPropagation();
              onPick(id);
            }}
          >
            <DeskNavIcon name={id} />
            {label}
          </button>
        ))}
      </nav>
      <ThemeButton onToggle={onToggleTheme} showLabels />
      <p className="d-tag">
        Learn Japanese,
        <br />
        one mochi at a time.
      </p>
    </aside>
  );
}
