/* The roadmap on the Home screen: a picture of the city you are in, and how far you are */
import React from 'react';
import { CIRCLES, CITIES, CITY_DONE, LESSONS, REVIEW, circleOf } from './data/cities.js';

export const PICTURES = Object.values(
  import.meta.glob('../../assets/roadmap/city-*.webp', { eager: true, query: '?url', import: 'default' })
);

export function RoadmapCard({ id, road, onOpen, prefetch }) {
  const { name, kanji, goal, circles } = CITIES[road.at];
  const finished = road.n >= CITY_DONE;
  const tripDone = finished && road.at === CITIES.length - 1;
  const circle = circleOf(road.n);
  const left = LESSONS - (road.n % LESSONS);
  const passed = finished ? CIRCLES + 1 : circle;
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
              : circle === REVIEW
                ? 'Only the city review is left.'
                : `You’re at stop ${circle + 1}, “${circles[circle]}”, with ${left} ${left === 1 ? 'lesson' : 'lessons'} to go.`}
        </p>
        <div className="d-dots" role="img" aria-label={`${passed} of ${CIRCLES + 1} stops done`}>
          {Array.from({ length: CIRCLES + 1 }, (_, i) => (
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
