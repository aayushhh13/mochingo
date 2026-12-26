import { describe, expect, it } from 'vitest';
import { canReload } from '../utils/update.js';

describe('moving to a new version', () => {
  const calm = { busy: false, touring: false, typed: false };
  it('reloads when nothing can be lost', () => expect(canReload(calm)).toBe(true));
  it.each(['busy', 'touring', 'typed'])('waits while the page is %s', (k) => expect(canReload({ ...calm, [k]: true })).toBe(false));
});
