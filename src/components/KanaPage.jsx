import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useInert } from '../hooks/useInert.js';
import { AppHeader, SegmentedControl } from './SharedControls.jsx';
import { ArrowRightIcon, ChevronLeftIcon, RetryIcon, SpeakerIcon } from './Icons.jsx';
import { KanaSession } from './KanaSession.jsx';
import {
  BY_ID,
  LESSONS,
  LESSON_RULES,
  MODES,
  SCRIPT_KEY,
  SPECIAL_LESSON,
  canListen,
  dueSpecs,
  entryTier,
  glyph,
  hasWords,
  kana,
  lessonAvailable,
  lessonChars,
  lessonInfo,
  lessonPreview,
  lessonProgress,
  playKana,
  poolFor,
  refreshUnlocks,
  ruleById,
  scriptsFor,
} from '../utils/kanaEngine.js';

const SCRIPT_OPTS = [
  { v: 'h', label: 'Hiragana' },
  { v: 'k', label: 'Katakana' },
  { v: 'b', label: 'Both' },
];
const LEN_OPTS = [
  { v: '10', label: '10' },
  { v: '15', label: '15' },
  { v: '25', label: '25' },
];
const TIER_TEXT = { new: 'Not tried yet', learn: 'Learning', fam: 'Getting familiar', mast: 'Mastered' };

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/* one of the "good to know" rule cards */
function RuleCard({ id, open }) {
  const r = ruleById(id);
  if (!r) return null;
  const ex = r.examples || [];
  return (
    <details className="ka-rule" open={open}>
      <summary>
        <b>{r.name}</b>
        {r.hiragana && (
          <span className="jp">
            {r.hiragana}
            {r.katakana ? ` ${r.katakana}` : ''}
          </span>
        )}
      </summary>
      <div className="ka-rule-body">
        <p>{r.rule}</p>
        {r.romanization && <p className="ka-note">{r.romanization}</p>}
        {r.warning && <p className="ka-note warn">{r.warning}</p>}
        {r.pairs_to_contrast && (
          <div className="ka-pairs">
            {r.pairs_to_contrast.map((x) => (
              <span key={x.yoon}>
                <b className="jp">{x.yoon}</b> is one sound, <b className="jp">{x.two_kana}</b> is two
              </span>
            ))}
          </div>
        )}
        {ex.length > 0 && (
          <div className="ka-exs">
            {ex.map((e) => (
              <div className="ka-exrow" key={e.kana}>
                <span className="jp k">{e.kana}</span>
                <span className="rm">{e.romaji}</span>
                {e.meaning && <span className="mn">{e.meaning}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

/* reference card for a single kana on the chart */
function KanaDetail({ c, sel, onClose, onPick }) {
  const conf = kana.topConfusions(3, c.id);
  const rows = scriptsFor(sel).filter((s) => glyph(c, s));
  return (
    <section className="panel ka-detail" aria-label={`Details for ${c.romaji}`}>
      <div className="ka-d-top">
        <div className="ka-d-glyphs jp">
          {c.hiragana && <span>{c.hiragana}</span>}
          {c.katakana && <span>{c.katakana}</span>}
        </div>
        <div className="ka-d-main">
          <b>{c.romaji}</b>
          <small>
            Lesson {c.lesson} · {c.row}
            {c.alt_romaji.length ? ` · also typed as ${c.alt_romaji.join(', ')}` : ''}
          </small>
        </div>
        <button className="ka-mini" aria-label="Close details" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="ka-d-play">
        {['h', 'k'].map(
          (s) =>
            glyph(c, s) && (
              <button className="b-btn" key={s} onClick={() => playKana(c, s)} disabled={!canListen}>
                <SpeakerIcon />
                <span className="jp">{glyph(c, s)}</span>
              </button>
            )
        )}
      </div>
      <p className="ka-d-line">
        Strokes:{' '}
        {['h', 'k']
          .filter((s) => c.stroke_count && c.stroke_count[SCRIPT_KEY[s]])
          .map((s) => `${SCRIPT_KEY[s]} ${c.stroke_count[SCRIPT_KEY[s]]}`)
          .join(' · ')}
      </p>
      {['h', 'k'].map((s) => {
        const ids = (c.confusable_with && c.confusable_with[SCRIPT_KEY[s]]) || [];
        const ex = c.example_words && c.example_words[SCRIPT_KEY[s]];
        if (!ids.length && !ex) return null;
        return (
          <div className="ka-d-sec" key={s}>
            <span className="ka-d-h">{SCRIPT_KEY[s]}</span>
            {ex && (
              <p>
                <span className="jp">{ex.word}</span> · {ex.reading} · {ex.meaning}
              </p>
            )}
            {ids.length > 0 && (
              <p>
                Looks like{' '}
                {ids.map((id) => {
                  const e = BY_ID.get(id);
                  return e ? (
                    <button className="ka-chipk" key={id} onClick={() => onPick(id)}>
                      <span className="jp">{glyph(e, s) || glyph(e, 'k')}</span> {e.romaji}
                    </button>
                  ) : null;
                })}
              </p>
            )}
          </div>
        );
      })}
      <div className="ka-d-sec">
        <span className="ka-d-h">Your progress</span>
        {rows.map((s) => {
          const r = kana.item(c.id, s, 'r');
          const p = kana.item(c.id, s, 'p');
          return (
            <p key={s}>
              {sel === 'b' ? `${SCRIPT_KEY[s]}: ` : ''}
              {r || p
                ? `reading ${r ? r.b : 0}/5 · recall ${p ? p.b : 0}/5 · ${(r ? r.c : 0) + (p ? p.c : 0)} right, ${
                    (r ? r.w : 0) + (p ? p.w : 0)
                  } wrong`
                : 'not practised yet'}
            </p>
          );
        })}
        {conf.length > 0 && (
          <p>
            You often mix it up with{' '}
            {conf.map((x) => {
              const e = BY_ID.get(x.chosen);
              return e ? (
                <button className="ka-chipk" key={x.chosen + x.s} onClick={() => onPick(e.id)}>
                  <span className="jp">{glyph(e, x.s) || glyph(e, 'k')}</span> {e.romaji}
                </button>
              ) : null;
            })}
          </p>
        )}
      </div>
    </section>
  );
}

export function KanaPage({ active, onGoMenu }) {
  const ref = useRef(null);
  useInert(ref, !active);

  const [cfg, setCfg] = useState(() => {
    const c = kana.cfg();
    refreshUnlocks(c.s);
    return c;
  });
  const [view, setView] = useState('path'); /* path | chart | lesson | session | result */
  const [lesson, setLesson] = useState(1);
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [picked, setPicked] = useState(null);
  const [skipAsk, setSkipAsk] = useState(null);
  const [tick, setTick] = useState(0);
  const bump = () => setTick((t) => t + 1);

  // This page stays mounted after the first visit, so leaving it must put the
  // navigation back at the start (the lesson path), not on a stale
  // lesson / chart / result / session screen.
  useEffect(() => {
    if (active) return;
    setView('path');
    setSession(null);
    setResult(null);
    setPicked(null);
    setSkipAsk(null);
    setTick((t) => t + 1);
  }, [active]);

  const sel = cfg.s;
  const unlocked = kana.unlocked();

  const updateCfg = (patch) => {
    kana.setCfg(patch);
    const next = kana.cfg();
    refreshUnlocks(next.s);
    setCfg(next);
    bump();
  };

  const prog = useMemo(
    () => LESSONS.map((l) => lessonProgress(l.lesson, sel)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sel, tick]
  );
  const overall = useMemo(() => {
    const pool = poolFor(
      LESSONS.map((l) => l.lesson).filter((n) => n !== SPECIAL_LESSON),
      sel
    );
    const tiers = pool.map((p) => entryTier(p.c, p.s));
    const m = tiers.filter((t) => t === 'mast').length;
    const started = tiers.filter((t) => t !== 'new' && t !== 'mast').length;
    return { m, started, total: pool.length, pct: pool.length ? (m + started * 0.5) / pool.length : 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, tick]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const due = useMemo(() => dueSpecs(sel).length, [sel, tick, view]);

  const startSession = (s) => {
    setSession({ id: Date.now(), sel, ...s });
    setView('session');
    window.scrollTo(0, 0);
  };
  const startLesson = (n, mode, len) =>
    startSession({
      focus: n,
      len,
      mode,
      review: false,
      label: `Lesson ${n} · ${lessonInfo(n).title}`,
    });
  const startReview = () =>
    startSession({ focus: null, len: cfg.len, mode: 'mix', review: true, label: 'Daily review' });

  const handleDone = (r) => {
    setResult(r);
    bump();
    setView('result');
    window.scrollTo(0, 0);
  };
  const handleCancel = () => {
    bump();
    setView(session && !session.review ? 'lesson' : 'path');
  };

  const subText =
    view === 'session'
      ? 'Kana practice'
      : view === 'result'
      ? 'Kana practice · score'
      : view === 'chart'
      ? 'Kana chart'
      : 'Kana Bash';

  /* ---------- screens ---------- */
  const pathScreen = () => (
    <section className="b-screen" aria-label="Kana lessons">
      <div className="b-hero ka-hero">
        <div className="ka-hero-g jp" aria-hidden="true">
          <span>あ</span>
          <span>ア</span>
        </div>
        <h2 className="jp">Kana Bash</h2>
        <p>
          {overall.m} of {overall.total} mastered · {overall.started} in progress ·{' '}
          {kana.xp().toLocaleString('en-US')} XP
        </p>
        <div className="ka-hero-bar" aria-hidden="true">
          <i style={{ width: `${Math.round(overall.pct * 100)}%` }} />
        </div>
      </div>

      <div className="ka-controls">
        <SegmentedControl dataKey="kascript" value={sel} onChange={(v) => updateCfg({ s: v })} options={SCRIPT_OPTS} />
        <SegmentedControl
          dataKey="kaview"
          value={view}
          onChange={(v) => {
            setPicked(null);
            setView(v);
          }}
          options={[
            { v: 'path', label: 'Path' },
            { v: 'chart', label: 'Chart' },
          ]}
        />
      </div>

      <section className="panel ka-review" aria-label="Daily review">
        <div>
          <b>Daily review</b>
          <span>
            {due
              ? `${due} ${due === 1 ? 'kana is' : 'kana are'} ready to come back`
              : 'Nothing due yet. Kana you practise will return here on a schedule.'}
          </span>
        </div>
        <button className="b-btn primary" disabled={!due} onClick={startReview}>
          Review
        </button>
      </section>

      <div className="ka-lessons">
        {LESSONS.map((l, i) => {
          const n = l.lesson;
          const p = prog[i];
          const open = n <= unlocked;
          const avail = lessonAvailable(n, sel);
          const pct = Math.round(p.pct * 100);
          return (
            <div className={`ka-lesson${open ? '' : ' locked'}${avail ? '' : ' na'}`} key={n}>
              <button
                className="ka-lcard"
                disabled={!open}
                onClick={() => {
                  setLesson(n);
                  setView('lesson');
                  window.scrollTo(0, 0);
                }}
              >
                <span className="ka-num jp" aria-hidden="true">
                  {open ? n : <LockIcon />}
                </span>
                <span className="ka-ltxt">
                  <b>{l.title}</b>
                  <span className="ka-prev jp" aria-hidden="true">
                    {lessonPreview(n, sel).join(' ')}
                  </span>
                </span>
                <span className="ka-lstat">
                  {!open ? 'Locked' : !avail ? 'Katakana' : p.seen ? `${pct}%` : 'New'}
                </span>
              </button>
              {open && avail && (
                <div className="ka-lbar" aria-hidden="true">
                  <i style={{ width: `${pct}%` }} />
                </div>
              )}
              {!open && n === unlocked + 1 && (
                <div className="ka-lock-row">
                  <span>Opens at 80% progress in lesson {n - 1}</span>
                  <button
                    className="ka-skip"
                    onClick={() => {
                      if (skipAsk === n) {
                        kana.unlockTo(n);
                        setSkipAsk(null);
                        bump();
                      } else {
                        setSkipAsk(n);
                      }
                    }}
                  >
                    {skipAsk === n ? 'Tap again to unlock' : 'Skip ahead'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );

  const chartScreen = () => {
    const groups = [];
    for (const l of LESSONS) {
      if (l.lesson === SPECIAL_LESSON || !lessonAvailable(l.lesson, sel)) continue;
      const byGroup = new Map();
      for (const c of lessonChars(l.lesson)) {
        if (!scriptsFor(sel).some((s) => glyph(c, s))) continue;
        if (!byGroup.has(c.group)) byGroup.set(c.group, { label: c.row, items: [] });
        byGroup.get(c.group).items.push(c);
      }
      groups.push({ l, rows: [...byGroup.values()] });
    }
    const pc = picked ? BY_ID.get(picked) : null;
    return (
      <section className="b-screen" aria-label="Kana chart">
        <div className="ka-controls">
          <SegmentedControl dataKey="kascript" value={sel} onChange={(v) => updateCfg({ s: v })} options={SCRIPT_OPTS} />
          <SegmentedControl
            dataKey="kaview"
            value={view}
            onChange={(v) => {
              setPicked(null);
              setView(v);
            }}
            options={[
              { v: 'path', label: 'Path' },
              { v: 'chart', label: 'Chart' },
            ]}
          />
        </div>
        <p className="ka-legend">
          <i className="t new" /> new <i className="t learn" /> learning <i className="t fam" /> familiar{' '}
          <i className="t mast" /> mastered
        </p>
        {pc && <KanaDetail c={pc} sel={sel} onClose={() => setPicked(null)} onPick={setPicked} />}
        {groups.map(({ l, rows }) => (
          <section className="ka-cgroup" key={l.lesson}>
            <h3>
              Lesson {l.lesson} · {l.title}
              {l.lesson > unlocked && (
                <span className="ka-lk">
                  <LockIcon />
                </span>
              )}
            </h3>
            {rows.map((r) => (
              <div className="ka-row" key={r.label}>
                <span className="ka-rowlab">{r.label}</span>
                <div className="ka-tiles">
                  {r.items.map((c) => (
                    <button
                      key={c.id}
                      className={`ka-tile ${entryTier(c, sel)}${l.lesson > unlocked ? ' lock' : ''}${
                        picked === c.id ? ' sel' : ''
                      }`}
                      aria-label={`${c.romaji}, ${TIER_TEXT[entryTier(c, sel)]}`}
                      onClick={() => {
                        setPicked(c.id);
                        if (canListen) playKana(c, sel === 'k' ? 'k' : 'h');
                      }}
                    >
                      <span className={`g jp${sel === 'b' && c.hiragana && c.katakana ? ' two' : ''}`}>
                        {scriptsFor(sel)
                          .map((s) => glyph(c, s))
                          .filter(Boolean)
                          .join(' ')}
                      </span>
                      <span className="r">{c.romaji}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </section>
    );
  };

  const lessonScreen = () => {
    const L = lessonInfo(lesson);
    const special = lesson === SPECIAL_LESSON;
    const avail = lessonAvailable(lesson, sel);
    const p = lessonProgress(lesson, sel);
    const chars = lessonChars(lesson);
    const rules = LESSON_RULES[lesson] || [];
    const wordsOk = hasWords(lesson, sel);
    const why = (m) => {
      if (m === 'listening' && !canListen) return 'Needs speech on this device';
      if (m === 'switch' && sel !== 'b') return 'Pick Both scripts';
      if (m === 'words' && !wordsOk) return 'Needs more kana first';
      return null;
    };
    const mode = why(cfg.mode) ? 'mix' : cfg.mode;
    return (
      <section className="b-screen" aria-label={`Lesson ${lesson}`}>
        <button className="ka-back" onClick={() => setView('path')}>
          <ChevronLeftIcon />
          <span>All lessons</span>
        </button>

        <div className="b-hero ka-lhero">
          <p className="b-kicker">Lesson {lesson}</p>
          <h2 className="jp">{L.title}</h2>
          <p>
            {p.total
              ? `${p.m} of ${p.total} ${special ? 'words' : 'kana'} mastered · ${p.seen - p.m} in progress · ${Math.round(
                  p.pct * 100
                )}% towards the next lesson`
              : 'Katakana only. Switch script to practise it.'}
          </p>
        </div>

        {!special && avail && (
          <section className="panel" aria-label="Kana in this lesson">
            <p className="ka-h">Tap a kana to hear it</p>
            <div className="ka-tiles flat">
              {chars.map((c) => (
                <button
                  key={c.id}
                  className={`ka-tile ${entryTier(c, sel)}`}
                  onClick={() => playKana(c, sel === 'k' ? 'k' : 'h')}
                  aria-label={`${c.romaji}, play sound`}
                >
                  <span className={`g jp${sel === 'b' && c.hiragana && c.katakana ? ' two' : ''}`}>
                    {scriptsFor(sel)
                      .map((s) => glyph(c, s))
                      .filter(Boolean)
                      .join(' ')}
                  </span>
                  <span className="r">{c.romaji}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {rules.length > 0 && (
          <section className="ka-rules" aria-label="Good to know">
            <p className="ka-h">Good to know</p>
            {rules.map((id) => (
              <RuleCard key={id} id={id} open={special && id === rules[0]} />
            ))}
          </section>
        )}

        {!avail ? (
          <section className="panel">
            <p className="ka-note">Extended katakana only exists in katakana, so there is nothing to practise in hiragana.</p>
            <button className="b-btn primary" onClick={() => updateCfg({ s: 'k' })}>
              Switch to Katakana
            </button>
          </section>
        ) : (
          <section className="panel b-panel" aria-label="Practice settings">
            {!special && (
              <div>
                <span className="lab ka-h">How do you want to practise?</span>
                <div className="ka-modes">
                  {MODES.map((m) => {
                    const blocked = why(m.v);
                    return (
                      <button
                        key={m.v}
                        className="ka-mode"
                        aria-pressed={String(mode === m.v)}
                        disabled={!!blocked}
                        onClick={() => updateCfg({ mode: m.v })}
                      >
                        <b>{m.label}</b>
                        <span>{blocked || m.note}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {special && (
              <p className="ka-note">
                A mix of reading and typing short words and sentences that use these rules. Long vowels, small っ and
                particles all count.
              </p>
            )}
            <div className="row">
              <span className="lab">Length</span>
              <SegmentedControl
                dataKey="kalen"
                value={String(cfg.len)}
                onChange={(v) => updateCfg({ len: Number(v) })}
                options={LEN_OPTS}
              />
            </div>
            {!special && (
              <p className="b-pool">
                {lesson > 1 && mode === 'mix'
                  ? 'About 70% this lesson, 30% earlier kana you found tricky.'
                  : 'Questions come from this lesson.'}
              </p>
            )}
            <button className="cta b-go" onClick={() => startLesson(lesson, special ? 'mix' : mode, cfg.len)}>
              Start practice
            </button>
          </section>
        )}
      </section>
    );
  };

  const resultScreen = () => {
    const r = result;
    if (!r) return null;
    const grade =
      r.acc >= 90
        ? 'すごい！ Outstanding'
        : r.acc >= 70
        ? 'よくできました Great work'
        : r.acc >= 50
        ? 'いい調子 Good effort'
        : 'がんばろう Keep going';
    return (
      <section className="b-screen" aria-label="Kana practice score">
        <div className="b-hero b-res">
          <p className="b-kicker">{r.label}</p>
          <div className="b-score jp">
            <span>{r.ok}</span>
            <small>/ {r.total}</small>
          </div>
          <p className="b-grade jp">{grade}</p>
          {r.to > r.from && <span className="b-badge">★ Lesson {r.to} unlocked</span>}
        </div>
        <div className="b-stats">
          <div className="b-stat">
            <b>{r.acc}%</b>
            <span>Accuracy</span>
          </div>
          <div className="b-stat">
            <b>{r.best}</b>
            <span>Best streak</span>
          </div>
          <div className="b-stat">
            <b>+{r.xp}</b>
            <span>XP</span>
          </div>
        </div>
        {r.missed.length > 0 && (
          <section className="panel" aria-label="Kana to review">
            <p className="b-missed-h">To review</p>
            <div className="b-missed">
              {r.missed.map((m) =>
                m.word ? (
                  <div className="b-miss" key={m.word.kana}>
                    <span className="w jp">{m.word.kana}</span>
                    <span className="r">{m.word.romaji}</span>
                    <span className="m">{m.word.meaning}</span>
                  </div>
                ) : (
                  <div className="b-miss" key={`${m.c.id}${m.s}`}>
                    <span className="w jp">{glyph(m.c, m.s)}</span>
                    <span className="r">{m.c.romaji}</span>
                    <span className="m">
                      {m.c.row} · {SCRIPT_KEY[m.s]}
                    </span>
                  </div>
                )
              )}
            </div>
          </section>
        )}
        {r.mixups.length > 0 && (
          <section className="panel" aria-label="Mix-ups">
            <p className="b-missed-h">Mix-ups this round</p>
            <div className="ka-mixes">
              {r.mixups.map((x) => {
                const a = BY_ID.get(x.shown);
                const b = BY_ID.get(x.chosen);
                if (!a || !b) return null;
                return (
                  <span className="ka-mix" key={x.k}>
                    <span className="jp">{glyph(a, x.s)}</span>
                    <ArrowRightIcon />
                    <span className="jp">{glyph(b, x.s)}</span>
                  </span>
                );
              })}
            </div>
            <p className="ka-note">The first kana is what you were asked, the second is what you picked.</p>
          </section>
        )}
        {r.missed.length === 0 && <p className="b-allright">No slips this round.</p>}
        <div className="b-actions">
          <button className="b-btn" onClick={() => setView(session && !session.review ? 'lesson' : 'path')}>
            {session && !session.review ? 'Lesson settings' : 'Back to path'}
          </button>
          <button
            className="b-btn primary"
            onClick={() => {
              setSession((s) => ({ ...s, id: Date.now() }));
              setView('session');
              window.scrollTo(0, 0);
            }}
          >
            <RetryIcon />
            Practice again
          </button>
        </div>
      </section>
    );
  };

  return (
    <main className="app ka-app" id="kaapp" ref={ref} hidden={!active}>
      <AppHeader
        logo="あ"
        sub={subText}
        onMenu={onGoMenu}
        menuBtnId="kaMenuBtn"
        hideMenu={view === 'session'}
      />
      {view === 'path' && pathScreen()}
      {view === 'chart' && chartScreen()}
      {view === 'lesson' && lessonScreen()}
      {view === 'result' && resultScreen()}
      {session && view === 'session' && (
        <KanaSession key={session.id} active={active} cfg={session} onDone={handleDone} onCancel={handleCancel} />
      )}
    </main>
  );
}
