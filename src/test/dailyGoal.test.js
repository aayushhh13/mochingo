import { describe, expect, it } from 'vitest';
import { normalizeGoal, reminderDue } from '../utils/dailyGoal.js';

const at = (h, m = 0) => new Date(2026, 11, 21, h, m);
const on = { target: 20, remind: true, time: '19:00', snoozed: '' };

describe('daily goal', () => {
  it('falls back to safe defaults for bad saved data', () => {
    expect(normalizeGoal(null)).toEqual({ target: 20, remind: false, time: '19:00', snoozed: '' });
    expect(normalizeGoal({ target: -5, time: '25:99', remind: 'yes' })).toMatchObject({ target: 20, time: '19:00', remind: false });
    expect(normalizeGoal({ target: 50, remind: true, time: '08:30' })).toMatchObject({ target: 50, remind: true, time: '08:30' });
  });

  it('reminds only after the chosen time while the goal is not reached', () => {
    expect(reminderDue(on, 5, at(18, 59))).toBe(false);
    expect(reminderDue(on, 5, at(19, 0))).toBe(true);
    expect(reminderDue(on, 20, at(20))).toBe(false);
    expect(reminderDue({ ...on, remind: false }, 0, at(20))).toBe(false);
  });

  it('stays quiet for the rest of the day after "Not today", then returns tomorrow', () => {
    const snoozed = { ...on, snoozed: '2026-12-21' };
    expect(reminderDue(snoozed, 0, at(21))).toBe(false);
    expect(reminderDue(snoozed, 0, new Date(2026, 11, 22, 19, 5))).toBe(true);
  });
});
