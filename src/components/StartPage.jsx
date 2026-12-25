import React, { useEffect, useRef } from 'react';
import { guestProgress, useAccount } from '../utils/account.js';
import { DeskNavIcon } from './DeskHub.jsx';
import { BackButton, GoArrow } from './Buttons.jsx';
import { MochiFace } from './Icons.jsx';
import { StartScene } from './StartScene.jsx';

const go = (page) => () => {
  window.location.hash = page;
};

const POINTS = [
  { icon: 'roadmap', name: 'Roadmap', note: 'Travel across Japan, one short lesson at a time' },
  { icon: 'jlpt', name: 'JLPT practice', note: 'Flashcards, quizzes and mock tests for N5 to N2' },
  { icon: 'kana', name: 'Learn Kana', note: 'Learn to read hiragana and katakana' },
];

const HERO = {
  intro: ['ようこそ！', 'Welcome!'],
  ask: ['はじめよう！', 'Let’s begin!'],
  wall: ['よくできました！', 'Well done!'],
};

/* The pages before the app. view:
   intro  what Mochingo is, with Get started
   ask    sign up, log in, or look around first
   wall   the tour is over: only sign up or log in */
export function StartPage({ view, onNext, onBack }) {
  const { notice } = useAccount();
  const title = useRef(null);
  const [word, read] = HERO[view];
  const saved = guestProgress();

  useEffect(() => {
    if (view !== 'intro') title.current?.focus({ preventScroll: true });
  }, [view]);

  const heading = (text) => (
    <h1 ref={title} tabIndex={-1}>
      {text}
    </h1>
  );

  return (
    <main className="wl au mc-gate">
      <div className="wl-hero">
        <div className="wl-art">
          <div key={view} className={`wl-say${view === 'wall' ? ' long' : ''}`}>
            <b className="jp" lang="ja">
              {word}
            </b>
            <small>{read}</small>
          </div>
          <StartScene />
        </div>
      </div>
      <div className="wl-main">
        <div className="wl-top">
          <span className="au-logo">
            <MochiFace />
            Mochingo
          </span>
          {view === 'intro' && (
            <span className="tr-join">
              <button className="state-link" onClick={go('login')}>
                Log in
              </button>
              <button className="d-btn" onClick={go('signup')}>
                Sign up
              </button>
            </span>
          )}
          {view === 'ask' && (
            <BackButton onClick={onBack} />
          )}
        </div>
        <div className="wl-body" key={view}>
          {view === 'intro' && (
            <>
              {heading('Learn Japanese, one mochi at a time')}
              {notice && (
                <p className="au-notice" role="status">
                  {notice}
                </p>
              )}
              <ul className="st-points">
                {POINTS.map((p) => (
                  <li key={p.icon}>
                    <i aria-hidden="true">
                      <DeskNavIcon name={p.icon} />
                    </i>
                    <span>
                      <b>{p.name}</b>
                      <small>{p.note}</small>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="st-acts">
                <button className="d-btn st-call" onClick={onNext}>
                  Get started
                  <GoArrow />
                </button>
              </div>
            </>
          )}
          {view !== 'intro' && (
            <>
              {heading(view === 'wall' ? 'You finished your first lesson!' : 'Save your progress')}
              <p>
                {view === 'wall'
                  ? 'Create a free account to keep it and go on to lesson 2.'
                  : 'With a free account, your streak and progress are on every device you use.'}
              </p>
              {view === 'ask' && saved && (
                <p className="au-notice" role="status">
                  Your progress on this device is safe. It moves into your account when you sign up.
                </p>
              )}
              <div className="st-acts">
                <button className="d-btn" onClick={go('signup')}>
                  Create free account
                </button>
                <button className="d-btn ac-login" onClick={go('login')}>
                  I have an account
                </button>
                {view === 'ask' && (
                  <button className="state-link" onClick={onNext}>
                    Skip for now and look around
                  </button>
                )}
              </div>
            </>
          )}
          <p className="st-age">
            <b>13+</b> Under 18? You need a parent or guardian’s permission to sign up.
          </p>
        </div>
        <nav className="st-links" aria-label="About Mochingo">
          <a className="state-link" href="#terms">
            Terms
          </a>
          <a className="state-link" href="#privacy">
            Privacy policy
          </a>
          <a className="state-link" href="#legal">
            Copyright
          </a>
        </nav>
      </div>
    </main>
  );
}
