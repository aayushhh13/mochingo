import React, { useEffect, useRef, useState } from 'react';
import { GOAL_CHOICES, setGoal } from '../utils/dailyGoal.js';
import { levelLabel, setLevel } from '../utils/level.js';
import { store } from '../utils/storage.js';
import { MochiUse } from './Icons.jsx';

export const WELCOME_KEY = 'mc:welcomed';

/* The words come from the vocab list of each level */
const LEVELS = [
  { id: 'new', scope: 5, name: 'New to Japanese', note: 'Start with hiragana and katakana', word: 'あ', read: 'a' },
  { id: 'n5', scope: 5, name: 'N5', note: 'Basic words and phrases', word: '水', read: 'mizu, water' },
  { id: 'n4', scope: 4, name: 'N4', note: 'Everyday conversations', word: '経験', read: 'keiken, experience' },
  { id: 'n3', scope: 3, name: 'N3', note: 'News headlines and daily life', word: '影響', read: 'eikyou, influence' },
  { id: 'n2', scope: 2, name: 'N2', note: 'Articles and work', word: '矛盾', read: 'mujun, contradiction' },
];
const GOAL_NAMES = ['Light', 'Steady', 'Keen', 'Strong', 'All in'];
const DEFAULT_LEVEL = 1;
const DEFAULT_GOAL = 1;

/* One more rice cake under Mochi for each bigger goal */
function MochiPile({ extra }) {
  const step = 200;
  const cakes = Array.from({ length: extra }, (_, i) => extra - i);
  return (
    <svg viewBox={`100 295 830 ${610 + extra * step}`} aria-hidden="true">
      <ellipse cx="512" cy={865 + extra * step} rx="340" ry="36" fill="#4A2312" opacity=".18" />
      {cakes.map((i) => {
        const half = 330 + i * 14;
        return (
          <rect
            key={i}
            x={512 - half}
            y={600 + i * step}
            width={half * 2}
            height="262"
            rx="125"
            fill="#FFF8EE"
            stroke="#4A2312"
            strokeWidth="22"
          />
        );
      })}
      <use href="#mochi" x="150" y="295" width="800" height="610" />
    </svg>
  );
}

/* Radio buttons drawn as cards, so arrow keys work without extra code */
function Choices({ name, className, items, value, onChange }) {
  return (
    <div className={`wl-opts ${className}`} role="radiogroup" aria-labelledby="wlTitle">
      {items.map((it, i) => (
        <label className="wl-opt" key={it.key}>
          <input type="radio" name={name} checked={value === i} onChange={() => onChange(i)} />
          {it.body}
        </label>
      ))}
    </div>
  );
}

/* First steps after signing up: pick a level, pick a goal, start. onDone gets the page to open, or null for Home. */
export function Welcome({ onDone }) {
  const [step, setStep] = useState(0);
  const [lv, setLv] = useState(DEFAULT_LEVEL);
  const [goal, setGoalIdx] = useState(DEFAULT_GOAL);
  const title = useRef(null);
  const firstStep = useRef(true);
  const level = LEVELS[lv];
  const first = level.id === 'new' ? { name: 'Kana Bash', mode: 'kana' } : { name: 'Vocab Bash', mode: 'vbash' };

  useEffect(() => {
    if (firstStep.current) firstStep.current = false;
    else title.current?.focus({ preventScroll: true });
  }, [step]);

  const finish = (mode) => {
    setLevel(level.scope);
    setGoal({ target: GOAL_CHOICES[goal] });
    store.set(WELCOME_KEY, 1);
    onDone(mode);
  };
  const skip = () => {
    store.set(WELCOME_KEY, 1);
    onDone(null);
  };

  const heading = (text) => (
    <h1 id="wlTitle" ref={title} tabIndex={-1}>
      {text}
    </h1>
  );
  const bubble = (word, read) => (
    <div className="wl-say" aria-live="polite">
      <b className="jp" lang="ja">
        {word}
      </b>
      <small>{read}</small>
    </div>
  );

  return (
    <main className="wl">
      <div className="wl-hero">
        <div className={`wl-art${step === 1 ? ' tall' : ''}`} key={step === 1 ? `goal-${goal}` : step}>
          {step === 0 && bubble(level.word, level.read)}
          {step === 2 && bubble('行こう！', 'Let’s go!')}
          {step === 1 ? <MochiPile extra={goal} /> : <MochiUse />}
        </div>
      </div>
      <div className="wl-main">
        <div className="wl-top">
          <div className="wl-dots" role="img" aria-label={`Step ${step + 1} of 3`}>
            {[0, 1, 2].map((i) => (
              <i key={i} className={i <= step ? 'on' : ''} />
            ))}
          </div>
          {step < 2 && (
            <button className="state-link" onClick={skip}>
              Skip
            </button>
          )}
        </div>
        <div className="wl-body" key={step}>
          {step === 0 && (
            <>
              {heading('What’s your level?')}
              <p>Not sure? Pick the hardest word you can read.</p>
              <Choices
                name="wlLevel"
                className="levels"
                value={lv}
                onChange={setLv}
                items={LEVELS.map((l) => ({
                  key: l.id,
                  body: (
                    <>
                      <span>
                        <b>{l.name}</b>
                        <small>{l.note}</small>
                      </span>
                      <i className="jp" lang="ja">
                        {l.word}
                      </i>
                    </>
                  ),
                }))}
              />
            </>
          )}
          {step === 1 && (
            <>
              {heading('Pick a daily goal')}
              <p>How many questions do you want to answer each day?</p>
              <Choices
                name="wlGoal"
                className="goals"
                value={goal}
                onChange={setGoalIdx}
                items={GOAL_CHOICES.map((n, i) => ({
                  key: n,
                  body: (
                    <span>
                      <b>{n}</b>
                      <small>{GOAL_NAMES[i]}</small>
                    </span>
                  ),
                }))}
              />
              <p className="wl-note">Mochi Bash, Kana Bash, ranked tests and Roadmap lessons all count.</p>
            </>
          )}
          {step === 2 && (
            <>
              {heading('You’re ready')}
              <p>You can change both of these in Profile.</p>
              <dl className="wl-sum">
                <div>
                  <dt>Practice level</dt>
                  <dd>{levelLabel(level.scope)}</dd>
                </div>
                <div>
                  <dt>Daily goal</dt>
                  <dd>{GOAL_CHOICES[goal]} answers</dd>
                </div>
                <div>
                  <dt>First up</dt>
                  <dd>{first.name}</dd>
                </div>
              </dl>
            </>
          )}
        </div>
        <div className="wl-foot">
          {step < 2 ? (
            <button className="d-btn" onClick={() => setStep(step + 1)}>
              Next
            </button>
          ) : (
            <button className="d-btn" onClick={() => finish(first.mode)}>
              Start {first.name}
            </button>
          )}
          {step > 0 && (
            <button className="state-link" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step === 2 && (
            <button className="state-link" onClick={() => finish(null)}>
              Look around first
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
