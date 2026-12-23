/* Builds the four consolidated Update 0.2 datasets in datasets/ from the app's data.
   The app's own files under src/ are only read, never changed.
   Run: node scripts/build-datasets.mjs, then node scripts/verify-datasets.mjs */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { BB_FORMS, bbForms } from '../src/data/bumpoData.js';
import { PRAW } from '../src/data/prawRaw.js';
import { NRAW } from '../src/data/nounRaw.js';
import { QUOTES } from '../src/data/quotes.js';

const root = new URL('../', import.meta.url);
const text = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(text(p));

const VERSION = 'Mochingo Update 0.2';
const DATE = '2026-12-23';
const LEVEL = (n) => String(n).replace(/^N?/, 'N');

const VOCAB = json('src/data/vocab.json');
const KANJI = json('src/data/kanji.json');
const KANA = json('src/data/kanaDataset.json');
const QUIZ = json('src/features/mochi-quiz/quizData.json');
const MOCKS = [5, 4, 3, 2].flatMap((l) => json(`src/data/mockN${l}.json`));
const RESERVE = json('src/data/n4ReadingReserve.json');
const checks = json('scripts/dataset-inputs/source-checks.json');
const glossRewrites = json('scripts/dataset-inputs/n5-gloss-rewrites.json');
const mockRewrites = json('scripts/dataset-inputs/mock-question-rewrites.json');

/* ---------- shared source and licence register ---------- */
const SOURCES = {
  mochingo: {
    name: 'Mochingo',
    role: 'Material made for Mochingo by its developer, partly with AI help',
    licence: 'Rights reserved to the extent the law allows; see the Copyright and Intellectual Property Notice',
  },
  tanos: {
    name: "Jonathan Waller's JLPT Resources (JLPT vocabulary lists)",
    url: 'https://www.tanos.co.uk/jlpt/',
    licence: 'Creative Commons Attribution (CC BY)',
    licence_note:
      'The site was offline during the audit. The CC BY statement was confirmed only through projects that reuse the lists; none of them names the licence version. The app states 4.0, which is unverified.',
  },
  hanabira: {
    name: 'hanabira.org (Japanese content repository)',
    url: 'https://hanabira.org',
    licence: 'CC BY 4.0 (repository LICENSE file)',
    licence_note:
      'The website itself mentions "Creative Commons ShareAlike". Until the project clarifies this, treat kanji taken from it as CC BY-SA 4.0, as the app does.',
  },
  kanjidic2: {
    name: 'KANJIDIC2, Electronic Dictionary Research and Development Group (EDRDG)',
    url: 'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project',
    licence: 'CC BY-SA 4.0',
    licence_url: 'https://www.edrdg.org/edrdg/license.html',
  },
  jmdict: {
    name: 'JMdict, Electronic Dictionary Research and Development Group (EDRDG)',
    url: 'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project',
    licence: 'CC BY-SA 4.0',
    licence_url: 'https://www.edrdg.org/edrdg/license.html',
  },
  mlc: {
    name: 'MLC Meguro Language Center, "JLPT N5 Vocabulary List"',
    url: 'https://www.mlcjapanese.co.jp/n5_04_01.html',
    licence: 'None found. No permission to redistribute has been established.',
  },
  unknown: { name: 'Source not established', licence: 'Unknown' },
};

const CATEGORIES = {
  A: 'Independently created for Mochingo (partly with AI help)',
  B: 'Third-party baseline, used largely as supplied',
  C: 'Third-party baseline that was modified, extended or combined with Mochingo material',
  D: 'Legally uncertain, or origin not established: flagged for review',
};

const pick = (...keys) => Object.fromEntries(keys.map((k) => [k, SOURCES[k]]));

const AI_NOTE =
  'Parts written with AI help. Whether such text is protected by copyright, and who owns it, differs by country and needs professional advice.';

/* ---------- output: one record per line, so changes stay readable ---------- */
function write(name, doc) {
  const keys = Object.keys(doc);
  const body = keys
    .map((k) => {
      const v = doc[k];
      const val =
        Array.isArray(v) && v.length && typeof v[0] === 'object'
          ? '[\n' + v.map((x) => JSON.stringify(x)).join(',\n') + '\n]'
          : JSON.stringify(v, null, 2);
      return JSON.stringify(k) + ': ' + val;
    })
    .join(',\n');
  mkdirSync(new URL('datasets/', root), { recursive: true });
  writeFileSync(new URL('datasets/' + name, root), '{\n' + body + '\n}\n');
}

/* ---------- 1. vocabulary ---------- */
const TAGS = {
  'i-adj': 'i-adjective',
  'na-adj': 'na-adjective',
  adv: 'adverb',
  noun: 'noun',
  'noun-modifier': 'noun modifier',
  existence: 'verb (existence)',
  possession: 'verb (possession)',
  'polite prefix': 'polite prefix',
  respect: 'respectful expression',
  'name of city': 'proper noun (city)',
  'prefix/suffix': 'prefix or suffix',
};
const CLASS_LABEL = (c) =>
  c === 'noun'
    ? 'noun or pronoun'
    : c === 'adj-na'
      ? 'na-adjective'
      : c.startsWith('adj-')
        ? 'i-adjective'
        : c.startsWith('godan')
          ? 'godan verb'
          : c.startsWith('ichidan')
            ? 'ichidan verb'
            : c === 'suru-verb'
              ? 'suru verb'
              : c === 'kuru-verb'
                ? 'irregular verb (kuru)'
                : 'irregular verb';

const classes = new Map();
for (const r of [...PRAW, ...NRAW]) {
  if (!classes.has(r[1])) classes.set(r[1], []);
  if (!classes.get(r[1]).includes(r[4])) classes.get(r[1]).push(r[4]);
}

const newExamples = new Map(
  text('scripts/dataset-inputs/n5-replacement-examples.txt')
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [n, ja, en, gloss] = line.split('|');
      const start = ja.indexOf('[');
      const end = ja.indexOf(']') - 1;
      return ['5-' + n, { ja: ja.replace(/[[\]]/g, ''), en, gloss, highlight: [start, end] }];
    })
);

const VOCAB_PROFILES = {
  'n5-core': {
    category: 'C',
    category_of_app_version: 'D',
    title: 'N5 core list',
    sources: ['mlc', 'mochingo'],
    word_list: 'Same words in the same order as the MLC N5 list',
    meaning: 'See meaning_origin on each record',
    example: 'New sentence and translation written for this dataset on ' + DATE + ' with AI help',
    legal_flag:
      "The app's own copy (src/data/vocab.json) still holds the older sentences and meanings, which match MLC's published list. They are not repeated here. The choice and order of words still follow MLC, so legal review is advised.",
  },
  'n5-greetings': {
    category: 'C',
    title: 'N5 greetings and set phrases',
    sources: ['mlc', 'mochingo'],
    word_list: 'Same words as the greetings section of the MLC N5 list',
    meaning: 'As in the app; not separately traced',
    example: 'Written for Mochingo on 2026-12-17, probably with AI help',
    legal_flag: 'The selection of words follows MLC, whose reuse terms could not be established.',
  },
  'n5-added': {
    category: 'D',
    title: 'N5 words added after the core list',
    sources: ['unknown'],
    word_list: 'Origin not recorded',
    meaning: 'Origin not recorded',
    example: 'Origin not recorded; present since the first data commit (2026-12-16)',
    legal_flag: 'The developer should confirm where these rows came from.',
  },
  'n4-list': {
    category: 'C',
    title: 'N4 list',
    sources: ['tanos', 'hanabira', 'mochingo'],
    word_list: "Jonathan Waller's N4 list, as also carried by hanabira.org",
    meaning: 'Mostly the wording of the same list',
    example: 'Written for Mochingo on 2026-12-17, probably with AI help',
  },
  'n4-added': {
    category: 'D',
    title: 'N4 words added after the list',
    sources: ['unknown'],
    word_list: 'Origin not recorded',
    meaning: 'Origin not recorded',
    example: 'Origin not recorded; present since the first data commit (2026-12-16)',
    legal_flag: 'The developer should confirm where these rows came from.',
  },
  'n3-n2-list': {
    category: 'C',
    title: 'N3 and N2 lists',
    sources: ['tanos', 'hanabira', 'mochingo'],
    word_list: "hanabira.org, based on Jonathan Waller's lists",
    meaning: 'From the same lists, partly edited',
    example: "Many were written with AI help, according to the app's credits",
  },
  'n3-n2-added': {
    category: 'D',
    title: 'N3 and N2 words added after the lists',
    sources: ['unknown', 'mochingo'],
    word_list: 'Origin not recorded',
    meaning: 'Origin not recorded',
    example: "Many were written with AI help, according to the app's credits",
    legal_flag: 'The developer should confirm where these words came from.',
  },
};

function vocabProfile(id) {
  const [set, n] = id.split('-').map(Number);
  if (set === 5) return n <= 756 ? 'n5-core' : n <= 802 ? 'n5-greetings' : 'n5-added';
  if (set === 4) return n <= 634 ? 'n4-list' : 'n4-added';
  return n >= (set === 3 ? 1798 : 1832) ? 'n3-n2-added' : 'n3-n2-list';
}

const tidy = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const vocabulary = VOCAB.map(([lvl, id, kana, romaji, en, kanji, tag, exj, exe, hl]) => {
  const profile = vocabProfile(id);
  const p = VOCAB_PROFILES[profile];
  const fresh = profile === 'n5-core' ? newExamples.get(id) : null;
  if (profile === 'n5-core' && !fresh) throw new Error('No new example for ' + id);
  const rewritten = fresh && (fresh.gloss || glossRewrites[id]);
  const meaning = rewritten || en;
  const cls = classes.get(id) || [];
  const found = checks.vocab[id] || '';
  return {
    id,
    jlpt_level: LEVEL(lvl),
    word: kanji || kana,
    kana,
    kanji: kanji || null,
    romaji,
    meaning_en: meaning,
    part_of_speech: cls.length ? cls.map(CLASS_LABEL).filter((x, i, a) => a.indexOf(x) === i) : tag ? [TAGS[tag] || tag] : null,
    conjugation_classes: cls,
    app_tag: tag || null,
    example: fresh
      ? { ja: fresh.ja, en: fresh.en, highlight: fresh.highlight }
      : { ja: exj, en: exe, highlight: hl ?? null },
    provenance: {
      profile,
      category: p.category,
      sources: cls.length ? [...p.sources, 'jmdict'] : p.sources,
      ...(fresh && {
        differs_from_app: rewritten && tidy(rewritten) !== tidy(en) ? ['example', 'meaning_en'] : ['example'],
        meaning_origin: rewritten ? 'rewritten for this dataset' : 'short dictionary meaning, as in the app and in the MLC list',
      }),
      public_list_match: found
        ? { list: 'Tanos/hanabira N' + found[0], same_meaning_text: found.endsWith('g') }
        : null,
    },
  };
});

const vocabById = new Map(vocabulary.map((v) => [v.id, v]));
const countBy = (rows, f) => rows.reduce((o, r) => ((o[f(r)] = (o[f(r)] || 0) + 1), o), {});

write('mochingo-vocabulary-database.json', {
  metadata: {
    dataset: 'Mochingo Vocabulary Database',
    version: VERSION,
    created: DATE,
    updated: DATE,
    description: 'Every vocabulary card in Mochingo up to Update 0.2, JLPT N5 to N2, with one example sentence and translation each.',
    records: vocabulary.length,
    records_by_level: countBy(vocabulary, (v) => v.jlpt_level),
    records_by_category: countBy(vocabulary, (v) => v.provenance.category),
    content_categories: ['word', 'kana', 'kanji', 'romaji', 'English meaning', 'part of speech', 'example sentence', 'translation', 'JLPT level'],
    classification: CATEGORIES,
    sources: pick('mochingo', 'mlc', 'tanos', 'hanabira', 'jmdict', 'unknown'),
    mochingo_contributions: [
      'Example sentences and translations, except in the "n5-added" and "n4-added" groups, whose origin is not recorded',
      '747 new N5 example sentences and translations, written for this dataset',
      'Romaji, level corrections and edits to meanings',
      'Selection and arrangement of the combined collection',
    ],
    modifications: [
      'The example of every "n5-core" record differs from the app, and some meanings do too (see provenance.differs_from_app). All other values are the same as in the app.',
      'Part of speech comes from the JMdict word class used in Bumpo Bash, or from the app tag.',
    ],
    known_limitations: [
      'Part of speech is null for words that have neither a JMdict class nor an app tag.',
      'JLPT levels are unofficial. No official word lists have been published since 2010.',
      'The new sentences were written with AI help and have not been checked by a native speaker.',
      AI_NOTE,
    ],
    field_notes: {
      id: 'Card id used in saved learner progress. The number before the dash is the original list, which can differ from jlpt_level.',
      'example.highlight': '[start, end) character positions of the word in example.ja',
      'provenance.public_list_match': 'Result of the source check: the public list that contains the headword, or null',
    },
    provenance_profiles: VOCAB_PROFILES,
  },
  records: vocabulary,
});

/* ---------- 2. kanji ---------- */
const KANJI_PROFILES = {
  'n5-n4-themed': {
    category: 'D',
    title: 'N5 and N4 kanji in themed lessons',
    sources: ['unknown', 'kanjidic2'],
    selection_and_lessons: 'Origin not recorded. No matching published list was found.',
    meaning_and_readings: 'Origin not recorded; partly the same wording as KANJIDIC2 (see kanjidic_meaning_match)',
    related_words: 'Origin not recorded',
    legal_flag: 'The developer should confirm where the lesson grouping and word lists came from.',
  },
  'n3-n2-frequency': {
    category: 'C',
    title: 'N3 and N2 kanji in frequency order',
    sources: ['hanabira', 'kanjidic2', 'mochingo'],
    selection_and_lessons: 'Same kanji in the same order as hanabira.org',
    meaning_and_readings: 'From hanabira.org, which follows KANJIDIC2 (CC BY-SA 4.0)',
    related_words: 'Added for Mochingo',
  },
};
const toKatakana = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
const seen = new Set();
const sentencePool = vocabulary.filter((v) => !['n5-added', 'n4-added'].includes(v.provenance.profile));
const kanji = KANJI.map(([ch, lvl, lessonNo, lessonName, meaning, on, kun, words]) => {
  const id = (seen.has(ch) ? 'k' + lvl + '-' : (seen.add(ch), 'k-')) + ch;
  const profile = lvl >= 4 ? 'n5-n4-themed' : 'n3-n2-frequency';
  const p = KANJI_PROFILES[profile];
  const used = sentencePool
    .filter((v) => v.word.includes(ch) && v.example.ja.includes(ch))
    .map((v) => [Math.abs(Number(v.jlpt_level[1]) - lvl) + (Number(v.jlpt_level[1]) < lvl ? 0.5 : 0), v])
    .sort((a, b) => a[0] - b[0])
    .slice(0, 3)
    .map(([, v]) => ({ vocabulary_id: v.id, word: v.word, kana: v.kana, ja: v.example.ja, en: v.example.en }));
  const match = checks.kanjidicMeaning[lvl + ch] === 1;
  return {
    id,
    character: ch,
    jlpt_level: LEVEL(lvl),
    lesson: { number: lessonNo, name: lessonName },
    meaning_en: meaning,
    on_yomi: on,
    on_yomi_katakana: on.map(toKatakana),
    kun_yomi: kun,
    stroke_count: checks.strokes[ch],
    related_vocabulary: words.map(([word, reading, en, irregular]) => ({
      word,
      reading,
      meaning_en: en,
      irregular_reading: !!irregular,
    })),
    example_sentences: used,
    provenance: { profile, category: p.category, sources: p.sources, kanjidic_meaning_match: match, stroke_count_source: 'kanjidic2' },
  };
});

write('mochingo-kanji-database.json', {
  metadata: {
    dataset: 'Mochingo Kanji Database',
    version: VERSION,
    created: DATE,
    updated: DATE,
    description: 'Every kanji card in Mochingo up to Update 0.2, JLPT N5 to N2, with readings, related words and example sentences. The hiragana and katakana set is included as a supplement.',
    records: kanji.length,
    distinct_characters: new Set(kanji.map((k) => k.character)).size,
    records_by_level: countBy(kanji, (k) => k.jlpt_level),
    records_by_category: countBy(kanji, (k) => k.provenance.category),
    related_words: kanji.reduce((a, k) => a + k.related_vocabulary.length, 0),
    kana_supplement_records: KANA.characters.length,
    content_categories: ['character', 'on-yomi', 'kun-yomi', 'English meaning', 'stroke count', 'JLPT level', 'lesson', 'related vocabulary', 'example sentences', 'kana'],
    classification: CATEGORIES,
    sources: pick('mochingo', 'hanabira', 'kanjidic2', 'unknown'),
    licence_condition:
      'Meanings, readings and stroke counts that come from KANJIDIC2 stay under CC BY-SA 4.0. Mochingo claims no copyright in them, and adapted versions must be shared under the same licence.',
    mochingo_contributions: ['Related words for N3 and N2 kanji', 'Example sentences', 'Selection and arrangement of the combined collection'],
    modifications: [
      'Stroke counts, katakana on-yomi and example sentences are additions; the app does not hold them. All other values are the same as in the app.',
      'Example sentences are linked from the Vocabulary Database. Words of unrecorded origin were left out of the links.',
    ],
    known_limitations: [
      'Some kanji appear at two levels, as they do in the app, so there are more records than distinct characters.',
      'example_sentences is empty where no vocabulary example shows the kanji.',
      'Stroke counts were read through a third-party JSON copy of KANJIDIC2 (github.com/davidluzgouveia/kanji-data), not the EDRDG file itself.',
      'EDRDG asks projects that use its files to have a procedure for regular updates. Mochingo has none yet.',
      'The kana supplement refers to audio files that are not part of the project.',
      AI_NOTE,
    ],
    provenance_profiles: {
      ...KANJI_PROFILES,
      'kana-supplement': {
        category: 'D',
        title: 'Hiragana and katakana set',
        sources: ['unknown'],
        note: 'Added on 2026-12-17. Kana, sounds and stroke counts are facts; the origin of the wording was not recorded.',
      },
    },
  },
  records: kanji,
  kana_supplement: KANA,
});

/* ---------- 3. grammar ---------- */
const formText = new Map(
  text('scripts/dataset-inputs/grammar-forms.txt')
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split('|'))
    .map(([key, ...rest]) => [key, rest])
);
const KIND = { v: 'verbs', a: 'adjectives', n: 'nouns and na-adjectives', va: 'verbs and adjectives', vaa: 'verbs, adjectives and nouns' };
const forms = BB_FORMS.map(([key, name, lvl, kind, pattern]) => {
  const t = formText.get(key);
  if (!t || t.length !== 6) throw new Error('Grammar text missing or malformed: ' + key);
  const [formation, explanation, usage, ja, en, related] = t;
  return {
    id: 'form-' + key,
    grammar_point: name,
    jlpt_level: LEVEL(lvl),
    applies_to: KIND[kind],
    formation,
    explanation,
    usage_conditions: usage,
    pattern_example: pattern,
    examples: [{ ja, en }],
    related: related.split(',').map((r) => {
      if (!formText.has(r)) throw new Error('Unknown related form ' + r);
      return 'form-' + r;
    }),
    provenance: { profile: 'conjugation-forms', category: 'A', sources: ['mochingo'] },
  };
});

const plain = (s) => (s || '').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const BLANK = /（[\s　]*）/g;
/* Fills every blank. An answer such as "A／B" fills two blanks in turn. */
const fill = (sentence, answer) => {
  const blanks = (sentence.match(BLANK) || []).length;
  const parts = answer.split(/\s*[／/・]\s*/);
  let i = 0;
  return sentence.replace(BLANK, () => (parts.length === blanks ? parts[i++] : answer));
};
const quizNotes = QUIZ.quizzes.flatMap((z) =>
  z.questions
    .filter((q) => q.type === 'grammar')
    .map((q) => ({
      id: 'note-' + q.id,
      jlpt_level: z.level,
      key_expression: q.options[q.answerIndex],
      explanation: q.explanation,
      example: { ja: fill(q.question, q.options[q.answerIndex]), en: null },
      practice_type: 'fill in the blank',
      contrasted_with: q.options.filter((_, i) => i !== q.answerIndex),
      reference: { dataset: 'mock-tests-quizzes', question_id: q.id },
      provenance: { profile: 'practice-notes', category: 'A', sources: ['mochingo'] },
    }))
);
const gapAnswer = (section, n) => {
  const q = section.questions.find((x) => x.number === Number(n));
  return q && plain(q.options[q.answer - 1]);
};
const applyRewrite = (q) => (mockRewrites[q.id] ? { ...q, ...mockRewrites[q.id] } : q);
const mockNotes = MOCKS.flatMap((t) =>
  t.sections
    .filter((s) => s.part === 'grammar')
    .flatMap((s) =>
      s.questions.map(applyRewrite).map((q) => {
        const answer = plain(q.options[q.answer - 1]);
        const cloze = s.type === 'passage_cloze';
        const passage = cloze && t.passages.find((p) => p.id === q.passage_id);
        const mark = cloze && `[${q.number}]`;
        const sentence =
          passage &&
          plain(passage.text)
            .split(/(?<=[。？！])|\n/).find((x) => x.includes(mark));
        return {
          id: 'note-' + q.id,
          jlpt_level: LEVEL(t.level),
          key_expression: answer,
          explanation: q.explanation,
          example: {
            ja: cloze
              ? sentence
                ? sentence.replace(/\[(\d+)\]/g, (m, n) => gapAnswer(s, n) ?? m).trim()
                : null
              : plain(q.correct_sentence) || fill(plain(q.stem), answer),
            en: null,
          },
          practice_type: { grammar_fill: 'fill in the blank', sentence_order: 'sentence order', passage_cloze: 'gap in a text' }[s.type],
          contrasted_with: s.type === 'sentence_order' ? [] : q.options.filter((_, i) => i !== q.answer - 1).map(plain),
          reference: { dataset: 'mock-tests-quizzes', question_id: q.id },
          provenance: { profile: 'practice-notes', category: 'A', sources: ['mochingo'] },
        };
      })
    )
);
const notes = [...quizNotes, ...mockNotes];

const lexicon = [...PRAW, ...NRAW].map(([lvl, id, kana, kj, cls, meaning, note]) => {
  const v = vocabById.get(id);
  const changed = v?.provenance.differs_from_app?.includes('meaning_en');
  return {
    vocabulary_id: id,
    jlpt_level: LEVEL(lvl),
    dictionary_form: kj || kana,
    kana,
    kanji: kj || null,
    word_class: cls,
    word_class_label: CLASS_LABEL(cls),
    meaning_en: changed ? v.meaning_en : meaning,
    ...(note && { note }),
    forms: bbForms(kana, cls, note),
    provenance: {
      profile: 'conjugation-lexicon',
      category: 'C',
      sources: [...new Set(['jmdict', ...(v ? v.provenance.sources : ['unknown'])])],
      ...(changed && { differs_from_app: ['meaning_en'] }),
    },
  };
});

write('mochingo-grammar-database.json', {
  metadata: {
    dataset: 'Mochingo Grammar Database',
    version: VERSION,
    created: DATE,
    updated: DATE,
    description: 'All grammar content in Mochingo up to Update 0.2: conjugation forms with full explanations, a note for every grammar question in the quizzes and mock tests, and the conjugated word list behind Bumpo Bash.',
    records: { grammar_forms: forms.length, practice_notes: notes.length, conjugation_lexicon: lexicon.length },
    records_by_level: {
      grammar_forms: countBy(forms, (f) => f.jlpt_level),
      practice_notes: countBy(notes, (f) => f.jlpt_level),
      conjugation_lexicon: countBy(lexicon, (f) => f.jlpt_level),
    },
    content_categories: ['grammar point', 'formation', 'explanation', 'usage conditions', 'examples', 'translations', 'related forms', 'conjugation tables', 'JLPT level'],
    classification: CATEGORIES,
    sources: pick('mochingo', 'jmdict', 'mlc', 'tanos', 'hanabira', 'unknown'),
    licence_condition:
      'Word classes in conjugation_lexicon come from JMdict and stay under CC BY-SA 4.0. Mochingo claims no copyright in them, and adapted versions must be shared under the same licence.',
    mochingo_contributions: [
      'Conjugation rules and the generated forms',
      'Formation, explanation, usage, example and translation of all 47 forms, written for this dataset on ' + DATE + ' with AI help',
      'Explanations and sentences in practice_notes',
    ],
    modifications: ['Some lexicon meanings differ from the app, for the same reason as in the Vocabulary Database (see provenance.differs_from_app).'],
    known_limitations: [
      'practice_notes keep the short explanations used in the app and have no English translation of the sentence (example.en is null).',
      'practice_notes are listed per question, so one grammar point can appear more than once.',
      'Conjugated forms are generated by rule and may contain unnatural forms for some words.',
      'JLPT levels are unofficial.',
      'The texts have not been checked by a native speaker.',
      AI_NOTE,
    ],
    provenance_profiles: {
      'conjugation-forms': { category: 'A', sources: ['mochingo'], note: 'Form names and pattern examples are from the app; the other texts are new.' },
      'practice-notes': {
        category: 'A',
        sources: ['mochingo'],
        note: "Taken from Mochingo's own quizzes and mock tests. No copied question was found, but no comparison with official past papers was made.",
      },
      'conjugation-lexicon': { category: 'C', sources: ['jmdict', 'mochingo'], note: 'Words and meanings come from the vocabulary cards; word classes from JMdict.' },
    },
  },
  grammar_forms: forms,
  practice_notes: notes,
  conjugation_lexicon: lexicon,
});

/* ---------- 4. mock tests and quizzes ---------- */
const FIRST = {
  n5_mock_01: 'earlier', n5_mock_02: 'earlier', n5_mock_03: 'earlier', n5_mock_04: 'earlier', n5_mock_05: 'earlier',
  n4_mock_01: 'earlier', n4_mock_02: 'earlier', n4_mock_03: 'earlier', n3_mock_01: 'earlier', n2_mock_01: 'earlier',
};
const SECTION_NAME = {
  kanji_reading: 'Kanji reading',
  orthography: 'Writing in kanji',
  word_formation: 'Word formation',
  vocab_in_context: 'Vocabulary in context',
  paraphrase: 'Similar meaning',
  usage: 'Word usage',
  grammar_fill: 'Grammar: fill in the blank',
  sentence_order: 'Grammar: sentence order',
  passage_cloze: 'Grammar: gaps in a text',
  reading_short: 'Reading: short texts',
  reading_medium: 'Reading: medium texts',
  reading_long: 'Reading: long texts',
  reading_comparison: 'Reading: comparing texts',
  info_retrieval: 'Reading: finding information',
};
const mockTests = MOCKS.map((t) => ({
  ...t,
  jlpt_level: LEVEL(t.level),
  difficulty: LEVEL(t.level),
  question_count: t.sections.reduce((a, s) => a + s.questions.length, 0),
  sections: t.sections.map((s) => ({
    ...s,
    category: SECTION_NAME[s.type],
    questions: s.questions.map(applyRewrite).map((q) => ({
      ...q,
      answer_text: q.options[q.answer - 1],
      ...(mockRewrites[q.id] && { differs_from_app: Object.keys(mockRewrites[q.id]) }),
    })),
  })),
  provenance: { profile: FIRST[t.id] ? 'mock-tests-earlier' : 'mock-tests-2026-12-23', category: 'A', sources: ['mochingo'] },
}));
const quizzes = QUIZ.quizzes.map((z) => ({
  ...z,
  jlpt_level: z.level,
  difficulty: z.level,
  question_count: z.questions.length,
  questions: z.questions.map((q) => ({
    ...q,
    category: q.type === 'grammar' ? 'Grammar' : 'Vocabulary',
    answer_text: q.options[q.answerIndex],
  })),
  provenance: { profile: 'mochi-quizzes', category: 'A', sources: ['mochingo'] },
}));

write('mochingo-mock-tests-quizzes-database.json', {
  metadata: {
    dataset: 'Mochingo Mock Test and Quiz Database',
    version: VERSION,
    created: DATE,
    updated: DATE,
    description: 'Every mock test and Mochi Quiz in Mochingo up to Update 0.2, with questions, options, answers, explanations and reading texts.',
    records: {
      mock_tests: mockTests.length,
      mock_questions: mockTests.reduce((a, t) => a + t.question_count, 0),
      passages: mockTests.reduce((a, t) => a + t.passages.length, 0),
      quizzes: quizzes.length,
      quiz_questions: quizzes.reduce((a, z) => a + z.question_count, 0),
      reserve_items: RESERVE.length,
    },
    records_by_level: { mock_tests: countBy(mockTests, (t) => t.jlpt_level), quizzes: countBy(quizzes, (z) => z.jlpt_level) },
    content_categories: Object.values(SECTION_NAME),
    classification: CATEGORIES,
    sources: pick('mochingo'),
    mochingo_contributions: ['Questions, options, explanations, reading texts and notices'],
    modifications: [
      Object.keys(mockRewrites).length +
        ' N5 mock questions were reworded here because they repeated, or nearly repeated, a sentence from the older N5 word list (see differs_from_app). The answers are unchanged. The app still has the earlier wording.',
      'answer_text, category, difficulty and question_count are additions. All other values are the same as in the app.',
    ],
    known_limitations: [
      'Difficulty is the JLPT level of the test. Single questions are not rated.',
      'No question was compared with official past papers, so originality rests on how the questions were made and on web and dataset checks.',
      'Some very short N5 sentences are stock phrases that also appear in many textbooks.',
      'Scores are estimates, not official JLPT results. Listening is not included.',
      AI_NOTE,
    ],
    field_notes: {
      'mock_tests answer': 'Counted from 1',
      'quizzes answerIndex': 'Counted from 0',
      furigana: '{kanji|reading} marks furigana',
      reserve: 'Reading items kept in the project but not shown in the app',
    },
    provenance_profiles: {
      'mock-tests-earlier': {
        category: 'A',
        note: 'Added 2026-12-19 to 2026-12-21, written for Mochingo with AI help. The files describe the content as original and not copied from any official exam; this was not independently proven.',
      },
      'mock-tests-2026-12-23': { category: 'A', note: 'Written for Mochingo with AI help on 2026-12-23, without opening any past paper.' },
      'mochi-quizzes': { category: 'A', note: 'Added 2026-12-22, written for Mochingo with AI help. None of the questions was found in the hanabira.org grammar data.' },
      'n4-reading-reserve': { category: 'A', note: 'Unused N4 reading items added on 2026-12-21.' },
    },
  },
  mock_tests: mockTests,
  quizzes,
  reserve: RESERVE,
});

console.log(
  `vocabulary ${vocabulary.length}, kanji ${kanji.length}, kana ${KANA.characters.length}, forms ${forms.length}, notes ${notes.length}, lexicon ${lexicon.length}, mock tests ${mockTests.length}, quizzes ${quizzes.length}, reserve ${RESERVE.length}, home quotes left out ${QUOTES.length}`
);
