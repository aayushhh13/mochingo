/* One lesson: seven short steps that mix every skill. The city review uses the same
   steps, with one question from eight of the nine circles. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MochiUse } from '../../components/Icons.jsx';
import { hasJapaneseVoice, speak, stopSpeaking } from '../../utils/speech.js';
import { progressTracker } from '../../utils/storage.js';
import { CIRCLES, CITIES, LESSONS, REVIEW } from './data/cities.js';
import { lessonContent, lessonTitle } from './data/lessons.js';
import { traceResult } from './trace.js';
import { Icon, LessonRing, Stamp } from './parts.jsx';

const LESSON_STEPS = ['Meet', 'Listen', 'Read', 'Build', 'Say', 'Write', 'Use'];
const REVIEW_STEPS = ['Listen', 'Read', 'Use', 'Build', 'Listen', 'Read', 'Build', 'Use'];
const CHEERS = ['Yatta!', 'That’s it!', 'Nice one!', 'Perfect!'];
const cheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const sayWord = ([kana, , kanji]) => speak(kana, kanji || '', { recorded: kanji !== undefined });
const sayLine = (text) => speak(text, '', { recorded: false });
const canHearWord = (word) => word[2] !== undefined || hasJapaneseVoice();

function SpeakButton({ onPlay, small, label = 'Play the sound' }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    const t = setTimeout(() => setOn(false), 1500);
    return () => clearTimeout(t);
  }, [on]);
  return (
    <button
      className={`rm-spk${small ? ' s' : ''}${on ? ' on' : ''}`}
      aria-label={label}
      onClick={() => {
        setOn(true);
        onPlay();
      }}
    >
      <Icon name="sound" />
    </button>
  );
}

/* One right answer. A wrong tap shakes and lets you try again. */
function Choices({ options, right, two, ja = true, onRight, onWrong }) {
  const [shown] = useState(() => shuffle(options));
  const [wrong, setWrong] = useState({ value: null, n: 0 });
  const [done, setDone] = useState(false);
  const tries = useRef(0);
  return (
    <div className={`rm-op${two ? ' two' : ''}`}>
      {shown.map((value) => {
        const bad = !done && wrong.value === value;
        return (
          <button
            key={`${value}${bad ? wrong.n : ''}`}
            className={done && value === right ? 'ok' : bad ? 'no' : ''}
            lang={ja ? 'ja' : undefined}
            disabled={done}
            onClick={() => {
              tries.current++;
              if (value === right) {
                setDone(true);
                onRight(tries.current === 1);
              } else {
                setWrong((w) => ({ value, n: w.n + 1 }));
                onWrong();
              }
            }}
          >
            {value}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- the steps ----------
   Each gets the lesson content and `foot`, which sets the message and the button below. */

function Meet({ content, foot, onNext }) {
  const [k, setK] = useState(0);
  const [seen, setSeen] = useState(1);
  const word = content.words[k];
  const last = content.words.length - 1;
  useEffect(() => {
    if (k < last) {
      foot({
        ready: true,
        label: 'Next word',
        action: () => {
          setK(k + 1);
          setSeen((n) => Math.max(n, k + 2));
        }
      });
    } else foot({ ready: true, message: `${last + 1} new words`, action: onNext });
  }, [k, last, foot, onNext]);
  return (
    <>
      <h2>Meet the words</h2>
      <div className="rm-card">
        <p className="rm-jp xl" lang="ja">
          {word[0]}
        </p>
        <p className="rm-en">{word[1]}</p>
        <SpeakButton small onPlay={() => sayWord(word)} />
      </div>
      <div className="rm-words">
        {content.words.map((w, i) => (
          <button
            key={w[0]}
            className={i < seen ? 'on' : ''}
            aria-label={`Word ${i + 1}`}
            aria-current={i === k}
            onClick={() => {
              setK(i);
              setSeen((n) => Math.max(n, i + 1));
            }}
          />
        ))}
      </div>
    </>
  );
}

function Listen({ content, turn, foot, onAnswer }) {
  const word = content.words[turn % content.words.length];
  const [shown, setShown] = useState(() => !canHearWord(word));
  useEffect(() => {
    const t = setTimeout(() => sayWord(word), 350);
    return () => clearTimeout(t);
  }, [word]);
  return (
    <>
      <h2>What did you hear?</h2>
      <SpeakButton onPlay={() => sayWord(word)} />
      {shown ? (
        <p className="rm-jp md" lang="ja">
          {word[0]}
        </p>
      ) : (
        <button className="rm-link" onClick={() => setShown(true)}>
          Can’t listen now? Show the word
        </button>
      )}
      <Choices
        options={content.words.map((w) => w[1])}
        right={word[1]}
        two
        ja={false}
        onRight={(first) => {
          setShown(true);
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot({ tone: 'bad', message: 'Not quite. Try another one.' })}
      />
    </>
  );
}

function Read({ content, foot, onAnswer }) {
  const [filled, setFilled] = useState(false);
  const { sentence, gap } = content;
  return (
    <>
      <h2>Fill the gap</h2>
      <div className="rm-card">
        <p className="rm-jp" lang="ja">
          {sentence[0]} <span className="rm-gap">{filled ? gap[0] : '\u00a0'}</span>{' '}
          {sentence.slice(2).join(' ')}
        </p>
        <p className="rm-en">{content.meaning}</p>
      </div>
      <Choices
        options={gap}
        right={gap[0]}
        onRight={(first) => {
          setFilled(true);
          sayLine(sentence.join(' '));
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot({ tone: 'bad', message: 'Not quite. Try another one.' })}
      />
    </>
  );
}

function Build({ content, foot, onAnswer }) {
  const { sentence } = content;
  const [pool] = useState(() => {
    const p = shuffle(sentence);
    if (p.join() === sentence.join()) p.push(p.shift());
    return p;
  });
  const [picked, setPicked] = useState([]);
  const slipped = useRef(false);
  const right = picked.length === pool.length && picked.map((i) => pool[i]).join() === sentence.join();

  const change = (next) => {
    setPicked(next);
    if (next.length < pool.length) foot({ message: 'Tap the pieces in order.' });
    else if (next.map((i) => pool[i]).join() === sentence.join()) {
      sayLine(sentence.join(' '));
      onAnswer(!slipped.current);
      foot({ ready: true, tone: 'good', message: cheer() });
    } else {
      slipped.current = true;
      foot({ tone: 'bad', message: 'Almost. Tap a piece to move it.' });
    }
  };
  useEffect(() => foot({ message: 'Tap the pieces in order.' }), [foot]);

  return (
    <>
      <h2>Build the sentence</h2>
      <p>{content.meaning}</p>
      <div className="rm-tiles top" lang="ja" role="group" aria-label="Your sentence">
        {picked.map((i, at) => (
          <button
            key={i}
            className={right ? 'ok' : ''}
            disabled={right}
            onClick={() => change(picked.filter((_, n) => n !== at))}
          >
            {pool[i]}
          </button>
        ))}
      </div>
      <div className="rm-tiles" lang="ja" role="group" aria-label="Pieces">
        {pool.map((piece, i) =>
          picked.includes(i) ? null : (
            <button key={i} onClick={() => change([...picked, i])}>
              {piece}
            </button>
          )
        )}
      </div>
    </>
  );
}

function Say({ content, foot }) {
  const [state, setState] = useState('wait');
  const line = content.sentence.join(' ');
  useEffect(() => {
    if (state !== 'now') return undefined;
    const t = setTimeout(() => {
      setState('done');
      foot({ ready: true, tone: 'good', message: 'Play it again and compare.' });
    }, 2500);
    return () => clearTimeout(t);
  }, [state, foot]);
  return (
    <>
      <h2>Say it out loud</h2>
      <div className="rm-card">
        <p className="rm-jp" lang="ja">
          {line}
        </p>
        <p className="rm-en">{content.meaning}</p>
        <SpeakButton small onPlay={() => sayLine(line)} />
      </div>
      <button
        className={`rm-spk${state === 'now' ? ' on' : ''}`}
        aria-label="Start your turn to speak"
        disabled={state === 'now'}
        onClick={() => {
          stopSpeaking();
          setState('now');
        }}
      >
        <Icon name="mic" />
      </button>
      <p role="status">
        {state === 'wait'
          ? 'Tap, then say it'
          : state === 'now'
            ? 'Your turn. Say it now!'
            : 'Want one more go? Tap again.'}
      </p>
    </>
  );
}

const PAD = 560;

function Write({ content, foot }) {
  const padRef = useRef(null);
  const inkRef = useRef(null);
  const [passed, setPassed] = useState(false);
  const drawing = useRef(null);

  const clear = useCallback(() => {
    const g = padRef.current.getContext('2d');
    const dark = document.documentElement.dataset.theme === 'dark';
    g.clearRect(0, 0, PAD, PAD);
    g.strokeStyle = dark ? '#5f422c' : '#f0dccb';
    g.lineWidth = 4;
    g.setLineDash([14, 14]);
    g.beginPath();
    g.moveTo(PAD / 2, 30);
    g.lineTo(PAD / 2, PAD - 30);
    g.moveTo(30, PAD / 2);
    g.lineTo(PAD - 30, PAD / 2);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = dark ? '#6d4a31' : '#f3d9c2';
    drawGlyph(g, content.write);
    if (!inkRef.current) {
      inkRef.current = document.createElement('canvas');
      inkRef.current.width = inkRef.current.height = PAD;
    }
    inkRef.current.getContext('2d', { willReadFrequently: true }).clearRect(0, 0, PAD, PAD);
    setPassed(false);
  }, [content.write]);

  useEffect(() => {
    let alive = true;
    clear();
    foot({ message: 'Trace over the pale shape.' });
    document.fonts
      .load(GLYPH_FONT, content.write)
      .then(() => alive && !drawing.current && clear())
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [clear, foot, content.write]);

  const at = (e) => {
    const r = padRef.current.getBoundingClientRect();
    return [((e.clientX - r.left) * PAD) / r.width, ((e.clientY - r.top) * PAD) / r.height];
  };
  const stroke = (canvas, from, to, color) => {
    const g = canvas.getContext('2d');
    g.strokeStyle = color;
    g.lineWidth = 38;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(...from);
    g.lineTo(...to);
    g.stroke();
  };
  const move = (to) => {
    stroke(padRef.current, drawing.current, to, '#ff8a34');
    stroke(inkRef.current, drawing.current, to, '#000');
    drawing.current = to;
  };
  const lift = () => {
    if (!drawing.current) return;
    drawing.current = null;
    if (passed) return;
    const result = traceResult(inkRef.current, (g) => drawGlyph(g, content.write), PAD);
    if (result === 'good') {
      setPassed(true);
      foot({ ready: true, tone: 'good', message: 'Lovely writing!' });
    } else if (result === 'messy')
      foot({ tone: 'bad', message: 'Stay on the pale shape. Tap Clear to try again.' });
    else foot({ message: 'Good. Keep tracing the rest.' });
  };

  return (
    <>
      <h2>Trace it with your finger</h2>
      <canvas
        ref={padRef}
        className="rm-pad"
        width={PAD}
        height={PAD}
        role="img"
        aria-label={`Writing pad for ${content.write}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = at(e);
          move(drawing.current);
        }}
        onPointerMove={(e) => drawing.current && move(at(e))}
        onPointerUp={lift}
        onPointerCancel={lift}
      />
      <div className="rm-row">
        <button
          className="rm-btn alt"
          onClick={() => {
            clear();
            foot({ message: 'Trace over the pale shape.' });
          }}
        >
          Clear
        </button>
        {!passed && (
          <button
            className="rm-link"
            onClick={() => foot({ ready: true, message: 'You can come back to this one.' })}
          >
            Skip writing
          </button>
        )}
      </div>
    </>
  );
}

const GLYPH_FONT = `700 ${PAD * 0.75}px "Zen Maru Gothic"`;

function drawGlyph(g, char) {
  g.font = `${GLYPH_FONT}, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(char, PAD / 2, PAD / 2 + 20);
}

function Use({ content, foot, onAnswer }) {
  const [ja, en] = content.question;
  useEffect(() => {
    const t = setTimeout(() => sayLine(ja), 350);
    return () => clearTimeout(t);
  }, [ja]);
  return (
    <>
      <h2>Your turn to answer</h2>
      <div className="rm-ask">
        <span className="rm-jp md" lang="ja">
          {ja}
        </span>
        <small>{en}</small>
      </div>
      <Choices
        options={content.replies}
        right={content.replies[0]}
        onRight={(first) => {
          sayLine(content.replies[0]);
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot({ tone: 'bad', message: 'Not quite. Try another one.' })}
      />
    </>
  );
}

const STEP_VIEWS = { Meet, Listen, Read, Build, Say, Write, Use };

/* ---------- the end of the lesson ---------- */

function Finish({ city, circle, done }) {
  if (circle === REVIEW) {
    return (
      <>
        <Stamp city={city} />
        <h2>You earned the {CITIES[city].name} stamp</h2>
        <p>{CITIES[city].goal}: you can do it now.</p>
      </>
    );
  }
  const left = LESSONS - done;
  return (
    <>
      <LessonRing done={done} />
      <h2>{left ? 'Lesson complete' : `“${CITIES[city].circles[circle]}” is complete`}</h2>
      <p>
        {left
          ? `${left} more ${left === 1 ? 'lesson' : 'lessons'} in this circle.`
          : circle === CIRCLES - 1
            ? 'Only the city review is left. Mochi is ready.'
            : 'Mochi can hop along the dots to the next circle.'}
      </p>
    </>
  );
}

/* isNew: this lesson moves the trip forward. doneBefore: lessons finished in this circle.
   onDone saves the lesson as soon as it ends; onFinish(another) leaves the end screen. */
export function LessonPlayer({ city, circle, lesson, isNew, tour, doneBefore, onClose, onDone, onFinish }) {
  const review = circle === REVIEW;
  const names = review ? REVIEW_STEPS : LESSON_STEPS;
  const steps = useMemo(
    () =>
      names.map((name, i) => ({
        name,
        content: lessonContent(city, review ? i : circle, review ? 0 : lesson)
      })),
    [names, city, circle, lesson, review]
  );
  const [i, setI] = useState(0);
  const [foot, setFoot] = useState({});
  const score = useRef({ answered: 0, right: 0, saved: false });
  const rootRef = useRef(null);
  const nextRef = useRef(null);
  const finished = i >= steps.length;
  const step = steps[i];
  const doneNow = isNew ? doneBefore + 1 : doneBefore;
  const circleDone = isNew && !review && doneNow === LESSONS;
  const title = review
    ? `${CITIES[city].name} city review`
    : `${CITIES[city].circles[circle]}: ${lessonTitle(city, circle, lesson)}`;

  const next = useCallback(() => {
    stopSpeaking();
    setFoot({});
    setI((n) => n + 1);
  }, []);
  const answer = useCallback((first) => {
    score.current.answered++;
    if (first) score.current.right++;
  }, []);

  useEffect(() => () => stopSpeaking(), []);

  // Answers count towards the streak once, when the lesson ends
  useEffect(() => {
    if (!finished || score.current.saved) return;
    score.current.saved = true;
    progressTracker.recRoad(score.current.answered, score.current.right);
    onDone();
  }, [finished, onDone]);

  const leave = useCallback(() => (finished ? onFinish(false) : onClose()), [finished, onFinish, onClose]);

  // Keep the keyboard and screen readers at the new step, then at the button
  useEffect(() => {
    rootRef.current?.querySelector('.rm-body h2')?.focus({ preventScroll: true });
    const body = rootRef.current?.querySelector('.rm-body');
    if (body) body.scrollTop = 0;
  }, [i]);
  const ready = finished || Boolean(foot.ready);
  useEffect(() => {
    if (ready) nextRef.current?.focus({ preventScroll: true });
  }, [ready]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') leave();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [leave]);

  const View = step && STEP_VIEWS[step.name];
  return (
    <section className="rm-lesson" role="dialog" aria-modal="true" aria-label={title} ref={rootRef}>
      <header>
        <button className="rm-round" onClick={leave} aria-label="Close the lesson">
          <Icon name="close" />
        </button>
        <div>
          <div className="rm-title">
            <span>
              {review ? (
                title
              ) : (
                <>
                  <span className="rm-wide">{CITIES[city].circles[circle]}: </span>
                  {lessonTitle(city, circle, lesson)}
                </>
              )}
              {!review && steps[0].content.sample && <em className="rm-sample">Sample</em>}
            </span>
            <span>{finished ? 'Done' : review ? `${i + 1} of ${steps.length}` : step.name}</span>
          </div>
          <div className="rm-bars" aria-hidden="true">
            {steps.map((s, n) => (
              <i key={n} className={n < i ? 'on' : ''} />
            ))}
          </div>
        </div>
      </header>
      <div className="rm-body">
        <div key={i}>
          {finished ? (
            <Finish city={city} circle={circle} done={doneNow} />
          ) : (
            <View
              content={step.content}
              turn={review ? i : lesson}
              foot={setFoot}
              onNext={next}
              onAnswer={answer}
            />
          )}
        </div>
      </div>
      <footer>
        <div>
          <p className={foot.tone || ''} role="status">
            {foot.message && !finished && (
              <>
                <MochiUse />
                <span>{foot.message}</span>
              </>
            )}
          </p>
          {!finished ? (
            <button ref={nextRef} className="rm-btn" disabled={!foot.ready} onClick={foot.action || next}>
              {foot.label || 'Continue'}
            </button>
          ) : tour ? (
            <button ref={nextRef} className="rm-btn" onClick={() => onFinish(false)}>
              Save my progress
            </button>
          ) : isNew && !review && !circleDone ? (
            <>
              <button className="rm-btn alt" onClick={() => onFinish(false)}>
                Back to town
              </button>
              <button ref={nextRef} className="rm-btn" onClick={() => onFinish(true)}>
                Next lesson
              </button>
            </>
          ) : (
            <button ref={nextRef} className="rm-btn" onClick={() => onFinish(false)}>
              {circleDone ? 'Follow the dots' : 'Back to town'}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
