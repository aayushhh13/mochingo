# Mochingo Dataset Audit Report

**Covers:** all learning content in Mochingo up to Update 0.2
**Date:** 23 December 2026
**Status:** carried out with AI help. This is not legal advice, and the points in section 6 need a decision or a professional review.

## 1. Main findings

1. **The N5 vocabulary is the serious problem.** 747 N5 cards follow a word list published by the MLC Meguro Language Center: the same words in the same order, with matching meanings, example sentences and translations. The app does not credit MLC, and no licence was found. The live app and the public Git history still contain this text.
2. **The new vocabulary dataset does not repeat those sentences.** All 747 have a new sentence and translation. The word selection still follows MLC.
3. **Two credits were missing in the app.** N4 vocabulary matches Jonathan Waller's list, and kanji meanings follow KANJIDIC2. Both are now credited on the Profile page.
4. **471 vocabulary cards and all 282 N5/N4 kanji cards have no recorded origin.** They were kept and are marked as uncertain.
5. **No copied question was found in the mock tests and quizzes.** They were not compared with official past papers.
6. **Nothing was lost.** Every record in the app is in the four datasets. The app's own data files were not changed.

## 2. What was reviewed

| Content | Records | File in the app |
| --- | ---: | --- |
| Vocabulary | 5,520 | `src/data/vocab.json` |
| Kanji | 1,016 (977 distinct), 5,270 related words | `src/data/kanji.json` |
| Kana | 128 | `src/data/kanaDataset.json` |
| Conjugation forms | 47 | `src/data/bumpoData.js` |
| Conjugated words | 4,746 | `src/data/prawRaw.js`, `src/data/nounRaw.js` |
| Mock tests | 22 tests, 1,494 questions, 184 texts | `src/data/mockN5.json` to `mockN2.json` |
| Mochi Quizzes | 60 quizzes, 600 questions | `src/features/mochi-quiz/quizData.json` |
| Unused N4 reading items | 2 | `src/data/n4ReadingReserve.json` |
| Home page quote | 1 | `src/data/quotes.js` |

**How it was checked**

- The Git history was used to see when content first appeared and what was added later.
- Vocabulary was compared with the public Tanos and hanabira.org lists, and with a public preview of the MLC list.
- Kanji were compared with the hanabira.org order and with KANJIDIC2.
- 8,815 Mochingo sentences were compared with 7,390 hanabira.org sentences.
- 40 random N4 to N2 example sentences were searched on Tatoeba. None was found.
- Two mock test passages were searched on the web. No match was found.

## 3. Findings by dataset

Categories: **A** independently created, **B** third-party baseline, **C** third-party baseline that was modified, **D** legally uncertain. Nothing was placed in B, because every third-party set had been edited or extended.

### Vocabulary

| Group | Cards | Category | Origin |
| --- | ---: | :---: | --- |
| N5 core (`5-1` to `5-756`) | 747 | D in the app, C in the dataset | MLC list |
| N5 greetings (`5-757` to `5-802`) | 46 | C, flagged | Words follow the MLC list. The examples were added for Mochingo. |
| N5 additions (`5-803` onwards) | 72 | D | Not recorded, including the examples |
| N4 list (`4-1` to `4-634`) | 628 | C | Tanos list. The examples were added for Mochingo. |
| N4 additions (`4-635` onwards) | 30 | D | Not recorded, including the examples |
| N3 and N2 lists | 3,628 | C | hanabira.org and Tanos. Many examples were written with AI help. |
| N3 and N2 additions (`3-1798` and `2-1832` onwards) | 369 | D | Word origin not recorded |

**Evidence for the MLC match.** Of 16 entries that could be compared in the public preview, 15 had the same meaning and English sentence, and the other differed only in the translation. The words run in the same order, the numbering fits the 756 core words MLC describes, and one sentence in the app names MLC itself.

**Source check.** The Tanos/hanabira lists contain 621 of the 628 N4-list words and 3,626 of the 3,628 N3/N2-list words.

**Shared short sentences.** A few generic sentences also appear in the hanabira.org data, such as the examples of `5-833` and `2-1597`. They are too short and ordinary to show copying, but `5-833` is also among the cards of unrecorded origin.

### Kanji

| Group | Cards | Category | Origin |
| --- | ---: | :---: | --- |
| N3 and N2 | 734 | C | Same kanji in the same order as hanabira.org. On 724 cards every meaning is also a KANJIDIC2 meaning. The related words were added for Mochingo. |
| N5 and N4 | 282 | D | Themed lessons with no recorded origin. No matching published list was found. On 220 cards every meaning is also in KANJIDIC2. |
| Kana | 128 | D | Origin not recorded. The kana, sounds and stroke counts are facts. |

### Grammar

| Group | Records | Category | Origin |
| --- | ---: | :---: | --- |
| Conjugation forms | 47 | A | Rules written for Mochingo. The explanations are new in this update. |
| Practice notes | 872 | A | From Mochingo's own quizzes and mock tests |
| Conjugated words | 4,746 | C | Word classes from JMdict, meanings from the vocabulary cards |

### Mock tests and quizzes (category A)

- 12 tests were written on 23 December 2026 without opening any past paper. The other 10 tests and the 60 quizzes were added between 19 and 22 December 2026.
- The test files say the content is original and not copied from any official exam. That could not be proven independently.
- No quiz question was found in the hanabira.org grammar data.
- 11 short N5 questions repeated, or nearly repeated, a sentence from the older N5 word list.

## 4. Licence findings

| Source | What was verified | Open point |
| --- | --- | --- |
| [EDRDG licence](https://www.edrdg.org/edrdg/license.html) (JMdict, KANJIDIC2) | CC BY-SA 4.0. Credit is required, adaptations stay under the same licence, and users must not claim copyright over the material. Commercial use is allowed. | EDRDG asks for a procedure to update the data regularly. Mochingo has none. |
| [hanabira.org](https://hanabira.org) | Its content repository has a CC BY 4.0 licence file and asks for credit and a link. | Its website mentions ShareAlike instead. Its README also names commercial textbooks among its sources, so some risk may be passed on. |
| Tanos (Jonathan Waller) | CC BY, as stated by projects that reuse the lists | The website was offline. The "4.0" shown in the app is unverified. |
| [MLC](https://www.mlcjapanese.co.jp/n5_04_01.html) | The list is offered as a free download, according to search results. | The website could not be opened, so its terms were not read. A free download is not permission to republish. |
| Official JLPT material | Search results quoting jlpt.jp say that the Japan Foundation and JEES own the test questions and prohibit unauthorised copying. | The policy page itself could not be opened. |
| App fonts | SIL Open Font License 1.1, from the bundled licence files | None |

**Licence compatibility.** CC BY data can be combined with CC BY-SA data if both are credited. The CC BY-SA parts cannot be placed under "all rights reserved". Mochingo's own sentences and tests can be reserved separately. For that reason the datasets record the source of every entry.

## 5. What was changed

**In the new datasets only**

- 747 N5 example sentences and translations were written from scratch. None matches an MLC-based sentence, and the closest pair shares less than half of its character pairs.
- 76 N5 meanings were changed where the older wording was distinctive or did not fit the new sentence. Short dictionary meanings such as "station" were kept.
- 11 N5 mock questions were reworded. The answers are the same.
- Explanations, usage notes, examples and translations were written for all 47 conjugation forms.
- Stroke counts from KANJIDIC2 and linked example sentences were added to the kanji.

Records that differ from the app list the changed fields under `differs_from_app`.

**In the app**

- The Update 0.2 statement was added at the bottom of the Profile page.
- Two existing credits on that page were completed: Jonathan Waller's list for N4, and KANJIDIC2 for kanji.

**Verification.** `node scripts/verify-datasets.mjs` compares the datasets with the app's data: record counts, IDs, field values, marked differences, provenance and the absence of the older N5 sentences. All checks passed.

## 6. Unresolved points and recommendations

| # | Point | Recommendation | Who |
| :---: | --- | --- | --- |
| 1 | MLC-based sentences and meanings are still in the live app. | Switch the app to the replacement sentences and meanings. Card IDs, and so learners' progress, stay the same. | Developer |
| 2 | They are also in the public Git history. | Decide with a lawyer whether to rewrite the history. Changing the files alone does not remove old versions. | Developer, lawyer |
| 3 | The N5 word selection and greetings follow MLC. | Ask MLC for written permission, or rebuild the N5 selection from an openly licensed list. | Developer, lawyer |
| 4 | 471 vocabulary cards and 282 kanji cards have no recorded origin. | Check old notes and files. Replace whatever cannot be explained. | Developer |
| 5 | The Tanos licence version is unknown. | Check it when the site is back, and correct the "4.0" if needed. | Developer |
| 6 | hanabira.org gives two different licences. | Ask the project which one applies. Keep treating the kanji as CC BY-SA 4.0 until then. | Developer |
| 7 | EDRDG expects regular data updates. | Set a schedule, for example a refresh with every content update. | Developer |
| 8 | Protection of AI-assisted text is uncertain. | Get advice before relying on exclusive rights. | Lawyer |
| 9 | Mock tests were not compared with past papers. | Have someone with lawful access compare a sample. | Developer |
| 10 | The home page quote has no recorded author. | Confirm its source or replace it. It is not in the datasets. | Developer |
| 11 | The new sentences and explanations have not been checked by a native speaker. | Have a sample proofread. | Developer |

**Smaller data notes**

- Three pairs of N3/N2 cards share an example sentence: `2-7` and `2-1981`, `2-74` and `3-1901`, `2-675` and `2-778`.
- The kana data refers to audio files that are not in the project.
- 662 vocabulary records have no part of speech, because neither JMdict classes nor app tags cover them.

## 7. Files

| File | Content |
| --- | --- |
| `COPYRIGHT-AND-IP-NOTICE.md` | Copyright and intellectual property notice |
| `datasets/mochingo-vocabulary-database.json` | Vocabulary |
| `datasets/mochingo-kanji-database.json` | Kanji, with the kana set as a supplement |
| `datasets/mochingo-grammar-database.json` | Grammar forms, practice notes and conjugated words |
| `datasets/mochingo-mock-tests-quizzes-database.json` | Mock tests, quizzes and unused reading items |
| `datasets/DATASET-AUDIT-REPORT.md` | This report |

`scripts/build-datasets.mjs` rebuilds the datasets from the app's data and the texts in `scripts/dataset-inputs/`.
