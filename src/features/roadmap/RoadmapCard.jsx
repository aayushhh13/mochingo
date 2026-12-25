/* The roadmap on the Home screen: a picture of the city you are in, and how far you are */
import React from 'react';
import { CITIES } from './data/cities.js';
import { REVIEW, STOPS, cityDone, doneAt, stopAt, stopsOf } from './data/path.js';

export const PICTURES = Object.values(
  import.meta.glob('../../assets/roadmap/city-*.webp', { eager: true, query: '?url', import: 'default' })
);

export function RoadmapCard({ id, road, onOpen, prefetch }) {
  const { name, kanji, goal } = CITIES[road.at];
  const finished = cityDone(road, road.at);
  const tripDone = finished && road.at === CITIES.length - 1;
  const stop = stopAt(road.at, road.n);
  const { title, lessons } = stopsOf(road.at)[stop];
  const left = lessons.length - doneAt(road.at, stop, road.n);
  const passed = finished ? STOPS : stop;
  const main = finished ? 'map' : 'city';
  return (
    <section className="d-trip" aria-labelledby={id}>
      <button
        className="d-trip-pic"
        aria-label={`Open the roadmap in ${name}`}
        {...prefetch}
        onClick={() => onOpen(main)}
      >
        <img src={PICTURES[road.at]} alt="" width="800" height="640" decoding="async" />
      </button>
      <div className="d-trip-txt">
        <h2 id={id}>
          {name}{' '}
          <span className="jp" lang="ja">
            {kanji}
          </span>
        </h2>
        <p>
          {goal}.{' '}
          {tripDone
            ? 'You finished the whole trip!'
            : finished
              ? 'You earned this city’s stamp.'
              : stop === REVIEW
                ? 'Only the city review is left.'
                : `You’re at stop ${stop + 1}, “${title}”, with ${left} ${left === 1 ? 'lesson' : 'lessons'} to go.`}
        </p>
        <div className="d-dots" role="img" aria-label={`${passed} of ${STOPS} stops done`}>
          {Array.from({ length: STOPS }, (_, i) => (
            <i key={i} className={i < passed ? 'on' : i === passed ? 'now' : ''} />
          ))}
        </div>
        <div className="d-row">
          <button className="d-btn" {...prefetch} onClick={() => onOpen(main)}>
            {tripDone
              ? 'See your stamps'
              : finished
                ? 'See your next ticket'
                : road.at || road.n
                  ? 'Continue'
                  : 'Start the trip'}
          </button>
          {!finished && (
            <button className="d-btn open" {...prefetch} onClick={() => onOpen('map')}>
              Open the map
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
