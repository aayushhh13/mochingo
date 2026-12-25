/* Small drawings for the shops and the souvenir shelf */
import React from 'react';
import { drawItem } from './ItemArt.jsx';

const L = { stroke: '#4a2312', strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' };
const ART = {
  crab: (
    <>
      <path d="M22 62l-12 12M28 70l-8 14M78 62l12 12M72 70l8 14" fill="none" {...L} />
      <path d="M22 50q-14-8-12-26 8 0 10 8 6-8 12-4-2 14-6 20zM78 50q14-8 12-26-8 0-10 8-6-8-12-4 2 14 6 20z" fill="#f0573f" {...L} />
      <ellipse cx="50" cy="60" rx="31" ry="21" fill="#ff7a5c" {...L} />
      <path d="M42 42v-8M58 42v-8" {...L} />
      <circle cx="42" cy="31" r="5" fill="#fff" {...L} /><circle cx="58" cy="31" r="5" fill="#fff" {...L} />
      <path d="M42 62q8 7 16 0" fill="none" {...L} />
    </>
  ),
  fish: (
    <>
      <path d="M70 52l20-16v32z" fill="#4f8fc4" {...L} />
      <ellipse cx="44" cy="52" rx="34" ry="19" fill="#74b6e3" {...L} />
      <path d="M36 42q8 10 0 20M52 44q6 8 0 16" fill="none" {...L} />
      <circle cx="24" cy="48" r="3.500" fill="#4a2312" />
    </>
  ),
  tea: (
    <>
      <path d="M36 20q-6 7 0 13M52 16q-6 8 0 15M66 20q-6 7 0 13" fill="none" {...L} stroke="#c9a88f" />
      <path d="M24 42h52l-5 38q-1 6-7 6H36q-6 0-7-6z" fill="#7fbf6b" {...L} />
      <ellipse cx="50" cy="42" rx="26" ry="7" fill="#d6e8a0" {...L} />
      <path d="M29 60h42" {...L} stroke="#fffaf0" strokeWidth="6" />
    </>
  ),
  apple: (
    <>
      <path d="M50 34q-30-12-32 18 2 34 24 34 8-3 16 0 22 0 24-34-2-30-32-18z" fill="#f0573f" {...L} />
      <path d="M50 34q0-12 6-18" fill="none" {...L} />
      <path d="M57 22q12-10 20-2-8 10-20 2z" fill="#7fbf6b" {...L} />
    </>
  ),
  lamp: (
    <>
      <path d="M38 24q12-14 24 0" fill="none" {...L} />
      <path d="M32 26h36l6 10H26zM28 78h44v8H28z" fill="#b5703c" {...L} />
      <path d="M31 36h38v42H31z" fill="#ffe08a" {...L} />
      <path d="M50 48q12 12 0 24-12-12 0-24z" fill="#ff9a52" {...L} />
    </>
  ),
  book: (
    <>
      <path d="M20 26q16-6 30 4 14-10 30-4v50q-16-6-30 4-14-10-30-4z" fill="#fffaf0" {...L} />
      <path d="M50 30v50M28 40q8-2 14 2M28 52q8-2 14 2M58 42q6-4 14-2M58 54q6-4 14-2" fill="none" {...L} strokeWidth="3" />
    </>
  ),
  ticket: (
    <>
      <path d="M12 34h76v12q-7 4 0 12v12H12V58q7-6 0-12z" fill="#ff9a52" transform="rotate(-8 50 52)" {...L} />
      <path d="M36 38v36M46 48h28M46 60h20" transform="rotate(-8 50 52)" {...L} strokeWidth="3" />
    </>
  ),
  bento: (
    <>
      <rect x="14" y="30" width="72" height="50" rx="9" fill="#3a3030" {...L} />
      <rect x="21" y="37" width="28" height="36" rx="5" fill="#fffaf0" {...L} strokeWidth="3" />
      <circle cx="35" cy="55" r="5" fill="#e2452f" />
      <rect x="54" y="37" width="25" height="15" rx="4" fill="#ffd257" {...L} strokeWidth="3" />
      <rect x="54" y="57" width="25" height="16" rx="4" fill="#7fbf6b" {...L} strokeWidth="3" />
    </>
  ),
};
export const Thing = ({ art }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    {ART[art] || drawItem(art)}
  </svg>
);

/* A souvenir: a lucky charm in the colour of its city */
const GIFT = { 'Paper crab': 'crab', 'Little lamp': 'lamp', 'Old ticket': 'ticket', 'Red apple': 'apple' };
const CHARM = ['#ff9a52', '#8fd6c2', '#f7a8b8', '#ffd257', '#9ec9ef', '#c3a6e6'];
export function Souvenir({ name, kanji, n = 0 }) {
  return (
    <svg className="sv" viewBox="0 0 100 100" role="img" aria-label={name}>
      {GIFT[name] ? (
        ART[GIFT[name]]
      ) : (
        <>
          <path d="M50 26q-18-14-14-20 8-6 14 8 6-14 14-8 4 6-14 20z" fill="none" {...L} stroke="#c8392b" />
          <path d="M32 26h36l9 12v52H23V38z" fill={CHARM[n % CHARM.length]} {...L} />
          <rect x="35" y="40" width="30" height="42" rx="4" fill="#fffaf0" {...L} strokeWidth="3" />
          {[...kanji].slice(0, 2).map((c, i, all) => (
            <text key={c + i} x="50" y={all.length > 1 ? 58 + i * 18 : 68} textAnchor="middle" fontSize="17" fontWeight="900" fill="#4a2312" className="jp">
              {c}
            </text>
          ))}
        </>
      )}
    </svg>
  );
}
