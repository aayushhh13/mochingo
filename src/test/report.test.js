import { describe, expect, it } from 'vitest';
import { clean, isNoise, scrub } from '../utils/report.js';

const PRIVATE = ['aiko@example.com', 'Aiko Tanaka', 'おはよう', 'hunter2-secret', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'];
const leaks = (x) => PRIVATE.filter((p) => JSON.stringify(x).includes(p));

describe('what a report may contain', () => {
  it('cuts typed text, emails and keys out of error messages', () => {
    for (const p of PRIVATE) {
      expect(leaks(scrub(`Unexpected token in "${p}" is not valid JSON`))).toEqual([]);
    }
    expect(scrub('no user aiko@example.com here')).toBe('no user [email] here');
    expect(scrub('at https://x.co/a?token=1 end')).toBe('at [address] end');
    expect(scrub('bad word おはよう')).toBe('bad word ?');
    expect(scrub('x is not a function')).toBe('x is not a function');
  });

  it('throws away every field that is not on the list', () => {
    const out = clean({
      uuid: '1',
      event: 'lesson finished',
      $set: { email: PRIVATE[0] },
      properties: {
        token: 'phc_x', city: 1, page: 'roadmap', code: 'a sentence that Aiko Tanaka typed', where: PRIVATE[0],
        $current_url: 'https://x/#aiko@example.com', $referrer: 'https://x', email: PRIVATE[0], name: PRIVATE[1], $ip: '1.2.3.4',
      },
    });
    expect(leaks(out)).toEqual([]);
    expect(out.properties).toEqual({ $geoip_disable: true, $process_person_profile: false, token: 'phc_x', city: 1, page: 'roadmap' });
    expect(Object.keys(out).sort()).toEqual(['event', 'properties', 'timestamp', 'uuid']);
  });

  it('keeps where a crash happened, but not the values around it', () => {
    const out = clean({
      event: '$exception',
      properties: {
        $exception_list: [{
          type: 'TypeError',
          value: `failed for '${PRIVATE[1]}'`,
          stacktrace: { type: 'raw', frames: [{ filename: 'https://x/app.js?user=aiko@example.com', function: 'save', lineno: 3, colno: 9, vars: { pw: PRIVATE[3] } }] },
        }],
      },
    });
    expect(leaks(out)).toEqual([]);
    expect(out.properties.$exception_list[0].stacktrace.frames[0]).toMatchObject({ filename: 'https://x/app.js', function: 'save', lineno: 3 });
  });

  it('skips problems that are not bugs in Mochingo', () => {
    expect(isNoise(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNoise(new Error('ResizeObserver loop limit exceeded'))).toBe(true);
    expect(isNoise(new Error('x'), 'chrome-extension://abc/x.js')).toBe(true);
    expect(isNoise(new TypeError('a is undefined'))).toBe(false);
  });
});
