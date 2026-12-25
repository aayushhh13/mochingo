/* Mochi Memo: every grammar note the learner has met, in one notebook */
import React, { useEffect, useRef, useState } from 'react';
import { MochiUse } from '../../components/Icons.jsx';
import { speak } from '../../utils/speech.js';
import { Kana } from '../../components/StartScene.jsx';
import { CITIES } from './data/cities.js';
import { noteFor, noteKey } from './data/lessons.js';
import { taughtOn } from './data/practice.js';
import { Icon } from './parts.jsx';
import { J, RomajiSwitch, plain } from './romaji.jsx';

export function NotePage({ note }) {
  return (
    <article className="mm-page">
      <h3>{note.title}</h3>
      <p className="mm-pattern" lang="ja">
        <J>{note.pattern}</J>
      </p>
      <p className="mm-plain">
        <J>{note.plain}</J>
      </p>
      {note.parts && (
        <div className="mm-parts">
          {note.parts.map(([ja, en]) => (
            <span key={ja}>
              <b lang="ja">
                <J>{ja}</J>
              </b>
              <small>{en}</small>
            </span>
          ))}
        </div>
      )}
      <ul>
        {note.examples.map(([ja, en]) => (
          <li key={ja}>
            <button aria-label={`Hear ${en}`} onClick={() => speak(plain(ja), '', { recorded: false })}>
              <Icon name="sound" />
            </button>
            <span>
              <b lang="ja">
                <J>{ja}</J>
              </b>
              <small>{en}</small>
            </span>
          </li>
        ))}
      </ul>
      <p className="mm-tip">
        <MochiUse />
        <span>
          <J>{note.tip}</J>
        </span>
      </p>
    </article>
  );
}

/* An open notebook waiting for its first note */
function EmptyArt() {
  const line = { stroke: '#4A2312', strokeWidth: 7, strokeLinejoin: 'round', strokeLinecap: 'round' };
  return (
    <svg className="mm-art" viewBox="0 0 640 330" aria-hidden="true">
      <ellipse cx="320" cy="300" rx="285" ry="20" fill="#4A2312" opacity=".1" />
      <path d="M320 132Q230 98 108 116L78 276Q214 256 320 292Q426 256 562 276L532 116Q410 98 320 132Z" fill="#ff9a52" {...line} />
      <path d="M320 122Q232 86 122 102L98 258Q222 238 320 274Z" fill="#fffaf2" {...line} />
      <path d="M320 122Q408 86 518 102L542 258Q418 238 320 274Z" fill="#fffaf2" {...line} />
      <path d="M152 138Q230 128 290 152M146 172Q226 162 290 186M140 206Q222 196 290 220M350 152Q410 128 488 138M350 186Q414 162 494 172" fill="none" stroke="#f0d3b8" strokeWidth="6" strokeLinecap="round" />
      <path d="M452 110L470 196L486 178L508 188L490 106Z" fill="#e8432e" {...line} />
      <g transform="translate(196 236) scale(.62)">
        <Kana ch="か" pose="" />
      </g>
      <g transform="translate(410 262) scale(.5)">
        <Kana ch="も" pose="" />
      </g>
      <svg x="272" y="42" width="112" height="86" viewBox="0 0 800 610">
        <use href="#mochi" width="800" height="610" />
      </svg>
      <g transform="translate(560 226) rotate(24)">
        <path d="M-13 -96H13V30L0 58L-13 30Z" fill="#ffd257" {...line} />
        <path d="M-13 -96H13V-72H-13Z" fill="#ffb3c0" {...line} />
        <path d="M-6 45L0 58L6 45Z" fill="#4A2312" />
      </g>
    </svg>
  );
}

export function MochiMemo({ road, onClose }) {
  const ref = useRef(null);
  const [notes] = useState(() => taughtOn(road).notes);
  const known = (c, s) => notes.some((x) => x.key === noteKey(c, s));
  const last = notes.at(-1);
  const [open, setOpen] = useState(last ? [last.city, last.topic] : [0, 0]);
  const [page, setPage] = useState(false); // phones: list or page
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const count = notes.length;
  const note = noteFor(...open);
  return (
    <section className={`mm${page ? ' reading' : ''}`} role="dialog" aria-modal="true" aria-label="Mochi Memo" ref={ref} tabIndex={-1}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header>
        <button className="rm-round" aria-label={page ? 'Back to the list' : 'Close Mochi Memo'} onClick={() => (page ? setPage(false) : onClose())}>
          <Icon name={page ? 'back' : 'close'} />
        </button>
        <div>
          <h2>Mochi Memo</h2>
          <small>{count === 1 ? '1 grammar note' : `${count} grammar notes`}</small>
        </div>
        <RomajiSwitch />
      </header>
      <div className="mm-book">
        <nav aria-label="Notes">
          {CITIES.filter((_, c) => c <= Math.min(CITIES.length - 1, road.at + 1)).map((c, i) => (
            <div key={c.name}>
              <h3>
                {c.name} <span className="jp" lang="ja">{c.kanji}</span>
              </h3>
              {c.points.map((p, s) => (
                <button key={p + s} disabled={!known(i, s)} aria-current={known(i, s) && open[0] === i && open[1] === s ? 'true' : undefined}
                  onClick={() => {
                    setOpen([i, s]);
                    setPage(true);
                  }}>
                  <b lang="ja">{known(i, s) ? p : '？？？'}</b>
                  <small>{c.circles[s]}</small>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="mm-right">
          {known(...open) ? (
            <NotePage note={note} />
          ) : (
            <article className="mm-page mm-none">
              <EmptyArt />
              <h3>Your notebook is still empty</h3>
              <p>Finish your first grammar lesson, and Mochi writes its note in here.</p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
