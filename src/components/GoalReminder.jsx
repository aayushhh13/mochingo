import React, { useEffect, useState } from 'react';
import { progressTracker } from '../utils/storage.js';
import { reminderDue, snoozeToday, useDailyGoal } from '../utils/dailyGoal.js';

const BUSY = new Set(['bash', 'bumpo', 'vbash', 'mock', 'quiz']);

/* In-app reminder: shows while Mochingo is open, never in the middle of a Bash run or a test. */
export function GoalReminder({ activeMode, onPractise }) {
  const goal = useDailyGoal();
  const [, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    const id = setInterval(bump, 30000);
    const onVis = () => !document.hidden && bump();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', bump);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', bump);
    };
  }, []);

  const today = progressTracker.total().today;
  if (BUSY.has(activeMode) || !reminderDue(goal, today)) return null;

  const left = goal.target - today;
  const { days: streak, rest } = progressTracker.streak();
  return (
    <aside className="goal-remind" role="status" aria-live="polite">
      <div>
        <b>{today ? `${left} more to reach today's goal` : `Time to practise: ${goal.target} answers today`}</b>
        <span>
          {streak > 0 && today === 0
            ? rest
              ? `One answer keeps your ${streak}-day streak and saves your rest day.`
              : `Your ${streak}-day streak needs an answer today.`
            : `${today} of ${goal.target} answers done.`}
        </span>
      </div>
      <button className="b-btn" onClick={onPractise}>
        Practise
      </button>
      <button className="b-btn goal-skip" onClick={snoozeToday}>
        Not today
      </button>
    </aside>
  );
}
