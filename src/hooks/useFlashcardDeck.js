import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { shuffle } from '../utils/japanese.js';
import { store as storage } from '../utils/storage.js';
import { fitScope, useLevel } from '../utils/level.js';

export function useFlashcardDeck({
  active,
  settingsKey,
  defaultSettings,
  knownSet,
  onKnownChange,
  getPool,
  onSpeakCard,
  ignoreSelectInKbd = false,
  onAfterDirectionChange,
  onMarkCard,
}) {
  const scope = useLevel();
  const [saved, setSettings] = useState(() =>
    Object.assign({}, defaultSettings, storage.get(settingsKey, {}))
  );
  // the saved choices, kept inside the level picked in the JLPT menu
  const settings = useMemo(() => fitScope(saved, scope), [saved, scope]);
  const [queue, setQueue] = useState(() => {
    const initSettings = settings;
    let list = getPool(initSettings);
    if (initSettings.filter === 'learning') list = list.filter((c) => !knownSet.has(c.id));
    if (initSettings.order === 'shuffle') shuffle(list);
    return list;
  });
  const [idx, setIdx] = useState(0);
  const [flipped, setFlippedState] = useState(false);
  const [noAnim, setNoAnim] = useState(false);
  const [animClass, setAnimClass] = useState('');
  const [optOpen, setOptOpen] = useState(false);
  const [bumpKey, setBumpKey] = useState(0);
  const [resetLabel, setResetLabel] = useState('Reset progress');

  const wrapRef = useRef(null);
  const cardRef = useRef(null);
  const backRef = useRef(null);
  const busyRef = useRef(false);
  const swipedRef = useRef(false);
  const touchRef = useRef({ x: 0, y: 0, tracking: false });
  const lastKnownRef = useRef(-1);
  const resetTimerRef = useRef(null);
  const animTimersRef = useRef([]);

  const clearAnimTimers = useCallback(() => {
    for (const t of animTimersRef.current) clearTimeout(t);
    animTimersRef.current = [];
  }, []);

  useEffect(() => () => clearAnimTimers(), [clearAnimTimers]);

  const saveSettings = useCallback(
    (next) => {
      storage.set(settingsKey, next);
    },
    [settingsKey]
  );

  const setFlipped = useCallback((v, instant = false) => {
    setFlippedState(v);
    if (instant) {
      setNoAnim(true);
      requestAnimationFrame(() => {
        void cardRef.current?.offsetWidth;
        setNoAnim(false);
      });
    }
  }, []);

  const rebuildQueue = useCallback(
    (nextSettings, currentKnown = knownSet, resetLastKnown = false) => {
      if (resetLastKnown) lastKnownRef.current = -1;
      let list = getPool(nextSettings);
      if (nextSettings.filter === 'learning') {
        list = list.filter((c) => !currentKnown.has(c.id));
      }
      if (nextSettings.order === 'shuffle') shuffle(list);
      setQueue(list);
      setIdx(0);
      setFlipped(false, true);
      if (backRef.current) backRef.current.scrollTop = 0;
    },
    [getPool, knownSet, setFlipped]
  );

  // A new level range deals a new set of cards
  const lastScopeRef = useRef(scope);
  useEffect(() => {
    if (lastScopeRef.current === scope) return;
    lastScopeRef.current = scope;
    rebuildQueue(settings, knownSet, true);
  }, [scope, settings, knownSet, rebuildQueue]);

  const updateSetting = useCallback(
    (key, value, extraPatch = {}) => {
      if (settings[key] === value && Object.keys(extraPatch).length === 0) return;
      const next = { ...settings, [key]: value, ...extraPatch };
      setSettings(next);
      saveSettings(next);
      if (key === 'dir') {
        setFlipped(false, true);
        if (onAfterDirectionChange) onAfterDirectionChange();
      } else {
        const resetLast = key === 'deck' || key === 'lesson';
        rebuildQueue(next, knownSet, resetLast);
      }
    },
    [settings, saveSettings, setFlipped, onAfterDirectionChange, rebuildQueue, knownSet]
  );

  const toggleSetting = useCallback(
    (key) => {
      const next = { ...settings, [key]: !settings[key] };
      setSettings(next);
      saveSettings(next);
    },
    [settings, saveSettings]
  );

  const reshuffle = useCallback(() => {
    const next = { ...settings, order: 'shuffle' };
    setSettings(next);
    saveSettings(next);
    rebuildQueue(next, knownSet, false);
  }, [settings, saveSettings, rebuildQueue, knownSet]);

  const showAllCards = useCallback(() => {
    const next = { ...settings, filter: 'all' };
    setSettings(next);
    saveSettings(next);
    rebuildQueue(next, knownSet, false);
  }, [settings, saveSettings, rebuildQueue, knownSet]);

  // Track known count bump
  const deckPool = useMemo(() => getPool(settings), [getPool, settings]);
  const knownCount = useMemo(
    () => deckPool.filter((c) => knownSet.has(c.id)).length,
    [deckPool, knownSet]
  );
  useEffect(() => {
    if (lastKnownRef.current !== -1 && knownCount > lastKnownRef.current) {
      setBumpKey((k) => k + 1);
    }
    lastKnownRef.current = knownCount;
  }, [knownCount]);

  const changeCard = useCallback(
    (mutateFn, step) => {
      if (busyRef.current) return;
      busyRef.current = true;
      const out = step >= 0 ? 'out-l' : 'out-r';
      const inn = step >= 0 ? 'in-r' : 'in-l';
      setAnimClass(out);
      const t1 = setTimeout(() => {
        setAnimClass('');
        mutateFn();
        setFlipped(false, true);
        if (backRef.current) backRef.current.scrollTop = 0;
        setAnimClass(inn);
        const t2 = setTimeout(() => {
          setAnimClass('');
          busyRef.current = false;
        }, 300);
        animTimersRef.current.push(t2);
      }, 170);
      animTimersRef.current.push(t1);
    },
    [setFlipped]
  );

  const go = useCallback(
    (step) => {
      if (queue.length > 1) {
        changeCard(() => {
          setIdx((prev) => (prev + step + queue.length) % queue.length);
        }, step);
      }
    },
    [queue.length, changeCard]
  );

  const mark = useCallback(
    (good) => {
      const c = queue[idx];
      if (!c || busyRef.current) return;
      const nextKnown = new Set(knownSet);
      if (good) nextKnown.add(c.id);
      else nextKnown.delete(c.id);
      onKnownChange(nextKnown);
      onMarkCard?.(c, good);

      if (good && settings.filter === 'learning') {
        const nextQueue = queue.slice();
        nextQueue.splice(idx, 1);
        const nextIdx = idx >= nextQueue.length ? 0 : idx;
        changeCard(() => {
          setQueue(nextQueue);
          setIdx(nextIdx);
        }, 1);
      } else if (queue.length > 1) {
        changeCard(() => {
          setIdx((prev) => (prev + 1) % queue.length);
        }, 1);
      }
    },
    [queue, idx, knownSet, onKnownChange, onMarkCard, settings.filter, changeCard]
  );

  const handleResetClick = useCallback(() => {
    if (!resetTimerRef.current) {
      setResetLabel('Tap again to confirm');
      resetTimerRef.current = setTimeout(() => {
        setResetLabel('Reset progress');
        resetTimerRef.current = null;
      }, 3000);
      return;
    }
    clearTimeout(resetTimerRef.current);
    resetTimerRef.current = null;
    setResetLabel('Progress reset');
    setTimeout(() => setResetLabel('Reset progress'), 1500);
    const empty = new Set();
    onKnownChange(empty);
    lastKnownRef.current = -1;
    rebuildQueue(settings, empty, true);
  }, [onKnownChange, rebuildQueue, settings]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  // Touch handlers
  const handleTouchStart = useCallback((e) => {
    if (e.touches.length !== 1) {
      touchRef.current.tracking = false;
      return;
    }
    touchRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      tracking: true,
    };
  }, []);

  const handleTouchEnd = useCallback(
    (e) => {
      if (!touchRef.current.tracking) return;
      touchRef.current.tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchRef.current.x;
      const dy = t.clientY - touchRef.current.y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swipedRef.current = true;
        setTimeout(() => {
          swipedRef.current = false;
        }, 350);
        go(dx < 0 ? 1 : -1);
      }
    },
    [go]
  );

  const handleTouchCancel = useCallback(() => {
    touchRef.current.tracking = false;
  }, []);

  const handleCardClick = useCallback(
    (e) => {
      if (swipedRef.current) return;
      const sp = e.target.closest('.speak, .kw');
      if (sp) {
        e.stopPropagation();
        if (sp.dataset.say) onSpeakCard(sp.dataset.say, sp.dataset.kanji);
        return;
      }
      if (!busyRef.current) setFlipped(!flipped);
    },
    [flipped, onSpeakCard, setFlipped]
  );

  // Keyboard shortcuts when active
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape' && optOpen) {
        e.preventDefault();
        setOptOpen(false);
        return;
      }
      const t = e.target;
      if (ignoreSelectInKbd && t.closest && t.closest('select')) return;
      const onControl =
        t.closest && t.closest('button, [role="switch"], [role="tab"], input');
      if ((e.code === 'Space' || e.key === 'Enter') && (t === cardRef.current || !onControl)) {
        e.preventDefault();
        if (queue.length && !busyRef.current) setFlipped(!flipped);
        return;
      }
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === '1') mark(false);
      else if (e.key === '2') mark(true);
      else if (e.key === 's' || e.key === 'S') {
        const c = queue[idx];
        if (c) onSpeakCard(c);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [active, optOpen, ignoreSelectInKbd, queue, idx, flipped, setFlipped, go, mark, onSpeakCard]);

  return {
    settings,
    setSettings,
    saveSettings,
    queue,
    idx,
    currentCard: queue[idx] || null,
    flipped,
    noAnim,
    animClass,
    optOpen,
    setOptOpen,
    bumpKey,
    resetLabel,
    deckPool,
    knownCount,
    wrapRef,
    cardRef,
    backRef,
    updateSetting,
    toggleSetting,
    reshuffle,
    showAllCards,
    go,
    mark,
    handleResetClick,
    handleTouchStart,
    handleTouchEnd,
    handleTouchCancel,
    handleCardClick,
  };
}
