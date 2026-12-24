import React, { useEffect, useRef } from 'react';
import { READY, TOUR } from '../utils/tour.js';
import { MochiFace, MochiUse } from './Icons.jsx';

const go = (page) => () => {
  window.location.hash = page;
};

/* The strip above the page during the tour, so signing up is always one tap away */
export function TourTop() {
  return (
    <header className="tr-top">
      <span className="au-logo">
        <MochiFace />
        Mochingo
      </span>
      <span className="tr-join">
        <button className="state-link" onClick={go('login')}>
          Log in
        </button>
        <button className="d-btn" onClick={go('signup')}>
          Sign up
        </button>
      </span>
    </header>
  );
}

/* Mochi sits on the message and leads the way */
export function TourTip({ index, onStep }) {
  const box = useRef(null);
  const nextRef = useRef(null);
  const stop = TOUR[index];

  useEffect(() => {
    (nextRef.current || box.current)?.focus({ preventScroll: true });
  }, [index]);

  // While a page is only being shown, keys must not start a game on it
  useEffect(() => {
    if (stop.play) return;
    const hold = (e) => {
      if (!e.target.closest?.('.tr-tip, .tr-top')) e.stopPropagation();
    };
    window.addEventListener('keydown', hold, true);
    return () => window.removeEventListener('keydown', hold, true);
  }, [stop.play]);

  if (!stop.title) return null; // the lesson needs the whole screen
  return (
    <aside
      className={`tr-tip${stop.play ? ' play' : ''}${stop.page === 'roadmap' ? ' road' : ''}`}
      aria-label="Tour of Mochingo"
      ref={box}
      tabIndex={-1}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="tr-mochi" aria-hidden="true">
        <MochiUse />
      </div>
      <div className="tr-box">
        <div key={index} aria-live="polite">
          <b>{stop.title}</b>
          <p>{stop.text}</p>
        </div>
        <div className="tr-foot">
          <span className="tr-dots" role="img" aria-label={`Step ${index + 1} of ${TOUR.length}`}>
            {TOUR.map((s, i) => (
              <i key={s.id} className={i <= index ? 'on' : ''} />
            ))}
          </span>
          {!stop.play && (
            <>
              {index > 0 && (
                <button className="state-link" onClick={() => onStep(index - 1)}>
                  Back
                </button>
              )}
              {index < READY && (
                <button className="state-link" onClick={() => onStep(READY)}>
                  Skip to the lesson
                </button>
              )}
              <button className="d-btn" ref={nextRef} onClick={() => onStep(index + 1)}>
                {index === READY ? 'Let’s go' : 'Next'}
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
