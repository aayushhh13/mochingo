/* Mochi Memo: every grammar note the learner has met, in one notebook */
import React, { useEffect, useRef, useState } from 'react';
import { MochiUse } from '../../components/Icons.jsx';
import { speak } from '../../utils/speech.js';
import { CITIES, CIRCLES, LESSONS, doneIn } from './data/cities.js';
import { noteFor } from './data/lessons.js';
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

export function MochiMemo({ road, onClose }) {
  const ref = useRef(null);
  const known = (c, s) => doneIn(road, c) >= s * LESSONS + 2; // after the grammar lesson of that stop
  const [open, setOpen] = useState([0, 0]);
  const [page, setPage] = useState(false); // phones: list or page
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const count = CITIES.reduce((n, _, c) => n + Array.from({ length: CIRCLES }, (__, s) => known(c, s)).filter(Boolean).length, 0);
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
                <button key={p + s} disabled={!known(i, s)} aria-current={open[0] === i && open[1] === s ? 'true' : undefined}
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
              <MochiUse />
              <h3>Your notebook is still empty</h3>
              <p>Finish a grammar lesson, and its note is kept here for you.</p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
