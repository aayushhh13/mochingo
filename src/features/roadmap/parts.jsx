/* Small pictures shared by the roadmap screens */
import React from 'react';
import { CITIES } from './data/cities.js';

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  memo: 'M6 3.500h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6zM6 3.500v17M3.500 8H6M3.500 12H6M3.500 16H6M10 8.500h5M10 12.500h5',
  map: 'M3.500 6l5.500-2 6 2 5.500-2v14l-5.500 2-6-2-5.500 2zM9 4v14M15 6v14',
  pin: 'M12 21q-7-7.500-7-12a7 7 0 0 1 14 0q0 4.500-7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  pen: 'M4 20l1-4.500L16.500 4a2.100 2.100 0 0 1 3 3L8 18.500zM14.500 6l3 3',
  search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20',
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

/* Short bars, one for each lesson */
export function Bars({ count, done, label }) {
  return (
    <div className="rm-bars" role="img" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} className={i < done ? 'on' : ''} />
      ))}
    </div>
  );
}

/* The circle around Mochi at the end of a lesson: one arc for each lesson of the stop */
export function LessonRing({ done, count }) {
  const step = 360 / count;
  const arc = ((step - 21) / 360) * 2 * Math.PI * 50;
  return (
    <svg className="rm-ring" viewBox="0 0 120 120" role="img" aria-label={`${done} of ${count} lessons done`}>
      {Array.from({ length: count }, (_, i) => (
        <circle
          key={i}
          cx="60"
          cy="60"
          r="50"
          className={i < done ? 'on' : ''}
          strokeDasharray={`${arc} 400`}
          transform={`rotate(${i * step - 90 + 10.5} 60 60)`}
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
