/* One lesson. Each stop has three: new words, one grammar point, and a short chat. */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MochiUse } from '../../components/Icons.jsx';
import { hasJapaneseVoice, speak, stopSpeaking } from '../../utils/speech.js';
import { progressTracker } from '../../utils/storage.js';
import { CIRCLES, CITIES, LESSONS, REVIEW } from './data/cities.js';
import { KINDS, lessonContent, lessonTitle } from './data/lessons.js';
import { Kana } from '../../components/StartScene.jsx';
import { NotePage } from './Memo.jsx';
import { TracePad } from './TracePad.jsx';
import { J, RomajiSwitch, plain, split } from './romaji.jsx';
import { Icon, LessonRing, Stamp } from './parts.jsx';

const LESSON_STEPS = [
  ['Flashcards', 'Match', 'Listen', 'Write'],
  ['Mochi Memo', 'Fill the gap', 'Build', 'Say it'],
  ['Listen', 'Chat', 'Build', 'Write'],
];
const REVIEW_STEPS = ['Match', 'Listen', 'Fill the gap', 'Build', 'Chat', 'Listen'];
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

const sayWord = ([kana, , kanji]) => speak(plain(kana), kanji || '', { recorded: kanji !== undefined });
const sayLine = (text) => speak(plain(text), '', { recorded: false });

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
            {ja ? <J>{value}</J> : value}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- the steps ----------
   Each gets the lesson content and `foot`, which sets the message and the button below. */

/* Flashcards: look, guess, flip */
function Cards({ content, foot, onNext }) {
  const [k, setK] = useState(0);
  const [flip, setFlip] = useState(false);
  const word = content.words[k];
  const last = content.words.length - 1;
  useEffect(() => {
    if (!flip) foot({ message: 'What does it mean? Tap the card.' });
    else
      foot({
        ready: true,
        label: k < last ? 'Next card' : 'Continue',
        message: k < last ? `${last - k} more` : 'All eight done',
        action: () => {
          if (k === last) return onNext();
          setFlip(false);
          setK(k + 1);
        },
      });
  }, [k, last, flip, foot, onNext]);
  return (
    <>
      <h2>New words</h2>
      <button
        key={k}
        className={`lf${flip ? ' flip' : ''}`}
        aria-label={flip ? word[1] : `${plain(word[0])}. Tap to see the meaning`}
        onClick={() => {
          setFlip(!flip);
          if (!flip) sayWord(word);
        }}
      >
        <span className="lf-in">
          <span className="lf-side" lang="ja">
            <span className="rm-jp xl">
              <J>{word[0]}</J>
            </span>
            {word[2] && <small className="jp">{word[2]}</small>}
          </span>
          <span className="lf-side back">
            <b>{word[1]}</b>
            <span className="rm-jp md" lang="ja">
              <J>{word[0]}</J>
            </span>
          </span>
        </span>
      </button>
      <div className="lf-row">
        <div className="rm-bars" aria-hidden="true">
          {content.words.map((w, i) => (
            <i key={w[0]} className={i <= k ? 'on' : ''} />
          ))}
        </div>
        <SpeakButton small onPlay={() => sayWord(word)} />
      </div>
    </>
  );
}

function Match({ content, foot, onAnswer }) {
  const [words] = useState(() => shuffle(content.words).slice(0, 4));
  const [sides] = useState(() => [shuffle(words), shuffle(words)]);
  const [pick, setPick] = useState(null); // [side, word]
  const [done, setDone] = useState([]);
  const [bad, setBad] = useState(null);
  useEffect(() => foot({ message: 'Tap a word, then its meaning.' }), [foot]);
  const tap = (side, w) => {
    if (side === 0) sayWord(w);
    if (!pick || pick[0] === side) return setPick([side, w]);
    setPick(null);
    if (pick[1] !== w) {
      onAnswer(false);
      setBad(w[0] + pick[1][0]);
      setTimeout(() => setBad(null), 400);
      return foot({ tone: 'bad', message: 'Not a pair. Try again.' });
    }
    onAnswer(true);
    const all = [...done, w];
    setDone(all);
    foot(all.length === words.length ? { ready: true, tone: 'good', message: cheer() } : { message: `${words.length - all.length} to go` });
  };
  return (
    <>
      <h2>Match the pairs</h2>
      <div className="lm">
        {sides.map((list, side) => (
          <div key={side} className="rm-op">
            {list.map((w) => (
              <button
                key={w[0]}
                lang={side ? undefined : 'ja'}
                disabled={done.includes(w)}
                aria-pressed={pick?.[0] === side && pick[1] === w}
                className={done.includes(w) ? 'ok' : bad?.includes(w[0]) ? 'no' : ''}
                onClick={() => tap(side, w)}
              >
                {side ? w[1] : <J>{w[0]}</J>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Listen({ content, foot, onAnswer }) {
  const [ja, en, wrong] = content.listen;
  const { word } = content;
  const [shown, setShown] = useState(() => !word && !hasJapaneseVoice());
  const play = useCallback(() => (word ? sayWord(word) : sayLine(ja)), [word, ja]);
  useEffect(() => {
    const t = setTimeout(play, 350);
    return () => clearTimeout(t);
  }, [play]);
  return (
    <>
      <h2>What did you hear?</h2>
      <SpeakButton onPlay={play} />
      {shown ? (
        <p className="rm-jp md" lang="ja">
          <J>{ja}</J>
        </p>
      ) : (
        <button className="rm-link" onClick={() => setShown(true)}>
          Can’t listen now? Show the words
        </button>
      )}
      <Choices
        options={[en, ...wrong]}
        right={en}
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

function Explain({ content, foot }) {
  useEffect(() => foot({ ready: true, message: 'Saved in your Mochi Memo.' }), [foot]);
  return (
    <>
      <h2>Mochi’s note</h2>
      <NotePage note={content.note} />
    </>
  );
}

function Read({ content, foot, onAnswer }) {
  const [filled, setFilled] = useState(false);
  const [a, answer, b, en, wrong] = content.fill;
  return (
    <>
      <h2>Fill the gap</h2>
      <div className="rm-card">
        <p className="rm-jp" lang="ja">
          <J>{a}</J> <span className="rm-gap">{filled ? <J>{answer}</J> : '\u00a0'}</span> <J>{b}</J>
        </p>
        <p className="rm-en">{en}</p>
      </div>
      <Choices
        options={[answer, ...wrong]}
        right={answer}
        onRight={(first) => {
          setFilled(true);
          sayLine(`${a} ${answer} ${b}`);
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot({ tone: 'bad', message: 'Not quite. Try another one.' })}
      />
    </>
  );
}

function Build({ content, foot, onAnswer }) {
  const [sentence, en] = content.build;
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
      <p className="rm-en">{en}</p>
      <div className="rm-tiles top" lang="ja" role="group" aria-label="Your sentence">
        {picked.map((i, at) => (
          <button key={i} className={right ? 'ok' : ''} disabled={right} onClick={() => change(picked.filter((_, n) => n !== at))}>
            <J>{pool[i]}</J>
          </button>
        ))}
      </div>
      <div className="rm-tiles" lang="ja" role="group" aria-label="Pieces">
        {pool.map((piece, i) =>
          picked.includes(i) ? null : (
            <button key={i} onClick={() => change([...picked, i])}>
              <J>{piece}</J>
            </button>
          )
        )}
      </div>
    </>
  );
}

function Say({ content, foot }) {
  const [state, setState] = useState('wait');
  const [pieces, en] = content.build;
  const line = pieces.join(' ');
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
          <J>{line}</J>
        </p>
        <p className="rm-en">{en}</p>
        <SpeakButton small onPlay={() => sayLine(line)} />
      </div>
      <button className={`rm-spk${state === 'now' ? ' on' : ''}`} aria-label="Start your turn to speak" disabled={state === 'now'}
        onClick={() => {
          stopSpeaking();
          setState('now');
        }}
      >
        <Icon name="mic" />
      </button>
      <p role="status">{state === 'wait' ? 'Tap, then say it' : state === 'now' ? 'Your turn. Say it now!' : 'Want one more go? Tap again.'}</p>
    </>
  );
}

/* A chat with one of the kana people */
function Chat({ content, foot, onAnswer }) {
  const { talk } = content;
  const [at, setAt] = useState(1); // the line that waits for an answer
  const over = at >= talk.length;
  const line = talk[at - 1].ja;
  useEffect(() => {
    foot(over ? { ready: true, tone: 'good', message: 'You had a chat in Japanese!' } : { message: 'What do you say?' });
    if (over || !line) return undefined;
    const t = setTimeout(() => sayLine(line), 350);
    return () => clearTimeout(t);
  }, [over, line, foot]);
  return (
    <>
      <h2>Your turn to talk</h2>
      <div className="lc">
        <svg viewBox="-140 -275 280 285" aria-hidden="true">
          <Kana ch={talk[0].who} pose="" />
        </svg>
        <div className="lc-lines">
          {talk.slice(0, at).map((l, i) => {
            const mine = Boolean(l.ask);
            return (
              <p key={i} className={mine ? 'me' : ''} lang="ja">
                <span className="rm-jp md">
                  <J>{mine ? l.ask[0] : l.ja}</J>
                </span>
                {!mine && <small lang="en">{l.en}</small>}
              </p>
            );
          })}
        </div>
      </div>
      {!over && (
        <>
          <p className="rm-sub">{talk[at].en}</p>
          <Choices
            key={at}
            options={talk[at].ask}
            right={talk[at].ask[0]}
            onRight={(first) => {
              sayLine(talk[at].ask[0]);
              onAnswer(first);
              setTimeout(() => setAt(at + 2 > talk.length ? talk.length : at + 2), 900);
            }}
            onWrong={() => foot({ tone: 'bad', message: 'Not quite. Try another one.' })}
          />
        </>
      )}
    </>
  );
}

function Write({ content, foot, onNext }) {
  const [k, setK] = useState(0);
  const [letter, reading, meaning] = content.letters[k];
  const more = k < content.letters.length - 1;
  // a stop can have two letters: the button then goes to the second one first
  const footer = useCallback(
    (f) => foot({ ...f, label: more ? 'Next letter' : 'Continue', action: () => (more ? setK((n) => n + 1) : onNext()) }),
    [foot, more, onNext]
  );
  return (
    <>
      <h2>
        Trace{' '}
        <span className="jp" lang="ja">
          <J always>{reading ? `{${letter}|${split(reading).map((x) => x[1]).join('')}}` : letter}</J>
        </span>
      </h2>
      {meaning && <p className="rm-en">{meaning}</p>}
      <TracePad key={letter} letter={letter} foot={footer} />
    </>
  );
}

const STEP_VIEWS = {
  Flashcards: Cards,
  Match,
  Listen,
  Write,
  'Mochi Memo': Explain,
  'Fill the gap': Read,
  Build,
  'Say it': Say,
  Chat,
};

/* ---------- the end of the lesson ---------- */

function Finish({ city, circle, done }) {
  if (circle === REVIEW) {
    return (
      <>
        <Stamp city={city} />
        <h2>You earned the {CITIES[city].name} stamp</h2>
        <p>Goal reached: {CITIES[city].goal}</p>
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
          ? `${left} more ${left === 1 ? 'lesson' : 'lessons'} at this stop.`
          : circle === CIRCLES - 1
            ? 'Only the city review is left. Mochi is ready.'
            : 'Mochi can hop along the dots to the next stop.'}
      </p>
    </>
  );
}

/* isNew: this lesson moves the trip forward. doneBefore: lessons finished in this circle.
   onDone saves the lesson as soon as it ends; onFinish(another) leaves the end screen. */
export function LessonPlayer({ city, circle, lesson, isNew, tour, doneBefore, onClose, onDone, onFinish }) {
  const review = circle === REVIEW;
  const names = review ? REVIEW_STEPS : LESSON_STEPS[lesson];
  const steps = useMemo(
    () =>
      names.map((name, i) => ({
        name,
        content: lessonContent(city, review ? i : circle, review ? 3 : lesson),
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
                  {KINDS[lesson]}
                </>
              )}
            </span>
            <span>{finished ? 'Done' : review ? `${i + 1} of ${steps.length}` : step.name}</span>
          </div>
          <div className="rm-bars" aria-hidden="true">
            {steps.map((s, n) => (
              <i key={n} className={n < i ? 'on' : ''} />
            ))}
          </div>
        </div>
        <RomajiSwitch />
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
