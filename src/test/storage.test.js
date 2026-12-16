import { describe, expect, it } from 'vitest';
import { DAY_MS, computeNextSrs, migrateProgress } from '../utils/storage.js';

describe('SRS scheduling and v1 -> v2 migration', () => {
  it('schedules intervals progressively on correct answers and resets on miss', () => {
    const t0 = 1_700_000_000_000;
    const s1 = computeNextSrs({}, true, t0);
    expect(s1.reps).toBe(1);
    expect(s1.ivl).toBe(1);
    expect(s1.due).toBe(t0 + DAY_MS);

    const s2 = computeNextSrs(s1, true, t0 + DAY_MS);
    expect(s2.reps).toBe(2);
    expect(s2.ivl).toBe(3);

    const s3 = computeNextSrs(s2, true, t0 + 4 * DAY_MS);
    expect(s3.reps).toBe(3);
    expect(s3.ivl).toBeGreaterThan(3);

    const miss = computeNextSrs(s3, false, t0 + 10 * DAY_MS);
    expect(miss.reps).toBe(0);
    expect(miss.ivl).toBe(0);
    expect(miss.ease).toBeLessThan(s3.ease);
    expect(miss.due).toBe(t0 + 10 * DAY_MS);
  });

  it('migrates v1 progress records into v2 with estimated SRS fields', () => {
    const now = 1_750_000_000_000;
    const v1 = {
      v: 1,
      it: {
        'v:5-47': { a: 5, c: 5, b: 4, l: 5, t: now - DAY_MS },
        'k:日本': { a: 2, c: 1, b: 0, l: 5, t: now - 1000 },
      },
      day: { '2026-12-15': { v: [5, 5] } },
      sub: { 'p:te': [3, 2] },
      ses: [{ m: 'v', t: now - 1000, ok: 5, no: 0 }],
    };

    const migrated = migrateProgress(v1, now);
    expect(migrated.v).toBe(2);
    expect(migrated.updatedAt).toBe(now);
    expect(migrated.fc).toEqual({});
    expect(migrated.it['v:5-47'].ivl).toBe(7);
    expect(migrated.it['v:5-47'].reps).toBe(4);
    expect(migrated.it['v:5-47'].due).toBe(now - DAY_MS + 7 * DAY_MS);
    expect(migrated.it['k:日本'].ivl).toBe(0);
    expect(migrated.day).toEqual(v1.day);
    expect(migrated.ses).toEqual(v1.ses);
  });

  it('returns an empty v2 structure for null or unknown versions', () => {
    const empty = migrateProgress(null, 12345);
    expect(empty).toEqual({
      v: 2,
      updatedAt: 12345,
      it: {},
      fc: {},
      day: {},
      sub: {},
      ses: [],
    });
  });
});
