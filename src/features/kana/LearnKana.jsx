/* Learn Kana: a table of all letters, a window about the one you tapped, and one Practice button.
   Nothing is locked, and the app picks which letters come next. Sounds are only played in the
   table: practice is about reading, so it is silent.

   task: a kana lesson of the roadmap, { name, s, part, letters }. The page then opens at those
   letters, and one finished round of them finishes the lesson. */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MochiUse } from '../../components/Icons.jsx';
import { useInert } from '../../hooks/useInert.js';
import { shuffle } from '../../utils/japanese.js';
import { CHARS, checkTyped, glyph, kana, playKana, playText } from '../../utils/kanaEngine.js';
import { store } from '../../utils/storage.js';
import { Icon } from '../roadmap/parts.jsx';
import '../roadmap/roadmap.css';
import './kana.css';
import { progressTracker } from '../../utils/storage.js';

const by = new Map(CHARS.map((c) => [c.id, c]));
const table = (text) => text.split(' ').map((id) => (id === '-' ? null : by.get(id)));
const PARTS = [
  { id: 'main', name: 'Letters', cells: table('a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya - yu - yo ra ri ru re ro wa - wo - n') },
  { id: 'marks', name: 'With marks ゛゜', cells: table('ga gi gu ge go za ji zu ze zo da di du de do ba bi bu be bo pa pi pu pe po') },
  { id: 'pairs', name: 'Pairs きゃ', cells: table('kya kyu kyo sha shu sho cha chu cho nya nyu nyo hya hyu hyo mya myu myo rya ryu ryo gya gyu gyo ja ju jo bya byu byo pya pyu pyo') },
];
const NAME = { h: 'hiragana', k: 'katakana' };
const FULL = 4; // right answers in a row that fill a letter's bar
const ROUND = 10;
const level = (c, s) => Math.min(FULL, kana.item(c.id, s, 'r')?.b || 0);
const wordOf = (c, s) => c.example_words?.[NAME[s]];

/* Letters already started come first (the shakiest at the front), then new ones in table order */
function pickRound(cells, s) {
  const seen = (c) => Boolean(kana.item(c.id, s, 'r'));
  const open = cells.filter((c) => seen(c) && level(c, s) < FULL).sort((a, b) => level(a, s) - level(b, s));
  const fresh = cells.filter((c) => !seen(c));
  const full = shuffle(cells.filter((c) => level(c, s) >= FULL));
  return shuffle([...open.slice(0, fresh.length ? 6 : ROUND), ...fresh, ...open.slice(6), ...full].slice(0, ROUND));
}

const KINDS = [
  { id: 'cards', name: 'Flashcards', text: 'Remember the sound', show: ['あ', 'a'] },
  { id: 'type', name: 'Typing', text: 'Type the sound', show: ['か', 'ka'] },
  { id: 'both', name: 'Both', text: 'Flashcards first, then typing', show: ['あ', 'ka'] },
];

/* The question after pressing Practice */
function Chooser({ letters, onPick, onClose }) {
  const first = useRef(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <section className="lk-play" role="dialog" aria-modal="true" aria-label="Choose your practice" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header>
        <button className="rm-round" aria-label="Back to the table" onClick={onClose}><Icon name="close" /></button>
      </header>
      <div className="lk-ask">
        <MochiUse />
        <h2>How do you want to practise?</h2>
        <p>{letters ? <>Your letters: <span className="jp" lang="ja">{letters.join(' ')}</span></> : 'Ten letters, picked for you.'}</p>
        <div>
          {KINDS.map((k, i) => (
            <button key={k.id} ref={i ? null : first} onClick={() => onPick(k.id)}>
              <span aria-hidden="true"><b className="jp">{k.show[0]}</b><i>{k.show[1]}</i></span>
              <b>{k.name}</b>
              <small>{k.text}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Practice({ kind, cells, s, backTo, onEnd, onClose }) {
  const [queue, setQueue] = useState(() => {
    const round = pickRound(cells, s);
    const ask = (cards) => round.map((c) => ({ c, cards }));
    return kind === 'both' ? [...ask(true), ...ask(false)] : ask(kind === 'cards');
  });
  const [total] = useState(queue.length);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false); // the back of the card, or the answer
  const [ok, setOk] = useState(null);
  const [text, setText] = useState('');
  const [right, setRight] = useState(0);
  const main = useRef(null);
  const timer = useRef(0);
  const count = useRef({ ok: 0, no: 0 });
  const { c, cards } = queue[i] || {};
  const over = !c;
  useEffect(() => {
    if (over) onEnd?.();
  }, [over, onEnd]);
  useEffect(() => {
    main.current?.focus({ preventScroll: true });
  }, [i]);
  useEffect(() => {
    const began = Date.now();
    const round = count.current;
    return () => {
      clearTimeout(timer.current);
      progressTracker.session('a', { ...round, skip: 0, best: 0, ms: Date.now() - began });
    };
  }, []);

  const next = () => {
    setShown(false);
    setOk(null);
    setText('');
    setI((n) => n + 1);
  };
  /* A missed letter comes back once more at the end of the round */
  const mark = (good) => {
    kana.rec(c.id, s, 'r', good);
    progressTracker.rec('a', `${c.id}:${s}`, 5, good, s); // the streak and the daily goal
    count.current[good ? 'ok' : 'no']++;
    if (i < total) {
      if (good) setRight((n) => n + 1);
      else setQueue((q) => [...q, { c, cards }]);
    }
  };
  const flip = () => setShown(!shown);
  const check = (e) => {
    e.preventDefault();
    if (ok === false) return next();
    if (ok || !text.trim()) return undefined;
    const good = checkTyped({ accepted: [c.romaji, ...(c.alt_romaji || []), ...(c.id === 'n' ? ['nn'] : [])] }, text);
    mark(good);
    setOk(good);
    if (good) timer.current = setTimeout(next, 800);
    return undefined;
  };
  const word = c && wordOf(c, s);

  return (
    <section className="lk-play" role="dialog" aria-modal="true" aria-label={KINDS.find((k) => k.id === kind).name} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header>
        <button className="rm-round" aria-label="Stop practising" onClick={onClose}><Icon name="close" /></button>
        <div className="lk-line" role="progressbar" aria-label="Round" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={i}><i style={{ width: `${(i / queue.length) * 100}%` }} /></div>
        <span>{Math.min(i + 1, queue.length)} / {queue.length}</span>
      </header>
      {!c ? (
        <div className="lk-end">
          <MochiUse />
          <h2>{right} of {total} right</h2>
          <p>{right === total ? 'Every one of them!' : 'The ones you missed will come back next time.'}</p>
          <button className="rm-btn wide" ref={main} onClick={onClose}>{backTo ? `Back to ${backTo}` : 'Back to the table'}</button>
        </div>
      ) : cards ? (
        <div className="lk-one" key={i}>
          <h2>{shown ? 'Did you know it?' : 'What sound is this?'}</h2>
          <button className={`lk-card${shown ? ' turned' : ''}`} ref={main} onClick={flip} aria-label={shown ? `${glyph(c, s)} is ${c.romaji}` : `${glyph(c, s)}. Flip the card`}>
            <span className="in" key={shown ? 'b' : 'f'}>
              {shown ? <b>{c.romaji}</b> : <b className="jp" lang="ja">{glyph(c, s)}</b>}
              {!shown ? <small>Tap to flip</small> : word && <small><span className="jp" lang="ja">{word.word}</span> {word.reading}, {word.meaning}</small>}
            </span>
          </button>
          <div className="lk-pair">
            {shown ? (
              <>
                <button className="rm-btn alt" onClick={() => { mark(false); next(); }}>Not yet</button>
                <button className="rm-btn" onClick={() => { mark(true); next(); }}>I knew it</button>
              </>
            ) : (
              <button className="rm-btn wide" onClick={flip}>Show the answer</button>
            )}
          </div>
        </div>
      ) : (
        <form className="lk-one" key={i} onSubmit={check}>
          <h2>Type this in English letters</h2>
          <div className={`lk-card flat${ok ? ' ok' : ok === false ? ' no' : ''}`}><b className="jp" lang="ja">{glyph(c, s)}</b></div>
          <input ref={main} className={ok ? 'ok' : ok === false ? 'no' : ''} value={text} readOnly={ok !== null} onChange={(e) => setText(e.target.value)} aria-label={`The sound of ${glyph(c, s)}`} placeholder="for example: ka" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck="false" maxLength={8} />
          <p role="status">{ok ? 'Yes!' : ok === false ? <>This one is <b>{c.romaji}</b></> : ''}</p>
          <button className="rm-btn wide" disabled={ok === true || (ok === null && !text.trim())}>{ok === false ? 'Next' : 'Check'}</button>
        </form>
      )}
    </section>
  );
}

export function LearnKana({ active, task, onTaskDone, onTaskBack }) {
  const ref = useRef(null);
  useInert(ref, !active);
  const [s, setS] = useState(() => (store.get('mc:lk', 'h') === 'k' ? 'k' : 'h'));
  const [part, setPart] = useState('main');
  const [sel, setSel] = useState('a');
  const [play, setPlay] = useState(null); // 'ask', or the kind of practice
  const [ended, setPassed] = useState(false); // the roadmap's lesson is finished
  const passed = Boolean(task) && ended;
  const { cells } = PARTS.find((p) => p.id === part);
  const list = cells.filter(Boolean);
  // a lesson from the roadmap opens its own letters, once
  const [opened, setOpened] = useState(null);
  if (task && task !== opened) {
    const its = PARTS.find((p) => p.id === task.part).cells.filter(Boolean);
    setOpened(task);
    setPassed(false);
    setPlay(null);
    setS(task.s);
    setPart(task.part);
    setSel((its.find((x) => task.letters?.includes(glyph(x, task.s))) || its[0]).id);
  }
  const wanted = task?.letters && task.s === s && task.part === part ? list.filter((x) => task.letters.includes(glyph(x, s))) : null;
  const c = list.find((x) => x.id === sel) || list[0];
  const word = wordOf(c, s);
  const twin = s === 'h' ? 'k' : 'h';
  const full = list.filter((x) => level(x, s) >= FULL).length;
  const alike = (c.confusable_with?.[NAME[s]] || []).map((id) => by.get(id)).filter((x) => x && glyph(x, s));
  const choose = (x) => {
    const home = PARTS.find((p) => p.cells.includes(x));
    if (home) setPart(home.id);
    setSel(x.id);
    playKana(x, s);
  };
  const close = useCallback(() => setPlay(null), []);
  const back = () => {
    setPlay(null);
    onTaskBack(task);
  };
  const finish = useCallback(() => {
    if (!task) return;
    setPassed(true);
    onTaskDone(task);
  }, [task, onTaskDone]);
  useEffect(() => {
    if (active) window.scrollTo(0, 0);
  }, [active]);

  return (
    <main className="lk rm-look" id="kaapp" ref={ref} hidden={!active}>
      <div className="lk-page" inert={play ? '' : undefined}>
        <header className="lk-top">
          <div>
            <h1>Learn Kana</h1>
            <p>{full ? `${full} of ${list.length} learned` : 'Tap a letter to hear it'}</p>
          </div>
          <div className="lk-seg" role="group" aria-label="Writing system">
            {[['h', 'Hiragana'], ['k', 'Katakana']].map(([v, label]) => (
              <button key={v} aria-pressed={s === v} onClick={() => { setS(v); store.set('mc:lk', v); }}>{label}</button>
            ))}
          </div>
        </header>
        {task && (
          <section className="lk-task" aria-label="Your kana lesson">
            <MochiUse />
            <p>
              <b>{passed ? 'Kana lesson finished!' : `Kana lesson from ${task.name}`}</b>
              {passed ? (
                'Keep practising, or go on with your trip.'
              ) : task.letters ? (
                <>
                  Tap <span className="jp" lang="ja">{task.letters.join(' ')}</span> to hear them, then press Practice.
                </>
              ) : (
                'Press Practice. Mochi picks the letters you find hard.'
              )}
            </p>
            <button className={`rm-btn${passed ? '' : ' alt'}`} onClick={back}>Back to {task.name}</button>
          </section>
        )}
        <div className="lk-main">
          <section aria-label="All letters">
            <div className="lk-parts" role="group" aria-label="Kind of letters">
              {PARTS.map((p) => (
                <button key={p.id} aria-pressed={part === p.id} onClick={() => { setPart(p.id); setSel(p.cells[0].id); }}>{p.name}</button>
              ))}
            </div>
            <div className={`lk-table ${part}`}>
              {cells.map((x, k) => {
                if (!x) return <span key={k} className="lk-box none" aria-hidden="true" />;
                const n = level(x, s);
                return (
                  <button key={x.id} className={`lk-box${n >= FULL ? ' full' : ''}${wanted?.includes(x) ? ' want' : ''}`} aria-pressed={x === c} aria-label={`${glyph(x, s)}, ${x.romaji}${n >= FULL ? ', learned' : ''}`} onClick={() => choose(x)}>
                    <b className="jp" lang="ja">{glyph(x, s)}</b>
                    <small>{x.romaji}</small>
                    <i aria-hidden="true"><i style={{ width: `${(n / FULL) * 100}%` }} /></i>
                  </button>
                );
              })}
            </div>
          </section>

          <aside className="lk-side">
            <section className="lk-about" aria-label={`About ${glyph(c, s)}`}>
              <div className="lk-big">
                <b className={`jp${glyph(c, s).length > 1 ? ' two' : ''}`} key={s + c.id} lang="ja">{glyph(c, s)}</b>
                <div>
                  <h2>{c.romaji}</h2>
                  <span>{NAME[s]}</span>
                </div>
                <button className="lk-hear" aria-label={`Hear ${c.romaji}`} onClick={() => playKana(c, s)}><Icon name="sound" /></button>
              </div>
              <dl>
                <div>
                  <dt>In {NAME[twin]}</dt>
                  <dd className="jp" lang="ja">{glyph(c, twin)}</dd>
                </div>
                {word && (
                  <div>
                    <dt>You see it in</dt>
                    <dd>
                      <button onClick={() => playText(word.word)} aria-label={`Hear ${word.reading}, ${word.meaning}`}>
                        <span className="jp" lang="ja">{word.word}</span>
                        <small>{word.reading}, {word.meaning}</small>
                      </button>
                    </dd>
                  </div>
                )}
                {alike.length > 0 && (
                  <div>
                    <dt>Looks a bit like</dt>
                    <dd className="lk-alike">
                      {alike.slice(0, 3).map((x) => (
                        <button key={x.id} aria-label={`${glyph(x, s)}, ${x.romaji}`} onClick={() => choose(x)}>
                          <span className="jp" lang="ja">{glyph(x, s)}</span> <small>{x.romaji}</small>
                        </button>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
            <section className="lk-practice" aria-label="Practice">
              <h2>Can you read them?</h2>
              <p>{wanted ? 'The letters of your lesson.' : 'Ten letters, picked for you.'}</p>
              <button className="rm-btn wide" onClick={() => setPlay('ask')}>Practice</button>
              <MochiUse />
            </section>
          </aside>
        </div>
      </div>
      {play === 'ask' && <Chooser letters={wanted?.map((x) => glyph(x, s))} onPick={setPlay} onClose={close} />}
      {play && play !== 'ask' && (
        <Practice kind={play} s={s} cells={wanted || list} backTo={passed ? task?.name : null} onEnd={task && task.s === s && task.part === part ? finish : undefined} onClose={passed ? back : close} />
      )}
    </main>
  );
}
