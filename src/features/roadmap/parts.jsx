/* Small pictures shared by the roadmap screens */
import React from 'react';
import { CITIES, LESSONS } from './data/cities.js';

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  mic: 'M12 3.500a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21'
};

export const Icon = ({ name }) => (
  <svg className="rm-ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

export const Ja = ({ children }) => (
  <span className="jp" lang="ja">
    {children}
  </span>
);

/* Six short bars, one for each lesson or step */
export function Bars({ count, done, label }) {
  return (
    <div className="rm-bars" role="img" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i < done ? 'on' : ''} />
      ))}
    </div>
  );
}

/* The circle around Mochi at the end of a lesson */
export function LessonRing({ done }) {
  return (
    <svg
      className="rm-ring"
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${done} of ${LESSONS} lessons done`}
    >
      {Array.from({ length: LESSONS }, (_, i) => (
        <circle
          key={i}
          cx="60"
          cy="60"
          r="50"
          className={i < done ? 'on' : ''}
          strokeDasharray="42 272.2"
          transform={`rotate(${i * 60 - 85} 60 60)`}
        />
      ))}
      <svg x="27" y="35" width="66" height="50" viewBox="0 0 800 610">
        <use href="#mochi" width="800" height="610" />
      </svg>
    </svg>
  );
}

/* The station stamp you earn with a city review */
export function Stamp({ city }) {
  const { name, kanji } = CITIES[city];
  return (
    <svg className="rm-stamp" viewBox="0 0 200 200" role="img" aria-label={`${name} station stamp`}>
      <g transform="rotate(-9 100 100)" fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="92" strokeWidth="7" />
        <circle cx="100" cy="100" r="80" strokeWidth="2.5" />
        <path d="M26 128h148M44 146h112" strokeWidth="3" />
        <path d="M46 62l26-26 18 20 14-14 28 34" strokeWidth="4" strokeLinejoin="round" />
      </g>
      <g transform="rotate(-9 100 100)" fill="currentColor" textAnchor="middle">
        <text x="100" y="117" fontSize={kanji.length > 2 ? 36 : 46} className="jp" lang="ja">
          {kanji}
        </text>
        <text x="100" y="143" fontSize="15">
          {name}
        </text>
      </g>
    </svg>
  );
}
