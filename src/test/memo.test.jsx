import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MochiMemo } from '../features/roadmap/Memo.jsx';
import { stopsOf } from '../features/roadmap/data/path.js';

const show = (road) => renderToStaticMarkup(<MochiMemo road={road} onClose={() => {}} />);

describe('Mochi Memo', () => {
  it('shows the empty notebook before the first grammar lesson', () => {
    expect(show({ at: 0, n: 0 })).toContain('Your notebook is still empty');
    expect(show({ at: 0, n: 2 })).toContain('0 grammar notes');
  });
  it('opens at the newest note', () => {
    expect(show({ at: 0, n: 3 })).toContain('1 grammar note<');
    const html = show({ at: 1, n: stopsOf(1)[1].start + 3 });
    expect(html).toContain('8 grammar notes');
    expect(html).toMatch(/aria-current="true"[^>]*><b lang="ja">それ・あれ/);
  });
});
