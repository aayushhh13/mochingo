import React, { useEffect, useState } from 'react';
import { progressTracker } from '../utils/storage.js';
import { MILESTONES, REST_COST, REST_MAX, dayWord, streakNote } from '../utils/streak.js';
import { FlameIcon } from './Icons.jsx';

const WEEKDAYS = [
  ['S', 'Sunday'],
  ['M', 'Monday'],
  ['T', 'Tuesday'],
  ['W', 'Wednesday'],
  ['T', 'Thursday'],
  ['F', 'Friday'],
  ['S', 'Saturday'],
];

/* The last seven days: practised, covered by a rest day, or missed */
export function WeekDots({ week, restDays }) {
  return (
    <ol className="d-wk-days">
      {week.map((day, i) => {
        const [short, full] = WEEKDAYS[day.dow];
        const done = day.a > 0;
        const rest = !done && restDays.has(day.key);
        const cls = `${done ? ' on' : rest ? ' rest' : ''}${i === week.length - 1 ? ' today' : ''}`;
        return (
          <li
            key={day.key}
            className={`d-wk-day${cls}`}
            aria-label={`${full}: ${done ? 'practised' : rest ? 'rest day used' : 'no practice'}`}
          >
            <span className="dc jp" aria-hidden="true">
              {done ? '✓' : rest ? '休' : ''}
            </span>
            <span className="dl" aria-hidden="true">
              {short}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* Rest days in hand, and how close the next one is */
export function RestDays({ s }) {
  const full = s.rest >= REST_MAX;
  return (
    <div className="st-rest">
      <span className="st-tokens" role="img" aria-label={`${s.rest} of ${REST_MAX} rest days`}>
        {Array.from({ length: REST_MAX }, (_, i) => (
          <i key={i} className={`jp${i < s.rest ? ' on' : ''}`}>
            休
          </i>
        ))}
      </span>
      <div>
        <b>
          {s.rest ? `${s.rest} rest ${s.rest === 1 ? 'day' : 'days'} saved` : 'No rest days saved'}
        </b>
        <span>{full ? 'That’s the most you can keep.' : `${s.points} of ${REST_COST} points to the next one`}</span>
      </div>
    </div>
  );
}

/* The full streak card on Ranked Progress */
export function StreakPanel() {
  const s = progressTracker.streak();
  const span = s.next ? s.next - s.from : 1;
  return (
    <section className="panel gp-card st-panel" aria-label="Streak">
      <div className="st-now">
        <span className={`st-flame${s.done ? ' lit' : ''}`}>
          <FlameIcon size={64} />
        </span>
        <div>
          <p className="st-num">
            <b>{s.days}</b> day streak
          </p>
          <p className="st-note">{streakNote(s)}</p>
        </div>
        <p className="st-best">
          Best
          <b>{dayWord(s.best)}</b>
        </p>
      </div>
      <WeekDots week={progressTracker.days(7)} restDays={s.restDays} />
      {s.next && (
        <div className="st-next">
          <span>{s.days} days</span>
          <div className="gp-track" role="img" aria-label={`${s.days} of ${s.next} days to the next mark`}>
            <i style={{ width: `${((s.days - s.from) / span) * 100}%` }}></i>
          </div>
          <span>{s.next} days</span>
        </div>
      )}
      <RestDays s={s} />
      <p className="gp-note">
        Every day you practise earns 1 point. Your first ranked Mock Test or Mochi Quiz of the day earns 1 more. {REST_COST}{' '}
        points make a rest day, which saves your streak if you miss a day.
      </p>
    </section>
  );
}

/* A short message when the streak grows or a rest day is earned */
export function StreakToast() {
  const [msg, setMsg] = useState(null);

  useEffect(
    () =>
      progressTracker.onStreak(({ before, after }) => {
        const grew = after.last !== before.last;
        const used = after.off.filter((day) => !before.off.includes(day)).length;
        const earned = after.rest > before.rest - used;
        if (!grew && !earned) return;
        const mark = grew && MILESTONES.includes(after.n);
        const saved = used > 0;
        setMsg({
          id: Date.now(),
          title: grew ? (after.n === 1 ? 'Streak started!' : `${after.n}-day streak!`) : 'Rest day earned!',
          note: earned
            ? grew
              ? 'You also earned a rest day.'
              : 'It saves your streak if you miss a day.'
            : saved
              ? 'A rest day covered the day you missed.'
              : mark
                ? 'You reached a new mark. すごい！'
                : after.n === 1
                  ? 'Come back tomorrow to make it 2.'
                  : 'See you again tomorrow.',
          mark,
        });
      }),
    []
  );

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3600);
    return () => clearTimeout(t);
  }, [msg]);

  return (
    <div className="st-toast-wrap" role="status" aria-live="polite">
      {msg && (
        <div className={`st-toast${msg.mark ? ' mark' : ''}`} key={msg.id}>
          <FlameIcon size={34} />
          <div>
            <b>{msg.title}</b>
            <span>{msg.note}</span>
          </div>
        </div>
      )}
    </div>
  );
}
