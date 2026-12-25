/* A side quest: step into a shop, help the letter behind the counter, take a souvenir home */
import React, { useEffect, useRef, useState } from 'react';
import { MochiUse } from '../../components/Icons.jsx';
import { Kana } from '../../components/StartScene.jsx';
import { speak, stopSpeaking } from '../../utils/speech.js';
import { progressTracker } from '../../utils/storage.js';
import { CITIES } from './data/cities.js';
import { questFor } from './data/quests.js';
import { Icon } from './parts.jsx';
import { Souvenir, Thing } from './QuestArt.jsx';
import { J, RomajiSwitch, plain } from './romaji.jsx';

const say = (text) => speak(plain(text), '', { recorded: false });

/* Jars, boxes and bowls behind the counter */
const JARS = ['#ff9a52', '#8fd6c2', '#ffd257', '#f7a8b8', '#9ec9ef', '#c3a6e6'];
const Shelves = () => (
  <svg className="qs-shelves" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    {[40, 690].map((x, side) =>
      [0, 1].map((level) => (
        <g key={`${side}${level}`} transform={`translate(${x} ${70 + level * 105})`}>
          {Array.from({ length: 5 }, (_, i) => {
            const c = JARS[(i * 2 + level * 3 + side) % JARS.length];
            const k = (i + level + side) % 3;
            return (
              <g key={i} transform={`translate(${12 + i * 52} 0)`} stroke="#4a2312" strokeWidth="3.500" strokeLinejoin="round">
                {k === 0 && <><rect x="3" y="16" width="34" height="46" rx="9" fill={c} /><rect x="8" y="6" width="24" height="10" rx="3" fill="#fffaf0" /></>}
                {k === 1 && <><rect x="0" y="26" width="40" height="36" rx="4" fill={c} /><path d="M20 26v36M0 42h40" fill="none" /></>}
                {k === 2 && <><path d="M0 38h40q-2 24-14 24h-12Q2 62 0 38z" fill={c} /><path d="M4 38q16-18 32 0" fill="#fffaf0" /></>}
              </g>
            );
          })}
          <rect x="-8" y="62" width="286" height="11" rx="3" fill="#8a4f28" />
        </g>
      ))
    )}
  </svg>
);

export function Quest({ city, index, onClose }) {
  const quest = questFor(city, index);
  const [round, setRound] = useState(0);
  const [good, setGood] = useState(false);
  const [bad, setBad] = useState(null);
  const ref = useRef(null);
  const now = quest.rounds[round];
  const over = !now;
  const [options] = useState(() => quest.rounds.map((r) => r.ask && [...r.ask].sort((a, b) => plain(a).length - plain(b).length)));

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    return stopSpeaking;
  }, []);
  useEffect(() => {
    if (over) progressTracker.addGift(city, index);
    else {
      const t = setTimeout(() => say(quest.rounds[round].say), 450);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (value, right) => {
    if (good) return;
    if (!right) {
      setBad(value);
      setTimeout(() => setBad(null), 450);
      return;
    }
    setGood(true);
    say(value);
    setTimeout(() => {
      setGood(false);
      setRound((r) => r + 1);
    }, 1000);
  };

  return (
    <section className={`qs ${quest.room}`} role="dialog" aria-modal="true" aria-label={quest.title} ref={ref} tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <header>
        <button className="rm-round" aria-label="Leave the shop" onClick={onClose}>
          <Icon name="close" />
        </button>
        <div className="rm-plate">
          <h2>{quest.title}</h2>
          <small>Side quest in {CITIES[city].name}</small>
        </div>
        <RomajiSwitch />
      </header>

      <div className="qs-room">
        <div className="qs-noren" aria-hidden="true">
          {[...quest.sign].map((c, i) => (
            <span key={i} className="jp" style={{ '--i': i }}>
              {c}
            </span>
          ))}
        </div>
        <Shelves />
        <div className="qs-lamps" aria-hidden="true">
          <i />
          <i />
        </div>
        {!over && (
          <button className="qs-say" key={round} onClick={() => say(now.say)} aria-label={`Hear it again: ${now.en}`}>
            <span className="rm-jp md" lang="ja">
              <J>{now.say}</J>
            </span>
            <small>{now.en}</small>
            <Icon name="sound" />
          </button>
        )}
        <svg className={`qs-keeper${good || over ? ' happy' : ''}`} viewBox="-135 -245 270 250" aria-hidden="true">
          <Kana ch={quest.keeper} pose="" />
        </svg>
        <div className="qs-counter">
          {quest.items.map(([art, ja, en]) => (
            <button key={art} className={`${good && now?.pick === art ? 'ok' : ''}${bad === ja ? ' no' : ''}`} disabled={!now?.pick} aria-label={en} onClick={() => answer(ja, now.pick === art)}>
              <Thing art={art} />
              <span lang="ja">
                <J>{ja}</J>
              </span>
            </button>
          ))}
        </div>
      </div>

      <footer>
        {over ? (
          <div className="qs-gift" role="status">
            <Souvenir name={quest.gift} kanji={CITIES[city].kanji} n={city} />
            <div>
              <b>You got a souvenir: {quest.gift}</b>
              <small>It’s on your shelf in My Progress.</small>
            </div>
            <button className="rm-btn" onClick={onClose}>
              Back to town
            </button>
          </div>
        ) : (
          <>
            <div className="qs-guide">
              <MochiUse />
              <div className="qs-task" role="status">
                <b>{bad ? 'Not that one. Try again!' : good ? 'Yes, well done!' : now.task}</b>
                <small>{now.ask ? 'Pick the right answer below.' : 'Pick it from the counter.'}</small>
                <span className="rm-bars" role="img" aria-label={`Part ${round + 1} of ${quest.rounds.length}`}>
                  {quest.rounds.map((_, i) => (
                    <i key={i} className={i < round || (i === round && good) ? 'on' : ''} />
                  ))}
                </span>
              </div>
            </div>
            {now.ask && (
              <div className="rm-op qs-ask">
                {options[round].map((o) => (
                  <button key={o} lang="ja" className={good && o === now.ask[0] ? 'ok' : bad === o ? 'no' : ''} onClick={() => answer(o, o === now.ask[0])}>
                    <J>{o}</J>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </footer>
    </section>
  );
}
