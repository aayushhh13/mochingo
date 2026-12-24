import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { store, progressTracker } from '../utils/storage.js';
import { shuffle, toKana, norm } from '../utils/japanese.js';
import { fitScope, useLevel } from '../utils/level.js';
import { reinsertSoon, spreadSameId, srsCounts, srsOrder } from '../utils/srsQueue.js';

export function useBashEngine({
  active,
  cfgKey,
  bestKey,
  defaultCfg,
  modeCode,
  getPool,
  isCorrect,
  getRecordInfo,
  onSessionLogMeta,
}) {
  const scope = useLevel();
  const [saved, setCfg] = useState(() =>
    Object.assign({}, defaultCfg, store.get(cfgKey, {}))
  );
  // the saved choices, kept inside the level picked in the JLPT menu
  const cfg = useMemo(() => fitScope(saved, scope), [saved, scope]);
  const [best, setBest] = useState(() =>
    store.get(bestKey, { correct: 0, streak: 0 })
  );
  const [screen, setScreen] = useState('setup');
  const [gameState, setGameState] = useState(null);
  const [inputVal, setInputVal] = useState('');
  const [inputTone, setInputTone] = useState('');
  const [shaking, setShaking] = useState(false);
  const [cardInKey, setCardInKey] = useState(0);
  const [bumpOkKey, setBumpOkKey] = useState(0);
  const [bumpNoKey, setBumpNoKey] = useState(0);
  const [hintText, setHintText] = useState('');
  const [hintUsed, setHintUsed] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [resultData, setResultData] = useState(null);

  const inputRef = useRef(null);
  const nextBtnRef = useRef(null);
  const lockUntilRef = useRef(0);
  const stRef = useRef(null);
  const cfgRef = useRef(cfg);
  const onSessionLogMetaRef = useRef(onSessionLogMeta);
  const shakeTimerRef = useRef(null);

  cfgRef.current = cfg;
  const getRecordInfoRef = useRef(getRecordInfo);
  getRecordInfoRef.current = getRecordInfo;

  /* Endless runs use spaced repetition: due words first, missed words back soon.
     Runs with a set length (10, 25) stay random. */
  const orderQueue = useCallback(
    (list) => {
      const info = (it) => getRecordInfoRef.current(it);
      return spreadSameId(
        srsOrder(list, (it) => progressTracker.get(modeCode, info(it).id)),
        (it) => info(it).id
      );
    },
    [modeCode]
  );
  onSessionLogMetaRef.current = onSessionLogMeta;

  const updateCfg = useCallback(
    (key, value) => {
      const next = { ...saved, [key]: value };
      setCfg(next);
      store.set(cfgKey, next);
    },
    [saved, cfgKey]
  );

  const logSession = useCallback(
    (st) => {
      if (!st || st.logged) return;
      st.logged = true;
      const curCfg = cfgRef.current;
      const metaFn = onSessionLogMetaRef.current;
      progressTracker.session(modeCode, {
        ok: st.ok,
        no: st.no,
        skip: st.skip,
        best: st.bestStreak,
        lvl: curCfg.level,
        ...(metaFn ? metaFn(curCfg) : {}),
        ms: Date.now() - st.t0,
      });
    },
    [modeCode]
  );

  const finish = useCallback(() => {
    const st = stRef.current;
    if (!st) return;
    st.done = true;
    setFeedback(null);
    logSession(st);

    const total = st.ok + st.no;
    const acc = total ? Math.round((st.ok / total) * 100) : 0;
    const isBest = st.ok > best.correct && st.ok > 0;

    if (isBest || st.bestStreak > best.streak) {
      const nextBest = {
        correct: Math.max(best.correct, st.ok),
        streak: Math.max(best.streak, st.bestStreak),
      };
      setBest(nextBest);
      store.set(bestKey, nextBest);
    }

    setResultData({
      correct: st.ok,
      total,
      acc,
      streak: st.bestStreak,
      skip: st.skip,
      isBest,
      missed: st.missed.slice(),
    });
    setGameState({ ...st });
    setScreen('result');
    window.scrollTo(0, 0);
  }, [best, bestKey, logSession]);

  const advanceQuestion = useCallback(
    (st) => {
      if (cfg.rounds && st.ok + st.no >= cfg.rounds) {
        finish();
        return;
      }
      if (st.i >= st.queue.length) {
        if (st.srs) {
          // new lap: look at the saved due times again, so missed words come first
          const fresh = getPool(cfgRef.current);
          st.queue = orderQueue(fresh.length ? fresh : st.queue);
        } else {
          shuffle(st.queue);
        }
        if (st.queue.length > 1 && st.queue[0] === st.cur) {
          st.queue.push(st.queue.shift());
        }
        st.i = 0;
      }
      st.cur = st.queue[st.i++];
      st.hinted = false;
      st.locked = false;

      setGameState({ ...st });
      setHintText('');
      setHintUsed(false);
      setInputVal('');
      setInputTone('');
      setCardInKey((k) => k + 1);

      requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
      });
    },
    [cfg.rounds, finish, getPool, orderQueue]
  );

  const start = useCallback(() => {
    const list = getPool(cfg);
    if (!list.length) return;
    const st = {
      t0: Date.now(),
      logged: false,
      srs: !cfg.rounds,
      queue: cfg.rounds ? shuffle(list.slice()) : orderQueue(list.slice()),
      i: 0,
      ok: 0,
      no: 0,
      skip: 0,
      streak: 0,
      bestStreak: 0,
      hints: 0,
      missed: [],
      cur: null,
      done: false,
      hinted: false,
      locked: false,
    };
    stRef.current = st;
    setFeedback(null);
    setResultData(null);
    setScreen('game');
    window.scrollTo(0, 0);
    advanceQuestion(st);
  }, [cfg, getPool, advanceQuestion, orderQueue]);

  const judge = useCallback(
    (kind, typed, skipped = false, recordInfo) => {
      const st = stRef.current;
      if (!st) return;
      st.locked = true;
      if (kind === 'good') {
        st.ok++;
        st.streak++;
        st.bestStreak = Math.max(st.bestStreak, st.streak);
        setBumpOkKey((k) => k + 1);
      } else {
        st.no++;
        st.streak = 0;
        if (skipped) st.skip++;
        const missItem = recordInfo.missItem ?? st.cur;
        if (!st.missed.includes(missItem)) st.missed.push(missItem);
        setBumpNoKey((k) => k + 1);
      }
      progressTracker.rec(
        modeCode,
        recordInfo.id,
        recordInfo.lvl,
        kind === 'good',
        recordInfo.sub
      );
      if (st.srs && kind !== 'good') reinsertSoon(st.queue, st.i, st.cur);
      setInputTone(kind === 'good' ? 'ok' : 'no');
      inputRef.current?.blur();
      setGameState({ ...st });

      const title =
        kind === 'good'
          ? ['Correct!', 'Sugoi!', 'Perfect!', 'Nice one!'][Math.floor(Math.random() * 4)]
          : skipped
          ? 'Skipped'
          : 'Not quite';
      const jpTitle = kind === 'good' ? '正解' : skipped ? 'スキップ' : '残念';
      const streakNote = kind === 'good' && st.streak >= 3 ? ` · 🔥 ${st.streak} in a row` : '';
      const last = Boolean(cfg.rounds && st.ok + st.no >= cfg.rounds);

      lockUntilRef.current = Date.now() + 250;
      setFeedback({
        kind,
        typed,
        skipped,
        title,
        jpTitle,
        streakNote,
        last,
        item: st.cur,
      });
    },
    [modeCode, cfg.rounds]
  );

  const clearShake = useCallback(() => {
    if (shakeTimerRef.current) {
      clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    setShaking(false);
  }, []);

  useEffect(() => () => {
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
  }, []);

  const submit = useCallback(() => {
    const st = stRef.current;
    if (!st || st.locked || st.done) return;
    const typed = toKana(inputVal, true);
    if (!norm(typed)) {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      setShaking(false);
      requestAnimationFrame(() => {
        setShaking(true);
        shakeTimerRef.current = setTimeout(() => {
          setShaking(false);
          shakeTimerRef.current = null;
        }, 450);
      });
      inputRef.current?.focus({ preventScroll: true });
      return;
    }
    setInputVal(typed);
    const ok = isCorrect(st.cur, typed);
    judge(ok ? 'good' : 'bad', typed, false, getRecordInfo(st.cur));
  }, [inputVal, isCorrect, judge, getRecordInfo]);

  const skip = useCallback(() => {
    const st = stRef.current;
    if (!st || st.locked || st.done) return;
    judge('bad', '', true, getRecordInfo(st.cur));
  }, [judge, getRecordInfo]);

  const next = useCallback(() => {
    const st = stRef.current;
    if (!feedback) return;
    setFeedback(null);
    if (!st || st.done) return;
    advanceQuestion(st);
  }, [feedback, advanceQuestion]);

  const showSetup = useCallback(() => {
    stRef.current = null;
    setGameState(null);
    setFeedback(null);
    setScreen('setup');
    window.scrollTo(0, 0);
  }, []);

  const leave = useCallback(() => {
    logSession(stRef.current);
    stRef.current = null;
    setGameState(null);
    setFeedback(null);
  }, [logSession]);

  // Reset to setup when mode becomes active, leave when inactive
  useEffect(() => {
    if (active) {
      showSetup();
    } else {
      leave();
    }
  }, [active, showSetup, leave]);

  // Live romaji -> hiragana conversion with cursor preservation
  const handleInputChange = useCallback((e) => {
    const raw = e.target.value;
    if (e.nativeEvent && e.nativeEvent.isComposing) {
      setInputVal(raw);
      return;
    }
    const pos = e.target.selectionStart;
    const out = toKana(raw, false);
    if (out === raw) {
      setInputVal(raw);
      return;
    }
    const fromEnd = raw.length - (pos == null ? raw.length : pos);
    setInputVal(out);
    const el = e.target;
    requestAnimationFrame(() => {
      const np = Math.max(0, out.length - fromEnd);
      try {
        el.setSelectionRange(np, np);
      } catch {
        // ignore selection errors
      }
    });
  }, []);

  const handleCompositionEnd = useCallback((e) => {
    const raw = e.target.value;
    const pos = e.target.selectionStart;
    const out = toKana(raw, false);
    if (out === raw) {
      setInputVal(raw);
      return;
    }
    const fromEnd = raw.length - (pos == null ? raw.length : pos);
    setInputVal(out);
    const el = e.target;
    requestAnimationFrame(() => {
      const np = Math.max(0, out.length - fromEnd);
      try {
        el.setSelectionRange(np, np);
      } catch {
        // ignore selection errors
      }
    });
  }, []);

  // Trigger hint
  const triggerHint = useCallback((buildHintText, countHint = false) => {
    const st = stRef.current;
    if (!st || st.locked) return;
    setHintText(buildHintText(st.cur));
    setHintUsed(true);
    if (countHint && !st.hinted) {
      st.hinted = true;
      st.hints++;
    }
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Keyboard handling for active bash mode
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (feedback) {
        if (e.key === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat && Date.now() > lockUntilRef.current) next();
        }
        return;
      }
      if (screen === 'game' && e.key === 'Enter' && e.target === inputRef.current) {
        if (e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        if (!e.repeat) submit();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [active, feedback, screen, next, submit]);

  /* shown on the setup screen of an endless run */
  const srsInfo = useMemo(() => {
    if (!active || screen !== 'setup' || cfg.rounds) return null;
    const info = (it) => getRecordInfo(it);
    return srsCounts(getPool(cfg), (it) => progressTracker.get(modeCode, info(it).id), (it) => info(it).id);
  }, [active, screen, cfg, getPool, getRecordInfo, modeCode]);

  return {
    cfg,
    updateCfg,
    srsInfo,
    best,
    screen,
    setScreen,
    gameState,
    inputVal,
    inputTone,
    shaking,
    clearShake,
    cardInKey,
    bumpOkKey,
    bumpNoKey,
    hintText,
    hintUsed,
    feedback,
    resultData,
    inputRef,
    nextBtnRef,
    lockUntilRef,
    start,
    submit,
    skip,
    next,
    finish,
    showSetup,
    leave,
    handleInputChange,
    handleCompositionEnd,
    triggerHint,
  };
}
