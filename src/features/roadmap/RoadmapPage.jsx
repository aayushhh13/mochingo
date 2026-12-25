/* The roadmap: a map of Japan with 24 cities. Each city is a town with ten stops on a
   dotted line, and each stop holds four or five short lessons (see data/path.js). */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MochiLoader } from '../../components/Loaders.jsx';
import { progressTracker } from '../../utils/storage.js';
import { CITIES } from './data/cities.js';
import { kanaFor } from './data/letters.js';
import { QUEST_AT, REVIEW, STOPS, cityDone, cityLength, doneAt, doneIn, questOpen, stopAt, stopOfTopic, stopsOf } from './data/path.js';
import { LessonPlayer } from './LessonPlayer.jsx';
import { loadWorld } from './loadWorld.js';
import { MochiMemo } from './Memo.jsx';
import { Bars, Icon, Ja } from './parts.jsx';
import { PICTURES } from './RoadmapCard.jsx';
import { Quest } from './Quest.jsx';
import { Souvenir } from './QuestArt.jsx';
import './roadmap.css';
import './extras.css';

const LAST = CITIES.length - 1;
const LEFT_LABELS = new Set(['Kushiro', 'Hakodate', 'Akita', 'Niigata', 'Kanazawa', 'Kyoto', 'Fukuoka', 'Kagoshima']); // names that fit better on the left
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const vehicle = (city) => (city === LAST ? 'ferry' : 'train'); // the way into a city

/* ---------- side panel: the map ---------- */

function Ticket({ city, road }) {
  const { name, kanji, goal, circles, points, letters } = CITIES[city];
  const [open, setOpen] = useState(false);
  const from = CITIES[city - 1];
  const done = cityDone(road, city);
  const next = city === road.at + 1 && cityDone(road, road.at);
  return (
    <article className={`rm-ticket${done ? ' used' : ''}`}>
      <div className="hd">
        <span>{done ? 'Used ticket' : city === road.at ? 'You are here' : next ? 'Next stop' : 'Later ticket'}</span>
        <Ja>乗車券</Ja>
      </div>
      <img src={PICTURES[city]} alt="" width="800" height="640" decoding="async" />
      <div className="go">
        <div>
          <b lang="ja">{from ? from.kanji : '出発'}</b>
          <small>{from ? from.name : 'Start'}</small>
        </div>
        <svg viewBox="0 0 54 14" role="img" aria-label="to">
          <path d="M0 7H46M38 1.500L47 7L38 12.500" />
        </svg>
        <div>
          <b lang="ja">{kanji}</b>
          <small>{name}</small>
        </div>
      </div>
      <p>{goal}</p>
      <div className="rm-cover" inert={open ? undefined : ''}>
        <div>
          <ol>
            {circles.map((title, k) => (
              <li key={title}>
                <i>{stopOfTopic(k) + 1}</i>
                <span>
                  {title}
                  <small lang="ja">{points[k]}</small>
                </span>
              </li>
            ))}
          </ol>
          <p>
            Practice at every third stop · {letters}
          </p>
        </div>
      </div>
      <button className="ft" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{open ? 'Hide the list' : 'What this city covers'}</span>
        <span className="no">No. {String(city + 1).padStart(2, '0')}</span>
      </button>
    </article>
  );
}

function MapPanel({ sel, road, tour, onSelect, onGo }) {
  const { name, kanji, goal } = CITIES[sel];
  const n = doneIn(road, sel);
  const done = cityDone(road, sel);
  const here = sel === road.at;
  const next = sel === road.at + 1 && cityDone(road, road.at);
  return (
    <>
      <div className="rm-pager">
        <button className="rm-round" aria-label="Previous city" disabled={!sel} onClick={() => onSelect(sel - 1)}>
          <Icon name="back" />
        </button>
        <div>
          <h3>
            {name} <Ja>{kanji}</Ja>
          </h3>
          <span className="rm-sub">
            {done ? 'Stamp earned' : here ? (stopAt(sel, n) === REVIEW ? 'City review left' : `Stop ${stopAt(sel, n) + 1} of ${STOPS}`) : goal}
          </span>
        </div>
        <button className="rm-round" aria-label="Next city" disabled={sel === LAST} onClick={() => onSelect(sel + 1)}>
          <Icon name="next" />
        </button>
      </div>
      <div className="more">
        <Ticket key={sel} city={sel} road={road} />
      </div>
      <button className="rm-btn wide" onClick={onGo}>
        {tour
          ? `Start ${name}`
          : done
            ? `Visit ${name} again`
            : here
              ? `${n ? 'Continue in' : 'Start'} ${name}`
              : next
                ? `Take the ${vehicle(sel)} to ${name}`
                : `Peek at ${name}`}
      </button>
      {sel > road.at && !next && <p className="rm-sub">Opens after the {CITIES[sel - 1].name} city review.</p>}
    </>
  );
}

/* ---------- side panel: one stop ---------- */

function CirclePanel({ city, circle, road, tour, onCircle, onLesson, onGo, onQuest, goRef }) {
  const { name, quests } = CITIES[city];
  const { title, lessons, topic } = stopsOf(city)[circle];
  const gifts = progressTracker.gifts();
  const n = doneIn(road, city);
  const review = circle === REVIEW;
  const peek = city > road.at;
  const locked = peek || stopAt(city, n) < circle;
  const done = doneAt(city, circle, n);
  const full = done === lessons.length;
  const leave = full && review && city === road.at && road.at < LAST;
  return (
    <>
      <div className="rm-pager">
        <button
          className="rm-round"
          aria-label="Previous stop"
          disabled={!circle}
          onClick={() => onCircle(circle - 1)}
        >
          <Icon name="back" />
        </button>
        <p className="rm-sub">{review ? `Last stop in ${name}` : `Stop ${circle + 1} of ${STOPS}`}</p>
        <button
          className="rm-round"
          aria-label="Next stop"
          disabled={review}
          onClick={() => onCircle(circle + 1)}
        >
          <Icon name="next" />
        </button>
      </div>
      <h2>{title}</h2>
      {topic === undefined && (
        <p className="rm-sub">
          {review
            ? `Finish it to earn the ${name} station stamp${city < LAST ? ' and your next ticket' : ''}.`
            : 'Nothing new here. Mochi asks for what you find hard.'}
        </p>
      )}
      <Bars count={lessons.length} done={done} label={`${done} of ${lessons.length} lessons done`} />
      <ol className="rm-lessons more">
        {lessons.map((l, i) => {
          const state = i < done ? 'd' : i === done && !locked ? 'n' : '';
          return (
            <li key={l.name}>
              <button className={state} disabled={!state} onClick={() => onLesson(i)}>
                <i>{state === 'd' ? '✓' : i + 1}</i>
                <span>
                  {l.name}
                  <em lang={l.ja ? 'ja' : undefined}>{l.about}</em>
                </span>
                {state && <small>{state === 'n' ? 'Start' : 'Again'}</small>}
              </button>
            </li>
          );
        })}
      </ol>
      <button ref={goRef} className="rm-btn wide" disabled={locked && !peek} onClick={() => onGo(leave)}>
        {tour
          ? 'Start lesson 1'
          : peek
          ? 'Back to the map'
          : leave
            ? `Take the ${vehicle(city + 1)} to ${CITIES[city + 1].name}`
            : locked
              ? `Finish stop ${circle} first`
              : full
                ? 'Practise again'
                : `Start lesson ${done + 1}`}
      </button>
      {peek ? (
        <p className="rm-sub">You’re just looking. Lessons open when Mochi arrives here.</p>
      ) : (
        <div className="rm-side more">
          <h3>Side quests</h3>
          {quests.map(([, title, gift], i) => {
            const got = gifts.includes(city * 3 + i);
            const here = got || questOpen(city, n, i);
            return (
              <button key={title} disabled={!here} onClick={() => onQuest(i)}>
                <Souvenir name={gift} kanji={CITIES[city].kanji} n={city} />
                <span>
                  {title}
                  <small>{got ? `Souvenir: ${gift}` : here ? 'Open now, one minute' : `Opens at stop ${QUEST_AT[i] + 1}`}</small>
                </span>
                {got && <b aria-hidden="true">✓</b>}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

/* Jump ahead while developing. This menu is left out of the built app. */
function DevMenu({ road, onJump }) {
  const ref = useRef(null);
  const jump = (next) => () => {
    ref.current.open = false;
    onJump(next);
  };
  const { at, n } = road;
  return (
    <details className="rm-dev" ref={ref}>
      <summary>Dev shortcuts</summary>
      <div>
        <button onClick={jump({ at, n: Math.min(cityLength(at), n + 1) })}>Finish one lesson</button>
        <button
          onClick={jump({ at, n: stopsOf(at)[stopAt(at, n) + 1]?.start ?? cityLength(at) })}
        >
          Finish this stop
        </button>
        <button onClick={jump({ at, n: cityLength(at) })}>Finish this city</button>
        <button onClick={jump({ at: 0, n: 0 })}>Start again from Wakkanai</button>
      </div>
    </details>
  );
}

/* ---------- the page ----------
   trip: { to: 'map' | 'city', city }, a new object every time the roadmap is opened from outside
   onKana(task) opens Learn Kana for a kana lesson
   tour: the stop of the visitor's tour, or null. It always plays the very first lesson.
   onTourPlace(map, city or lesson) follows the visitor, onTourDone() runs after the lesson */
export function RoadmapPage({ active, dark, trip, onHome, onKana, onLessonOpen, tour, onTourPlace, onTourDone }) {
  const [road, setRoad] = useState(() => progressTracker.road());
  const [view, setView] = useState(null); // 'map' or 'city', null until the first one is ready
  const [sel, setSel] = useState(tour ? 0 : road.at);
  const [city, setCity] = useState(road.at);
  const [circle, setCircle] = useState(0);
  const [riding, setRiding] = useState(false);
  const [open, setOpen] = useState(false); // phones: the long part of the panel
  const [tuck, setTuck] = useState(false); // the panel is pushed away to the right
  const [lesson, setLesson] = useState(null);
  const [quest, setQuest] = useState(null); // the shop Mochi is in
  const [memo, setMemo] = useState(false);
  const [far, setFar] = useState(false); // all of Japan in view
  const [flat, setFlat] = useState(false); // no 3D on this device
  const [veil, setVeil] = useState({ title: '日本', note: 'Unfolding the map', on: true });

  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const pinsRef = useRef(null);
  const goRef = useRef(null);
  const world = useRef(null);
  const ready = useRef(null);
  const busy = useRef(false);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    ready.current = loadWorld()
      .then((w) => {
        if (!alive.current) return;
        world.current = w;
        w.attach(rootRef.current, stageRef.current, pinsRef.current);
      })
      .catch((error) => {
        console.warn('Roadmap without 3D:', error);
        if (alive.current) setFlat(true);
      });
    return () => {
      alive.current = false;
      busy.current = false;
      world.current?.setRunning(false);
      world.current?.detach();
      world.current = null;
    };
  }, []);

  useEffect(() => {
    world.current?.setDark(dark);
  }, [dark, view]);
  useEffect(() => {
    world.current?.setRunning(active && !lesson && quest === null && !memo && Boolean(view));
  }, [active, lesson, quest, memo, view]);
  useEffect(() => {
    onLessonOpen(active && (Boolean(lesson) || quest !== null || memo));
  }, [active, lesson, quest, memo, onLessonOpen]);

  const spot = lesson ? 'lesson' : view === 'city' ? 'city' : 'map';
  useEffect(() => {
    if (tour) onTourPlace(spot);
  }, [tour, spot, onTourPlace]);
  // On phones the ticket is folded away, so the tour opens it
  useEffect(() => {
    if (tour) setOpen(tour === 'ticket');
  }, [tour]);

  const pick = (i) => {
    setSel(i);
    setFar(false);
    world.current?.focus(i);
  };

  const shown = useRef(road.n); // the lesson count the town is painted with
  const save = (next) => {
    shown.current = next.n;
    progressTracker.setRoad(next);
    setRoad(next);
  };

  /* Cover the screen with Mochi, change the place, and uncover it */
  const swap = async (title, note, change) => {
    if (busy.current) return;
    busy.current = true;
    setVeil({ title, note, on: true });
    await Promise.all([ready.current, wait(430)]);
    if (!alive.current) return;
    world.current?.setDark(document.documentElement.dataset.theme === 'dark');
    try {
      change();
    } finally {
      await wait(90);
      setVeil((v) => ({ ...v, on: false }));
      busy.current = false;
    }
  };

  const enterCity = (c) =>
    swap(CITIES[c].kanji, `Arriving in ${CITIES[c].name}`, () => {
      const n = tour ? 0 : doneIn(progressTracker.road(), c);
      shown.current = progressTracker.road().n;
      setView('city');
      setCity(c);
      setCircle(stopAt(c, n));
      setRiding(false);
      setOpen(false);
      world.current?.showTown(c, n);
    });

  const rideOn = () => {
    const { at } = progressTracker.road();
    setSel(at + 1);
    setRiding(true);
    const arrive = () => {
      save({ at: at + 1, n: 0 });
      enterCity(at + 1);
    };
    if (world.current) world.current.ride(at, arrive);
    else arrive();
  };

  const openMap = (thenRide) =>
    swap('日本', 'Unfolding the map', () => {
      const { at, n } = progressTracker.road();
      setView('map');
      setFar(false);
      setSel(tour ? 0 : cityDone({ at, n }, at) ? Math.min(LAST, at + 1) : at);
      setRiding(false);
      setOpen(false);
      world.current?.showMap(at);
      if (thenRide) setTimeout(() => alive.current && rideOn(), 700);
    });

  // Opened from Home, the menu or the tab bar
  const travel = useRef(null);
  travel.current = () => {
    setLesson(null);
    const now = progressTracker.road();
    setRoad(now);
    const to = trip.city ?? now.at;
    if (trip.to === 'city') {
      if (view !== 'city' || city !== to) enterCity(to);
      else if (to === now.at && now.n !== shown.current) advance(now);
    } else if (view !== 'map') openMap();
  };
  useEffect(() => {
    travel.current();
  }, [trip]);
  // Back from Learn Kana with the browser's Back button: its lesson may be finished by now
  const comeBack = useRef(null);
  comeBack.current = () => {
    const now = progressTracker.road();
    if (view !== 'city' || city !== now.at) setRoad(now);
    else if (now.n !== shown.current) advance(now);
  };
  useEffect(() => {
    if (active) comeBack.current();
  }, [active]);

  const walkTo = (next) => {
    if (busy.current || next === circle) return;
    setCircle(next);
    world.current?.walkTo(next);
  };

  /* Move the trip forward, and let Mochi follow the dots when a stop is finished */
  const advance = (next) => {
    save(next);
    world.current?.paintTown(next.n);
    walkTo(stopAt(next.at, next.n));
  };

  const goMap = () => {
    if (busy.current || riding) return;
    const next = !tour && sel === road.at + 1 && cityDone(road, road.at);
    if (next) rideOn();
    else enterCity(sel);
  };

  /* A kana lesson happens on the Learn Kana page */
  const openLesson = (l) => {
    const { lessons, round, start } = stopsOf(l.city)[l.stop];
    if (lessons[l.lesson].kind !== 'kana') return setLesson(l);
    setLesson(null);
    return onKana({ city: l.city, name: CITIES[l.city].name, n: start + l.lesson, ...kanaFor(l.city, round) });
  };

  const goCircle = (leave) => {
    if (busy.current) return;
    if (tour) setLesson({ city: 0, stop: 0, lesson: 0 });
    else if (city > road.at) openMap();
    else if (leave) openMap(true);
    else {
      const done = doneAt(city, circle, doneIn(road, city));
      openLesson({ city, stop: circle, lesson: done === stopsOf(city)[circle].lessons.length ? 0 : done });
    }
  };

  const closeLesson = useCallback(() => {
    setLesson(null);
    requestAnimationFrame(() => goRef.current?.focus({ preventScroll: true }));
  }, []);

  const isNew =
    Boolean(lesson) &&
    lesson.city === road.at &&
    road.n === stopsOf(lesson.city)[lesson.stop].start + lesson.lesson;

  // Saved at once, so closing the app on the end screen loses nothing
  const saveLesson = () => {
    if (isNew) progressTracker.setRoad({ at: road.at, n: road.n + 1 });
  };

  const finishLesson = (another) => {
    if (tour) return onTourDone();
    if (isNew) advance({ at: road.at, n: road.n + 1 });
    if (another) openLesson({ ...lesson, lesson: lesson.lesson + 1 });
    else closeLesson();
    return undefined;
  };

  const jump = (next) => {
    if (busy.current || riding) return;
    if (view === 'city' && city === next.at) advance(next);
    else {
      save(next);
      enterCity(next.at);
    }
  };

  const onMap = view !== 'city';
  const tucked = tuck && !tour;
  const place = CITIES[city];
  const n = doneIn(road, city);
  const gifts = progressTracker.gifts();
  const stamps = road.at + (cityDone(road, road.at) ? 1 : 0);
  const covered = !active || Boolean(lesson) || quest !== null || memo;
  const still = covered || Boolean(tour); // on the tour there is one place to go

  return (
    <div className={`rm${flat ? ' flat' : ''}`} ref={rootRef} hidden={!active}>
      <div
        className={`rm-pins${riding ? ' riding' : ''}`}
        ref={pinsRef}
        hidden={flat}
        inert={still ? '' : undefined}
      >
        {view === 'map' &&
          CITIES.map((c, i) => {
            const got = cityDone(road, i);
            return (
              <button
                key={c.name}
                className={`rm-city ${LEFT_LABELS.has(c.name) ? 'l' : 'r'}${got ? ' got' : ''}${i === road.at && !riding ? ' me' : ''}`}
                aria-pressed={i === sel}
                aria-label={`City ${i + 1}: ${c.name}`}
                onClick={() => !riding && pick(i)}
              >
                <i>{got ? '✓' : i + 1}</i>
                <span>{c.name}</span>
              </button>
            );
          })}
        {view === 'city' &&
          stopsOf(city).map(({ title }, i) => (
            <button
              key={title}
              className="rm-circle"
              aria-pressed={i === circle}
              aria-label={i === REVIEW ? title : `Stop ${i + 1}: ${title}`}
              onClick={() => walkTo(i)}
            >
              <span>{title}</span>
            </button>
          ))}
        {view === 'city' &&
          place.quests.map(([, title], i) => {
            const got = gifts.includes(city * 3 + i);
            return (
              <button
                key={title}
                className={`rm-quest${got ? ' got' : ''}`}
                style={{ '--i': i }}
                hidden={city > road.at || !(got || questOpen(city, n, i))}
                aria-label={`Side quest: ${title}${got ? ', done' : ''}`}
                onClick={() => setQuest(i)}
              >
                <i>{got ? '✓' : '!'}</i>
                <span>{title}</span>
              </button>
            );
          })}
      </div>

      <div className={`rm-ui${tucked ? ' tucked' : ''}`} inert={covered ? '' : undefined}>
        <div className="rm-hud">
          <button
            className="rm-round"
            aria-label={onMap ? 'Back to home' : 'Back to the map'}
            disabled={riding}
            onClick={() => (onMap ? onHome() : openMap())}
          >
            <Icon name="back" />
          </button>
          <div className="rm-plate">
            <h1>
              {onMap ? (
                <>
                  Your trip
                </>
              ) : (
                <>
                  {place.name} <Ja>{place.kanji}</Ja>
                </>
              )}
            </h1>
            <small>
              {onMap
                ? `${stamps} of ${CITIES.length} stamps`
                : cityDone(road, city)
                  ? 'Finished, stamp earned'
                  : city > road.at
                    ? 'Just looking around'
                    : `${stopAt(city, n)} of ${STOPS} stops done`}
            </small>
          </div>
          <div className="rm-tools">
            {import.meta.env.DEV && <DevMenu road={road} onJump={jump} />}
            <button className="rm-round rm-memo" aria-label="Mochi Memo, your grammar notes" onClick={() => setMemo(true)}>
              <Icon name="memo" />
              <span className="rm-wide">Mochi Memo</span>
            </button>
            {!flat && onMap && (
              <button
                className="rm-round"
                aria-label={far ? 'Back to Mochi' : 'See the whole map'}
                aria-pressed={far}
                disabled={riding}
                onClick={() => {
                  if (far) return pick(road.at);
                  setFar(true);
                  world.current?.showAll(true);
                }}
              >
                <Icon name={far ? 'pin' : 'map'} />
              </button>
            )}
            {!flat && (
              <>
                <button
                  className="rm-round rm-wide"
                  aria-label="Zoom out"
                  onClick={() => world.current?.zoomBy(1.25)}
                >
                  <Icon name="minus" />
                </button>
                <button
                  className="rm-round rm-wide"
                  aria-label="Zoom in"
                  onClick={() => world.current?.zoomBy(0.8)}
                >
                  <Icon name="plus" />
                </button>
              </>
            )}
          </div>
        </div>
        <div className="rm-stage" ref={stageRef} />
        {!tour && (
          <button className="rm-tuck" aria-expanded={!tucked} aria-label={`${tucked ? 'Show' : 'Hide'} the ${onMap ? 'ticket' : 'lessons'}`} onClick={() => setTuck(!tuck)}>
            <Icon name={tucked ? 'back' : 'next'} />
            {tucked && <span>{onMap ? 'Ticket' : 'Lessons'}</span>}
          </button>
        )}
        <section className={`rm-panel${open ? ' open' : ''}`} aria-label={onMap ? 'City' : 'Stop'} inert={tucked ? '' : undefined}>
          {riding ? (
            <>
              <h2>Next stop, {CITIES[sel].name}</h2>
              <p className="rm-sub" role="status">
                The {vehicle(sel)} is on its way.
              </p>
            </>
          ) : (
            <>
              {onMap ? (
                <MapPanel sel={sel} road={road} tour={tour} onSelect={pick} onGo={goMap} />
              ) : (
                <CirclePanel
                  city={city}
                  circle={circle}
                  road={road}
                  tour={tour}
                  goRef={goRef}
                  onCircle={walkTo}
                  onLesson={(i) => !busy.current && openLesson({ city, stop: circle, lesson: tour ? 0 : i })}
                  onGo={goCircle}
                  onQuest={setQuest}
                />
              )}
              <button className="rm-btn alt rm-fold" aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? 'Hide' : 'Show'} {onMap ? 'ticket' : 'lessons and quests'}
              </button>
              {flat && (
                <p className="rm-sub">The 3D picture can’t be shown right now. Your lessons still work.</p>
              )}
            </>
          )}
        </section>
      </div>

      {lesson && (
        <LessonPlayer
          key={`${lesson.city}-${lesson.stop}-${lesson.lesson}`}
          {...lesson}
          isNew={isNew}
          tour={Boolean(tour)}
          doneBefore={doneAt(lesson.city, lesson.stop, doneIn(road, lesson.city))}
          onClose={closeLesson}
          onDone={saveLesson}
          onFinish={finishLesson}
        />
      )}
      {quest !== null && <Quest city={city} index={quest} onClose={() => setQuest(null)} />}
      {memo && <MochiMemo road={road} onClose={() => setMemo(false)} />}
      <MochiLoader title={veil.title} note={veil.note} off={!veil.on} />
    </div>
  );
}
