import React, { useId } from 'react';
import { deckTotals, levelsIn } from '../utils/level.js';
import { progressTracker } from '../utils/storage.js';
import { BackButton } from './Buttons.jsx';
import { MochiUse } from './Icons.jsx';
import { LevelMenu } from './LevelMenu.jsx';
import iconVocab from '../assets/icons/mochi-vocab.webp';
import iconKanji from '../assets/icons/mochi-kanji.webp';
import iconVocabBash from '../assets/icons/mochi-vocab-bash.webp';
import iconKanjiBash from '../assets/icons/mochi-kanji-bash.webp';
import iconBumpoBash from '../assets/icons/mochi-bumpo-bash.webp';

const fmt = (n) => n.toLocaleString('en-US');

const NAV_PATHS = {
  home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5',
  roadmap: 'M9 4L3 6.500v13L9 17l6 2.500 6-2.500v-13L15 6.500 9 4zM9 4v13M15 6.500v13',
  jlpt: 'M3 5c6 2 12 2 18 0M5 10h14M7 6v14M17 6v14M12 6v4',
  progress: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v3M8 20h8M10 17h4',
  profile: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM5 20c1-4 4-5 7-5s6 1 7 5',
};

export function DeskNavIcon({ name }) {
  if (name === 'kana') {
    return (
      <b className="dn-ico jp" aria-hidden="true">
        あ
      </b>
    );
  }
  return (
    <svg
      className="dn-ico"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={NAV_PATHS[name]} />
    </svg>
  );
}

/* One large tile: art, title, short text and a single button. */
function Tile({ art, title, badge, meta, desc, label, tone = '', kbd, ...button }) {
  return (
    <article className="d-pick">
      {art}
      <h2>{title}</h2>
      {badge}
      {meta && <span className="d-pick-meta">{meta}</span>}
      <p>{desc}</p>
      <button className={`d-btn ${tone}`.trim()} aria-label={`${title}: ${label}`} {...button}>
        {label}
        {kbd && <kbd className="kbd-cap">{kbd}</kbd>}
      </button>
    </article>
  );
}

const Art = ({ src }) => (
  <img className="d-pick-art" src={src} alt="" width="160" height="160" decoding="async" />
);

/* Quiz and Mock Tests have no artwork of their own, so they use the vector mochi with a mark. */
const BadgeArt = ({ mark, tone }) => (
  <span className={`d-pick-art d-pick-badge ${tone}`} aria-hidden="true">
    <MochiUse />
    <i>{mark}</i>
  </span>
);

const go = (fn, arg) => (e) => {
  e.stopPropagation();
  fn(arg);
};

export function JlptHub({ onView, onStart, prefetch, level, vocabKnown, kanjiKnown }) {
  const progId = useId(); // the hub is in both the desktop and the phone layout
  const deck = deckTotals(level);
  const bumpo = progressTracker.stats('p').lv;
  const bumpoDone = Math.min(deck.bumpo, levelsIn(level).reduce((n, l) => n + bumpo[l].items, 0));
  const rows = [
    { name: 'Vocab', n: vocabKnown, of: deck.vocab, note: 'known', tone: 'v' },
    { name: 'Kanji', n: kanjiKnown, of: deck.kanji, note: 'known', tone: 'k' },
    { name: 'Bumpo', n: bumpoDone, of: deck.bumpo, note: 'practised', tone: 'p' },
  ];
  return (
    <div className="d-wrap">
      <header className="d-hub-head">
        <div>
          <h1>JLPT Practice Hub</h1>
          <p className="d-sub">Choose a practice and go at your own pace.</p>
          <LevelMenu label="Practice level" />
        </div>
        <MochiUse />
      </header>

      <div className="d-picks four">
        <Tile
          art={<Art src={iconVocab} />}
          title="Flashcards"
          badge={<span className="m-badge soft">Practice only</span>}
          desc="Review vocabulary and kanji."
          label="Start practice"
          onClick={go(onView, 'flashcards')}
        />
        <Tile
          art={<Art src={iconVocabBash} />}
          title="Mochi Bash"
          badge={<span className="m-badge rank">Ranked</span>}
          desc="Kanji, vocab and bumpo typing drills."
          label="Start now"
          tone="amber"
          onClick={go(onView, 'mochibash')}
        />
        <Tile
          art={<BadgeArt mark="?" tone="quiz" />}
          title="Mochi Quiz"
          badge={<span className="m-badge rank">Ranked</span>}
          desc="Multiple-choice questions."
          label="Start quiz"
          {...prefetch('quiz')}
          onClick={go(onStart, 'quiz')}
        />
        <Tile
          art={<BadgeArt mark="✓" tone="mock" />}
          title="Mock Tests"
          badge={<span className="m-badge rank">Ranked</span>}
          meta={<span className="d-phone-note">Laptop or PC only</span>}
          desc="Practise under test conditions."
          label="Start test"
          {...prefetch('mock')}
          onClick={go(onStart, 'mock')}
        />
      </div>

      <div className="d-hub-foot">
        <section className="d-prog" aria-labelledby={progId}>
          <div className="t">
            <h3 id={progId}>Your JLPT progress</h3>
          </div>
          {rows.map((r) => (
            <div className="d-lv" key={r.name}>
              <div className="l">
                <span>{r.name}</span>
                <span>
                  {fmt(r.n)} / {fmt(r.of)} {r.note}
                </span>
              </div>
              <div className={`d-track ${r.tone}`}>
                <i style={{ width: `${r.of ? (r.n / r.of) * 100 : 0}%` }}></i>
              </div>
            </div>
          ))}
        </section>
        <section className="d-cheer">
          <div>
            <h3>You’re on the right track!</h3>
            <p>One mochi at a time.</p>
          </div>
          <MochiUse />
        </section>
      </div>
    </div>
  );
}

function Picker({ title, sub, onView, tiles, onStart, prefetch, three }) {
  return (
    <div className="d-wrap d-picker">
      <BackButton onClick={go(onView, 'jlpt')}>JLPT Practice Hub</BackButton>
      <div className="d-picker-head">
        <h1>{title}</h1>
        <p className="d-sub">{sub}</p>
        <LevelMenu label="Practice level" />
      </div>
      <div className={`d-picks ${three ? 'three' : 'two'}`}>
        {tiles.map(({ mode, icon, ...t }) => (
          <Tile
            key={mode}
            art={<Art src={icon} />}
            label="Start"
            {...t}
            data-start={mode}
            {...prefetch(mode)}
            onClick={go(onStart, mode)}
          />
        ))}
      </div>
    </div>
  );
}

export function FlashPicker(props) {
  const deck = deckTotals(props.level);
  return (
    <Picker
      {...props}
      title="Vocab or kanji?"
      sub="Practice only."
      tiles={[
        {
          mode: 'vocab',
          icon: iconVocab,
          title: 'Vocab',
          meta: `${fmt(deck.vocab)} words`,
          desc: 'Flashcards with examples, kanji and readings.',
          kbd: '1',
        },
        {
          mode: 'kanji',
          icon: iconKanji,
          title: 'Kanji',
          meta: `${fmt(deck.kanji)} kanji`,
          desc: 'Meaning, on and kun readings and example words.',
          tone: 'red',
          kbd: '2',
        },
      ]}
    />
  );
}

export function BashPicker(props) {
  const deck = deckTotals(props.level);
  return (
    <Picker
      {...props}
      three
      title="Pick your Bash"
      sub="Ranked. Every answer feeds your streak."
      tiles={[
        {
          mode: 'vbash',
          icon: iconVocabBash,
          title: 'Vocab Bash',
          meta: `${fmt(deck.vocab)} words`,
          desc: 'Type the reading or the Japanese word.',
          tone: 'amber',
          kbd: '5',
        },
        {
          mode: 'bash',
          icon: iconKanjiBash,
          title: 'Kanji Bash',
          meta: `${fmt(deck.bash)} words`,
          desc: 'Type the reading of each kanji word.',
          tone: 'amber',
          kbd: '3',
        },
        {
          mode: 'bumpo',
          icon: iconBumpoBash,
          title: 'Bumpo Bash',
          meta: `${fmt(deck.bumpo)} words`,
          desc: 'Type the verb or adjective form asked.',
          tone: 'amber',
          kbd: '4',
        },
      ]}
    />
  );
}
