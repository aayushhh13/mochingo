/* My Progress, second tab: the trip, the words, the grammar notes and the souvenirs */
import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { speak } from '../../utils/speech.js';
import { progressTracker } from '../../utils/storage.js';
import { dayOf, isWeak } from '../../utils/memory.js';
import { CITIES } from './data/cities.js';
import { STOPS, cityDone, stopAt } from './data/path.js';
import { byNeed, taughtOn } from './data/practice.js';
import { MochiMemo } from './Memo.jsx';
import { Icon, Ja } from './parts.jsx';
import { Souvenir } from './QuestArt.jsx';
import { J, RomajiSwitch, plain } from './romaji.jsx';
import './roadmap.css';
import './extras.css';

const PAGE = 24;
const fmt = (n) => n.toLocaleString('en-US');

export function RoadmapProgress({ onStart }) {
  const road = progressTracker.road();
  const [find, setFind] = useState('');
  const [from, setFrom] = useState('all');
  const [show, setShow] = useState(PAGE);
  const [memo, setMemo] = useState(false);
  const { at, n } = road;
  const { words, notes: known } = useMemo(() => {
    const taught = taughtOn({ at, n });
    return { notes: taught.notes, words: taught.words.map(({ word: [ja, en, kanji], key, city }) => ({ ja, en, kanji, key, city })) };
  }, [at, n]);
  const notes = known.length;
  const stamps = at + (cityDone(road, at) ? 1 : 0);
  const memory = progressTracker.memory();
  const hard = (items) => byNeed(items.filter((x) => isWeak(memory[x.key])), memory, dayOf());
  const weakWords = hard(words).slice(0, 8);
  const weakNotes = hard(known).slice(0, 3);
  const gifts = progressTracker.gifts();
  const shelf = [...new Set([...gifts, at * 3, at * 3 + 1, at * 3 + 2])]; // everything found, and what this city still has
  const text = find.trim().toLowerCase();
  const list = words.filter(
    (w) => (from === 'all' || w.city === +from) && (!text || w.en.toLowerCase().includes(text) || plain(w.ja).includes(text) || w.kanji?.includes(text))
  );
  const here = CITIES[at];
  return (
    <div className="rp rm-look">
      <section className="panel rp-trip" aria-label="Your trip">
        <div className="gp-h">
          <h3>
            {here.name} <Ja>{here.kanji}</Ja>
          </h3>
          <span>
            City {at + 1} of {CITIES.length}, stop {stopAt(at, n) + 1} of {STOPS}
          </span>
        </div>
        <ol className="rp-line" aria-label={`${stamps} of ${CITIES.length} cities finished`}>
          {CITIES.map((c, i) => (
            <li key={c.name} className={cityDone(road, i) ? 'on' : i === at ? 'now' : ''} title={c.name}>
              {i === at && (
                <svg viewBox="0 0 800 610" aria-hidden="true">
                  <use href="#mochi" width="800" height="610" />
                </svg>
              )}
            </li>
          ))}
        </ol>
        <div className="gp-hero">
          <div className="gp-stat"><b>{fmt(words.length)}</b><span>words learned</span></div>
          <div className="gp-stat"><b>{notes}</b><span>grammar notes</span></div>
          <div className="gp-stat"><b>{stamps}</b><span>{stamps === 1 ? 'station stamp' : 'station stamps'}</span></div>
        </div>
        <p className="rp-aim">
          The roadmap is made for beginners. Finish it and you will know basic, everyday Japanese. To pass a JLPT exam, study the JLPT section too: that is where the full list of words, kanji and grammar is covered.
        </p>
      </section>

      {(weakWords.length > 0 || weakNotes.length > 0) && (
        <section className="panel rp-weak" aria-label="Your weak spots">
          <div className="gp-h">
            <h3>Your weak spots</h3>
            <span>Mochi brings these back in your next lessons</span>
          </div>
          <ul>
            {weakNotes.map((x) => (
              <li key={x.key}>
                <b lang="ja" className="jp">{CITIES[x.city].points[x.topic]}</b>
                <small>Grammar</small>
              </li>
            ))}
            {weakWords.map((w) => (
              <li key={w.key}>
                <b lang="ja" className="jp">{plain(w.ja)}</b>
                <small>{w.en}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel rp-words" aria-label="Your words">
        <div className="gp-h">
          <h3>Your words</h3>
          <RomajiSwitch />
        </div>
        <div className="rp-find">
          <label>
            <Icon name="search" />
            <input type="search" placeholder="Search Japanese or English" aria-label="Search your words" value={find}
              onChange={(e) => {
                setFind(e.target.value);
                setShow(PAGE);
              }} />
          </label>
          <select aria-label="City" value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="all">All cities</option>
            {CITIES.slice(0, at + 1).map((c, i) => (
              <option key={c.name} value={i}>{c.name}</option>
            ))}
          </select>
        </div>
        {list.length ? (
          <ul>
            {list.slice(0, show).map((w, i) => (
              <li key={`${w.city}-${i}-${w.ja}`}>
                <button aria-label={`Hear ${w.en}`} onClick={() => speak(plain(w.ja), w.kanji || '')}>
                  <Icon name="sound" />
                </button>
                <span className="ja" lang="ja">
                  <J>{w.ja}</J>
                  {w.kanji && <small>{w.kanji}</small>}
                </span>
                <span className="en">{w.en}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="gp-empty">{words.length ? 'No word matches that.' : 'Your first words arrive with the first lesson.'}</p>
        )}
        {list.length > show && (
          <button className="rp-more" onClick={() => setShow(show + PAGE * 2)}>
            Show more ({fmt(list.length - show)} left)
          </button>
        )}
      </section>

      <div className="rp-two">
        <section className="panel rp-stamps" aria-label="Station stamps">
          <div className="gp-h">
            <h3>Station stamps</h3>
            <span>{stamps} of {CITIES.length}</span>
          </div>
          <div className="rm-stamps">
            {CITIES.map((c, i) => {
              const got = cityDone(road, i);
              return (
                <span key={c.name} className={got ? 'got' : ''} style={{ '--i': (i * 7) % 11 }} lang="ja" role="img" aria-label={`${c.name}: ${got ? 'stamp earned' : 'no stamp yet'}`}>
                  {got ? c.kanji : i + 1}
                </span>
              );
            })}
          </div>
        </section>
        <section className="panel rp-shelf" aria-label="Souvenirs">
          <div className="gp-h">
            <h3>Souvenir shelf</h3>
            <span>{gifts.length} collected</span>
          </div>
          <div>
            {shelf.map((id) => {
              const c = CITIES[Math.floor(id / 3)];
              const [, title, gift] = c.quests[id % 3];
              const got = gifts.includes(id);
              return (
                <figure key={id} className={got ? '' : 'no'}>
                  <Souvenir name={gift} kanji={c.kanji} n={CITIES.indexOf(c)} />
                  <figcaption>{got ? gift : title}</figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      </div>

      <button className="rp-memo" onClick={() => setMemo(true)}>
        <Icon name="memo" />
        <span>
          <b>Mochi Memo</b>
          <small>{notes ? `Read your ${notes === 1 ? 'grammar note' : `${notes} grammar notes`} again` : 'Your grammar notes will be kept here'}</small>
        </span>
        <Icon name="next" />
      </button>
      {!words.length && (
        <button className="d-btn" onClick={() => onStart('roadmap')}>
          Start the trip
        </button>
      )}
      {memo &&
        createPortal(
          <div className="rm rp-full">
            <MochiMemo road={road} onClose={() => setMemo(false)} />
          </div>,
          document.body
        )}
    </div>
  );
}
