import { describe, expect, it } from 'vitest';
import tests from '../data/mockN5.json';
import n4Tests from '../data/mockN4.json';
import n3Tests from '../data/mockN3.json';
import n2Tests from '../data/mockN2.json';
import {
  PARTS,
  allQuestions,
  bestByTest,
  buildParts,
  formatClock,
  parseInfoRows,
  scoreTest,
  splitCloze,
  splitOrderStem,
  splitTarget,
  summarizeTest,
} from '../utils/mockEngine.js';

describe('N5 mock dataset', () => {
  it('has 7 tests worth 120 marks with 67 questions each', () => {
    expect(tests).toHaveLength(7);
    for (const t of tests) {
      const s = summarizeTest(t);
      expect(s.marks).toBe(120);
      expect(s.total).toBe(67);
    }
  });

  it('has valid answers and 4 options for every question', () => {
    for (const t of tests) {
      for (const q of allQuestions(buildParts(t))) {
        expect(q.options).toHaveLength(4);
        expect(q.answer).toBeGreaterThanOrEqual(1);
        expect(q.answer).toBeLessThanOrEqual(4);
      }
    }
  });

  it('splits into two timed parts totalling 80 minutes', () => {
    expect(PARTS.map((p) => p.minutes)).toEqual([25, 55]);
    const parts = buildParts(tests[0]);
    expect(parts[0].mondai.map((m) => m.label)).toEqual(['問題1', '問題2', '問題3', '問題4']);
    expect(parts[1].mondai.map((m) => m.label)).toEqual([
      '問題1', '問題2', '問題3', '問題4', '問題5', '問題6',
    ]);
  });
});

describe('N4 mock dataset', () => {
  it('has 5 tests worth 120 marks with 57 questions each', () => {
    expect(n4Tests).toHaveLength(5);
    for (const t of n4Tests) {
      const s = summarizeTest(t);
      expect(s.marks).toBe(120);
      expect(s.total).toBe(57);
    }
  });

  it('has valid options, passages and sentence-order slots', () => {
    for (const t of n4Tests) {
      const qs = allQuestions(buildParts(t));
      expect(qs.map((q) => q.number)).toEqual(qs.map((_, i) => i + 1));
      for (const q of qs) {
        expect(new Set(q.options).size).toBe(4);
        expect([1, 2, 3, 4]).toContain(q.answer);
        if (q.passage_id) expect(q.passage).not.toBeNull();
        if (q.target) expect(q.stem).toContain(q.target);
        if (q.type === 'sentence_order') {
          const slots = splitOrderStem(q.stem).filter((x) => x.slot);
          expect(slots).toHaveLength(4);
          const star = slots.findIndex((x) => x.slot === 'star');
          expect(q.correct_order[star]).toBe(q.answer);
        }
      }
    }
  });

  it('matches cloze passage markers to question numbers across N5 and N4', () => {
    for (const t of [...tests, ...n4Tests]) {
      const qs = allQuestions(buildParts(t));
      for (const p of t.passages || []) {
        if (p.kind !== 'cloze') continue;
        const markers = splitCloze(p.text).filter((x) => x.n).map((x) => x.n);
        const linked = qs.filter((q) => q.passage_id === p.id).map((q) => q.number);
        expect(markers).toEqual(linked);
      }
    }
  });

  it('keeps illustrated notice structures valid for N4 tests 2 and 3', () => {
    const t2 = n4Tests.find((t) => t.id === 'n4_mock_02');
    const p2 = t2.passages.find((p) => p.id === 'n4_mock_02-p5r');
    expect(p2.art).toBe('flower');
    expect(p2.table.headers).toHaveLength(4);
    expect(p2.table.rows).toHaveLength(4);
    for (const row of p2.table.rows) expect(row).toHaveLength(4);

    const t3 = n4Tests.find((t) => t.id === 'n4_mock_03');
    const p3 = t3.passages.find((p) => p.id === 'n4_mock_03-p5r');
    expect(p3.art).toBe('cat');
    expect(p3.grid.items).toHaveLength(4);
    expect(p3.grid.items[2].body).toContain('4月29日（水）');
  });
});

describe('N3 and N2 mock datasets', () => {
  it('has 5 N3 tests worth 120 marks with 74 questions in two timed parts (30 + 70 min)', () => {
    expect(n3Tests).toHaveLength(5);
    for (const t of n3Tests) {
      const s = summarizeTest(t);
      expect(s.marks).toBe(120);
      expect(s.total).toBe(74);
      expect(s.minutes).toBe(100);
    }
    const parts = buildParts(n3Tests[0]);
    expect(parts.map((p) => p.minutes)).toEqual([30, 70]);
    expect(parts[0].mondai.map((m) => m.label)).toEqual(['問題1', '問題2', '問題3', '問題4', '問題5']);
    expect(parts[1].mondai.map((m) => m.label)).toEqual([
      '問題1', '問題2', '問題3', '問題4', '問題5', '問題6', '問題7',
    ]);
  });

  it('has 5 N2 tests worth 120 marks with 74 questions in one timed paper (105 min)', () => {
    expect(n2Tests).toHaveLength(5);
    for (const t of n2Tests) {
      const s = summarizeTest(t);
      expect(s.marks).toBe(120);
      expect(s.total).toBe(74);
      expect(s.minutes).toBe(105);
    }
    const parts = buildParts(n2Tests[0]);
    expect(parts).toHaveLength(1);
    expect(parts[0].minutes).toBe(105);
    expect(parts[0].mondai).toHaveLength(14);
  });

  it('has valid options, cloze markers, passages and sentence-order slots for N3 and N2', () => {
    for (const t of [...n3Tests, ...n2Tests]) {
      const qs = allQuestions(buildParts(t));
      expect(qs.map((q) => q.number)).toEqual(qs.map((_, i) => i + 1));
      for (const q of qs) {
        expect(new Set(q.options).size).toBe(4);
        expect([1, 2, 3, 4]).toContain(q.answer);
        if (q.passage_id) expect(q.passage).not.toBeNull();
        if (q.target) expect(q.stem).toContain(q.target);
        if (q.type === 'sentence_order') {
          const slots = splitOrderStem(q.stem).filter((x) => x.slot);
          expect(slots).toHaveLength(4);
          const star = slots.findIndex((x) => x.slot === 'star');
          expect(q.correct_order[star]).toBe(q.answer);
        }
      }
      for (const p of t.passages || []) {
        if (p.kind !== 'cloze') continue;
        const markers = splitCloze(p.text).filter((x) => x.n).map((x) => x.n);
        const linked = qs.filter((q) => q.passage_id === p.id).map((q) => q.number);
        expect(markers).toEqual(linked);
      }
    }
  });

  it('scores N3 and N2 full papers as 120/120', () => {
    for (const t of [...n3Tests, ...n2Tests]) {
      const parts = buildParts(t);
      const all = {};
      for (const q of allQuestions(parts)) all[q.id] = q.answer;
      const full = scoreTest(parts, all);
      expect(full.got).toBe(120);
      expect(full.correct).toBe(74);
    }
  });
});

describe('all mock papers', () => {
  const levels = { N5: tests, N4: n4Tests, N3: n3Tests, N2: n2Tests };

  it('uses unique ids and keeps the same layout for every test of a level', () => {
    const ids = new Set();
    const layout = (t) => t.sections.map((s) => [s.key, s.type, s.questions.map((q) => q.weight)]);
    for (const [level, list] of Object.entries(levels)) {
      for (const t of list) {
        expect(t.level).toBe(level);
        expect(layout(t)).toEqual(layout(list[0]));
        for (const x of [t, ...t.passages, ...t.sections.flatMap((s) => s.questions)]) {
          expect(ids.has(x.id), x.id).toBe(false);
          ids.add(x.id);
        }
      }
    }
  });

  it('never repeats a question in another test of the same level', () => {
    for (const list of Object.values(levels)) {
      const seen = new Set();
      for (const t of list) {
        for (const q of t.sections.flatMap((s) => s.questions)) {
          if (q.type === 'passage_cloze') continue;
          const key = `${q.stem}|${[...q.options].sort().join('|')}`;
          expect(seen.has(key), q.id).toBe(false);
          seen.add(key);
        }
      }
    }
  });
});

describe('scoreTest', () => {
  it('scores all-correct as full marks and nothing as zero', () => {
    const parts = buildParts(tests[0]);
    const all = {};
    for (const q of allQuestions(parts)) all[q.id] = q.answer;
    const full = scoreTest(parts, all);
    expect(full.got).toBe(120);
    expect(full.correct).toBe(67);
    const none = scoreTest(parts, {});
    expect(none.got).toBe(0);
    expect(none.answered).toBe(0);
  });

  it('counts weights per part and category', () => {
    const parts = buildParts(tests[0]);
    const first = parts[0].mondai[0].questions[0];
    const r = scoreTest(parts, { [first.id]: first.answer });
    expect(r.got).toBe(1);
    expect(r.byCategory.kanji.got).toBe(1);
    expect(r.byPart.p1.max).toBe(35);
    expect(r.byPart.p2.max).toBe(85);
  });
});

describe('text helpers', () => {
  it('splits the underlined target', () => {
    expect(splitTarget({ type: 'kanji_reading', stem: 'ちちは 医者です。', target: '医者' })).toEqual([
      'ちちは ', '医者', 'です。',
    ]);
  });
  it('parses cloze blanks', () => {
    expect(splitCloze('a [22] b')).toEqual([{ t: 'a ' }, { n: 22 }, { t: ' b' }]);
  });
  it('parses sentence-order slots', () => {
    const s = splitOrderStem('わたしは ＿＿ ＿＿ ★ ＿＿ よみます。');
    expect(s.filter((x) => x.slot)).toHaveLength(4);
    expect(s.filter((x) => x.slot === 'star')).toHaveLength(1);
  });
  it('parses flyer rows', () => {
    expect(parseInfoRows('① A　月　1,000円\n② B　火　2,000円')).toHaveLength(2);
    expect(parseInfoRows('ただの ぶんしょう')).toBeNull();
  });
  it('formats the clock', () => {
    expect(formatClock(25 * 60000)).toBe('25:00');
    expect(formatClock(-5)).toBe('00:00');
  });
  it('keeps the best attempt per test', () => {
    const best = bestByTest([
      { testId: 'a', score: 40 },
      { testId: 'a', score: 70 },
    ]);
    expect(best.a.score).toBe(70);
  });
});
