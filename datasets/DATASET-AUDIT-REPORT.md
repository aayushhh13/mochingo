# Mochingo Dataset Audit Report

**Covers:** all learning content in Mochingo up to Update 0.2
**Date:** 23 December 2026 (third review)
**Status:** carried out with AI help. This is not legal advice. Section 5 lists what is still open.

## 1. Result

- No text known to be copied from an unlicensed source is left in the current data.
- Every vocabulary, kanji and conjugation record, mock test and quiz lists its source and category in the four datasets.
- No record is in category D (legally uncertain). Some entries still have an earlier origin that was not recorded. They were reworked and are marked.
- No word, kanji, test or quiz was removed. Card IDs are unchanged, so learners keep their progress.
- The older texts remain in the public Git history.

## 2. What was found and corrected

| Finding | Correction |
| --- | --- |
| 747 N5 cards matched a word list published by the MLC Meguro Language Center, including its sentences and translations. No licence was found. | New sentences and translations, rewritten longer meanings and a new card order. The N5 deck was checked against the openly licensed Tanos list, which it covers, and 40 new words were added. |
| 102 added N5 and N4 cards had sentences of unrecorded origin. | New sentences, translations and meanings. |
| 369 added N3 and N2 cards had words and meanings of unrecorded origin. | 271 of the words are also in the Tanos lists. 224 meanings were rewritten, and the other 145 match the wording of those lists, which are credited. |
| 282 N5 and N4 kanji cards had lessons and words of unrecorded origin. | The set was matched to the public lists based on Jonathan Waller, and the four missing kanji (公 牛 魚 青) were added. New lesson arrangement, 277 new words, new word order and rewritten meanings. |
| 11 N5 mock questions were close to the older N5 sentences. | Reworded. The answers are the same. |
| A few sentences and quiz questions matched common sentences in the hanabira.org data. | 6 quiz questions and the closest examples were rewritten. |
| The origin of the kana rule texts and the home page quote was not recorded. | The rule texts and the quote were rewritten. |
| Credits were missing for Jonathan Waller's list and for KANJIDIC2. | Added in the app, on the page Copyright and data sources. |
| The licence texts of the fonts and code libraries were not shipped with the app. | Added as `public/third-party-licences.txt`, linked from the same page. |

In total, about 860 example sentences and 593 word meanings on existing vocabulary cards were rewritten.

## 3. Current data

| Content | Records | Category | Sources |
| --- | ---: | :---: | --- |
| Vocabulary, existing cards | 5,520 | C | Tanos, hanabira.org, JMdict, earlier versions, Mochingo |
| Vocabulary, new N5 cards | 40 | A | Mochingo |
| Kanji | 1,020 | C | Tanos, hanabira.org, KANJIDIC2, earlier versions, Mochingo |
| Kana | 128 | C | Facts, with texts by Mochingo |
| Grammar forms | 47 | A | Mochingo |
| Grammar practice notes | 872 | A | Mochingo |
| Conjugated words | 4,784 | C | JMdict and the vocabulary cards |
| Mock tests | 22 (1,494 questions) | A | Mochingo |
| Mochi Quizzes | 60 (600 questions) | A | Mochingo |
| Unused N4 reading items | 2 | A | Mochingo |

Categories: **A** independently created (partly with AI help), **B** third-party baseline used largely as supplied, **C** third-party or earlier baseline that was modified or extended, **D** legally uncertain.

**Checks**

- `node scripts/verify-datasets.mjs` compares the datasets with the app: counts, IDs, values and provenance. All checks passed.
- None of the older sentences is left on the 747 cards.
- 6,160 vocabulary examples and quiz questions were compared with the Japanese sentences in the hanabira.org data. None is identical or close (70% or more shared text).
- All 1,020 kanji and the word classes were compared with the EDRDG files of 23 December 2026. Every stroke count matched. Five word classes and one kanji word reading were corrected, and two words that do not conjugate were taken out of Bumpo Bash (their vocabulary cards stay).
- The mock tests were written for Mochingo. They were not compared with official past papers.

## 4. Licences

| Source | Terms | How Mochingo follows them |
| --- | --- | --- |
| Tanos (Jonathan Waller) | CC BY, as stated by projects that reuse the lists. The site was offline, so the version is unverified. | Credited in the app, the notice and the datasets |
| [hanabira.org](https://hanabira.org) | CC BY 4.0 in its repository; its website mentions ShareAlike | Credited. Its kanji data is treated as CC BY-SA 4.0. |
| [EDRDG](https://www.edrdg.org/edrdg/licence.html) (JMdict, KANJIDIC2) | CC BY-SA 4.0 | Credited, no ownership claimed, and marked as ShareAlike. The credit is on its own page reached from Profile, as the licence asks for apps. The README describes regular updates. |
| Fonts | SIL Open Font License 1.1 | Bundled unchanged |

Data under CC BY-SA cannot be placed under "all rights reserved". Mochingo's own sentences, explanations and tests can be reserved separately, as far as the law allows.

## 5. Still open

| # | Point | Next step |
| :---: | --- | --- |
| 1 | The older N5 texts are in the public Git history. | Decide with a lawyer whether to rewrite the history. |
| 2 | Part of the N5 word choice comes from an earlier version that followed the MLC list. | The risk is low now, but only MLC's permission or a lawyer can settle it. Do not claim the choice of words as Mochingo's own. |
| 3 | Who first chose some added words and the N5 and N4 kanji set was not recorded. | Note the source if it is remembered. |
| 4 | Protection of AI-assisted text differs by country. | Ask a lawyer before relying on exclusive rights. |
| 5 | The new Japanese sentences were not checked by a native speaker. | Have a sample proofread. |
| 6 | The Tanos licence version and the hanabira.org licence are not fully clear. | Check the Tanos site when it is back, and ask hanabira.org. |
| 7 | EDRDG treats outdated data as a licence violation. | The data is current as of 23 December 2026. Run `scripts/check-edrdg.mjs` at every content update and at least once a month. |
| 8 | 558 vocabulary records have no part of speech. | Fill in later. This is a quality point, not a legal one. |
