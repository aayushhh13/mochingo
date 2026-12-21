import { useSyncExternalStore } from 'react';
import { store } from './storage.js';

/* Daily goal and in-app reminder settings, saved on this device under mc:goal.
   The goal counts Bash answers, the same answers that keep the day streak going. */
export const GOAL_KEY = 'mc:goal';
export const GOAL_CHOICES = [10, 20, 30, 50, 100];
const DEFAULTS = { target: 20, remind: false, time: '19:00', snoozed: '' };

const dateKey = (d = new Date()) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export function normalizeGoal(raw) {
  const o = raw && typeof raw === 'object' ? raw : {};
  const target = Number(o.target);
  return {
    target: Number.isInteger(target) && target >= 1 && target <= 1000 ? target : DEFAULTS.target,
    remind: o.remind === true,
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(o.time) ? o.time : DEFAULTS.time,
    snoozed: typeof o.snoozed === 'string' ? o.snoozed : '',
  };
}

let cache = normalizeGoal(store.get(GOAL_KEY, {}));
const subs = new Set();

export const getGoal = () => cache;

export function setGoal(patch) {
  cache = normalizeGoal({ ...cache, ...patch });
  store.set(GOAL_KEY, cache);
  subs.forEach((f) => f());
}

const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};

export const useDailyGoal = () => useSyncExternalStore(subscribe, getGoal, getGoal);

/* the reminder shows when it is switched on, the chosen time has passed, the goal is not
   reached yet and the learner has not pressed "Not today" */
export function reminderDue(goal, todayCount, now = new Date()) {
  if (!goal.remind || todayCount >= goal.target || goal.snoozed === dateKey(now)) return false;
  const [h, m] = goal.time.split(':').map(Number);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}

export const snoozeToday = () => setGoal({ snoozed: dateKey() });
