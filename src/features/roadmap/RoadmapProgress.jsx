/* My Progress, second tab: the trip, the words, the grammar notes and the souvenirs */
import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { speak } from '../../utils/speech.js';
import { progressTracker } from '../../utils/storage.js';
import { CIRCLES, CITIES, CITY_DONE, LESSONS, circleOf, doneIn } from './data/cities.js';
import { wordsFor } from './data/lessons.js';
import { MochiMemo } from './Memo.jsx';
import { Icon, Ja } from './parts.jsx';
import { Souvenir } from './QuestArt.jsx';
import { J, RomajiSwitch, plain } from './romaji.jsx';
import './roadmap.css';
import './extras.css';

const PAGE = 24;
const fmt = (n) => n.toLocaleString('en-US');

/* The words of the finished and started stops of one city. A word met twice is listed once. */
const wordsOf = (city, stops) =>
  Array.from({ length: stops }, (_, s) => wordsFor(city, s)).flat().map(([ja, en, kanji]) => ({ ja, en, kanji, city }));
const once = (words) => {
  const seen = new Set();
  return words.filter((w) => !seen.has(w.ja + w.kanji) && seen.add(w.ja + w.kanji));
};

export function RoadmapProgress({ onStart }) {
  const road = progressTracker.road();
  const [find, setFind] = useState('');
  const [from, setFrom] = useState('all');
  const [show, setShow] = useState(PAGE);
  const [memo, setMemo] = useState(false);
  const { at, n } = road;
  const words = useMemo(
    () => once(CITIES.flatMap((_, c) => wordsOf(c, Math.min(CIRCLES, Math.ceil(doneIn({ at, n }, c) / LESSONS))))),
    [at, n]
  );
  const notes = CITIES.reduce((sum, _, c) => sum + Math.min(CIRCLES, Math.floor((doneIn(road, c) + 1) / LESSONS)), 0);
  const stamps = at + (n >= CITY_DONE ? 1 : 0);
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
            City {at + 1} of {CITIES.length}, stop {Math.min(circleOf(n) + 1, CIRCLES)} of {CIRCLES}
          </span>
        </div>
        <ol className="rp-line" aria-label={`${stamps} of ${CITIES.length} cities finished`}>
          {CITIES.map((c, i) => (
            <li key={c.name} className={doneIn(road, i) >= CITY_DONE ? 'on' : i === at ? 'now' : ''} title={c.name}>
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
          <p className="gp-empty">{words.length ? 'No word matches that.' : 'Your first eight words arrive with the first lesson.'}</p>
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
              const got = doneIn(road, i) >= CITY_DONE;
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
