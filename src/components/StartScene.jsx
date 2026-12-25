import React, { useEffect, useState } from 'react';

/* The little play on the start and login pages: hiragana sneak around while Mochi is not looking.
   Everything is drawn in the units of Mochi's own picture (800 x 610). The ground is at y = 566. */

// [act, beat, how long in ms]
const SCRIPT = [
  ['rest', '', 2200],
  ['push', 'in', 3600], // か pushes お along
  ['push', 'caught', 420],
  ['push', 'gone', 2000], // Mochi looks: nobody there
  ['rest', '', 2600],
  ['peek', 'up', 2300], // they peek out from behind Mochi
  ['peek', 'duck', 1300], // Mochi moves: they hide
  ['peek', 'again', 1900],
  ['peek', 'duck', 1100],
  ['rest', '', 2400],
  ['sneak', 'one', 1400], // “Daruma-san ga koronda”: they may only move while Mochi looks away
  ['sneak', 'stop-one', 1300],
  ['sneak', 'two', 1400],
  ['sneak', 'stop-two', 1600],
  ['sneak', 'run', 1500],
];
let place = 0; // kept here, so going from the start page to log in does not restart the play

const LOOK = {
  'push caught': 'right',
  'push gone': 'right',
  'peek duck': 'wiggle',
  'sneak stop-one': 'left',
  'sneak stop-two': 'left',
  'sneak run': 'laugh',
};

const KANA = {
  か: { fill: '#f0647c', eyes: [-34, 18, -118] },
  お: { fill: '#ffd257', eyes: [-30, 20, -122] },
  さ: { fill: '#ffb3c0', eyes: [-24, 26, -128] },
  く: { fill: '#8fd6c2', eyes: [-26, 20, -124], hand: 'translate(-34 34)' },
  ら: { fill: '#ffd257', eyes: [-24, 26, -108] },
  // shopkeepers and friends on the roadmap
  ぺ: { fill: '#8fd6c2', eyes: [-30, 10, -152] },
  ほ: { fill: '#ffb3c0', eyes: [-26, 22, -122] },
  つ: { fill: '#9ec9ef', eyes: [-30, 18, -176] },
  け: { fill: '#ffd257', eyes: [-26, 22, -122] },
  ば: { fill: '#c3a6e6', eyes: [-26, 22, -122] },
  ゆ: { fill: '#f0647c', eyes: [-26, 22, -122] },
  と: { fill: '#a5cf6a', eyes: [-26, 22, -122] },
  い: { fill: '#ff9a52', eyes: [-26, 22, -122] },
  れ: { fill: '#8fd6c2', eyes: [-26, 22, -122] },
  り: { fill: '#ffb3c0', eyes: [-26, 22, -122] },
  ね: { fill: '#9ec9ef', eyes: [-26, 22, -122] },
  き: { fill: '#ffd257', eyes: [-26, 22, -122] },
  ま: { fill: '#c3a6e6', eyes: [-26, 22, -122] },
  わ: { fill: '#f0647c', eyes: [-26, 22, -122] },
  て: { fill: '#a5cf6a', eyes: [-26, 22, -122] },
  だ: { fill: '#ff9a52', eyes: [-26, 22, -122] },
  が: { fill: '#8fd6c2', eyes: [-26, 22, -122] },
  す: { fill: '#ffb3c0', eyes: [-26, 22, -122] },
  そ: { fill: '#9ec9ef', eyes: [-26, 22, -122] },
  も: { fill: '#ffd257', eyes: [-26, 22, -122] },
  で: { fill: '#c3a6e6', eyes: [-26, 22, -122] },
  し: { fill: '#f0647c', eyes: [-26, 22, -122] },
  た: { fill: '#a5cf6a', eyes: [-26, 22, -122] },
  う: { fill: '#ff9a52', eyes: [-26, 22, -122] },
  み: { fill: '#8fd6c2', eyes: [-26, 22, -122] },
  は: { fill: '#ffb3c0', eyes: [-26, 22, -122] },
  こ: { fill: '#9ec9ef', eyes: [-26, 22, -122] },
};
export const FACES = Object.keys(KANA).join('');

/* One hiragana with eyes, hands and legs. It stands on (0, 0). */
export function Kana({ ch, pose, i = 0 }) {
  const { fill, eyes, hand } = KANA[ch];
  const [a, b, y] = eyes;
  return (
    <g className={`kx ${pose}`} style={{ '--i': i }}>
      <g className="kx-leg l">
        <path d="M-28 -46V-10" />
        <ellipse cx="-34" cy="-7" rx="19" ry="10" />
      </g>
      <g className="kx-leg r">
        <path d="M28 -46V-10" />
        <ellipse cx="22" cy="-7" rx="19" ry="10" />
      </g>
      <g className="kx-top">
        <g className="kx-arm l">
          <path d="M-64 -104q-22 4 -36 24" />
          <circle cx="-102" cy="-77" r="12" fill={fill} />
        </g>
        <g transform={hand}>
          <g className="kx-arm r">
            <path d="M64 -104q22 4 36 24" />
            <circle cx="102" cy="-77" r="12" fill={fill} />
          </g>
        </g>
        <text className="jp" lang="ja" textAnchor="middle" y="-56" fill={fill}>
          {ch}
        </text>
        <g className="kx-eyes">
          {[a, b].map((x) => (
            <g key={x}>
              <circle cx={x} cy={y} r="19" fill="#fff" stroke="#4A2312" strokeWidth="7" />
              <circle className="kx-pupil" cx={x} cy={y} r="8.500" fill="#4A2312" />
            </g>
          ))}
        </g>
      </g>
    </g>
  );
}

const LINE = { stroke: '#4A2312', strokeLinejoin: 'round', strokeLinecap: 'round' };

/* The same Mochi as everywhere else, in parts, so the face can turn and blink */
function Mochi({ look = '' }) {
  return (
    <g className={`mo ${look}`} transform="translate(-150 -295)">
      <ellipse cx="512" cy="865" rx="300" ry="36" fill="#4A2312" opacity=".18" />
      <g className="mo-hop">
        <g className="mo-body">
          <path d="M512 330C700 330 830 500 836 665C842 810 740 860 512 860S182 810 188 665C194 500 324 330 512 330Z" fill="#FFF8EE" strokeWidth="22" {...LINE} />
          <path className="mo-knot" d="M770 485L905 430L880 495L920 540L778 515Z" fill="#fff" strokeWidth="16" {...LINE} />
          <path d="M262 462Q512 400 762 462L784 522Q512 462 240 522Z" fill="#fff" strokeWidth="16" {...LINE} />
          <g className="mo-face">
            <circle cx="512" cy="465" r="27" fill="#E8432E" />
            {[400, 624].map((x) => (
              <g className="mo-eye" key={x}>
                <ellipse cx={x} cy="610" rx="36" ry="47" fill="#4A2312" />
                <circle cx={x + 13} cy="592" r="14" fill="#fff" />
                <circle cx={x - 11} cy="628" r="6" fill="#fff" />
              </g>
            ))}
            <path d="M355 545L440 562M669 545L584 562" fill="none" strokeWidth="18" {...LINE} />
            <ellipse cx="305" cy="690" rx="50" ry="28" fill="#FF9D8F" />
            <ellipse cx="719" cy="690" rx="50" ry="28" fill="#FF9D8F" />
            {look === 'left' || look === 'right' ? (
              <ellipse cx="512" cy="712" rx="24" ry="27" fill="#E8506E" strokeWidth="16" {...LINE} />
            ) : (
              <path d="M455 678Q512 686 569 678C562 768 462 768 455 678Z" fill="#E8506E" strokeWidth="16" {...LINE} />
            )}
          </g>
        </g>
      </g>
    </g>
  );
}

const still = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function StartScene() {
  const [calm] = useState(still); // no moving parts for people who asked their device for less motion
  const [at, setAt] = useState(place);
  const [act, beat, ms] = calm ? ['peek', 'up', 0] : SCRIPT[at];

  useEffect(() => {
    if (calm) return;
    const t = setTimeout(() => {
      place = (at + 1) % SCRIPT.length;
      setAt(place);
    }, ms);
    return () => clearTimeout(t);
  }, [at, ms, calm]);

  const stopped = beat.startsWith('stop');
  return (
    <svg className="scene" viewBox="0 0 800 610" aria-hidden="true">
      {act === 'push' && (
        <g className={`sc-push ${beat}`}>
          <g className="sc-puff">
            <circle cx="800" cy="540" r="26" />
            <circle cx="860" cy="510" r="36" />
            <circle cx="930" cy="545" r="28" />
          </g>
          <g className="sc-move">
            <g transform="translate(1066 566)">
              <Kana ch="か" pose={beat === 'in' ? 'pushing' : 'shock'} />
            </g>
            <g transform="translate(830 566)">
              <Kana ch="お" pose={beat === 'in' ? 'pushed' : 'shock'} i={1} />
            </g>
          </g>
        </g>
      )}
      {act === 'peek' && (
        <g className={`sc-peek ${beat}`}>
          <g className="sc-up l">
            <Kana ch="か" pose="peeking right" />
          </g>
          <g className="sc-up r">
            <Kana ch="お" pose="peeking left" i={1} />
          </g>
        </g>
      )}
      {act === 'sneak' && (
        <g className={`sc-sneak ${beat}`}>
          {['さ', 'く', 'ら'].map((ch, i) => (
            <g className="sc-slot" key={ch} style={{ '--n': i }}>
              <Kana ch={ch} i={i} pose={stopped ? 'frozen' : beat === 'run' ? 'running' : 'tiptoe'} />
            </g>
          ))}
        </g>
      )}
      <Mochi look={LOOK[`${act} ${beat}`]} />
      {act === 'push' && beat === 'gone' && (
        <text className="sc-huh" x="712" y="92">
          ?
        </text>
      )}
    </svg>
  );
}
