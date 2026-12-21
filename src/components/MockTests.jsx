import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInert } from '../hooks/useInert.js';
import classroomArt from '../assets/mock/classroom.webp';
import { AppHeader, HoldButton } from './SharedControls.jsx';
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
  PARTS,
  TOTAL_MINUTES,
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
  splitCloze,
  splitOrderStem,
  splitTarget,
  summarizeTest,
} from '../utils/mockEngine.js';

const LEVELS = [
  { id: 'N5', blurb: 'Beginner', ready: true, count: '5 tests' },
  { id: 'N4', blurb: 'Upper beginner', ready: true, count: '3 tests' },
  { id: 'N3', blurb: 'Intermediate', ready: false },
  { id: 'N2', blurb: 'Upper intermediate', ready: false },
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

function QuestionStem({ q }) {
  if (q.type === 'sentence_order') {
    return (
      <p className="mk-stem mk-order jp" lang="ja">
        {splitOrderStem(q.stem).map((tok, i) =>
          tok.slot ? (
            <span key={i} className={`mk-slot${tok.slot === 'star' ? ' star' : ''}`} aria-label={tok.slot === 'star' ? 'star slot' : 'slot'}>
              {tok.slot === 'star' ? '★' : ''}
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
  return (
    <div className={`mk-passage ${p.kind}`}>
      {p.lead && <p className="mk-plead jp" lang="ja"><Rich text={p.lead} /></p>}
      {p.title && <p className="mk-ptitle jp" lang="ja"><Rich text={p.title} /></p>}
      {p.author && <p className="mk-pauthor jp" lang="ja"><Rich text={p.author} /></p>}
      {body}
      {p.table && (
        <div className="mk-scroll">
          <table className="mk-info jp" lang="ja">
            <thead>
              <tr>{p.table.headers.map((h, i) => <th key={i}><Rich text={h} /></th>)}</tr>
            </thead>
            <tbody>
              {p.table.rows.map((row, i) => (
                <tr key={i}>{row.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {p.notes && (
        <ul className="mk-pnotes jp" lang="ja">
          {p.notes.map((note, i) => <li key={i}><Rich text={note} /></li>)}
        </ul>
      )}
      {p.footer && <p className="mk-pauthor jp" lang="ja"><Rich text={p.footer} /></p>}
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

function LevelPicker({ onPick }) {
  return (
    <section className="mk-levels" aria-labelledby="mkLevelsH">
      <div className="mk-lead">
        <h2 id="mkLevelsH">Choose your level</h2>
        <p>Timed practice papers in the real exam layout. Pick a level to see its mock tests.</p>
      </div>
      <div className="mk-level-grid">
        {LEVELS.map((lv) => (
          <button key={lv.id} className={`mk-level${lv.ready ? ' ready' : ''}`} onClick={() => onPick(lv)} aria-label={`${lv.id} mock tests${lv.ready ? '' : ', coming soon'}`}>
            <span className="mk-level-id jp">{lv.id}</span>
            <span className="mk-level-b">{lv.blurb}</span>
            {lv.ready ? <span className="mk-pill ok">{lv.count}</span> : <span className="mk-pill">Coming soon</span>}
            <span className="mk-level-go" aria-hidden="true">
              <ChevronRightIcon size={20} />
            </span>
          </button>
        ))}
      </div>
      <figure className="mk-scene" aria-hidden="true">
        <img src={classroomArt} alt="" width="1600" height="1125" decoding="async" draggable="false" />
      </figure>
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
      <p className="soon-sub">We are still writing these papers. {level.id} will arrive after N5 is polished. Try the N5 tests in the meantime.</p>
      <button className="d-btn dark soon-back" onClick={onBack}>
        Back to levels
      </button>
    </section>
  );
}

function TestCard({ test, summary, best, open, onToggle, onStart }) {
  const c = summary.counts;
  return (
    <article className={`mk-test${open ? ' open' : ''}`}>
      <button className="mk-test-h" aria-expanded={open} aria-controls={`${test.id}-detail`} onClick={onToggle}>
        <span className="mk-test-n jp">{test.title.replace(/^N\d Mock Test /, '')}</span>
        <span className="mk-test-t">
          <strong>{test.title}</strong>
          <small>{summary.marks} marks, {TOTAL_MINUTES} minutes</small>
        </span>
        <span className={`mk-best${best ? ' has' : ''}`}>{best ? `Best ${best.score}/${best.max}` : 'Not tried yet'}</span>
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
                <dd>25 min + 55 min</dd>
                <small>Two timed parts</small>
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
            <div className="mk-parts">
              <div className="mk-part">
                <b>Part 1, 25 min</b>
                <span className="mk-chip">Kanji <i>{c.kanji}</i></span>
                <span className="mk-chip">Vocabulary <i>{c.vocab}</i></span>
              </div>
              <div className="mk-part">
                <b>Part 2, 55 min</b>
                <span className="mk-chip">Grammar <i>{c.grammar}</i></span>
                <span className="mk-chip">Reading <i>{c.reading}</i></span>
              </div>
            </div>
            <div className="mk-go">
              <HoldButton
                id={`${test.id}-start`}
                className="d-btn dark"
                hintAlign="left"
                hint="Keep holding to start"
                label="Hold to start"
                ariaLabel={`Start ${test.title}. Press and hold to confirm.`}
                icon={<ArrowRightIcon />}
                onComplete={() => onStart(test)}
              />
              <p>The timer starts at once and cannot be paused. Each part locks when you hand it in.</p>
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
        <p className="mk-loading" role="status">Loading tests…</p>
      ) : (
        <div className="mk-tests">
          {tests.map((t) => (
            <TestCard
              key={t.id}
              test={t}
              summary={summarizeTest(t)}
              best={best[t.id]}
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
  const [liveMsg, setLiveMsg] = useState('');

  useEffect(() => {
    if (remaining <= 60000 && remaining > 0) setLiveMsg('One minute left in this part.');
    else if (remaining <= 5 * 60000 && remaining > 4.9 * 60000) setLiveMsg('Five minutes left in this part.');
  }, [remaining]);

  return (
    <div className="mk-exam">
      <div className="mk-bar">
        <div className="mk-bar-t">
          <span className="mk-bar-test">{exam.test.title}</span>
          <h2 className="jp">
            <span className="mk-bar-part">Part {exam.partIdx + 1}</span> {part.ja}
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
            <span className="mk-clock-l">Time left in Part {exam.partIdx + 1}</span>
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
              hint={unanswered ? `${unanswered} unanswered. Keep holding to hand in` : 'Keep holding to hand in'}
              label={exam.partIdx === 0 ? 'Hold to hand in Part 1' : 'Hold to hand in and see score'}
              ariaLabel="Hand in this part. Press and hold to confirm."
              icon={<FinishFlagIcon />}
              onComplete={onFinishPart}
            />
            <p>{exam.partIdx === 0 ? 'Part 1 locks when handed in.' : 'This ends the test.'}</p>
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
        <p className="mk-empty">{filter === 'wrong' ? 'No mistakes here. Nicely done.' : 'Nothing to show.'}</p>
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
                {q.passage && q.type !== 'passage_cloze' && <PassageView p={q.passage} />}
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
  const [attempts, setAttempts] = useState(() => loadAttempts());
  const [exam, setExam] = useState(null);
  const [result, setResult] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [timeUp, setTimeUp] = useState(false);

  const examRef = useRef(null);
  examRef.current = exam;
  const jumpRef = useRef(null);

  // Load the question bank the first time the page is shown.
  useEffect(() => {
    if (!active || tests) return;
    let alive = true;
    Promise.all([import('../data/mockN5.json'), import('../data/mockN4.json')]).then(
      ([n5, n4]) => alive && setTests([...n5.default, ...n4.default])
    );
    return () => {
      alive = false;
    };
  }, [active, tests]);

  const finalize = useCallback((e) => {
    const score = scoreTest(e.parts, e.answers);
    const at = Date.now();
    setAttempts(saveAttempt({ testId: e.test.id, at, score: score.got, max: score.max, parts: score.byPart }));
    setResult({ test: e.test, parts: e.parts, answers: e.answers, flags: e.flags, score, at });
    setExam(null);
    setTimeUp(false);
    window.scrollTo(0, 0);
  }, []);

  const finishPart = useCallback(
    (auto = false) => {
      const e = examRef.current;
      if (!e || e.phase !== 'part') return;
      if (e.partIdx === 0) {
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

  const startTest = useCallback((test) => {
    const parts = buildParts(test);
    const t = Date.now();
    setResult(null);
    setTimeUp(false);
    setNow(t);
    setExam({
      test,
      parts,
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
  } else if (result) {
    body = (
      <ResultScreen
        result={result}
        onBack={() => {
          setResult(null);
          setView('list');
          setOpenId(null);
        }}
        onRetry={() => startTest(result.test)}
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
