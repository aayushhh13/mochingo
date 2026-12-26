/* One lesson: a row of short tasks. data/practice.js picks them, this file shows them.
   A wrong answer comes back at the end, and what went well or badly is saved in the memory. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MochiUse } from '../../components/Icons.jsx';
import { Kana } from '../../components/StartScene.jsx';
import { dayOf } from '../../utils/memory.js';
import { count } from '../../utils/report.js';
import { hasJapaneseVoice, speak, stopSpeaking } from '../../utils/speech.js';
import { progressTracker } from '../../utils/storage.js';
import { CITIES } from './data/cities.js';
import { REVIEW, stopsOf } from './data/path.js';
import { lessonTasks } from './data/practice.js';
import { NotePage } from './Memo.jsx';
import { Icon, LessonRing, Stamp } from './parts.jsx';
import { J, RomajiSwitch, plain, split } from './romaji.jsx';
import { TracePad } from './TracePad.jsx';

const RETURNS = 2; // how often one task can come back in the same lesson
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

/* ---------- the tasks ----------
   Each gets its task, `foot`, which sets what Mochi says and the button, and
   onAnswer(right the first time, the word it was about). */

const TRY = { tone: 'bad', message: 'Not quite. Try another one.' };
const useHint = (foot, message) => useEffect(() => foot({ message }), [foot, message]);

/* A new word: look, guess, flip */
function See({ task, foot }) {
  const [flip, setFlip] = useState(false);
  const [seen, setSeen] = useState(false);
  const { word } = task;
  useEffect(() => foot(seen ? { ready: true, message: 'Say it once out loud, then go on.' } : { message: 'Here’s a new word. Tap the card to see what it means.' }), [seen, foot]);
  return (
    <>
      <h2>New word</h2>
      <button
        className={`lf${flip ? ' flip' : ''}`}
        aria-label={flip ? word[1] : `${plain(word[0])}. Tap to see the meaning`}
        onClick={() => {
          setFlip(!flip);
          setSeen(true);
          if (!flip) sayWord(word);
        }}
      >
        <span className="lf-in">
          <span className="lf-side" lang="ja">
            <span className="rm-jp xl">
              <J>{word[0]}</J>
            </span>
            {word[2] && <small className="jp">{word[2]}</small>}
            <em lang="en">Tap to flip</em>
          </span>
          <span className="lf-side back">
            <b>{word[1]}</b>
            <span className="rm-jp md" lang="ja">
              <J>{word[0]}</J>
            </span>
            <em>Tap to flip back</em>
          </span>
        </span>
      </button>
      <SpeakButton small onPlay={() => sayWord(word)} />
    </>
  );
}

/* Read a word, choose the meaning */
function Meaning({ task, foot, onAnswer }) {
  const { word, options } = task;
  useHint(foot, 'You know this one. What does it mean?');
  return (
    <>
      <h2>What does it mean?</h2>
      <div className="rm-card row">
        <p className="rm-jp" lang="ja">
          <J>{word[0]}</J>
          {word[2] && <small className="jp">{word[2]}</small>}
        </p>
        <SpeakButton small onPlay={() => sayWord(word)} />
      </div>
      <Choices
        options={options.map((w) => w[1])}
        right={word[1]}
        two
        ja={false}
        onRight={(first) => {
          sayWord(word);
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot(TRY)}
      />
    </>
  );
}

/* Read the English, find the Japanese word */
function Pick({ task, foot, onAnswer }) {
  const { word, options } = task;
  useHint(foot, 'How do you say it in Japanese?');
  return (
    <>
      <h2>Find the word</h2>
      <div className="rm-card">
        <p className="rm-en">{word[1]}</p>
      </div>
      <Choices
        options={options.map((w) => w[0])}
        right={word[0]}
        two
        onRight={(first) => {
          sayWord(word);
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot(TRY)}
      />
    </>
  );
}

/* Put the kana of a word in order */
function Spell({ task, foot, onAnswer }) {
  const { word, tiles, answer } = task;
  return (
    <Order
      title="Spell the word"
      hint="Tap the letters in order."
      en={word[1]}
      pieces={tiles}
      answer={answer}
      foot={foot}
      onRight={(first) => {
        sayWord(word);
        onAnswer(first);
      }}
    />
  );
}

function Match({ task, foot, onAnswer }) {
  const { words } = task;
  const [sides] = useState(() => [shuffle(words), shuffle(words)]);
  const [pick, setPick] = useState(null); // [side, word]
  const [done, setDone] = useState([]);
  const [bad, setBad] = useState(null);
  const slips = useRef(new Set());
  useHint(foot, 'Tap a word, then its meaning.');
  const tap = (side, w) => {
    if (side === 0) sayWord(w);
    if (!pick || pick[0] === side) return setPick([side, w]);
    setPick(null);
    if (pick[1] !== w) {
      slips.current.add(side ? pick[1] : w); // the Japanese word that went wrong
      setBad([side, w, pick[1]]);
      setTimeout(() => setBad(null), 400);
      return foot({ tone: 'bad', message: 'Not a pair. Try again.' });
    }
    onAnswer(!slips.current.has(w), w);
    const all = [...done, w];
    setDone(all);
    foot(all.length === words.length ? { ready: true, tone: 'good', message: cheer() } : { message: `${words.length - all.length} to go` });
  };
  const wrong = (side, w) => bad && w === (side === bad[0] ? bad[1] : bad[2]);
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
                className={done.includes(w) ? 'ok' : wrong(side, w) ? 'no' : ''}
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

/* Hear a word or a sentence, choose the meaning */
function Hear({ task, foot, onAnswer }) {
  const { word, line, options } = task;
  const [ja, en] = word || line;
  const [shown, setShown] = useState(() => !word && !hasJapaneseVoice());
  const play = useCallback(() => (word ? sayWord(word) : sayLine(ja)), [word, ja]);
  useHint(foot, 'Listen. You can play it as often as you like.');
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
        options={options.map((o) => o[1])}
        right={en}
        two={Boolean(word)}
        ja={false}
        onRight={(first) => {
          setShown(true);
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot(TRY)}
      />
    </>
  );
}

/* Read a sentence, choose the meaning */
function Read({ task, foot, onAnswer }) {
  const { line, options } = task;
  useHint(foot, 'Read it slowly. What does it say?');
  return (
    <>
      <h2>What does it say?</h2>
      <div className="rm-card row">
        <p className="rm-jp" lang="ja">
          <J>{line[0]}</J>
        </p>
        <SpeakButton small onPlay={() => sayLine(line[0])} />
      </div>
      <Choices
        options={options.map((o) => o[1])}
        right={line[1]}
        ja={false}
        onRight={(first) => {
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot(TRY)}
      />
    </>
  );
}

/* Read the English, choose the sentence */
function Choose({ task, foot, onAnswer }) {
  const { line, options } = task;
  useHint(foot, 'Which sentence says this?');
  return (
    <>
      <h2>Find the sentence</h2>
      <div className="rm-card">
        <p className="rm-en">{line[1]}</p>
      </div>
      <Choices
        options={options.map((o) => o[0])}
        right={line[0]}
        onRight={(first) => {
          sayLine(line[0]);
          onAnswer(first);
          foot({ ready: true, tone: 'good', message: cheer() });
        }}
        onWrong={() => foot(TRY)}
      />
    </>
  );
}

function Explain({ task, foot }) {
  useEffect(() => foot({ ready: true, message: task.again ? 'This one was tricky, so here it is again.' : 'Read this first. I’ll keep it in your Mochi Memo.' }), [foot, task]);
  return (
    <>
      <h2>Mochi’s note</h2>
      <NotePage note={task.note} />
    </>
  );
}

function Fill({ task, foot, onAnswer }) {
  const [filled, setFilled] = useState(false);
  const [a, answer, b, en, wrong] = task.fill;
  useHint(foot, 'Which piece goes in the gap?');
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

/* Put pieces in order: the words of a sentence, or the kana of a word */
function Order({ title, hint, en, pieces, answer, small, foot, onRight }) {
  const [pool] = useState(() => {
    const p = shuffle(pieces);
    if (p.join() === answer.join()) p.push(p.shift());
    return p;
  });
  const [picked, setPicked] = useState([]);
  const slipped = useRef(false);
  const same = (list) => list.map((i) => pool[i]).join() === answer.join();
  const right = same(picked);
  const change = (next) => {
    setPicked(next);
    if (next.length < answer.length) foot({ message: hint });
    else if (same(next)) {
      onRight(!slipped.current);
      foot({ ready: true, tone: 'good', message: cheer() });
    } else {
      slipped.current = true;
      foot({ tone: 'bad', message: 'Almost. Tap a piece to take it out.' });
    }
  };
  useHint(foot, hint);
  return (
    <>
      <h2>{title}</h2>
      <p className="rm-en">{en}</p>
      <div className={`rm-tiles top${small ? '' : ' big'}`} lang="ja" role="group" aria-label="Your answer">
        {picked.map((i, at) => (
          <button key={i} className={right ? 'ok' : ''} disabled={right} onClick={() => change(picked.filter((_, n) => n !== at))}>
            <J>{pool[i]}</J>
          </button>
        ))}
      </div>
      <div className={`rm-tiles${small ? '' : ' big'}`} lang="ja" role="group" aria-label="Pieces">
        {pool.map((piece, i) =>
          picked.includes(i) ? null : (
            <button key={i} disabled={right || picked.length === answer.length} onClick={() => change([...picked, i])}>
              <J>{piece}</J>
            </button>
          )
        )}
      </div>
    </>
  );
}

function Build({ task, foot, onAnswer }) {
  const [sentence, en] = task.build;
  return (
    <Order
      small
      title="Build the sentence"
      hint="Tap the pieces in order."
      en={en}
      pieces={sentence}
      answer={sentence}
      foot={foot}
      onRight={(first) => {
        sayLine(sentence.join(' '));
        onAnswer(first);
      }}
    />
  );
}

function Say({ task, foot }) {
  const [state, setState] = useState('wait');
  const [pieces, en] = task.build;
  const line = pieces.join(' ');
  useHint(foot, 'Tap the microphone and say it out loud.');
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
function Chat({ task, foot, onAnswer }) {
  const { talk } = task;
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

function Write({ task, foot }) {
  const [letter, reading, meaning] = task.letter;
  return (
    <>
      <h2>
        Trace{' '}
        <span className="jp" lang="ja">
          <J always>{reading ? `{${letter}|${split(reading).map((x) => x[1]).join('')}}` : letter}</J>
        </span>
      </h2>
      {meaning && <p className="rm-en">{meaning}</p>}
      <TracePad letter={letter} foot={foot} />
    </>
  );
}

const VIEWS = {
  see: See,
  meaning: Meaning,
  hear: Hear,
  pick: Pick,
  spell: Spell,
  match: Match,
  note: Explain,
  read: Read,
  hearLine: Hear,
  fill: Fill,
  build: Build,
  choose: Choose,
  say: Say,
  chat: Chat,
  write: Write,
};

/* ---------- the end of the lesson ---------- */

function Finish({ city, stop, lesson, done, score }) {
  const { title, topic, lessons } = stopsOf(city)[stop];
  const left = lessons.length - done;
  const stamp = stop === REVIEW && lesson === lessons.length - 1;
  return (
    <>
      {stamp ? <Stamp city={city} /> : <LessonRing done={done} count={lessons.length} />}
      <h2>{stamp ? `You earned the ${CITIES[city].name} stamp` : left ? 'Lesson complete' : topic === undefined ? 'Practice complete' : `“${title}” is complete`}</h2>
      <p>
        {stamp
          ? `Goal reached: ${CITIES[city].goal}`
          : left
            ? `${left} more ${left === 1 ? 'lesson' : 'lessons'} at this stop.`
            : 'Mochi can hop along the dots to the next stop.'}
      </p>
      {score.asked > 0 && (
        <div className="rm-card rm-score">
          <b>
            {score.right} of {score.asked} right the first time
          </b>
          {score.missed.length ? (
            <>
              <small>These will come back in your next lessons:</small>
              <ul>
                {score.missed.slice(0, 5).map((ja) => (
                  <li key={ja} lang="ja" className="jp">
                    {plain(ja)}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <small>Not one slip. Harder questions are on their way.</small>
          )}
        </div>
      )}
    </>
  );
}

/* How a task is named on the end screen, when it went wrong */
const nameOf = (task, word) => (word || task.word)?.[0] || task.line?.[0] || (task.fill ? `${task.fill[0]} ${task.fill[1]} ${task.fill[2]}` : task.build[0].join(' ')).trim();

/* isNew: this lesson moves the trip forward. doneBefore: lessons finished at this stop.
   onDone saves the lesson as soon as it ends; onFinish(another) leaves the end screen. */
export function LessonPlayer({ city, stop, lesson, isNew, tour, doneBefore, onClose, onDone, onFinish }) {
  const here = stopsOf(city)[stop];
  const { name } = here.lessons[lesson];
  const [queue, setQueue] = useState(() => lessonTasks(city, stop, lesson, { memory: progressTracker.memory(), today: dayOf() }));
  const [i, setI] = useState(0);
  const [bar, setBar] = useState(0); // never goes back, also when a task is added
  const [foot, setFoot] = useState({});
  const [score, setScore] = useState({ asked: 0, right: 0, missed: [] });
  const memory = useRef({}); // { item: false as soon as one answer about it went wrong }
  const saved = useRef(false);
  const rootRef = useRef(null);
  const nextRef = useRef(null);
  const finished = i >= queue.length;
  const task = queue[i];
  const doneNow = isNew ? doneBefore + 1 : doneBefore;
  const after = isNew ? here.lessons[lesson + 1] : null;
  const title = `${here.title}: ${name}`;

  const next = useCallback(() => {
    stopSpeaking();
    setFoot({});
    setBar((b) => Math.max(b, (i + 1) / queue.length));
    setI(i + 1);
  }, [i, queue.length]);
  const answer = useCallback(
    (first, word) => {
      // a pair counts for its own word, everything else for the whole task
      const keys = word ? [task.keys[task.words.indexOf(word)]] : task.keys;
      for (const k of keys) memory.current[k] = first && memory.current[k] !== false;
      if (!task.again)
        setScore((s) => {
          const label = first || !keys.length ? null : nameOf(task, word);
          return { asked: s.asked + 1, right: s.right + (first ? 1 : 0), missed: label && !s.missed.includes(label) ? [...s.missed, label] : s.missed };
        });
      const turn = (task.again || 0) + 1;
      if (first || !keys.length || turn > RETURNS) return;
      const back = word ? { type: 'meaning', word, keys, options: [word, ...task.words.filter((w) => w !== word)] } : task;
      setQueue((q) => [...q, { ...back, again: turn }]);
    },
    [task]
  );

  useEffect(() => () => stopSpeaking(), []);

  // Answers count towards the streak once, when the lesson ends
  useEffect(() => {
    if (!finished || saved.current) return;
    saved.current = true;
    progressTracker.recMemory(memory.current);
    progressTracker.recRoad(score.asked, score.right);
    count('lesson finished', { city: city + 1, stop: stop + 1, lesson: lesson + 1, right: score.right, asked: score.asked, visitor: Boolean(tour) });
    onDone();
  }, [finished, score, onDone, city, stop, lesson, tour]);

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

  const View = task && VIEWS[task.type];
  return (
    <section className="rm-lesson" role="dialog" aria-modal="true" aria-label={title} ref={rootRef}>
      <header>
        <button className="rm-round" onClick={leave} aria-label="Close the lesson">
          <Icon name="close" />
        </button>
        <div>
          <div className="rm-title">
            <span>
              <span className="rm-wide">{here.title} · </span>
              {name}
            </span>
            <span>{finished ? 'Done' : task.again ? 'Once more' : ''}</span>
          </div>
          <div className="rm-line" role="progressbar" aria-label="Lesson" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(bar * 100)}>
            <i style={{ width: `${bar * 100}%` }} />
          </div>
        </div>
        <RomajiSwitch />
      </header>
      <div className="rm-body">
        <div key={i}>
          {finished ? (
            <Finish city={city} stop={stop} lesson={lesson} done={doneNow} score={score} />
          ) : (
            <View task={task} foot={setFoot} onAnswer={answer} />
          )}
        </div>
      </div>
      <footer className={finished ? 'end' : ''}>
        <div>
          {!finished && (
            <div className={`rm-guide ${foot.tone || ''}`}>
              <MochiUse />
              <p role="status">{foot.message}</p>
            </div>
          )}
          {!finished ? (
            <button ref={nextRef} className="rm-btn" disabled={!foot.ready} onClick={next}>
              Continue
            </button>
          ) : tour ? (
            <button ref={nextRef} className="rm-btn" onClick={() => onFinish(false)}>
              Save my progress
            </button>
          ) : after ? (
            <>
              <button className="rm-btn alt" onClick={() => onFinish(false)}>
                Back to town
              </button>
              <button ref={nextRef} className="rm-btn" onClick={() => onFinish(true)}>
                {after.kind === 'kana' ? 'Next: Learn Kana' : 'Next lesson'}
              </button>
            </>
          ) : (
            <button ref={nextRef} className="rm-btn" onClick={() => onFinish(false)}>
              {isNew && stop !== REVIEW ? 'Follow the dots' : 'Back to town'}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
