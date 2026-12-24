import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EmptyRow, Trouble } from './States.jsx';
import { useLevel } from '../utils/level.js';
import { useInert } from '../hooks/useInert.js';
import { progressTracker } from '../utils/storage.js';
import classroomArt from '../assets/mock/classroom.webp';
import { AppHeader, HoldButton } from './SharedControls.jsx';
import { ListLoader } from './Loaders.jsx';
import NoticeArt from './MockArt.jsx';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  FinishFlagIcon,
  MochiUse,
  RetryIcon,
} from './Icons.jsx';
import {
  CATEGORY_LABEL,
  allQuestions,
  bestByTest,
  buildParts,
  formatClock,
  loadAttempts,
  parseInfoRows,
  parseRich,
  plainText,
  saveAttempt,
  scoreTest,
  shuffleParts,
  splitCloze,
  splitOrderStem,
  splitTarget,
  summarizeTest,
} from '../utils/mockEngine.js';

const LEVELS = [
  { id: 'N5', blurb: 'Beginner', ready: true, count: '5 tests' },
  { id: 'N4', blurb: 'Upper beginner', ready: true, count: '3 tests' },
  { id: 'N3', blurb: 'Intermediate', ready: true, count: '1 test' },
  { id: 'N2', blurb: 'Upper intermediate', ready: true, count: '1 test' },
];

const DESKTOP_QUERY = '(min-width: 1000px)';

function useDesktop() {
  const get = () =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(DESKTOP_QUERY).matches
      : true;
  const [desktop, setDesktop] = useState(get);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia(DESKTOP_QUERY);
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return desktop;
}

/* ---------- small text renderers ---------- */

const BLANK_RE = /(（[\s\u3000]*）)/;

function Stem({ text }) {
  return text.split(BLANK_RE).map((part, i) =>
    BLANK_RE.test(part) ? <span className="mk-blank" key={i} aria-label="blank" /> : <span key={i}>{part}</span>
  );
}

function Rich({ text, tokens = parseRich(text) }) {
  return tokens.map((tok, i) => {
    if (tok.u) return <u className="mk-ul" key={i}><Rich tokens={tok.u} /></u>;
    if (tok.r) return <ruby key={i}>{tok.r}<rp>（</rp><rt>{tok.y}</rt><rp>）</rp></ruby>;
    return <Stem key={i} text={tok.t} />;
  });
}

function StarGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 2.4l2.74 5.56 6.13.89-4.43 4.32 1.05 6.1L12 16.38l-5.49 2.89 1.05-6.1-4.43-4.32 6.13-.89L12 2.4z" />
    </svg>
  );
}

function CatNoticeArt() {
  return (
    <svg viewBox="0 0 120 108" fill="none" aria-hidden="true" focusable="false">
      <rect width="120" height="108" fill="#fffaf6" />
      {/* bookshelf */}
      <g stroke="#3d271e" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="64" y="10" width="48" height="92" rx="3" fill="#e6cbb2" />
        <line x1="64" y1="38" x2="112" y2="38" />
        <line x1="64" y1="68" x2="112" y2="68" />
        {/* top shelf books */}
        <rect x="70" y="16" width="8" height="22" rx="1" fill="#d9b391" />
        <rect x="80" y="19" width="7" height="19" rx="1" fill="#f3dfc9" />
        <rect x="89" y="15" width="9" height="23" rx="1" fill="#cca07a" />
        <rect x="100" y="18" width="7" height="20" rx="1" fill="#e9c8aa" />
        {/* middle shelf books */}
        <rect x="72" y="45" width="8" height="23" rx="1" fill="#c9a17e" />
        <rect x="82" y="48" width="9" height="20" rx="1" fill="#f2dec8" />
        <rect x="93" y="44" width="7" height="24" rx="1" fill="#dfb996" />
        <rect x="102" y="49" width="6" height="19" rx="1" fill="#cfa582" />
        {/* bottom shelf books */}
        <rect x="74" y="75" width="9" height="27" rx="1" fill="#dfb996" />
        <rect x="85" y="78" width="8" height="24" rx="1" fill="#c79e7a" />
        <rect x="95" y="74" width="11" height="28" rx="1" fill="#f2dec8" />
      </g>
      {/* cat body */}
      <g stroke="#3d271e" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M27 72 C24 58, 30 48, 49 48 C68 48, 74 58, 71 72 L73 98 L25 98 Z" fill="#ffffff" />
        {/* ears */}
        <path d="M29 37 L26 16 L43 26 Z" fill="#ffffff" />
        <path d="M69 37 L72 16 L55 26 Z" fill="#ffffff" />
        <path d="M31.5 32 L29.8 21.5 L39 27 Z" fill="#f5b8b8" stroke="none" />
        <path d="M66.5 32 L68.2 21.5 L59 27 Z" fill="#f5b8b8" stroke="none" />
        {/* head */}
        <ellipse cx="49" cy="43" rx="23" ry="18" fill="#ffffff" />
        {/* eyes */}
        <circle cx="40.5" cy="42.5" r="2.2" fill="#3d271e" stroke="none" />
        <circle cx="57.5" cy="42.5" r="2.2" fill="#3d271e" stroke="none" />
        {/* cheeks */}
        <ellipse cx="35.5" cy="47.5" rx="3.2" ry="1.8" fill="#f9d0d0" stroke="none" />
        <ellipse cx="62.5" cy="47.5" rx="3.2" ry="1.8" fill="#f9d0d0" stroke="none" />
        {/* nose & mouth */}
        <path d="M47 46.2 L51 46.2 L49 48.2 Z" fill="#3d271e" stroke="none" />
        <path d="M44.5 49.5 Q46.8 52 49 49.2 Q51.2 52 53.5 49.5" fill="none" strokeWidth="1.6" />
        {/* open orange book */}
        <path d="M20 71 Q34 65 49 71 L49 97 Q34 91 20 97 Z" fill="#f08036" />
        <path d="M78 71 Q64 65 49 71 L49 97 Q64 91 78 97 Z" fill="#df6d22" />
        <path d="M23 73.5 Q34 69 47.2 73.5 L47.2 91.5 Q34 87.2 23 91.5 Z" fill="#fff7ee" strokeWidth="1.2" />
        <path d="M75 73.5 Q64 69 50.8 73.5 L50.8 91.5 Q64 87.2 75 91.5 Z" fill="#ffefd9" strokeWidth="1.2" />
        {/* paws */}
        <ellipse cx="22.5" cy="83.5" rx="5" ry="4.2" fill="#ffffff" />
        <ellipse cx="75.5" cy="83.5" rx="5" ry="4.2" fill="#ffffff" />
      </g>
    </svg>
  );
}

function SakuraBlossom({ x, y, scale = 1, rotate = 0 }) {
  const petalPath = 'M0 -2 C-6 -11, -10 -18, -4 -23 C-2 -24.5, -1 -22, 0 -20.5 C1 -22, 2 -24.5, 4 -23 C10 -18, 6 -11, 0 -2 Z';
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${rotate})`}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <path
          key={deg}
          d={petalPath}
          transform={`rotate(${deg})`}
          fill="#ffcade"
          stroke="#4d2633"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      ))}
      <circle r="5.2" fill="#ef87ad" />
      {[18, 90, 162, 234, 306].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const sx = Math.cos(rad) * 7.8;
        const sy = Math.sin(rad) * 7.8;
        return (
          <g key={deg}>
            <line x1="0" y1="0" x2={sx} y2={sy} stroke="#7b324b" strokeWidth="1.1" />
            <circle cx={sx} cy={sy} r="1.4" fill="#ffe7a8" stroke="#7b324b" strokeWidth="0.7" />
          </g>
        );
      })}
    </g>
  );
}

function FlowerNoticeArt() {
  return (
    <svg viewBox="0 0 120 108" fill="none" aria-hidden="true" focusable="false">
      <rect width="120" height="108" fill="#fffaf6" />
      {/* subtle falling petals */}
      <path d="M18 28 C14 23, 18 19, 22 22 C24 25, 22 29, 18 28 Z" fill="#ffd9e6" stroke="#b56c88" strokeWidth="0.9" />
      <path d="M98 84 C94 80, 97 75, 102 77 C104 80, 102 85, 98 84 Z" fill="#ffd9e6" stroke="#b56c88" strokeWidth="0.9" />
      {/* branch */}
      <path d="M12 108 C30 88, 52 72, 106 38" stroke="#5b3b2e" strokeWidth="5" strokeLinecap="round" />
      <path d="M40 84 C44 68, 42 54, 34 38" stroke="#5b3b2e" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M58 68 C72 68, 86 64, 100 58" stroke="#5b3b2e" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M72 58 C78 44, 80 30, 80 18" stroke="#5b3b2e" strokeWidth="2.6" strokeLinecap="round" />
      {/* bud */}
      <g transform="translate(56 76) rotate(-28)">
        <path d="M0 0 C-5 -6, -4 -14, 0 -17 C4 -14, 5 -6, 0 0 Z" fill="#f7a8c5" stroke="#4d2633" strokeWidth="1.5" />
        <path d="M-3 1 L0 -3 L3 1 Z" fill="#5b3b2e" />
      </g>
      {/* blossoms */}
      <SakuraBlossom x={33} y={40} scale={0.95} rotate={-10} />
      <SakuraBlossom x={80} y={32} scale={1.08} rotate={18} />
      <SakuraBlossom x={68} y={76} scale={0.82} rotate={8} />
      <SakuraBlossom x={96} y={56} scale={0.62} rotate={-22} />
    </svg>
  );
}

function PassageArt({ art, label }) {
  if (!art) return null;
  const artwork = art === 'cat' ? <CatNoticeArt /> : art === 'flower' ? <FlowerNoticeArt /> : <NoticeArt name={art} />;
  return (
    <div className="mk-part-box">
      {label && <span className="mk-part-label jp" lang="ja"><Rich text={label} /></span>}
      <div className="mk-part-art">{artwork}</div>
    </div>
  );
}

function TableCell({ cell }) {
  if (cell && typeof cell === 'object') {
    return (
      <>
        {cell.head && <span className="mk-cell-head"><Rich text={cell.head} /></span>}
        {cell.sub && <span className="mk-cell-sub"><Rich text={cell.sub} /></span>}
      </>
    );
  }
  return <Rich text={cell} />;
}

function QuestionStem({ q }) {
  if (q.type === 'sentence_order') {
    return (
      <p className="mk-stem mk-order jp" lang="ja">
        {splitOrderStem(q.stem).map((tok, i) =>
          tok.slot ? (
            <span key={i} className={`mk-slot${tok.slot === 'star' ? ' star' : ''}`} aria-label={tok.slot === 'star' ? 'star slot' : 'slot'}>
              {tok.slot === 'star' ? <StarGlyph /> : null}
            </span>
          ) : (
            <span key={i}><Rich text={tok.t} /></span>
          )
        )}
      </p>
    );
  }
  if (q.type === 'passage_cloze') {
    return (
      <p className="mk-stem mk-clozeq jp" lang="ja">
        <span className="mk-cloze-n">{q.number}</span>
      </p>
    );
  }
  const [a, u, b] = splitTarget(q);
  return (
    <p className="mk-stem jp" lang="ja">
      <Rich text={a} />
      {u && <u className="mk-ul"><Rich text={u} /></u>}
      <Rich text={b} />
    </p>
  );
}

function PassageView({ p }) {
  if (!p) return null;
  let body;
  if (p.kind === 'cloze') {
    body = (
      <p className="mk-ptext jp" lang="ja">
        {splitCloze(p.text).map((seg, i) =>
          seg.n ? (
            <span className="mk-cloze-n inline" key={i}>
              {seg.n}
            </span>
          ) : (
            <span key={i}><Rich text={seg.t} /></span>
          )
        )}
      </p>
    );
  } else if (p.kind === 'info' && parseInfoRows(p.text)) {
    body = (
      <table className="mk-info jp" lang="ja">
        <tbody>
          {parseInfoRows(p.text).map((row, i) => (
            <tr key={i}>
              {row.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else {
    body = (
      <p className="mk-ptext jp" lang="ja">
        <Rich text={p.text} />
      </p>
    );
  }
  const hasArt = Boolean(p.art);
  const isTemplate = p.kind === 'template' || hasArt;
  const isCompactTable = Boolean(
    hasArt || p.table?.rows?.some((row) => row.some((c) => c && typeof c === 'object'))
  );
  return (
    <div className={`mk-passage ${p.kind}${hasArt ? ' has-art' : ''}${isTemplate && !hasArt ? ' is-template' : ''}`}>
      {p.lead && <p className="mk-plead jp" lang="ja"><Rich text={p.lead} /></p>}
      {hasArt ? (
        <div className="mk-phead">
          <div className="mk-phead-main">
            {p.title && <p className="mk-ptitle jp" lang="ja"><Rich text={p.title} /></p>}
            {p.author && <p className="mk-pauthor jp" lang="ja"><Rich text={p.author} /></p>}
            {body}
          </div>
          <PassageArt art={p.art} label={p.artLabel} />
        </div>
      ) : (
        <>
          {p.title && <p className="mk-ptitle jp" lang="ja"><Rich text={p.title} /></p>}
          {p.author && <p className="mk-pauthor jp" lang="ja"><Rich text={p.author} /></p>}
          {body}
        </>
      )}
      {p.table && (
        <div className="mk-scroll">
          <table className={`mk-info jp${isCompactTable ? ' compact' : ''}`} lang="ja">
            <thead>
              <tr>{p.table.headers.map((h, i) => <th key={i}><Rich text={h} /></th>)}</tr>
            </thead>
            <tbody>
              {p.table.rows.map((row, i) => (
                <tr key={i}>{row.map((c, j) => <td key={j}><TableCell cell={c} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {p.grid && (
        <div className="mk-pgrid-box jp" lang="ja">
          {p.grid.title && <p className="mk-pgrid-title"><Rich text={p.grid.title} /></p>}
          <div className="mk-pgrid">
            {p.grid.items.map((item, i) => (
              <div className="mk-pgrid-cell" key={i}>
                <p className="mk-pgrid-head"><Rich text={item.title} /></p>
                <p className="mk-pgrid-body"><Rich text={item.body} /></p>
                {item.note && <p className="mk-pgrid-note"><Rich text={item.note} /></p>}
              </div>
            ))}
          </div>
        </div>
      )}
      {p.notes && (
        <ul className="mk-pnotes jp" lang="ja">
          {p.notes.map((note, i) => (
            <li key={i} className={note.startsWith('※') ? 'mk-note-raw' : undefined}>
              <Rich text={note} />
            </li>
          ))}
        </ul>
      )}
      {p.footer && <p className={`${isTemplate ? 'mk-pfooter' : 'mk-pauthor'} jp`} lang="ja"><Rich text={p.footer} /></p>}
    </div>
  );
}

function optionLayout(options) {
  const max = Math.max(...options.map((o) => [...plainText(o)].length));
  if (max <= 7) return 'cols4';
  if (max <= 16) return 'cols2';
  return 'cols1';
}

/* ---------- levels / list ---------- */

function LevelPicker({ onPick, tests, active }) {
  const scope = useLevel();
  return (
    <section className="mk-levels" aria-labelledby="mkLevelsH">
      <div className="mk-lead">
        <h2 id="mkLevelsH">Choose your level</h2>
        <p>Timed practice papers in the real exam layout. Pick a level to see its mock tests.</p>
      </div>
      <div className="mk-level-grid">
        {LEVELS.filter((lv) => Number(lv.id[1]) >= scope).map((lv) => {
          const n = tests ? tests.filter((t) => t.level === lv.id).length : null;
          const count = n === null ? lv.count : `${n} test${n === 1 ? '' : 's'}`;
          return (
            <button key={lv.id} className={`mk-level${lv.ready ? ' ready' : ''}`} onClick={() => onPick(lv)} aria-label={`${lv.id} mock tests${lv.ready ? '' : ', coming soon'}`}>
              <span className="mk-level-id jp">{lv.id}</span>
              <span className="mk-level-b">{lv.blurb}</span>
              {lv.ready ? <span className="mk-pill ok">{count}</span> : <span className="mk-pill">Coming soon</span>}
              <span className="mk-level-go" aria-hidden="true">
                <ChevronRightIcon size={20} />
              </span>
            </button>
          );
        })}
      </div>
      {active &&
        createPortal(
          <figure className="mk-scene" aria-hidden="true">
            <img src={classroomArt} alt="" width="2508" height="925" decoding="async" draggable="false" />
          </figure>,
          document.body
        )}
    </section>
  );
}

function LevelSoon({ level, onBack }) {
  return (
    <section className="panel soon-card mk-soon">
      <div className="soon-mochi" aria-hidden="true">
        <MochiUse />
      </div>
      <h2 className="soon-title">{level.id} mock tests</h2>
      <p className="soon-msg">Coming soon</p>
      <p className="soon-sub">We are still writing these papers. N5 and N4 are ready now, so try those mock tests in the meantime.</p>
      <button className="d-btn dark soon-back" onClick={onBack}>
        Back to levels
      </button>
    </section>
  );
}

function TestCard({ test, summary, best, rankedBest, open, onToggle, onStart }) {
  const c = summary.counts;
  const parts = summary.parts;
  const isSingle = parts.length === 1;
  return (
    <article className={`mk-test${open ? ' open' : ''}`}>
      <button className="mk-test-h" aria-expanded={open} aria-controls={`${test.id}-detail`} onClick={onToggle}>
        <span className="mk-test-n jp">{test.title.replace(/^N\d Mock Test /, '')}</span>
        <span className="mk-test-t">
          <strong>{test.title}</strong>
          <small>{summary.marks} marks, {summary.minutes} minutes</small>
        </span>
        <span className={`mk-best${best ? ' has' : ''}`}>
          {rankedBest ? `Ranked best ${rankedBest.got}/${rankedBest.max}` : best ? `Practice best ${best.score}/${best.max}` : 'Not tried yet'}
        </span>
        <span className="mk-chev" aria-hidden="true">
          <ChevronRightIcon size={20} />
        </span>
      </button>
      <div className={`panel-wrap${open ? ' open' : ''}`} id={`${test.id}-detail`} role="region" aria-label={`${test.title} details`} hidden={!open}>
        <div>
          <div className="mk-detail">
            <dl className="mk-facts">
              <div>
                <dt>Time</dt>
                <dd>{parts.map((p) => `${p.minutes} min`).join(' + ')}</dd>
                <small>{isSingle ? 'One timed paper' : `${parts.length} timed parts`}</small>
              </div>
              <div>
                <dt>Marks</dt>
                <dd>{summary.marks} marks</dd>
                <small>{summary.total} questions</small>
              </div>
              <div>
                <dt>Listening</dt>
                <dd className="soonish">Coming soon</dd>
                <small>Not part of this test yet</small>
              </div>
            </dl>
            <div className={`mk-parts${isSingle ? ' single' : ''}`}>
              {parts.map((p, i) => (
                <div className="mk-part" key={p.key}>
                  <b>{isSingle ? `All sections, ${p.minutes} min` : `Part ${i + 1}, ${p.minutes} min`}</b>
                  {p.groups.includes('vocab') && (
                    <>
                      <span className="mk-chip">Kanji <i>{c.kanji}</i></span>
                      <span className="mk-chip">Vocabulary <i>{c.vocab}</i></span>
                    </>
                  )}
                  {p.groups.includes('grammar') && <span className="mk-chip">Grammar <i>{c.grammar}</i></span>}
                  {p.groups.includes('reading') && <span className="mk-chip">Reading <i>{c.reading}</i></span>}
                </div>
              ))}
            </div>
            <div className="mk-go">
              <HoldButton
                id={`${test.id}-start`}
                className="d-btn dark"
                hintAlign="left"
                hintDir="up"
                hint="Keep holding to start ranked"
                label="Hold to start ranked"
                ariaLabel={`Start ${test.title} as a ranked test. Press and hold to confirm.`}
                icon={<ArrowRightIcon />}
                onComplete={() => onStart(test, true)}
              />
              <button className="d-btn light" onClick={() => onStart(test, false)}>
                Practice only
              </button>
              <p>
                Practice only does not affect Ranked Progress. Both are timed and cannot be paused
                {isSingle ? '.' : ', and each part locks when you hand it in.'} Question order changes every attempt.
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

const DISCLAIMER =
  'Original practice questions written for Mochingo. The layout follows the general structure of the Japanese-Language Proficiency Test, but this app is independent and is not affiliated with or endorsed by the test organisers. Scores are estimates, not official scaled results.';

function TestList({ level, tests, attempts, openId, onToggle, onStart, onBack }) {
  const best = useMemo(() => bestByTest(attempts), [attempts]);
  const rankedBest = {};
  for (const r of progressTracker.ranked('m')) {
    if (!rankedBest[r.id] || r.got > rankedBest[r.id].got) rankedBest[r.id] = r;
  }
  return (
    <section className="mk-list" aria-labelledby="mkListH">
      <div className="mk-lead row-lead">
        <button className="opt-btn" onClick={onBack} aria-label="Back to levels">
          <ChevronLeftIcon />
          <span>Levels</span>
        </button>
        <div>
          <h2 id="mkListH">{level} mock tests</h2>
          <p>Full papers. Open one to see what is inside.</p>
        </div>
      </div>
      {!tests ? (
        <ListLoader name={`${level} mock tests`} />
      ) : (
        <div className="mk-tests">
          {tests.map((t) => (
            <TestCard
              key={t.id}
              test={t}
              summary={summarizeTest(t)}
              best={best[t.id]}
              rankedBest={rankedBest[t.id]}
              open={openId === t.id}
              onToggle={() => onToggle(t.id)}
              onStart={onStart}
            />
          ))}
        </div>
      )}
      <p className="mk-disc">{DISCLAIMER}</p>
    </section>
  );
}

/* ---------- exam ---------- */

function ExamQuestion({ q, answer, flagged, isActive, onAnswer, onFlag, onFocusQ }) {
  const layout = optionLayout(q.options);
  return (
    <li className={`mk-q${isActive ? ' active' : ''}${flagged ? ' flagged' : ''}`} id={`mq-${q.id}`} onClick={() => onFocusQ(q.id)}>
      <div className="mk-q-top">
        <span className="mk-qn jp">{q.number}</span>
        <QuestionStem q={q} />
        <button
          className={`mk-flag${flagged ? ' on' : ''}`}
          aria-pressed={flagged}
          aria-label={`Flag question ${q.number} for review`}
          title="Flag for review (F)"
          onClick={(e) => {
            e.stopPropagation();
            onFlag(q.id);
          }}
        >
          <FinishFlagIcon />
        </button>
      </div>
      <div className={`mk-opts ${layout}`} role="group" aria-label={`Answers for question ${q.number}`}>
        {q.options.map((o, i) => (
          <button
            key={i}
            className={`mk-opt${answer === i + 1 ? ' on' : ''}`}
            aria-pressed={answer === i + 1}
            onClick={(e) => {
              e.stopPropagation();
              onAnswer(q.id, i + 1);
            }}
          >
            <span className="mk-ob" aria-hidden="true">{i + 1}</span>
            <span className="mk-ot jp" lang="ja"><Rich text={o} /></span>
          </button>
        ))}
      </div>
    </li>
  );
}

function groupByPassage(questions) {
  const groups = [];
  for (const q of questions) {
    const last = groups[groups.length - 1];
    if (last && (q.passage_id ? last.passage?.id === q.passage_id : !last.passage)) last.qs.push(q);
    else groups.push({ passage: q.passage, qs: [q] });
  }
  return groups;
}

function ExamScreen({ exam, now, onAnswer, onFlag, onFocusQ, onMondai, onJump, onFinishPart, onExit }) {
  const part = exam.parts[exam.partIdx];
  const m = part.mondai[exam.mIdx];
  const remaining = exam.endsAt - now;
  const total = part.minutes * 60000;
  const warn = remaining <= 5 * 60000;
  const urgent = remaining <= 60000;
  const qs = part.mondai.flatMap((x) => x.questions);
  const answered = qs.filter((q) => exam.answers[q.id]).length;
  const flagged = qs.filter((q) => exam.flags[q.id]).length;
  const unanswered = qs.length - answered;
  const last = exam.mIdx === part.mondai.length - 1;
  const isSinglePart = exam.parts.length === 1;
  const isLastPart = exam.partIdx === exam.parts.length - 1;
  const [liveMsg, setLiveMsg] = useState('');

  useEffect(() => {
    if (remaining <= 60000 && remaining > 0) setLiveMsg(isSinglePart ? 'One minute left.' : 'One minute left in this part.');
    else if (remaining <= 5 * 60000 && remaining > 4.9 * 60000) setLiveMsg(isSinglePart ? 'Five minutes left.' : 'Five minutes left in this part.');
  }, [remaining, isSinglePart]);

  return (
    <div className="mk-exam">
      <div className="mk-bar">
        <div className="mk-bar-t">
          <span className="mk-bar-test">{exam.test.title} · {exam.ranked ? 'Ranked' : 'Practice only'}</span>
          <h2 className="jp">
            {!isSinglePart && <span className="mk-bar-part">Part {exam.partIdx + 1}</span>} {part.ja}
          </h2>
        </div>
        <div className="mk-bar-r">
          <HoldButton
            id="mkExit"
            className="opt-btn"
            hint="Hold to exit without scoring"
            label="Exit test"
            ariaLabel="Exit the test without scoring. Press and hold to confirm."
            icon={<CloseIcon size={16} strokeWidth={3} />}
            onComplete={onExit}
          />
        </div>
      </div>

      <div className="mk-grid">
        <section className="mk-paper" aria-label={`${m.label} questions`}>
          <nav className="mk-tabs" aria-label="Question groups">
            {part.mondai.map((x, i) => {
              const done = x.questions.filter((q) => exam.answers[q.id]).length;
              return (
                <button key={x.key} className={`mk-tab${i === exam.mIdx ? ' on' : ''}${done === x.questions.length ? ' full' : ''}`} aria-current={i === exam.mIdx ? 'step' : undefined} onClick={() => onMondai(i)}>
                  <span className="jp">{x.label}</span>
                  <small>{done}/{x.questions.length}</small>
                </button>
              );
            })}
          </nav>
          <header className="mk-ins">
            <span className="mk-mnum jp">{m.label}</span>
            <div>
              <p className="jp" lang="ja"><Rich text={m.ja} /></p>
              <small>{m.en}</small>
            </div>
          </header>
          <div className="mk-qwrap">
            {groupByPassage(m.questions).map((g, gi) => (
              <div className="mk-group" key={gi}>
                <PassageView p={g.passage} />
                <ol className="mk-qs">
                  {g.qs.map((q) => (
                    <ExamQuestion
                      key={q.id}
                      q={q}
                      answer={exam.answers[q.id]}
                      flagged={Boolean(exam.flags[q.id])}
                      isActive={exam.activeQ === q.id}
                      onAnswer={onAnswer}
                      onFlag={onFlag}
                      onFocusQ={onFocusQ}
                    />
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <footer className="mk-pager">
            <button className="d-btn light" disabled={exam.mIdx === 0} onClick={() => onMondai(exam.mIdx - 1)}>
              <ChevronLeftIcon /> Previous
            </button>
            <span className="mk-kbd kbd-only">Keys: 1–4 answer, F flag, ← → change group</span>
            {last ? (
              <span className="mk-pager-end">That was the last group. Check the answer sheet, then hand in.</span>
            ) : (
              <button className="d-btn dark" onClick={() => onMondai(exam.mIdx + 1)}>
                Next <ChevronRightIcon size={18} />
              </button>
            )}
          </footer>
        </section>

        <aside className="mk-side" aria-label="Timer and answer sheet">
          <div className={`mk-clock${warn ? ' warn' : ''}${urgent ? ' urgent' : ''}`}>
            <span className="mk-clock-l">{isSinglePart ? 'Time left' : `Time left in Part ${exam.partIdx + 1}`}</span>
            <b className="mk-time" role="timer" aria-live="off">{formatClock(remaining)}</b>
            <span className="mk-meter" aria-hidden="true">
              <i style={{ width: `${Math.max(0, Math.min(100, (remaining / total) * 100))}%` }} />
            </span>
            <span className="visually-hidden" role="status">{liveMsg}</span>
          </div>

          <div className="mk-count">
            <span><b>{answered}</b> / {qs.length} answered</span>
            <span><b>{flagged}</b> flagged</span>
          </div>

          <div className="mk-sheet" aria-label="Answer sheet">
            {part.mondai.map((x) => (
              <div className="mk-sheet-g" key={x.key}>
                <h3 className="jp">{x.label}</h3>
                {x.questions.map((q) => (
                  <div className={`mk-row${exam.flags[q.id] ? ' flag' : ''}`} key={q.id}>
                    <button className="mk-rn" onClick={() => onJump(q)} aria-label={`Go to question ${q.number}`}>
                      {q.number}
                    </button>
                    <span className="mk-bubbles" aria-label={exam.answers[q.id] ? `Answered ${exam.answers[q.id]}` : 'Unanswered'}>
                      {[1, 2, 3, 4].map((n) => (
                        <i key={n} className={exam.answers[q.id] === n ? 'on' : ''}>{n}</i>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="mk-handin">
            <HoldButton
              id="mkFinishPart"
              className="d-btn dark"
              hintAlign="left"
              hintDir="up"
              hint={unanswered ? `${unanswered} unanswered. Keep holding to hand in` : 'Keep holding to hand in'}
              label={!isLastPart ? `Hold to hand in Part ${exam.partIdx + 1}` : 'Hold to hand in and see score'}
              ariaLabel="Hand in this part. Press and hold to confirm."
              icon={<FinishFlagIcon />}
              onComplete={onFinishPart}
            />
            <p>{!isLastPart ? `Part ${exam.partIdx + 1} locks when handed in.` : 'This ends the test.'}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function BreakScreen({ exam, onBegin, onExit, auto }) {
  const done = exam.parts[0].mondai.flatMap((m) => m.questions);
  const answered = done.filter((q) => exam.answers[q.id]).length;
  const next = exam.parts[1];
  return (
    <section className="panel mk-break">
      <span className="mk-break-ok" aria-hidden="true">
        <CheckIcon size={26} />
      </span>
      <h2>{auto ? 'Time is up for Part 1' : 'Part 1 handed in'}</h2>
      <p className="mk-break-sub">You answered {answered} of {done.length} questions. This part is now locked.</p>
      <div className="mk-next">
        <span className="mk-pill">Next</span>
        <strong className="jp">Part 2 {next.ja}</strong>
        <small>{next.minutes} minutes: grammar, then reading</small>
      </div>
      <p className="mk-break-note">Take a breath. The Part 2 timer starts only when you press the button. Listening is coming soon and is not part of this test.</p>
      <div className="mk-break-act">
        <HoldButton id="mkBegin2" className="d-btn dark" hintAlign="left" hint="Keep holding to begin Part 2" label="Hold to begin Part 2" ariaLabel="Begin Part 2. Press and hold to confirm." icon={<ArrowRightIcon />} onComplete={onBegin} />
        <HoldButton id="mkExit2" className="opt-btn" hint="Hold to exit without scoring" label="Exit test" ariaLabel="Exit the test without scoring. Press and hold to confirm." icon={<CloseIcon size={16} strokeWidth={3} />} onComplete={onExit} />
      </div>
    </section>
  );
}

/* ---------- results ---------- */

function ResultScreen({ result, onBack, onRetry }) {
  const [filter, setFilter] = useState('wrong');
  const { score, parts, answers, flags } = result;
  const pct = Math.round((score.got / score.max) * 100);
  const items = allQuestions(parts).map((q) => ({ q, mine: answers[q.id] || 0 }));
  const shown = items.filter(({ q, mine }) => {
    if (filter === 'wrong') return mine !== q.answer;
    if (filter === 'flag') return flags[q.id];
    return true;
  });
  const cats = ['kanji', 'vocab', 'grammar', 'reading'].filter((k) => score.byCategory[k]);

  return (
    <section className="mk-result" aria-labelledby="mkResH">
      <div className="mk-res-top">
        <div className="mk-res-score">
          <span className="mk-res-l">{result.test.title}</span>
          <h2 id="mkResH"><b>{score.got}</b><span>/ {score.max}</span></h2>
          <p>{pct}% of the marks. {score.correct} of {score.total} questions correct.</p>
          <p>
            <span className={`m-badge ${result.ranked ? 'rank' : 'soft'}`}>
              {result.ranked ? 'Ranked · saved to Ranked Progress' : 'Practice only · not saved to Ranked Progress'}
            </span>
          </p>
          <div className="mk-res-act">
            <button className="d-btn dark" onClick={onRetry}><RetryIcon /> Try again</button>
            <button className="d-btn light" onClick={onBack}>All tests</button>
          </div>
        </div>
        <div className="mk-res-bars" aria-label="Score by section">
          {cats.map((k) => {
            const c = score.byCategory[k];
            const p = Math.round((c.got / c.max) * 100);
            return (
              <div className="mk-bar-row" key={k}>
                <span>{CATEGORY_LABEL[k]}</span>
                <span className="mk-track" aria-hidden="true"><i style={{ width: `${p}%` }} data-lvl={p >= 80 ? 'hi' : p >= 50 ? 'mid' : 'lo'} /></span>
                <b>{c.got}/{c.max}</b>
              </div>
            );
          })}
          <p className="mk-res-note">Marks are weighted to a 120 point scale as an approximation. They are not an official scaled score.</p>
        </div>
      </div>

      <div className="mk-review-h">
        <h3>Review</h3>
        <div className="seg" role="group" aria-label="Filter answers">
          {[['wrong', 'Mistakes'], ['flag', 'Flagged'], ['all', 'All']].map(([k, l]) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <EmptyRow>{filter === 'wrong' ? 'No mistakes here. Nicely done.' : 'Nothing to show.'}</EmptyRow>
      ) : (
        <ol className="mk-rev">
          {shown.map(({ q, mine }) => {
            const ok = mine === q.answer;
            return (
              <li className={`mk-rv${ok ? ' ok' : ' no'}`} key={q.id}>
                <div className="mk-rv-h">
                  <span className="mk-qn jp">{q.number}</span>
                  <span className="mk-rv-tag">{CATEGORY_LABEL[q.category]}</span>
                  <span className="mk-rv-v" role="img" aria-label={ok ? 'Correct' : mine ? 'Incorrect' : 'Unanswered'}>
                    {ok ? <CheckIcon size={16} /> : <CloseIcon size={16} strokeWidth={3.4} />}
                  </span>
                </div>
                {q.passage && <PassageView p={q.passage} />}
                <QuestionStem q={q} />
                <div className="mk-rv-opts">
                  {q.options.map((o, i) => (
                    <span key={i} className={`mk-rv-o${q.answer === i + 1 ? ' right' : ''}${mine === i + 1 && !ok ? ' wrong' : ''}`}>
                      <i>{i + 1}</i>
                      <span className="jp" lang="ja"><Rich text={o} /></span>
                    </span>
                  ))}
                </div>
                {q.correct_sentence && <p className="mk-rv-s jp" lang="ja"><Rich text={q.correct_sentence} /></p>}
                <p className="mk-rv-e">
                  {mine ? `You chose ${mine}. ` : 'You left this blank. '}Answer: {q.answer}. <Rich text={q.explanation} />
                </p>
              </li>
            );
          })}
        </ol>
      )}
      <p className="mk-disc">{DISCLAIMER}</p>
    </section>
  );
}

/* ---------- page ---------- */

export function MockTests({ active, onGoMenu }) {
  const ref = useRef(null);
  useInert(ref, !active);
  const desktop = useDesktop();

  const [view, setView] = useState('levels'); // levels | list | soon
  const [level, setLevel] = useState('N5');
  const [soonLevel, setSoonLevel] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [tests, setTests] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempts, setAttempts] = useState(() => loadAttempts());
  const [exam, setExam] = useState(null);
  const [result, setResult] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [timeUp, setTimeUp] = useState(false);

  const examRef = useRef(null);
  examRef.current = exam;
  const jumpRef = useRef(null);

  // This page stays mounted after the first visit, so leaving it must put the
  // navigation back at the start (level picker). A test that is still running
  // is kept so a stray tap on Home doesn't throw the attempt away.
  useEffect(() => {
    if (active) return;
    setResult(null);
    if (!examRef.current) {
      setView('levels');
      setSoonLevel(null);
      setOpenId(null);
    }
  }, [active]);

  // Load the question bank the first time the page is shown.
  useEffect(() => {
    if (!active || tests) return;
    let alive = true;
    Promise.all([
      import('../data/mockN5.json'),
      import('../data/mockN4.json'),
      import('../data/mockN3.json'),
      import('../data/mockN2.json'),
    ]).then(
      ([n5, n4, n3, n2]) =>
        alive && setTests([...n5.default, ...n4.default, ...n3.default, ...n2.default]),
      () => alive && setFailed(true)
    );
    return () => {
      alive = false;
    };
  }, [active, tests]);

  const finalize = useCallback((e) => {
    const score = scoreTest(e.parts, e.answers);
    const at = Date.now();
    setAttempts(saveAttempt({ testId: e.test.id, at, score: score.got, max: score.max, parts: score.byPart }));
    if (e.ranked) {
      progressTracker.recRanked('m', {
        id: e.test.id,
        lvl: e.test.level,
        got: score.got,
        max: score.max,
        correct: score.correct,
        answered: score.answered,
        total: score.total,
        ms: at - e.startedAt,
      }, at);
    }
    setResult({ test: e.test, parts: e.parts, answers: e.answers, flags: e.flags, score, at, ranked: e.ranked });
    setExam(null);
    setTimeUp(false);
    window.scrollTo(0, 0);
  }, []);

  const finishPart = useCallback(
    (auto = false) => {
      const e = examRef.current;
      if (!e || e.phase !== 'part') return;
      if (e.partIdx < e.parts.length - 1) {
        setTimeUp(auto);
        setExam({ ...e, phase: 'break' });
        window.scrollTo(0, 0);
      } else {
        finalize(e);
      }
    },
    [finalize]
  );

  // Tick the clock while a part is running; auto hand-in at zero.
  const running = exam?.phase === 'part';
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const e = examRef.current;
      if (e && e.phase === 'part' && t >= e.endsAt) finishPart(true);
    }, 500);
    return () => clearInterval(id);
  }, [running, finishPart]);

  // Warn before closing the tab mid-test.
  useEffect(() => {
    if (!exam) return undefined;
    const warn = (ev) => {
      ev.preventDefault();
      ev.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [exam]);

  const startTest = useCallback((test, ranked) => {
    const parts = shuffleParts(buildParts(test));
    const t = Date.now();
    setResult(null);
    setTimeUp(false);
    setNow(t);
    setExam({
      test,
      parts,
      ranked,
      startedAt: t,
      partIdx: 0,
      phase: 'part',
      mIdx: 0,
      endsAt: t + parts[0].minutes * 60000,
      answers: {},
      flags: {},
      activeQ: parts[0].mondai[0].questions[0].id,
    });
    window.scrollTo(0, 0);
  }, []);

  const beginPart2 = useCallback(() => {
    const t = Date.now();
    setNow(t);
    setTimeUp(false);
    setExam((e) => ({
      ...e,
      phase: 'part',
      partIdx: 1,
      mIdx: 0,
      endsAt: t + e.parts[1].minutes * 60000,
      activeQ: e.parts[1].mondai[0].questions[0].id,
    }));
    window.scrollTo(0, 0);
  }, []);

  const answer = useCallback((qid, n) => {
    setExam((e) => {
      if (!e) return e;
      const answers = { ...e.answers };
      if (answers[qid] === n) delete answers[qid];
      else answers[qid] = n;
      return { ...e, answers, activeQ: qid };
    });
  }, []);

  const flag = useCallback((qid) => {
    setExam((e) => {
      if (!e) return e;
      const flags = { ...e.flags };
      if (flags[qid]) delete flags[qid];
      else flags[qid] = true;
      return { ...e, flags };
    });
  }, []);

  const focusQ = useCallback((qid) => setExam((e) => (e && e.activeQ !== qid ? { ...e, activeQ: qid } : e)), []);

  const gotoMondai = useCallback((i) => {
    setExam((e) => {
      if (!e) return e;
      const part = e.parts[e.partIdx];
      if (i < 0 || i >= part.mondai.length) return e;
      return { ...e, mIdx: i, activeQ: part.mondai[i].questions[0].id };
    });
    window.scrollTo({ top: 0 });
  }, []);

  const jumpTo = useCallback((q) => {
    jumpRef.current = q.id;
    setExam((e) => {
      if (!e) return e;
      const part = e.parts[e.partIdx];
      const i = part.mondai.findIndex((m) => m.questions.some((x) => x.id === q.id));
      return { ...e, mIdx: i < 0 ? e.mIdx : i, activeQ: q.id };
    });
  }, []);

  useEffect(() => {
    if (!jumpRef.current) return;
    const el = document.getElementById(`mq-${jumpRef.current}`);
    jumpRef.current = null;
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });

  // Keyboard: 1-4 answer, F flag, arrows change group.
  useEffect(() => {
    if (!active || !desktop || !exam || exam.phase !== 'part') return undefined;
    const onKey = (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      const tag = ev.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const e = examRef.current;
      if (!e) return;
      if (['1', '2', '3', '4'].includes(ev.key)) {
        if (e.activeQ) answer(e.activeQ, Number(ev.key));
      } else if (ev.key === 'f' || ev.key === 'F') {
        if (e.activeQ) flag(e.activeQ);
      } else if (ev.key === 'ArrowRight') {
        gotoMondai(e.mIdx + 1);
      } else if (ev.key === 'ArrowLeft') {
        gotoMondai(e.mIdx - 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, desktop, exam, answer, flag, gotoMondai]);

  const inExam = Boolean(exam);
  const sub = inExam ? 'Mock test in progress' : result ? 'Results' : 'Mock Tests';

  let body;
  if (!desktop) {
    body = (
      <section className="panel mk-mobile" role="note">
        <div className="soon-mochi" aria-hidden="true">
          <MochiUse />
        </div>
        <h2>Mock tests are for desktop</h2>
        <p>
          {inExam
            ? 'Your test is still running. Return to a laptop or PC screen to continue.'
            : 'Mock tests are only available in desktop mode. Please use a laptop or PC for a better experience.'}
        </p>
        <small>Wide screens give you the question paper, timer and answer sheet side by side.</small>
        <button className="d-btn dark soon-back" onClick={onGoMenu}>Back to home</button>
      </section>
    );
  } else if (failed) {
    body = <Trouble name="Mock Tests" plural />;
  } else if (result) {
    body = (
      <ResultScreen
        result={result}
        onBack={() => {
          setResult(null);
          setView('list');
          setOpenId(null);
        }}
        onRetry={() => {
          // Back to the test card, so the next attempt picks ranked or practice again.
          setLevel(result.test.level);
          setView('list');
          setOpenId(result.test.id);
          setResult(null);
          window.scrollTo(0, 0);
        }}
      />
    );
  } else if (exam && exam.phase === 'break') {
    body = <BreakScreen exam={exam} auto={timeUp} onBegin={beginPart2} onExit={() => setExam(null)} />;
  } else if (exam) {
    body = (
      <ExamScreen
        exam={exam}
        now={now}
        onAnswer={answer}
        onFlag={flag}
        onFocusQ={focusQ}
        onMondai={gotoMondai}
        onJump={jumpTo}
        onFinishPart={() => finishPart(false)}
        onExit={() => setExam(null)}
      />
    );
  } else if (view === 'soon' && soonLevel) {
    body = <LevelSoon level={soonLevel} onBack={() => setView('levels')} />;
  } else if (view === 'list') {
    body = (
      <TestList
        level={level}
        tests={tests?.filter((t) => t.level === level) ?? null}
        attempts={attempts}
        openId={openId}
        onToggle={(id) => setOpenId((cur) => (cur === id ? null : id))}
        onStart={startTest}
        onBack={() => setView('levels')}
      />
    );
  } else {
    body = (
      <LevelPicker
        active={active}
        tests={tests}
        onPick={(lv) => {
          if (lv.ready) {
            setLevel(lv.id);
            setView('list');
          } else {
            setSoonLevel(lv);
            setView('soon');
          }
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return (
    <main className={`app mock-app${inExam ? ' in-exam' : ''}`} id="mockapp" ref={ref} hidden={!active}>
      <AppHeader logo="N" sub={sub} onMenu={onGoMenu} menuBtnId="mockMenuBtn" hideMenu={inExam && desktop} />
      {body}
    </main>
  );
}
