/* Checks that datasets/ holds every record of the app's data and that nothing changed
   except where a record says so. Run: node scripts/verify-datasets.mjs */
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual as same } from 'node:util';
import { KCARDS } from '../src/data/kanjiData.js';
import { BUMPO_WORDS, BB_FORMS } from '../src/data/bumpoData.js';

const json = (p) => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const V = json('datasets/mochingo-vocabulary-database.json');
const K = json('datasets/mochingo-kanji-database.json');
const G = json('datasets/mochingo-grammar-database.json');
const M = json('datasets/mochingo-mock-tests-quizzes-database.json');

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log((ok ? 'ok    ' : 'FAIL  ') + name + (detail === '' ? '' : ': ' + detail));
};
const unique = (rows, f) => new Set(rows.map(f)).size === rows.length;
const N = (x) => String(x).replace(/^N?/, 'N');

/* vocabulary */
const vocab = json('src/data/vocab.json');
check('vocabulary: same count', V.records.length === vocab.length, vocab.length);
check('vocabulary: unique ids', unique(V.records, (r) => r.id));
let exDiff = 0, enDiff = 0, unmarked = [];
vocab.forEach((a, i) => {
  const r = V.records[i];
  const d = r.provenance.differs_from_app || [];
  const fixed = r.id === a[1] && r.jlpt_level === N(a[0]) && r.kana === a[2] && r.romaji === a[3] &&
    (r.kanji || '') === a[5] && (r.app_tag || '') === a[6];
  const ex = r.example.ja === a[7] && r.example.en === a[8] && same(r.example.highlight, a[9] ?? null);
  const en = r.meaning_en === a[4];
  if (d.includes('example')) exDiff++;
  if (d.includes('meaning_en')) enDiff++;
  if (!fixed || (!ex && !d.includes('example')) || (!en && !d.includes('meaning_en') && r.provenance.meaning_origin !== 'rewritten for this dataset'))
    unmarked.push(a[1]);
});
check('vocabulary: every difference is marked', !unmarked.length, unmarked.slice(0, 5).join(' '));
check('vocabulary: records with a new example / meaning', exDiff === 747, `${exDiff} / ${enDiff}`);
check('vocabulary: example and translation on every record', V.records.every((r) => r.example.ja && r.example.en));
check('vocabulary: highlight inside the sentence', V.records.every((r) => !r.example.highlight || (r.example.highlight[0] >= 0 && r.example.highlight[1] <= r.example.ja.length && r.example.highlight[0] < r.example.highlight[1])));

/* none of the older n5-core sentences may remain in any dataset */
const squash = (s) => (s || '').replace(/[\s　。、？！?!]/g, '');
const old = new Map(vocab.filter((a) => /^5-/.test(a[1]) && Number(a[1].slice(2)) <= 756).map((a) => [squash(a[7]), a[1]]));
const oldEn = new Set(vocab.filter((a) => /^5-/.test(a[1]) && Number(a[1].slice(2)) <= 756).map((a) => a[8].toLowerCase().trim()));
check('n5-core: no older sentence left', V.records.filter((r) => r.provenance.profile === 'n5-core' && old.has(squash(r.example.ja))).length === 0);
check('n5-core: no older translation left', V.records.filter((r) => r.provenance.profile === 'n5-core' && oldEn.has(r.example.en.toLowerCase().trim())).length === 0,
  V.records.filter((r) => r.provenance.profile === 'n5-core' && oldEn.has(r.example.en.toLowerCase().trim())).map((r) => r.id).join(' '));

/* kanji */
const kanji = json('src/data/kanji.json');
check('kanji: same count', K.records.length === kanji.length, kanji.length);
check('kanji: same ids as the app', K.records.every((r, i) => r.id === KCARDS[i].id) && unique(K.records, (r) => r.id));
check('kanji: values unchanged', kanji.every((a, i) => {
  const r = K.records[i];
  return r.character === a[0] && r.jlpt_level === N(a[1]) && r.lesson.number === a[2] && r.lesson.name === a[3] && r.meaning_en === a[4] &&
    same(r.on_yomi, a[5]) && same(r.kun_yomi, a[6]) &&
    same(r.related_vocabulary.map((w) => [w.word, w.reading, w.meaning_en, w.irregular_reading]), a[7].map((w) => [w[0], w[1], w[2], !!w[3]]));
}), K.metadata.related_words + ' related words');
check('kanji: stroke count on every record', K.records.every((r) => r.stroke_count > 0));
const byId = new Map(V.records.map((r) => [r.id, r]));
check('kanji: example links match the vocabulary dataset', K.records.every((r) => r.example_sentences.every((e) => byId.get(e.vocabulary_id).example.ja === e.ja)));
check('kana: identical to the app', same(K.kana_supplement, json('src/data/kanaDataset.json')), K.kana_supplement.characters.length);

/* grammar */
check('grammar: every form', same(G.grammar_forms.map((f) => f.id), BB_FORMS.map((f) => 'form-' + f[0])), BB_FORMS.length);
check('grammar: form texts complete', G.grammar_forms.every((f) => f.formation && f.explanation && f.usage_conditions && f.examples[0].ja && f.examples[0].en && f.related.length));
check('lexicon: every word with the same forms as the app', G.conjugation_lexicon.length === BUMPO_WORDS.length &&
  BUMPO_WORDS.every((w, i) => {
    const r = G.conjugation_lexicon[i];
    return r.vocabulary_id === w.id && r.kana === w.w && (r.kanji || '') === (w.kj || '') && r.word_class === w.cls && same(r.forms, w.f) &&
      (r.meaning_en === w.m || r.provenance.differs_from_app?.includes('meaning_en'));
  }), BUMPO_WORDS.length);

/* mock tests and quizzes */
const mocks = [5, 4, 3, 2].flatMap((l) => json(`src/data/mockN${l}.json`));
const quiz = json('src/features/mochi-quiz/quizData.json');
const keep = (o, src) => Object.fromEntries(Object.keys(src).map((k) => [k, o[k]]));
let reworded = 0;
const bad = [];
mocks.forEach((t, i) => {
  const r = M.mock_tests[i];
  const { sections: ss, ...rest } = t;
  if (!same(keep(r, rest), rest) || r.sections.length !== ss.length) bad.push(t.id);
  ss.forEach((s, j) => {
    const rs = r.sections[j];
    const { questions: qs, ...srest } = s;
    if (!same(keep(rs, srest), srest) || rs.questions.length !== qs.length) bad.push(t.id + s.key);
    qs.forEach((q, k) => {
      const rq = rs.questions[k];
      const d = rq.differs_from_app || [];
      if (d.length) reworded++;
      if (!Object.keys(q).every((f) => d.includes(f) || same(rq[f], q[f])) || d.includes('answer') || rq.answer_text !== rq.options[q.answer - 1]) bad.push(q.id);
    });
  });
});
check('mock tests: all kept, differences marked', M.mock_tests.length === mocks.length && !bad.length, `${mocks.length} tests, ${M.metadata.records.mock_questions} questions, ${reworded} reworded ${bad.slice(0, 5)}`);
check('quizzes: identical to the app', M.quizzes.length === quiz.quizzes.length && quiz.quizzes.every((z, i) => {
  const { questions: qs, ...rest } = z;
  return same(keep(M.quizzes[i], rest), rest) && qs.length === M.quizzes[i].questions.length && qs.every((q, k) => same(keep(M.quizzes[i].questions[k], q), q));
}), M.metadata.records.quiz_questions + ' questions');
check('reserve: identical to the project file', same(M.reserve, json('src/data/n4ReadingReserve.json')), M.reserve.length);

const grammarIds = [
  ...quiz.quizzes.flatMap((z) => z.questions.filter((q) => q.type === 'grammar').map((q) => 'note-' + q.id)),
  ...mocks.flatMap((t) => t.sections.filter((s) => s.part === 'grammar').flatMap((s) => s.questions.map((q) => 'note-' + q.id))),
];
check('grammar notes: one for every grammar question', same(G.practice_notes.map((n) => n.id), grammarIds), grammarIds.length);
check('grammar notes: no open blanks', G.practice_notes.every((n) => n.example.ja && n.explanation && !/（[\s　]*）|＿|★|\[\d+\]/.test(n.example.ja)),
  G.practice_notes.filter((n) => !n.example.ja || !n.explanation || /（[\s　]*）|＿|★|\[\d+\]/.test(n.example.ja)).map((n) => n.id).join(' '));

/* provenance on every record */
for (const [name, rows, profiles] of [
  ['vocabulary', V.records, V.metadata.provenance_profiles],
  ['kanji', K.records, K.metadata.provenance_profiles],
  ['grammar', [...G.grammar_forms, ...G.practice_notes, ...G.conjugation_lexicon], G.metadata.provenance_profiles],
  ['mock tests and quizzes', [...M.mock_tests, ...M.quizzes], M.metadata.provenance_profiles],
])
  check('provenance: ' + name, rows.every((r) => profiles[r.provenance.profile] && 'ABCD'.includes(r.provenance.category) && r.provenance.sources.length), rows.length);
for (const d of [V, K, G, M])
  check('sources listed: ' + d.metadata.dataset, JSON.stringify(d).match(/"sources":\[[^\]]*\]/g).every((s) => JSON.parse('{' + s + '}').sources.every((x) => typeof x === 'string' && d.metadata.sources[x])));

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exitCode = failed ? 1 : 0;
