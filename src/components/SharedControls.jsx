import { GOAL_CHOICES, setGoal, useDailyGoal } from '../utils/dailyGoal.js';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ThemeIcons,
  HomeNavIcon,
  SettingsGearIcon,
  FinishFlagIcon,
  CheckIcon,
  CloseIcon,
  SpeakerIcon,
} from './Icons.jsx';
import { canSpeak, speak } from '../utils/japanese.js';
import { DECK_STATS } from '../data/deckStats.js';
import { downloadProgressJson } from '../utils/storage.js';

export function ThemeButton({ onToggle, showLabels = false }) {
  return (
    <button
      className="theme-btn"
      aria-label="Switch between light and dark mode"
      onClick={(e) => {
        e.stopPropagation();
        // Tell the app where the button is, so the desktop liquid reveal can start there.
        const r = e.currentTarget.getBoundingClientRect();
        onToggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <ThemeIcons />
      {showLabels && (
        <>
          <span className="t-lbl-d">Dark mode</span>
          <span className="t-lbl-l">Light mode</span>
        </>
      )}
    </button>
  );
}

export function SegmentedControl({ options, value, onChange, dataKey }) {
  return (
    <div className="seg" data-key={dataKey}>
      {options.map((opt) => (
        <button
          key={opt.v}
          data-v={opt.v}
          aria-pressed={String(String(value) === String(opt.v))}
          onClick={() => {
            if (String(value) !== String(opt.v)) onChange(opt.v);
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function ToggleSwitch({ labelId, dataKey, checked, onToggle }) {
  return (
    <button
      className="switch"
      role="switch"
      aria-labelledby={labelId}
      data-key={dataKey}
      aria-checked={String(Boolean(checked))}
      onClick={onToggle}
    />
  );
}

export function DeckTabs({ id, ariaLabel, counts, selected, onSelect }) {
  const tabs = [
    { key: 'all', label: 'All', countId: id === 'kDecks' ? 'kcAll' : 'cAll', count: counts.all },
    { key: '5', label: 'N5', countId: id === 'kDecks' ? 'kc5' : 'c5', count: counts[5] },
    { key: '4', label: 'N4', countId: id === 'kDecks' ? 'kc4' : 'c4', count: counts[4] },
    { key: '3', label: 'N3', countId: id === 'kDecks' ? 'kc3' : 'c3', count: counts[3] },
    { key: '2', label: 'N2', countId: id === 'kDecks' ? 'kc2' : 'c2', count: counts[2] },
  ];
  return (
    <nav className="decks" role="tablist" aria-label={ariaLabel} id={id}>
      {tabs.map((t) => (
        <button
          key={t.key}
          className="deck"
          role="tab"
          data-deck={t.key}
          aria-selected={String(selected === t.key)}
          onClick={() => {
            if (selected !== t.key) onSelect(t.key);
          }}
        >
          {t.label} <small id={t.countId}>{t.count}</small>
        </button>
      ))}
    </nav>
  );
}

const HOLD_MS = 650;

/* Press-and-hold-to-confirm button: a fill sweeps across it while held and the
   action only runs once it is full. A short tap just shows a hint. Keyboard
   users hold Enter or Space; assistive tech that sends a plain click confirms
   straight away. */
export function HoldButton({
  id,
  onComplete,
  icon,
  label,
  ariaLabel,
  hint = 'Press and hold to confirm',
  hintAlign = 'right',
  hintDir = 'down',
  className = 'opt-btn',
  hidden = false,
}) {
  const [phase, setPhase] = useState('idle'); // idle | holding | done
  const [hintShown, setHintShown] = useState(false);
  const holdTimer = useRef(null);
  const doneTimer = useRef(null);
  const hintTimer = useRef(null);
  const phaseRef = useRef('idle');

  const setPhaseBoth = useCallback((next) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(holdTimer.current);
      clearTimeout(doneTimer.current);
      clearTimeout(hintTimer.current);
    },
    []
  );

  const showHint = useCallback(() => {
    setHintShown(true);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHintShown(false), 1800);
  }, []);

  const finish = useCallback(() => {
    setPhaseBoth('done');
    doneTimer.current = setTimeout(() => {
      onComplete();
      setPhaseBoth('idle');
    }, 380);
  }, [onComplete, setPhaseBoth]);

  const start = useCallback(() => {
    if (phaseRef.current !== 'idle') return;
    setHintShown(false);
    setPhaseBoth('holding');
    holdTimer.current = setTimeout(finish, HOLD_MS);
  }, [finish, setPhaseBoth]);

  const cancel = useCallback(() => {
    if (phaseRef.current !== 'holding') return;
    clearTimeout(holdTimer.current);
    setPhaseBoth('idle');
    showHint();
  }, [setPhaseBoth, showHint]);

  // Hiding the button mid-hold (or after it) must not leave a timer running.
  useEffect(() => {
    if (!hidden) return;
    clearTimeout(holdTimer.current);
    clearTimeout(doneTimer.current);
    setPhaseBoth('idle');
    setHintShown(false);
  }, [hidden, setPhaseBoth]);

  const cls = `${className} hold-btn${phase === 'idle' ? '' : ` ${phase}`}`;

  return (
    <span className="hold-wrap" hidden={hidden}>
      <button
        type="button"
        className={cls}
        id={id}
        style={{ '--hold-ms': `${HOLD_MS}ms` }}
        aria-label={ariaLabel}
        title={hint}
        onPointerDown={(e) => {
          if (e.button !== undefined && e.button !== 0) return;
          start();
        }}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!e.repeat) start();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            cancel();
          }
        }}
        onBlur={cancel}
        onClick={(e) => {
          // Mouse and touch have detail >= 1 and must hold. A click with detail 0 that
          // did not come from a held key is a screen reader or switch activation.
          if (e.detail === 0 && phaseRef.current === 'idle') finish();
        }}
      >
        {icon}
        <span>{label}</span>
      </button>
      <span
        className={`hold-hint${hintAlign === 'left' ? ' left' : ''}${hintDir === 'up' ? ' up' : ''}${hintShown ? ' show' : ''}`}
        role="status"
      >
        {hintShown ? hint : ''}
      </span>
    </span>
  );
}

export function AppHeader({
  logo,
  logoClassName = 'logo jp',
  sub,
  subId,
  onMenu,
  menuBtnId,
  hideMenu,
  holdMenu,
  optBtnId,
  optPanelId,
  optOpen,
  onToggleOpt,
  showFinish,
  finishBtnId,
  onFinish,
}) {
  return (
    <header>
      <div className="brand">
        <div className={logoClassName} aria-hidden="true">
          {logo}
        </div>
        <div>
          <div className="app-title jp">Mochingo</div>
          <p className="sub" id={subId}>
            {sub}
          </p>
        </div>
      </div>
      <div className="hbtns">
        {showFinish !== undefined && (
          <HoldButton
            id={finishBtnId}
            hidden={!showFinish}
            onComplete={onFinish}
            icon={<FinishFlagIcon />}
            label="Finish"
            ariaLabel="Finish and see my score. Press and hold to confirm."
            hint="Press and hold to finish"
          />
        )}
        {onMenu && !hideMenu && !showFinish && holdMenu && (
          <HoldButton
            id={menuBtnId}
            onComplete={onMenu}
            icon={<HomeNavIcon size={18} />}
            label="Home"
            ariaLabel="Back to home. Press and hold to confirm."
            hint="Press and hold to leave the quiz"
          />
        )}
        {onMenu && !hideMenu && !showFinish && !holdMenu && (
          <button className="opt-btn" id={menuBtnId} aria-label="Back to home" onClick={onMenu}>
            <HomeNavIcon size={18} />
            <span>Home</span>
          </button>
        )}
        {onToggleOpt && (
          <button
            className="opt-btn"
            id={optBtnId}
            aria-label="Options"
            aria-expanded={String(Boolean(optOpen))}
            aria-controls={optPanelId}
            onClick={onToggleOpt}
          >
            <SettingsGearIcon />
            <span>Options</span>
          </button>
        )}
      </div>
    </header>
  );
}

export function BashHud({ ids, gameState, rounds, bumpOkKey, bumpNoKey }) {
  const ok = gameState?.ok || 0;
  const no = gameState?.no || 0;
  const streak = gameState?.streak || 0;
  const done = gameState?.done;
  const n = ok + no;
  const roundText = rounds
    ? `${Math.min(n + (done ? 0 : 1), rounds)}/${rounds}`
    : `${n + (done ? 0 : 1)}`;

  return (
    <div className="b-hud" aria-live="polite">
      <div
        key={`ok-${bumpOkKey}`}
        className={`b-chip ok${bumpOkKey > 0 ? ' bump' : ''}`}
        id={ids.chOk}
      >
        <b id={ids.ok}>{ok}</b>
        <span>Correct</span>
      </div>
      <div
        key={`no-${bumpNoKey}`}
        className={`b-chip no${bumpNoKey > 0 ? ' bump' : ''}`}
        id={ids.chNo}
      >
        <b id={ids.no}>{no}</b>
        <span>Wrong</span>
      </div>
      <div
        key={`st-${bumpOkKey}`}
        className={`b-chip st${bumpOkKey > 0 ? ' bump' : ''}`}
        id={ids.chSt}
      >
        <b id={ids.st}>{streak}</b>
        <span>Streak</span>
      </div>
      <div className="b-chip">
        <b id={ids.rd}>{roundText}</b>
        <span id={ids.rdL}>{rounds ? 'Round' : 'Word'}</span>
      </div>
    </div>
  );
}

export function BashFeedbackModal({
  id,
  feedback,
  nextBtnRef,
  nextLabel,
  sayId,
  nextId,
  sayText,
  onNext,
  children,
}) {
  const [burstParticles, setBurstParticles] = useState([]);

  useEffect(() => {
    if (!feedback) {
      setBurstParticles([]);
      return;
    }
    if (feedback.kind === 'good') {
      const colors = ['#12b886', '#51e0b0', '#ffd43b', '#69db7c', '#38d9a9', '#ffa94d'];
      const particles = Array.from({ length: 30 }, (_, i) => {
        const a = Math.random() * Math.PI * 2;
        const d = 120 + Math.random() * 220;
        return {
          id: `${Date.now()}-${i}`,
          dx: `${(Math.cos(a) * d).toFixed(0)}px`,
          dy: `${(Math.sin(a) * d - 80).toFixed(0)}px`,
          r: `${(Math.random() * 640 - 320).toFixed(0)}deg`,
          color: colors[i % colors.length],
        };
      });
      setBurstParticles(particles);
      const t = setTimeout(() => setBurstParticles([]), 1100);
      requestAnimationFrame(() => {
        nextBtnRef.current?.focus({ preventScroll: true });
      });
      return () => clearTimeout(t);
    }
    setBurstParticles([]);
    requestAnimationFrame(() => {
      nextBtnRef.current?.focus({ preventScroll: true });
    });
  }, [feedback, nextBtnRef]);

  const good = feedback?.kind === 'good';

  return (
    <div
      className={feedback ? `bfb ${feedback.kind}` : 'bfb'}
      id={id}
      hidden={!feedback}
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label="Answer result"
    >
      {feedback && (
        <>
          <div className="bfb-card">
            <div className="fb-head">
              <div className="fb-ico">
                {good ? <CheckIcon size={26} strokeWidth={3.4} /> : <CloseIcon />}
              </div>
              <div className="fb-title">
                {feedback.title}
                <small className="jp">
                  {feedback.jpTitle}
                  {feedback.streakNote}
                </small>
              </div>
              {canSpeak && (
                <button
                  className="fb-say"
                  id={sayId}
                  tabIndex={-1}
                  aria-label="Hear it"
                  onClick={() => speak(sayText)}
                >
                  <SpeakerIcon />
                </button>
              )}
            </div>
            {children}
            <button className="fb-next" id={nextId} ref={nextBtnRef} onClick={onNext}>
              {nextLabel} <span aria-hidden="true">↵</span>
            </button>
          </div>
          {burstParticles.map((p) => (
            <i
              key={p.id}
              className="bfx"
              style={{
                '--dx': p.dx,
                '--dy': p.dy,
                '--r': p.r,
                background: p.color,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}

export function BashResultScreen({
  id,
  hidden,
  ids,
  resultData,
  emptyGrade,
  onSettings,
  onAgain,
  renderMissed,
}) {
  const r = resultData || {
    correct: 0,
    total: 0,
    acc: 0,
    streak: 0,
    skip: 0,
    isBest: false,
    missed: [],
  };
  const grade = !r.total
    ? emptyGrade
    : r.acc >= 90
    ? 'すごい！ Outstanding'
    : r.acc >= 70
    ? 'よくできました Great work'
    : r.acc >= 50
    ? 'いい調子 Good effort'
    : 'がんばろう Keep going';

  return (
    <section className="b-screen" id={id} hidden={hidden}>
      <div className="b-hero b-res">
        <p className="b-kicker">Your score</p>
        <div className="b-score jp">
          <span id={ids.correct}>{r.correct}</span>
          <small>
            / <span id={ids.total}>{r.total}</span>
          </small>
        </div>
        <p className="b-grade jp" id={ids.grade}>
          {grade}
        </p>
        <span className="b-badge" id={ids.best} hidden={!r.isBest}>
          ★ New best
        </span>
      </div>
      <div className="b-stats">
        <div className="b-stat">
          <b id={ids.acc}>{r.acc}%</b>
          <span>Accuracy</span>
        </div>
        <div className="b-stat">
          <b id={ids.streak}>{r.streak}</b>
          <span>Best streak</span>
        </div>
        <div className="b-stat">
          <b id={ids.skip}>{r.skip}</b>
          <span>Skipped</span>
        </div>
      </div>
      <section className="panel" id={ids.missedWrap} aria-label="Words to review" hidden={!r.missed.length}>
        <p className="b-missed-h">Words to review</p>
        <div className="b-missed" id={ids.missed}>
          {r.missed.map(renderMissed)}
        </div>
      </section>
      <div className="b-actions">
        <button className="b-btn" id={ids.settings} onClick={onSettings}>
          Change settings
        </button>
        <button className="b-btn primary" id={ids.again} onClick={onAgain}>
          Play again
        </button>
      </div>
    </section>
  );
}

export function ProfileSections({
  theme,
  onToggleTheme,
  themeBtnId,
  exportBtnId,
  vocabCountId,
  kanjiCountId,
  wrappedInGrid = false,
}) {
  const themeLabel = theme === 'dark' ? 'Use light' : 'Use dark';
  const cards = (
    <>
      <section className="panel ab-card" aria-label="Account">
        <h3>Account</h3>
        <div className="ab-row">
          <span>Sign in or create an account</span>
          <span className="d-pill">Soon</span>
        </div>
        <div className="ab-row">
          <span>Sync progress across devices</span>
          <span className="d-pill">Soon</span>
        </div>
        <div className="ab-row">
          <span>Premium and subscription</span>
          <span className="d-pill">Soon</span>
        </div>
      </section>
      <DailyGoalCard />
      <section className="panel ab-card" aria-label="Appearance and data">
        <h3>App and data</h3>
        <div className="ab-row">
          <span>Dark mode</span>
          <button
            className="b-btn ab-theme"
            id={themeBtnId}
            onClick={(e) => {
              e.stopPropagation();
              onToggleTheme();
            }}
          >
            {themeLabel}
          </button>
        </div>
        <div className="ab-row">
          <span>Download my Bash progress</span>
          <button
            className="b-btn"
            id={exportBtnId}
            onClick={(e) => {
              e.stopPropagation();
              downloadProgressJson();
            }}
          >
            Download
          </button>
        </div>
        <div className="ab-row">
          <span>Privacy and data controls</span>
          <span className="d-pill">Soon</span>
        </div>
      </section>
      <section
        className="panel ab-card"
        style={wrappedInGrid ? { gridColumn: '1/-1' } : undefined}
        aria-label="About Mochingo"
      >
        <h3>About Mochingo</h3>
        <p>
          Flashcards and practice for JLPT N5 to N2:{' '}
          <b id={vocabCountId}>{DECK_STATS.vocab.toLocaleString('en-US')}</b> vocab words and{' '}
          <b id={kanjiCountId}>{DECK_STATS.kanji.toLocaleString('en-US')}</b> kanji with example words
          and readings.
        </p>
        <p>
          Made by <b>Aayush Sensei</b>, who built Mochingo to study for the JLPT and wanted it to
          feel friendly.
        </p>
        <p className="ab-links">
          <a
            href="https://www.linkedin.com/in/aayush-sharma-b0595426b"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
          <a href="mailto:aayushhsharma13@gmail.com">aayushhsharma13@gmail.com</a>
        </p>
      </section>
      <section
        className="panel ab-card ab-credits"
        style={wrappedInGrid ? { gridColumn: '1/-1' } : undefined}
        aria-label="Credits"
      >
        <h3>Credits</h3>
        <ul>
          <li>
            <b>N5 to N2 vocabulary:</b>{' '}
            <a href="https://hanabira.org" target="_blank" rel="noopener">
              hanabira.org
            </a>
            , level list based on{' '}
            <a href="https://www.tanos.co.uk/jlpt/" target="_blank" rel="noopener">
              Jonathan Waller
            </a>
            ,{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">
              CC BY 4.0
            </a>
            . Edited and extended, with added words and examples.
          </li>
          <li>
            <b>N3 and N2 kanji:</b>{' '}
            <a href="https://hanabira.org" target="_blank" rel="noopener">
              hanabira.org
            </a>
            ,{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noopener"
            >
              CC BY-SA 4.0
            </a>
            . Adapted, with added example words. Kanji meanings and readings follow KANJIDIC2,{' '}
            <a href="https://www.edrdg.org/edrdg/license.html" target="_blank" rel="noopener">
              EDRDG
            </a>
            , under the same license.
          </li>
          <li>
            <b>Examples:</b> many N3 and N2 examples were written with AI help and may contain
            mistakes. Please report anything that looks wrong.
          </li>
          <li>
            <b>Verb and adjective groups (Bumpo Bash):</b> JMdict, EDRDG,{' '}
            <a
              href="https://creativecommons.org/licenses/by-sa/4.0/"
              target="_blank"
              rel="noopener"
            >
              CC BY-SA 4.0
            </a>
            . Answers are generated by conjugation rules and may contain mistakes.
          </li>
          <li>
            <b>Mascot and icon:</b> original Mochingo artwork.
          </li>
        </ul>
      </section>
      <section
        className="panel ab-card"
        style={wrappedInGrid ? { gridColumn: '1/-1' } : undefined}
        aria-label="Dataset version"
      >
        <h3>Mochingo — Update 0.2</h3>
        <p>
          <b>Dataset coverage:</b> All vocabulary, Kanji, grammar, mock tests and quizzes included in
          the Mochingo dataset up to Update 0.2.
        </p>
      </section>
    </>
  );

  return wrappedInGrid ? (
    <div className="d-grid" style={{ marginTop: 0 }}>
      {cards}
    </div>
  ) : (
    cards
  );
}

export function SrsNote({ info }) {
  if (!info) return null;
  return (
    <p className="b-pool srs-note" style={{ fontSize: '.78rem' }}>
      {info.due
        ? `Spaced repetition: ${info.due.toLocaleString('en-US')} due for review now, so they come first. Missed words return after a few cards.`
        : 'Spaced repetition: nothing due right now. Missed words return after a few cards, and correct ones come back after a growing gap.'}
    </p>
  );
}

export function DailyGoalCard() {
  const goal = useDailyGoal();
  return (
    <section className="panel ab-card" aria-label="Daily goal">
      <h3>Daily goal</h3>
      <div className="ab-row goal-pick">
        <span>Answers per day</span>
        <SegmentedControl
          dataKey="goal"
          value={goal.target}
          onChange={(v) => setGoal({ target: Number(v) })}
          options={GOAL_CHOICES.map((n) => ({ v: String(n), label: String(n) }))}
        />
      </div>
      <div className="ab-row">
        <span id="goalRemindL">Remind me in the app</span>
        <ToggleSwitch
          labelId="goalRemindL"
          dataKey="goalRemind"
          checked={goal.remind}
          onToggle={() => setGoal({ remind: !goal.remind })}
        />
      </div>
      <div className="ab-row">
        <label htmlFor="goalTime">Remind me after</label>
        <input
          id="goalTime"
          type="time"
          className="goal-time"
          value={goal.time}
          disabled={!goal.remind}
          onChange={(e) => e.target.value && setGoal({ time: e.target.value })}
        />
      </div>
      <p className="goal-note">
        Counts your Bash answers, the same ones that keep your streak. The reminder appears while
        Mochingo is open. Reminders when the app is closed will come with the Android app.
      </p>
    </section>
  );
}
