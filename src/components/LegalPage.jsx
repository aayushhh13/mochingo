import React, { useRef } from 'react';
import { useInert } from '../hooks/useInert.js';
import { AppHeader } from './SharedControls.jsx';
import { DECK_STATS } from '../data/deckStats.js';

const LINKS = {
  by: 'https://creativecommons.org/licenses/by/4.0/',
  bySa: 'https://creativecommons.org/licenses/by-sa/4.0/',
  edrdg: 'https://www.edrdg.org/edrdg/licence.html',
  tanos: 'https://www.tanos.co.uk/jlpt/',
  hanabira: 'https://hanabira.org',
  kanjidic: 'https://www.edrdg.org/wiki/index.php/KANJIDIC_Project',
  jmdict: 'https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project',
  voicevox: 'https://voicevox.hiroshiba.jp/',
  notices: `${import.meta.env.BASE_URL}third-party-licences.txt`,
};
const CONTACT = 'aayushhsharma13@gmail.com';
const fmt = (n) => n.toLocaleString('en-US');

function Ext({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export function LegalPage({ active, onBack, backLabel = 'Back to Profile' }) {
  const ref = useRef(null);
  useInert(ref, !active);

  return (
    <main className="app legal" id="lgapp" ref={ref} hidden={!active}>
      <AppHeader logo="©" sub="Copyright and data sources" />
      <div>
        <button className="b-btn" id="legalBack" onClick={onBack}>
          {backLabel}
        </button>
      </div>

      <section className="panel ab-card">
        <h1>Copyright and data sources</h1>
        <p>
          This page explains where Mochingo’s content comes from, what we changed, and who may use
          what. It covers all content up to Update 0.22. Last updated 23 December 2026.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="lgOwn">
        <h2 id="lgOwn">What belongs to Mochingo</h2>
        <p>
          <b>© 2026 Aayush Sharma. All rights reserved</b> in the original parts of Mochingo, as far
          as the law allows:
        </p>
        <ul>
          <li>the app’s code, design, mascot and artwork</li>
          <li>the example sentences and translations written for Mochingo</li>
          <li>the meanings, notes and grammar explanations we wrote ourselves</li>
          <li>the mock tests and Mochi Quizzes</li>
          <li>our own choice and arrangement of words, kanji and lessons</li>
        </ul>
        <p>
          We made this content by hand and with the help of AI tools, including language models. Some countries give
          AI-assisted text limited protection.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="lgBase">
        <h2 id="lgBase">Sources we built on</h2>
        <p>
          These projects gave us a starting point. Their work still belongs to them, and we claim no
          copyright in it.
        </p>
        <ul className="lg-src">
          <li>
            <h3>JLPT vocabulary lists by Jonathan Waller</h3>
            <p>
              <b>Used for:</b> choosing N5 to N2 words and levels, and many short meanings.
            </p>
            <p>
              <Ext href={LINKS.tanos}>JLPT Resources</Ext>, <Ext href={LINKS.by}>CC BY</Ext>
            </p>
          </li>
          <li>
            <h3>hanabira.org</h3>
            <p>
              <b>Used for:</b> N4 to N2 vocabulary, and N3 and N2 kanji.
            </p>
            <p>
              © <Ext href={LINKS.hanabira}>hanabira.org</Ext>, <Ext href={LINKS.by}>CC BY 4.0</Ext>.
              We treat its kanji data as <Ext href={LINKS.bySa}>CC BY-SA 4.0</Ext>.
            </p>
          </li>
          <li>
            <h3>KANJIDIC2 and JMdict</h3>
            <p>
              <b>Used for:</b> kanji meanings and readings (<Ext href={LINKS.kanjidic}>KANJIDIC2</Ext>
              ), and verb and adjective groups (<Ext href={LINKS.jmdict}>JMdict</Ext>).
            </p>
            <p>
              These files are the property of the Electronic Dictionary Research and Development
              Group, and are used in line with the Group’s <Ext href={LINKS.edrdg}>licence</Ext>,{' '}
              <Ext href={LINKS.bySa}>CC BY-SA 4.0</Ext>. We last compared our data with their files
              on 23 December 2026.
            </p>
          </li>
          <li>
            <h3>Japanese voice</h3>
            <p>
              <b>Used for:</b> the sound of words and kana. It is a computer-made voice, so the pitch
              may be wrong now and then.
            </p>
            <p>
              Made with <Ext href={LINKS.voicevox}>VOICEVOX</Ext>, credit{' '}
              <b lang="ja">VOICEVOX:四国めたん</b>. The sound files may only be used under the VOICEVOX
              and voice character terms. Bumpo Bash, and any word without a sound file, uses your
              device’s own voice.
            </p>
          </li>
          <li>
            <h3>Fonts and code libraries</h3>
            <p>
              Nunito and Zen Maru Gothic (SIL Open Font License 1.1), React, three.js and other
              open-source code.
            </p>
            <p>
              <Ext href={LINKS.notices}>Read the full licence texts</Ext>
            </p>
          </li>
        </ul>
      </section>

      <section className="panel ab-card" aria-labelledby="lgChange">
        <h2 id="lgChange">What we changed</h2>
        <p>
          Mochingo does not offer any of these sources as a ready-made copy. We edited, combined and
          extended them, by hand and with AI language models:
        </p>
        <ul>
          <li>
            <b>Vocabulary ({fmt(DECK_STATS.vocab)} cards):</b> we wrote example sentences and
            translations, rewrote many meanings, corrected levels and added words.
          </li>
          <li>
            <b>Kanji ({fmt(DECK_STATS.kanji)} cards):</b> we added example words, and made new
            lessons for N5 and N4.
          </li>
          <li>
            <b>Bash games:</b> we wrote the rules that build the answers and the practice notes.
          </li>
          <li>
            <b>Mock tests and quizzes:</b> we wrote the questions, answers and explanations. They are
            not official JLPT questions.
          </li>
        </ul>
        <p>
          Some short meanings and readings are still the same as in the sources. They are plain
          dictionary facts, or their licence lets us use them with credit.
        </p>
        <p>
          <b>Early versions:</b> some N5 words were first chosen from a published study list, and we
          did not record who first chose some other words and kanji. We have since written new
          sentences for the affected N5 and N4 cards. We claim no ownership of those choices.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="lgUse">
        <h2 id="lgUse">Who can use what</h2>
        <ul>
          <li>
            <b>Studying in the app:</b> always allowed.
          </li>
          <li>
            <b>Mochingo’s original content:</b> please ask us in writing before you copy, publish,
            sell or reuse it, or add it to another app or dataset.
          </li>
          <li>
            <b>Kanji meanings and readings, and word groups:</b> anyone may share and change these
            under <Ext href={LINKS.bySa}>CC BY-SA 4.0</Ext>. Credit the sources above, say what you
            changed, and keep the same licence. Our versions of this data are under that licence too.
          </li>
          <li>
            <b>Material from the CC BY sources:</b> anyone may reuse it with credit, under{' '}
            <Ext href={LINKS.by}>the licence</Ext>.
          </li>
          <li>
            <b>Facts,</b> such as how a word is read, belong to nobody.
          </li>
        </ul>
        <p>
          Nothing here limits rights the law gives you, such as quotation or fair use. If this page
          and a source’s licence disagree, that licence applies to the source’s material.
        </p>
      </section>

      <section className="panel ab-card" aria-labelledby="lgNote">
        <h2 id="lgNote">Please note</h2>
        <ul>
          <li>
            Mochingo is independent. The Japan Foundation, JEES and the sources named here do not
            endorse it. “JLPT” only describes the exam you are preparing for. All names and trademarks
            belong to their owners.
          </li>
          <li>
            Content may contain mistakes. Mochingo and its sources give no warranty that it is
            correct or complete.
          </li>
          <li>JLPT levels are unofficial, because no official word lists are published.</li>
        </ul>
      </section>

      <section className="panel ab-card" aria-labelledby="lgContact">
        <h2 id="lgContact">Permission and corrections</h2>
        <p>
          Do you want to use our content, or think we used yours without proper credit? Write to us
          with the material and its source, and we will look into it.
        </p>
        <p className="ab-links">
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </p>
      </section>
    </main>
  );
}
