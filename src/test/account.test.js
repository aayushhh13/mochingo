import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ageGroup } from '../utils/age.js';
import { sayError } from '../utils/account.js';

describe('accounts', () => {
  it('need a parent from 13 to 17, and are closed to younger children', () => {
    const now = new Date(2026, 11, 24);
    expect(ageGroup(2008, 11, now)).toBe('adult');
    expect(ageGroup(2008, 12, now)).toBe('teen'); // the day is not known, so the birthday month waits
    expect(ageGroup(2013, 11, now)).toBe('teen');
    expect(ageGroup(2013, 12, now)).toBe('child');
    expect(ageGroup(2026, 1, now)).toBe('child');
    for (const [y, m] of [[0, 0], [NaN, NaN], [1999, 13]]) expect(ageGroup(y, m, now)).toBe(null);
  });

  it('explain each problem, and never show a raw error', () => {
    expect(sayError({ code: 'invalid_credentials' })).toMatch(/Wrong email or password/);
    expect(sayError({ code: 'wrong_password' })).toMatch(/current password/);
    for (const code of ['captcha_failed', 'captcha_cancelled', 'captcha_blocked']) expect(sayError({ code })).not.toMatch(/didn’t work/);
    expect(sayError({ status: 429 })).toMatch(/Too many/);
    expect(sayError(new TypeError('Failed to fetch'))).toMatch(/No connection/);
    expect(sayError(new Error('duplicate key value violates...'))).toBe('That didn’t work. Please try again.');
  });

  it('emails carry a code and no link', () => {
    for (const name of ['confirm-signup', 'reset-password']) {
      const html = readFileSync(`supabase/templates/${name}.html`, 'utf8');
      expect(html).toContain('{{ .Token }}');
      expect(html).not.toMatch(/ConfirmationURL|TokenHash|href/);
    }
  });
});
