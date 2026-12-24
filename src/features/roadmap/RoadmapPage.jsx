/* The roadmap: a map of Japan with twelve cities. Each city is a town with ten circles
   on a dotted line, and each circle holds six lessons (the tenth is the city review). */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MochiLoader } from '../../components/Loaders.jsx';
import { progressTracker } from '../../utils/storage.js';
import {
  CIRCLES,
  CITIES,
  CITY_DONE,
  CITY_LESSONS,
  LESSONS,
  REVIEW,
  circleOf,
  doneIn
} from './data/cities.js';
import { lessonTitle } from './data/lessons.js';
import { LessonPlayer } from './LessonPlayer.jsx';
import { loadWorld } from './loadWorld.js';
import { Bars, Icon, Ja } from './parts.jsx';
import './roadmap.css';

const LAST = CITIES.length - 1;
const LEFT_LABELS = new Set([2, 6, 9, 10]); // cities whose name fits better on the left
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const vehicle = (city) => (city === LAST ? 'ferry' : 'train'); // the way into a city

/* ---------- side panel: the map ---------- */

function Ticket({ city, road }) {
  const { name, kanji, goal, circles, words } = CITIES[city];
  const from = CITIES[city - 1];
  const done = doneIn(road, city) >= CITY_DONE;
  const next = city === road.at + 1 && road.n >= CITY_DONE;
  return (
    <article className={`rm-ticket more${done ? ' used' : ''}`}>
      <div className="hd">
        <span>
          {done
            ? 'Used ticket'
            : city === road.at
              ? 'You are here'
              : next
                ? 'Next stop ticket'
                : 'Later ticket'}
        </span>
        <Ja>乗車券</Ja>
      </div>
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
      <ol>
        {circles.map((title, i) => (
          <li key={title}>
            <i>{i + 1}</i>
            {title}
          </li>
        ))}
        <li className="rv">
          <i>★</i>City review and station stamp
        </li>
      </ol>
      <div className="ft">
        <span>
          {CITY_LESSONS} lessons, {words} new words
        </span>
        <span>No. {String(city + 1).padStart(2, '0')}</span>
      </div>
    </article>
  );
}

function MapPanel({ sel, road, tour, onSelect, onGo }) {
  const { name, kanji, goal } = CITIES[sel];
  const n = doneIn(road, sel);
  const done = n >= CITY_DONE;
  const here = sel === road.at;
  const next = sel === road.at + 1 && road.n >= CITY_DONE;
  return (
    <>
      <Ticket city={sel} road={road} />
      <div className="rm-pager">
        <button
          className="rm-round"
          aria-label="Previous city"
          onClick={() => onSelect((sel + LAST) % CITIES.length)}
        >
          <Icon name="back" />
        </button>
        <div>
          <h3>
            {name} <Ja>{kanji}</Ja>
          </h3>
          <span className="rm-sub">
            {done ? 'Stamp earned' : here ? `Circle ${circleOf(n) + 1} of 10` : goal}
          </span>
        </div>
        <button
          className="rm-round"
          aria-label="Next city"
          onClick={() => onSelect((sel + 1) % CITIES.length)}
        >
          <Icon name="next" />
        </button>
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
      {sel > road.at && !next && (
        <p className="rm-sub">Opens after the {CITIES[sel - 1].name} city review.</p>
      )}
      <div className="rm-stamps more" role="group" aria-label="Station stamps">
        {CITIES.map((c, i) => {
          const got = doneIn(road, i) >= CITY_DONE;
          return (
            <span
              key={c.name}
              className={got ? 'got' : ''}
              style={{ '--i': i % 11 }}
              lang="ja"
              role="img"
              aria-label={`${c.name}: ${got ? 'stamp earned' : 'no stamp yet'}`}
            >
              {got ? c.kanji : i + 1}
            </span>
          );
        })}
      </div>
    </>
  );
}

/* ---------- side panel: one circle ---------- */

function CirclePanel({ city, circle, road, tour, onCircle, onLesson, onGo, goRef }) {
  const { name, circles } = CITIES[city];
  const n = doneIn(road, city);
  const review = circle === REVIEW;
  const peek = city > road.at;
  const locked = peek || n < circle * LESSONS;
  const full = review ? n >= CITY_DONE : n >= (circle + 1) * LESSONS;
  const done = clamp(n - circle * LESSONS, 0, LESSONS);
  const leave = n >= CITY_DONE && review && city === road.at && road.at < LAST;
  return (
    <>
      <div className="rm-pager">
        <button
          className="rm-round"
          aria-label="Previous circle"
          disabled={!circle}
          onClick={() => onCircle(circle - 1)}
        >
          <Icon name="back" />
        </button>
        <p className="rm-sub">{review ? `Last stop in ${name}` : `Circle ${circle + 1} of ${CIRCLES}`}</p>
        <button
          className="rm-round"
          aria-label="Next circle"
          disabled={review}
          onClick={() => onCircle(circle + 1)}
        >
          <Icon name="next" />
        </button>
      </div>
      <h2>{review ? 'City review' : circles[circle]}</h2>
      {review ? (
        <p className="rm-sub">
          Questions from across the city. Finish it to earn the {name} station stamp
          {city < LAST ? ' and your next ticket' : ''}.
        </p>
      ) : (
        <>
          <Bars count={LESSONS} done={done} label={`${done} of ${LESSONS} lessons done`} />
          <ol className="rm-lessons more">
            {Array.from({ length: LESSONS }, (_, i) => {
              const state = i < done ? 'd' : i === done && !locked ? 'n' : '';
              return (
                <li key={i}>
                  <button className={state} disabled={!state} onClick={() => onLesson(i)}>
                    <i>{state === 'd' ? '✓' : i + 1}</i>
                    <span>{lessonTitle(city, circle, i)}</span>
                    {state && <small>{state === 'n' ? 'Start' : 'Again'}</small>}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="rm-mix more">
            <b>Every lesson mixes it all:</b> meet, listen, read, build, say, write, use.
          </p>
        </>
      )}
      <button ref={goRef} className="rm-btn wide" disabled={locked && !peek} onClick={() => onGo(leave)}>
        {tour
          ? 'Start lesson 1'
          : peek
          ? 'Back to the map'
          : leave
            ? `Take the ${vehicle(city + 1)} to ${CITIES[city + 1].name}`
            : locked
              ? `Finish circle ${circle} first`
              : review
                ? full
                  ? 'Do the review again'
                  : 'Start the review'
                : full
                  ? 'Practise again'
                  : `Start lesson ${done + 1}`}
      </button>
      {peek && <p className="rm-sub">You’re just looking. Lessons open when Mochi arrives here.</p>}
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
        <button onClick={jump({ at, n: Math.min(CITY_DONE, n + 1) })}>Finish one lesson</button>
        <button
          onClick={jump({ at, n: n >= CITY_LESSONS ? CITY_DONE : (Math.floor(n / LESSONS) + 1) * LESSONS })}
        >
          Finish this circle
        </button>
        <button onClick={jump({ at, n: CITY_DONE })}>Finish this city</button>
        <button onClick={jump({ at: 0, n: 0 })}>Start again from Wakkanai</button>
      </div>
    </details>
  );
}

/* ---------- the page ----------
   trip: { to: 'map' | 'city' }, a new object every time the roadmap is opened from outside
   tour: the stop of the visitor's tour, or null. It always plays the very first lesson.
   onTourPlace(map, city or lesson) follows the visitor, onTourDone() runs after the lesson */
export function RoadmapPage({ active, dark, trip, onHome, onLessonOpen, tour, onTourPlace, onTourDone }) {
  const [road, setRoad] = useState(() => progressTracker.road());
  const [view, setView] = useState(null); // 'map' or 'city', null until the first one is ready
  const [sel, setSel] = useState(tour ? 0 : road.at);
  const [city, setCity] = useState(road.at);
  const [circle, setCircle] = useState(0);
  const [riding, setRiding] = useState(false);
  const [open, setOpen] = useState(false); // phones: the long part of the panel
  const [lesson, setLesson] = useState(null);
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
    world.current?.setRunning(active && !lesson && Boolean(view));
  }, [active, lesson, view]);
  useEffect(() => {
    onLessonOpen(active && Boolean(lesson));
  }, [active, lesson, onLessonOpen]);

  const spot = lesson ? 'lesson' : view === 'city' ? 'city' : 'map';
  useEffect(() => {
    if (tour) onTourPlace(spot);
  }, [tour, spot, onTourPlace]);
  // On phones the ticket is folded away, so the tour opens it
  useEffect(() => {
    if (tour) setOpen(tour === 'ticket');
  }, [tour]);

  const save = (next) => {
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
      setView('city');
      setCity(c);
      setCircle(circleOf(n));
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
      setSel(tour ? 0 : n >= CITY_DONE ? Math.min(LAST, at + 1) : at);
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
    if (trip.to === 'city') {
      if (view !== 'city' || city !== now.at) enterCity(now.at);
      else if (now.n !== road.n) advance(now);
    } else if (view !== 'map') openMap();
  };
  useEffect(() => {
    travel.current();
  }, [trip]);

  const walkTo = (next) => {
    if (busy.current || next === circle) return;
    setCircle(next);
    world.current?.walkTo(next);
  };

  /* Move the trip forward, and let Mochi follow the dots when a circle is finished */
  const advance = (next) => {
    save(next);
    world.current?.paintTown(next.n);
    walkTo(circleOf(next.n));
  };

  const goMap = () => {
    if (busy.current || riding) return;
    const next = !tour && sel === road.at + 1 && road.n >= CITY_DONE;
    if (next) rideOn();
    else enterCity(sel);
  };

  const goCircle = (leave) => {
    if (busy.current) return;
    if (tour) setLesson({ city: 0, circle: 0, lesson: 0 });
    else if (city > road.at) openMap();
    else if (leave) openMap(true);
    else {
      const n = doneIn(road, city);
      const first = circle === REVIEW || n >= (circle + 1) * LESSONS ? 0 : n % LESSONS;
      setLesson({ city, circle, lesson: first });
    }
  };

  const closeLesson = useCallback(() => {
    setLesson(null);
    requestAnimationFrame(() => goRef.current?.focus({ preventScroll: true }));
  }, []);

  const isNew =
    Boolean(lesson) &&
    lesson.city === road.at &&
    road.n === (lesson.circle === REVIEW ? CITY_LESSONS : lesson.circle * LESSONS + lesson.lesson);

  // Saved at once, so closing the app on the end screen loses nothing
  const saveLesson = () => {
    if (isNew) progressTracker.setRoad({ at: road.at, n: road.n + 1 });
  };

  const finishLesson = (another) => {
    if (tour) return onTourDone();
    if (another) setLesson({ ...lesson, lesson: lesson.lesson + 1 });
    else closeLesson();
    if (isNew) advance({ at: road.at, n: road.n + 1 });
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
  const place = CITIES[city];
  const n = doneIn(road, city);
  const stamps = road.at + (road.n >= CITY_DONE ? 1 : 0);
  const covered = !active || Boolean(lesson);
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
            const got = doneIn(road, i) >= CITY_DONE;
            return (
              <button
                key={c.name}
                className={`rm-city ${LEFT_LABELS.has(i) ? 'l' : 'r'}${got ? ' got' : ''}${i === road.at && !riding ? ' me' : ''}`}
                aria-pressed={i === sel}
                aria-label={`City ${i + 1}: ${c.name}`}
                onClick={() => !riding && setSel(i)}
              >
                <i>{got ? '✓' : i + 1}</i>
                <span>{c.name}</span>
              </button>
            );
          })}
        {view === 'city' &&
          [...place.circles, 'City review'].map((title, i) => (
            <button
              key={title}
              className="rm-circle"
              aria-pressed={i === circle}
              aria-label={i === REVIEW ? title : `Circle ${i + 1}: ${title}`}
              onClick={() => walkTo(i)}
            >
              <span>{title}</span>
            </button>
          ))}
      </div>

      <div className="rm-ui" inert={covered ? '' : undefined}>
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
                  Your trip<span className="rm-wide"> across Japan</span>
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
                : n >= CITY_DONE
                  ? 'Finished, stamp earned'
                  : city > road.at
                    ? 'Just looking around'
                    : `${circleOf(n)} of ${CIRCLES} circles done`}
            </small>
          </div>
          <div className="rm-tools">
            {import.meta.env.DEV && <DevMenu road={road} onJump={jump} />}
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
        <section className={`rm-panel${open ? ' open' : ''}`} aria-label={onMap ? 'City' : 'Circle'}>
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
                <MapPanel sel={sel} road={road} tour={tour} onSelect={setSel} onGo={goMap} />
              ) : (
                <CirclePanel
                  city={city}
                  circle={circle}
                  road={road}
                  tour={tour}
                  goRef={goRef}
                  onCircle={walkTo}
                  onLesson={(i) => !busy.current && setLesson({ city, circle, lesson: tour ? 0 : i })}
                  onGo={goCircle}
                />
              )}
              {(onMap || circle !== REVIEW) && (
                <button className="rm-btn alt rm-fold" aria-expanded={open} onClick={() => setOpen(!open)}>
                  {open ? 'Hide' : 'Show'} {onMap ? 'ticket' : 'lessons'}
                </button>
              )}
              {flat && (
                <p className="rm-sub">The 3D picture can’t be shown right now. Your lessons still work.</p>
              )}
            </>
          )}
        </section>
      </div>

      {lesson && (
        <LessonPlayer
          key={`${lesson.city}-${lesson.circle}-${lesson.lesson}`}
          {...lesson}
          isNew={isNew}
          tour={Boolean(tour)}
          doneBefore={clamp(doneIn(road, lesson.city) - lesson.circle * LESSONS, 0, LESSONS)}
          onClose={closeLesson}
          onDone={saveLesson}
          onFinish={finishLesson}
        />
      )}
      <MochiLoader title={veil.title} note={veil.note} off={!veil.on} />
    </div>
  );
}
