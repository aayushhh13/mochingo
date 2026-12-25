import React, { useEffect, useRef, useState } from 'react';
import { useInert } from '../hooks/useInert.js';
import { CARDS } from '../data/vocabData.js';
import { BUMPO_WORDS, FORMS_MAP } from '../data/bumpoData.js';
import { findKanjiBashWord, countKanjiBashByLevel } from '../utils/kanjiBank.js';
import { DAY_MS, downloadProgressJson, progressTracker, store } from '../utils/storage.js';
import { DeskNavIcon } from './DeskHub.jsx';
import { AppHeader } from './SharedControls.jsx';
import { EmptyRow, StateMessage } from './States.jsx';
import { StreakPanel } from './Streak.jsx';
import { levelLabel, useLevel } from '../utils/level.js';
import { RoadmapProgress } from '../features/roadmap/RoadmapProgress.jsx';
import { RANKED_TOTALS } from '../data/rankedTotals.js';

const byVocabId = new Map(CARDS.map((c) => [c.id, c]));
const NAMES = { v: 'Vocab Bash', k: 'Kanji Bash', p: 'Bumpo Bash', a: 'Kana Practice', m: 'Mock Test', q: 'Mochi Quiz' };
const DAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const fmt = (n) => n.toLocaleString('en-US');
const pct = (a, b) => (b ? Math.min(100, (a / b) * 100) : 0);
const accStr = (o) => (o.a ? Math.round((o.c / o.a) * 100) + '%' : '–');

const vocabPoolCount = (l) => CARDS.filter((c) => c.lvl === l).length;
const bumpoPairCount = (l) =>
  BUMPO_WORDS.filter((e) => e.lvl === l).reduce((n, e) => n + Object.keys(e.f).length, 0);
const bumpoFormName = (k) => (FORMS_MAP.get(k) || { name: k }).name;
const findBumpo = (id) => BUMPO_WORDS.find((e) => e.id === id);

/* Ranked Mock Test or Mochi Quiz attempts. Practice only runs are never stored here. */
function RankedCard({ kind, title, jp, noun, totals }) {
  const list = progressTracker.ranked(kind);
  const average = (rows) =>
    rows.length ? Math.round(rows.reduce((n, r) => n + (r.got / r.max) * 100, 0) / rows.length) + '%' : '–';
  const covered = new Set(list.map((r) => r.id)).size;
  const all = Object.values(totals).reduce((n, v) => n + v, 0);
  return (
    <section className="panel gp-card" aria-label={`Ranked ${title}`}>
      <div className="gp-h">
        <h3>
          <span className="gp-ico jp" aria-hidden="true">
            {jp}
          </span>
          {title}
        </h3>
        <span>{average(list)} average</span>
      </div>
      <div className="gp-mini">
        <div>
          <b>{covered}</b>
          <span>
            {noun} of {all}
          </span>
        </div>
        <div>
          <b>{list.length}</b>
          <span>attempts</span>
        </div>
        <div>
          <b>{list.length ? Math.round(Math.max(...list.map((r) => (r.got / r.max) * 100))) + '%' : '–'}</b>
          <span>best score</span>
        </div>
      </div>
      {[5, 4, 3, 2].map((n) => {
        const rows = list.filter((r) => r.lvl === `N${n}`);
        const done = new Set(rows.map((r) => r.id)).size;
        return (
          <div className="gp-lv" key={n}>
            <div className="l">
              <span>N{n}</span>
              <span>
                {done} of {totals[n]} {noun} · {average(rows)} average
              </span>
            </div>
            <div className="gp-track" role="img" aria-label={`${done} of ${totals[n]} ${noun} attempted`}>
              <i style={{ width: `${pct(done, totals[n])}%` }}></i>
            </div>
          </div>
        );
      })}
    </section>
  );
}

/* Every ranked practice in one place, for one JLPT level at a time */
function RankedTracker({ modes, onStart }) {
  const level = useLevel();
  const [lv, setLv] = useState(() => +level || 5);
  const exam = (kind, title, jp, noun, go) => {
    const rows = progressTracker.ranked(kind).filter((r) => r.lvl === `N${lv}`);
    const done = new Set(rows.map((r) => r.id)).size;
    const all = RANKED_TOTALS[kind][lv];
    return { title, jp, go, note: `${done} of ${all} ${noun}`, part: pct(done, all), score: rows.length ? Math.round(rows.reduce((n, r) => n + (r.got / r.max) * 100, 0) / rows.length) + '%' : '–' };
  };
  const list = [
    exam('m', 'Mock Tests', '✓', 'tests', 'mock'),
    exam('q', 'Mochi Quiz', '?', 'quizzes', 'quiz'),
    ...modes.map(({ mode, title, jp, pool }) => {
      const o = progressTracker.stats(mode).lv[lv];
      const all = pool(lv);
      return { title, jp, go: { v: 'vbash', k: 'bash', p: 'bumpo' }[mode], note: `${fmt(o.items)} of ${fmt(all)} tried`, part: pct(o.items, all), score: accStr(o) };
    }),
  ];
  return (
    <section className="panel gp-card rm-look" aria-label="Ranked tracker">
      <div className="gp-h">
        <h3>Ranked tracker</h3>
        <div className="rt-lv" role="group" aria-label="JLPT level">
          {[5, 4, 3, 2].map((n) => (
            <button key={n} aria-pressed={lv === n} onClick={() => setLv(n)}>
              N{n}
            </button>
          ))}
        </div>
      </div>
      <div>
        {list.map((r) => (
          <div className="rt-row" key={r.title}>
            <span className="gp-ico jp" aria-hidden="true">
              {r.jp}
            </span>
            <span>
              {r.title}
              <small>{r.note}</small>
            </span>
            <span className="rt-bar" aria-hidden="true">
              <i style={{ width: `${r.part}%` }} />
            </span>
            <b className="num">{r.score}</b>
            <button onClick={() => onStart(r.go)} aria-label={`Play ${r.title}`}>
              Play
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProgressPage({ active, onGoMenu, onStart }) {
  const level = useLevel();
  const ref = useRef(null);
  useInert(ref, !active);
  const [, setResetTick] = useState(0);

  useEffect(() => {
    if (active) {
      window.scrollTo(0, 0);
    }
  }, [active]);

  const [tab, setTab] = useState(() => store.get('mc:prtab', 'jlpt'));
  const pick = (v) => {
    store.set('mc:prtab', v);
    setTab(v);
  };
  const tabs = (
    <div className="pr-tabs" role="tablist" aria-label="My Progress">
      {[
        ['jlpt', 'JLPT Progress'],
        ['road', 'Roadmap Progress'],
      ].map(([v, label]) => (
        <button key={v} role="tab" aria-selected={tab === v} onClick={() => pick(v)}>
          <DeskNavIcon name={v === 'road' ? 'roadmap' : 'jlpt'} />
          {label}
        </button>
      ))}
    </div>
  );

  const total = progressTracker.total();
  const streak = progressTracker.streak();
  const playBash = () => onStart('vbash');
  const days = progressTracker.days(14);
  const maxDay = Math.max(5, ...days.map((d) => d.a));
  const total14 = days.reduce((n, d) => n + d.a, 0);

  const bashModes = [
    { mode: 'v', title: 'Vocab Bash', jp: 'あ', pool: vocabPoolCount },
    { mode: 'k', title: 'Kanji Bash', jp: '打', pool: countKanjiBashByLevel },
    { mode: 'p', title: 'Bumpo Bash', jp: '文', pool: bumpoPairCount },
  ];

  const weakVocab = progressTracker
    .weak('v', 8)
    .map((x) => {
      const c = byVocabId.get(x.id);
      if (!c) return null;
      return {
        key: `v-${x.id}`,
        w: c.kanji || c.kana,
        sub: (c.kanji ? c.kana.split('/')[0] + ' · ' : '') + c.en,
        r: `${x.c}/${x.a}`,
        bad: true,
      };
    })
    .filter(Boolean);

  const weakKanji = progressTracker.weak('k', 8).map((x) => {
    const e = findKanjiBashWord(x.id);
    return {
      key: `k-${x.id}`,
      w: x.id,
      sub: e ? `${e.defs[0].r.split('/')[0]} · ${e.defs[0].m}` : '',
      r: `${x.c}/${x.a}`,
      bad: true,
    };
  });

  const weakForms = progressTracker
    .subs('p')
    .filter((x) => x.a >= 4)
    .sort((a, b) => a.c / a.a - b.c / b.a)
    .slice(0, 5)
    .map((x) => ({
      key: `pf-${x.k}`,
      w: bumpoFormName(x.k),
      sub: `${x.a} tries`,
      r: `${Math.round((x.c / x.a) * 100)}%`,
      bad: x.c / x.a < 0.7,
    }));

  const weakBumpo = progressTracker
    .weak('p', 6)
    .map((x) => {
      const [id, f] = x.id.split('|');
      const e = findBumpo(id);
      if (!e) return null;
      return {
        key: `p-${x.id}`,
        w: e.w,
        sub: bumpoFormName(f),
        r: `${x.c}/${x.a}`,
        bad: true,
      };
    })
    .filter(Boolean);

  /* Review due: words whose saved review time has arrived (spaced repetition) */
  const dueLabel = (x, now) =>
    !x.ivl ? 'missed' : now - x.due >= DAY_MS ? `${Math.floor((now - x.due) / DAY_MS)}d late` : 'due';
  const dueGroup = (mode, title, toRow) => {
    const now = Date.now();
    const all = progressTracker.due(mode, now);
    const week = progressTracker.dueCount(mode, now + 7 * DAY_MS) - all.length;
    const rows = all
      .slice(0, 6)
      .map((x) => {
        const row = toRow(x);
        return row && { ...row, key: `d-${mode}-${x.id}`, r: dueLabel(x, now), bad: !x.ivl };
      })
      .filter(Boolean);
    return { title, count: all.length, week, rows };
  };
  const dueGroups = [
    dueGroup('v', 'Vocab Bash', (x) => {
      const c = byVocabId.get(x.id);
      return c && { w: c.kanji || c.kana, sub: (c.kanji ? c.kana.split('/')[0] + ' · ' : '') + c.en };
    }),
    dueGroup('k', 'Kanji Bash', (x) => {
      const e = findKanjiBashWord(x.id);
      return { w: x.id, sub: e ? `${e.defs[0].r.split('/')[0]} · ${e.defs[0].m}` : '' };
    }),
    dueGroup('p', 'Bumpo Bash', (x) => {
      const [id, f] = x.id.split('|');
      const e = findBumpo(id);
      return e && { w: e.w, sub: bumpoFormName(f) };
    }),
  ];
  const dueTotal = dueGroups.reduce((n, g) => n + g.count, 0);

  const weakGroups = [
    { title: 'Vocab to review', rows: weakVocab },
    { title: 'Kanji words to review', rows: weakKanji },
    { title: 'Bumpo forms to practise', rows: weakForms },
    { title: 'Bumpo words to review', rows: weakBumpo },
  ].filter((g) => g.rows.length > 0);

  const recentSessions = progressTracker.sessions(8);

  const handleReset = () => {
    if (
      window.confirm(
        'Clear all ranked progress on this device (and in your account, if you are signed in), including ranked mock tests, quizzes and your streak? Your flashcard "known" marks stay.'
      )
    ) {
      progressTracker.reset();
      setResetTick((t) => t + 1);
    }
  };

  if (tab === 'road')
    return (
      <main className="app gp" id="prapp" ref={ref} hidden={!active}>
        <AppHeader logo="進" sub="My Progress" onMenu={onGoMenu} menuBtnId="gpMenuBtn" />
        {tabs}
        <RoadmapProgress onStart={onStart} />
      </main>
    );

  // Nothing ranked yet: one clear first step instead of a page of zeros
  if (!total.a && !recentSessions.length) {
    return (
      <main className="app gp" id="prapp" ref={ref} hidden={!active}>
        <AppHeader logo="進" sub="My Progress" onMenu={onGoMenu} menuBtnId="gpMenuBtn" />
        {tabs}
        <StateMessage
          title="Your first round goes here"
          text="Play one round and this page fills up with your scores, your accuracy and the words to review."
          className="state-card"
        >
          <button className="d-btn" onClick={playBash}>
            Start Vocab Bash {levelLabel(level)}
          </button>
          <button className="state-link" onClick={() => onStart('quiz')}>
            Try a Mochi Quiz
          </button>
        </StateMessage>
        {streak.best > 0 && <StreakPanel />}
      </main>
    );
  }

  return (
    <main className="app gp" id="prapp" ref={ref} hidden={!active}>
      <AppHeader
        logo="進"
        sub="My Progress"
        onMenu={onGoMenu}
        menuBtnId="gpMenuBtn"
      />
      {tabs}

      <StreakPanel />

      <RankedTracker modes={bashModes} onStart={onStart} />

      <section className="gp-hero" aria-label="Summary">
        <div className="gp-stat">
          <b id="gpToday">{fmt(total.today)}</b>
          <span>Answers today</span>
        </div>
        <div className="gp-stat">
          <b id="gpAns">{fmt(total.a)}</b>
          <span>Total answers</span>
        </div>
        <div className="gp-stat">
          <b id="gpAcc">{total.a ? Math.round((total.c / total.a) * 100) + '%' : '–'}</b>
          <span>Accuracy</span>
        </div>
      </section>

      <div className="gp-grid gp-exams">
        <RankedCard kind="m" title="Mock Tests" jp="✓" noun="tests" totals={RANKED_TOTALS.m} />
        <RankedCard kind="q" title="Mochi Quiz" jp="?" noun="quizzes" totals={RANKED_TOTALS.q} />
      </div>

      <p className="gp-key">
        <span>
          <i className="m"></i>Mastered
        </span>
        <span>
          <i className="f"></i>Familiar
        </span>
        <span>
          <i className="l"></i>Learning
        </span>{' '}
        <small>Right answers in a row build a word up; a slip sets it back.</small>
      </p>

      <div className="gp-grid" id="gpBash">
        {bashModes.map(({ mode, title, jp, pool }) => {
          const s = progressTracker.stats(mode);
          const tot = [5, 4, 3, 2].reduce((n, l) => n + pool(l), 0);
          return (
            <section className="panel gp-card" key={mode}>
              <div className="gp-h">
                <h3>
                  <span className="gp-ico jp" aria-hidden="true">
                    {jp}
                  </span>
                  {title}
                </h3>
                <span>{accStr(s.all)} accuracy</span>
              </div>
              <div className="gp-mini">
                <div>
                  <b>{fmt(s.all.items)}</b>
                  <span>tried of {fmt(tot)}</span>
                </div>
                <div>
                  <b>{fmt(s.all.m)}</b>
                  <span>mastered</span>
                </div>
                <div>
                  <b>{fmt(s.all.a)}</b>
                  <span>answers</span>
                </div>
              </div>
              {[5, 4, 3, 2].map((n) => {
                const o = s.lv[n];
                const p = pool(n);
                return (
                  <div className="gp-lv" key={`${mode}-${n}`}>
                    <div className="l">
                      <span>N{n}</span>
                      <span>
                        {fmt(o.items)} of {fmt(p)} tried · {fmt(o.m)} mastered · {accStr(o)}
                      </span>
                    </div>
                    <div
                      className="gp-stack"
                      role="img"
                      aria-label={`${o.m} mastered, ${o.f} familiar, ${o.l} learning, of ${p}`}
                    >
                      <i className="m" style={{ width: `${pct(o.m, p)}%` }}></i>
                      <i className="f" style={{ width: `${pct(o.f, p)}%` }}></i>
                      <i className="l" style={{ width: `${pct(o.l, p)}%` }}></i>
                    </div>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>

      <section className="panel gp-card" aria-label="Activity">
        <div className="gp-h">
          <h3>Last 14 days</h3>
          <span id="gpChartSub">
            {total14 ? `${fmt(total14)} answers in 14 days` : 'No answers yet'}
          </span>
        </div>
        <div className="gp-chart" id="gpChart">
          {days.map((d, i) => {
            const h = (d.a / maxDay) * 100;
            const ok = d.a ? (d.c / d.a) * 100 : 0;
            return (
              <div
                key={d.key}
                className={`gp-col${i === days.length - 1 ? ' today' : ''}`}
                title={`${d.key}: ${d.c} right of ${d.a}`}
              >
                <div className="gp-bar" style={{ height: `${h}%` }}>
                  {!d.a && <b></b>}
                  <i className="w" style={{ height: `${d.a ? 100 - ok : 0}%` }}></i>
                  <i className="r" style={{ height: `${ok}%` }}></i>
                </div>
                <span>{DAY_NAMES[d.dow]}</span>
                <small>{d.d}</small>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel gp-card" aria-label="Review due">
        <div className="gp-h">
          <h3>Review due</h3>
          <span>{dueTotal ? `${fmt(dueTotal)} due now` : 'Nothing due'}</span>
        </div>
        <div id="gpDue">
          {dueTotal ? (
            dueGroups
              .filter((g) => g.count > 0)
              .map((g) => (
                <div className="gp-wk" key={g.title}>
                  <h4>
                    {g.title} · {fmt(g.count)} due
                    {g.week > 0 ? ` · ${fmt(g.week)} more this week` : ''}
                  </h4>
                  {g.rows.map((it) => (
                    <div className="gp-it" key={it.key}>
                      <span className="w jp">{it.w}</span>
                      <span className="s">{it.sub}</span>
                      <span className={`r${it.bad ? ' bad' : ''}`}>{it.r}</span>
                    </div>
                  ))}
                </div>
              ))
          ) : (
            <EmptyRow mood="rest" action="Practise anyway" onAction={playBash}>
              Nothing to review right now. Words come back here when it’s time.
            </EmptyRow>
          )}
          {dueTotal > 0 && (
            <p className="gp-empty" style={{ marginTop: 8 }}>
              Start an Endless Bash run and due words are shown first.
            </p>
          )}
        </div>
      </section>

      <section className="panel gp-card" aria-label="Needs review">
        <div className="gp-h">
          <h3>Needs review</h3>
        </div>
        <div id="gpWeak">
          {weakGroups.length ? (
            weakGroups.map((grp) => (
              <div className="gp-wk" key={grp.title}>
                <h4>{grp.title}</h4>
                {grp.rows.map((it) => (
                  <div className="gp-it" key={it.key}>
                    <span className="w jp">{it.w}</span>
                    <span className="s">{it.sub}</span>
                    <span className={`r${it.bad ? ' bad' : ''}`}>{it.r}</span>
                  </div>
                ))}
              </div>
            ))
          ) : (
            <EmptyRow action="Play a round" onAction={playBash}>
              No tricky words so far. The ones you miss will wait here.
            </EmptyRow>
          )}
        </div>
      </section>

      <section className="panel gp-card" aria-label="Recent rounds">
        <div className="gp-h">
          <h3>Recent rounds</h3>
        </div>
        <div id="gpSes">
          {recentSessions.length ? (
            recentSessions.map((s, idx) => {
              const tot = s.ok + s.no;
              const d = new Date(s.t);
              const sec = Math.round((s.ms || 0) / 1000);
              return (
                <div className="gp-s" key={`${s.t}-${idx}`}>
                  <span className="m">{NAMES[s.m] || s.m}</span>
                  <span className="t">
                    {d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ·{' '}
                    {d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="sc">
                    <b>
                      {s.ok}/{tot}
                    </b>{' '}
                    · {tot ? Math.round((s.ok / tot) * 100) : 0}%
                    {sec
                      ? ` · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
                      : ''}
                  </span>
                </div>
              );
            })
          ) : (
            <EmptyRow action="Play a round" onAction={playBash}>
              Your finished rounds will be listed here.
            </EmptyRow>
          )}
        </div>
      </section>

      <div className="gp-data">
        <button className="b-btn" id="gpExport" onClick={downloadProgressJson}>
          Download my progress
        </button>
        <button className="b-btn" id="gpReset" onClick={handleReset}>
          Clear ranked progress
        </button>
      </div>
      <p className="gp-note">
        Your progress is saved to your account. You can also download a copy to keep.
      </p>
    </main>
  );
}
