import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { progressTracker } from '../utils/storage.js';
import {
  BY_ID,
  SCRIPT_KEY,
  buildQueue,
  buildReviewQueue,
  canListen,
  checkTyped,
  glyph,
  kana,
  makeQuestion,
  playKana,
  playText,
  refreshUnlocks,
  xpFor,
} from '../utils/kanaEngine.js';
import { ArrowRightIcon, CheckIcon, CloseIcon, SpeakerIcon } from './Icons.jsx';
import { HoldButton } from './SharedControls.jsx';

const CHEERS = ['Nice!', 'Yes!', 'Correct!', 'Spot on!', 'Sugoi!'];

const applyStats = (prev, results) => {
  let { ok, no, streak, best, xp } = prev;
  for (const r of results) {
    if (r.ok) {
      ok++;
      streak++;
      best = Math.max(best, streak);
      xp += xpFor(streak, r.typed);
    } else {
      no++;
      streak = 0;
    }
  }
  return { ok, no, streak, best, xp };
};

/* ---------- prompt shown on the card ---------- */
function Prompt({ q, onPlay }) {
  const p = q.prompt;
  if (p.type === 'audio') {
    return (
      <div className="ka-audio">
        <button className="ka-play" aria-label="Play the sound again" onClick={onPlay}>
          <SpeakerIcon />
        </button>
        <span>Tap to hear it again</span>
      </div>
    );
  }
  if (p.type === 'romaji') return <div className="ka-romaji">{p.text}</div>;
  const n = [...p.text].length;
  const cls = p.type === 'word' ? (n <= 4 ? 'w1' : n <= 8 ? 'w2' : 'w3') : n === 1 ? 'g1' : 'g2';
  return <div className={`ka-glyph jp ${cls}`}>{p.text}</div>;
}

/* ---------- matching board ---------- */
function MatchBoard({ q, onDone }) {
  const [sel, setSel] = useState(null); /* { side, id } */
  const [done, setDone] = useState(() => new Set());
  const [flash, setFlash] = useState(null);
  const slips = useRef(new Set());
  const locked = useRef(false);
  const cb = useRef(onDone);
  useEffect(() => {
    cb.current = onDone;
  });

  useEffect(() => {
    if (done.size !== q.pairs.length) return undefined;
    const t = setTimeout(() => cb.current(q.pairs.map((p) => ({ p, ok: !slips.current.has(p.id) }))), 420);
    return () => clearTimeout(t);
  }, [done, q]);

  const tap = (side, id) => {
    if (done.has(id) || locked.current) return;
    if (!sel || sel.side === side) {
      setSel(sel && sel.side === side && sel.id === id ? null : { side, id });
      return;
    }
    const left = side === 'l' ? id : sel.id;
    const right = side === 'r' ? id : sel.id;
    if (left === right) {
      const next = new Set(done).add(left);
      if (next.size === q.pairs.length) locked.current = true;
      setDone(next);
      setSel(null);
    } else {
      slips.current.add(left);
      setFlash({ l: left, r: right });
      setSel(null);
      setTimeout(() => setFlash(null), 380);
    }
  };

  const state = (side, id) => {
    if (done.has(id)) return ' done';
    if (flash && flash[side] === id) return ' bad';
    if (sel && sel.side === side && sel.id === id) return ' on';
    return '';
  };

  return (
    <div className="ka-match" role="group" aria-label="Matching board">
      <div className="ka-mcol">
        {q.lefts.map((p) => (
          <button
            key={p.id + p.s}
            className={`ka-mt jp${state('l', p.id)}`}
            disabled={done.has(p.id)}
            onClick={() => tap('l', p.id)}
          >
            {p.left}
          </button>
        ))}
      </div>
      <div className="ka-mcol">
        {q.rights.map((p) => (
          <button
            key={p.id + p.s}
            className={`ka-mt${state('r', p.id)}`}
            disabled={done.has(p.id)}
            onClick={() => tap('r', p.id)}
          >
            {p.right}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- the session ---------- */
export function KanaSession({ active, cfg, onDone, onCancel }) {
  const maxLesson = cfg.review ? kana.unlocked() : cfg.focus;
  const ctx = useMemo(() => ({ maxLesson }), [maxLesson]);

  const queueRef = useRef(null);
  if (!queueRef.current) {
    queueRef.current = cfg.review ? buildReviewQueue(cfg) : buildQueue(cfg);
  }
  const t0 = useRef(Date.now());
  const missed = useRef(new Map());
  const slipsLog = useRef([]);
  const inputRef = useRef(null);
  const nextRef = useRef(null);

  const [idx, setIdx] = useState(0);
  const [total, setTotal] = useState(queueRef.current.length);
  const [q, setQ] = useState(() => makeQuestion(queueRef.current[0], ctx));
  const [phase, setPhase] = useState('ask');
  const [fb, setFb] = useState(null);
  const [typed, setTyped] = useState('');
  const [stats, setStats] = useState({ ok: 0, no: 0, streak: 0, best: 0, xp: 0 });

  const record = (id, s, d, ok) => {
    kana.rec(id, s, d, ok);
    progressTracker.rec('a', `${id}:${s}`, 5, ok, s);
  };

  const finish = useCallback(
    (st) => {
      const done = st.ok + st.no;
      if (!done) {
        onCancel();
        return;
      }
      const before = kana.unlocked();
      kana.addXp(st.xp);
      progressTracker.session('a', {
        ok: st.ok,
        no: st.no,
        skip: 0,
        best: st.best,
        ms: Date.now() - t0.current,
      });
      const after = refreshUnlocks(cfg.sel);
      const tally = new Map();
      for (const x of slipsLog.current) tally.set(x.k, { ...x, n: (tally.get(x.k)?.n || 0) + 1 });
      onDone({
        ...st,
        total: done,
        acc: Math.round((st.ok / done) * 100),
        missed: [...missed.current.values()],
        mixups: [...tally.values()].sort((a, b) => b.n - a.n).slice(0, 4),
        from: before,
        to: after,
        label: cfg.label,
      });
    },
    [cfg, onCancel, onDone]
  );

  const submit = (res) => {
    if (phase !== 'ask') return;
    const ok = !!res.ok;
    const id = q.c ? q.c.id : q.spec.id;
    record(id, q.s, q.d, ok);
    const next = applyStats(stats, [{ ok, typed: q.kind === 'type' }]);
    setStats(next);
    if (!ok) {
      if (q.word) missed.current.set(q.spec.id + q.s, { word: q.word });
      else if (q.c) missed.current.set(`${q.c.id}|${q.s}`, { c: q.c, s: q.s });
      if (q.kind === 'mc' && q.c && res.chosenId) {
        kana.logConfusion(q.c.id, res.chosenId, q.s);
        slipsLog.current.push({ k: `${q.c.id}>${res.chosenId}|${q.s}`, shown: q.c.id, chosen: res.chosenId, s: q.s });
      }
      if (!q.spec.retry && queueRef.current.length < Math.ceil(cfg.len * 1.5)) {
        const at = Math.min(queueRef.current.length, idx + 4);
        queueRef.current.splice(at, 0, { ...q.spec, retry: true });
        setTotal(queueRef.current.length);
      }
    }
    setFb({ ok, picked: res.picked, typed: res.typed, gain: next.xp - stats.xp, streak: next.streak, dk: res.dk });
    setPhase('fb');
  };

  const matchDone = useCallback(
    (results) => {
      if (phase !== 'ask') return;
      for (const r of results) record(r.p.id, r.p.s, 'r', r.ok);
      const next = applyStats(stats, results.map((r) => ({ ok: r.ok, typed: false })));
      setStats(next);
      for (const r of results) {
        if (!r.ok) missed.current.set(`${r.p.id}|${r.p.s}`, { c: r.p.c, s: r.p.s });
      }
      setFb({
        ok: results.every((r) => r.ok),
        match: results,
        gain: next.xp - stats.xp,
        streak: next.streak,
      });
      setPhase('fb');
    },
    [phase, stats]
  );

  const advance = useCallback(() => {
    if (phase !== 'fb') return;
    const n = idx + 1;
    if (n >= queueRef.current.length) {
      finish(stats);
      return;
    }
    setIdx(n);
    setQ(makeQuestion(queueRef.current[n], ctx));
    setPhase('ask');
    setFb(null);
    setTyped('');
  }, [phase, idx, ctx, finish, stats]);

  const stopSpeech = () => {
    try {
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  };

  /* sound: auto-play listening prompts, and read the answer out after a slip */
  useEffect(() => {
    if (!active) {
      stopSpeech();
      return;
    }
    if (q.prompt && q.prompt.type === 'audio' && phase === 'ask') playKana(q.c, q.s);
  }, [q, active, phase]);

  useEffect(() => {
    if (phase !== 'fb' || !active || !fb || fb.ok || fb.match) return;
    if (q.word) playText(q.word.kana);
    else if (q.c) playKana(q.c, q.s);
  }, [phase, fb, q, active]);

  useEffect(() => {
    if (!active) return;
    if (phase === 'ask' && q.kind === 'type') inputRef.current?.focus({ preventScroll: true });
    if (phase === 'fb') nextRef.current?.focus({ preventScroll: true });
  }, [phase, q, active]);

  /* keyboard: 1-4 pick an answer, Enter or Space moves on */
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase === 'fb' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        advance();
        return;
      }
      if (phase === 'ask' && q.kind === 'mc' && /^[1-9]$/.test(e.key)) {
        const o = q.options[Number(e.key) - 1];
        if (o) submit({ ok: o.ok, chosenId: o.id, picked: o.label });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const checkType = (dk) => {
    if (dk) {
      submit({ ok: false, typed: '', dk: true });
      return;
    }
    if (!typed.trim()) return;
    submit({ ok: checkTyped(q, typed), typed: typed.trim() });
  };

  /* what to show once an answer is in */
  const reveal = () => {
    if (!fb) return null;
    if (fb.match) {
      const slips = fb.match.filter((r) => !r.ok);
      return (
        <div className="ka-rev-list">
          {slips.length ? (
            slips.map((r) => (
              <div className="ka-rev-row" key={r.p.id + r.p.s}>
                <span className="g jp">{r.p.left}</span>
                <span className="r">{r.p.right}</span>
              </div>
            ))
          ) : (
            <p className="ka-perfect">Every pair on the first try.</p>
          )}
        </div>
      );
    }
    if (q.c && !q.word) {
      const c = q.c;
      const other = q.s === 'h' ? 'k' : 'h';
      const ex = c.example_words && c.example_words[SCRIPT_KEY[q.s]];
      const conf = ((c.confusable_with && c.confusable_with[SCRIPT_KEY[q.s]]) || [])
        .map((id) => BY_ID.get(id))
        .filter(Boolean);
      return (
        <>
          <div className="ka-rev">
            <span className="g jp">{glyph(c, q.s)}</span>
            {glyph(c, other) && q.mode === 'switch' && <span className="g jp alt">{glyph(c, other)}</span>}
            <span className="r">{c.romaji}</span>
            <button className="ka-mini" aria-label="Play the sound" onClick={() => playKana(c, q.s)}>
              <SpeakerIcon />
            </button>
          </div>
          {!fb.ok && ex && (
            <p className="ka-ex">
              <span className="jp">{ex.word}</span> · {ex.reading} · {ex.meaning}
            </p>
          )}
          {!fb.ok && conf.length > 0 && (
            <p className="ka-ex">
              Easy to mix up with{' '}
              {conf.map((e) => (
                <span className="ka-chipk" key={e.id}>
                  <span className="jp">{glyph(e, q.s) || glyph(e, 'k')}</span> {e.romaji}
                </span>
              ))}
            </p>
          )}
        </>
      );
    }
    return (
      <>
        <div className="ka-rev wordy">
          <span className="g jp">{q.word.kana}</span>
          <span className="r">{q.word.romaji}</span>
          {canListen && (
            <button className="ka-mini" aria-label="Play the sound" onClick={() => playText(q.word.kana)}>
              <SpeakerIcon />
            </button>
          )}
        </div>
        {q.word.meaning && <p className="ka-ex">{q.word.meaning}</p>}
      </>
    );
  };

  const last = idx + 1 >= queueRef.current.length;
  const pct = Math.round((idx / Math.max(1, total)) * 100);

  return (
    <section className="b-screen ka-session" aria-label="Kana practice session">
      <div className="ka-top">
        <HoldButton
          className="b-btn ka-end"
          onComplete={() => {
            stopSpeech();
            finish(stats);
          }}
          icon={<CloseIcon size={16} strokeWidth={3} />}
          label="End"
          ariaLabel="End session and see my score. Press and hold to confirm."
          hint="Press and hold to end"
          hintAlign="left"
        />
        <div className="ka-prog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <i style={{ width: `${pct}%` }} />
        </div>
        <span className="ka-count">
          {Math.min(idx + 1, total)}/{total}
        </span>
      </div>

      <div className="b-hud" aria-live="polite">
        <div className="b-chip ok">
          <b>{stats.ok}</b>
          <span>Correct</span>
        </div>
        <div className="b-chip no">
          <b>{stats.no}</b>
          <span>Wrong</span>
        </div>
        <div className="b-chip st">
          <b>{stats.streak}</b>
          <span>Streak</span>
        </div>
        <div className="b-chip">
          <b>{stats.xp}</b>
          <span>XP</span>
        </div>
      </div>

      <div key={q.key} className="b-card ka-card in">
        <p className="b-q">{q.ask}</p>
        {q.kind === 'match' ? null : <Prompt q={q} onPlay={() => playKana(q.c, q.s)} />}
        {q.kind === 'match' && phase === 'ask' && <MatchBoard q={q} onDone={matchDone} />}
        {q.kind === 'match' && phase === 'fb' && <p className="ka-perfect">Board cleared.</p>}
      </div>

      {q.kind === 'mc' && (
        <div className="ka-opts" role="group" aria-label="Answers">
          {q.options.map((o, i) => {
            let st = '';
            if (phase === 'fb') st = o.ok ? ' good' : fb && fb.picked === o.label ? ' bad' : ' dim';
            return (
              <button
                key={o.label + i}
                className={`ka-opt${q.optionsJp || q.mode === 'word' ? ' jp' : ''}${st}`}
                disabled={phase !== 'ask'}
                onClick={() => submit({ ok: o.ok, chosenId: o.id, picked: o.label })}
              >
                <kbd className="ka-key">{i + 1}</kbd>
                <span>{o.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {q.kind === 'type' && phase === 'ask' && (
        <form
          className="b-answer"
          onSubmit={(e) => {
            e.preventDefault();
            checkType(false);
          }}
        >
          <input
            ref={inputRef}
            className="b-input"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder="Type the romaji"
            aria-label="Type the answer in romaji"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          <div className="b-actions">
            <button type="button" className="b-btn" onClick={() => checkType(true)}>
              I don&apos;t know
            </button>
            <button type="submit" className="b-btn primary" disabled={!typed.trim()}>
              Check
            </button>
          </div>
        </form>
      )}

      {phase === 'fb' && fb && (
        <div className={`ka-fb ${fb.ok ? 'good' : 'bad'}`} role="status">
          <div className="ka-fb-head">
            <span className="ka-fb-ico" aria-hidden="true">
              {fb.ok ? <CheckIcon size={20} /> : <CloseIcon size={20} />}
            </span>
            <div>
              <b>
                {fb.match
                  ? fb.ok
                    ? 'Perfect board!'
                    : 'Board cleared'
                  : fb.ok
                  ? CHEERS[(idx + stats.ok) % CHEERS.length]
                  : fb.dk
                  ? 'Here it is'
                  : 'Not quite'}
              </b>
              <small>
                {fb.gain > 0 ? `+${fb.gain} XP` : 'No XP this time'}
                {fb.ok && fb.streak >= 3 ? ` · ${fb.streak} in a row` : ''}
              </small>
            </div>
          </div>
          {!fb.ok && fb.typed && (
            <p className="ka-ex">
              You typed <s>{fb.typed}</s>
            </p>
          )}
          {!fb.ok && !fb.typed && fb.picked && !fb.match && (
            <p className="ka-ex">
              You picked <s className={q.optionsJp ? 'jp' : ''}>{fb.picked}</s>
            </p>
          )}
          {reveal()}
          <button className="fb-next ka-next" ref={nextRef} onClick={advance}>
            {last ? 'See my score' : 'Next'}
            <ArrowRightIcon />
          </button>
        </div>
      )}

      <p className="kbd-hint">
        <span className="kbd-only">
          {q.kind === 'mc' ? 'Press 1 to 4 to answer, ' : ''}Enter or Space for the next one.
        </span>
      </p>
    </section>
  );
}
