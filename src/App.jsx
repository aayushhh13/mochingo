import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { store } from './utils/storage.js';
import { MochiSymbol } from './components/Icons.jsx';
import { Petals } from './components/Petals.jsx';
import { IntroHome } from './components/IntroHome.jsx';
import { VocabFlashcards } from './components/VocabFlashcards.jsx';
import { KanjiFlashcards } from './components/KanjiFlashcards.jsx';
import { KanjiBash } from './components/KanjiBash.jsx';
import { BumpoBash } from './components/BumpoBash.jsx';
import { VocabBash } from './components/VocabBash.jsx';
import { ProgressPage } from './components/ProgressPage.jsx';
import { KanaPage } from './components/KanaPage.jsx';
import { ProfilePage } from './components/ProfilePage.jsx';
import { MobileTabBar } from './components/MobileTabBar.jsx';

const TABPAGES = new Set(['progress', 'kana', 'about']);

export default function App() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  );
  const [started, setStarted] = useState(false);
  const [activeMode, setActiveMode] = useState(null);
  const [introOpen, setIntroOpen] = useState(true);
  const [introLeaving, setIntroLeaving] = useState(false);
  const [introHidden, setIntroHidden] = useState(false);
  const [pickerOn, setPickerOn] = useState(true);
  const [currentTab, setCurrentTab] = useState('home');

  const [vocabKnown, setVocabKnown] = useState(() => new Set(store.get('jv:known', [])));
  const [kanjiKnown, setKanjiKnown] = useState(() => new Set(store.get('jk:known', [])));

  const introRef = useRef(null);
  const hideTimerRef = useRef(null);
  const returningToMenuRef = useRef(false);

  const handleVocabKnownChange = useCallback((nextSet) => {
    setVocabKnown(nextSet);
    store.set('jv:known', [...nextSet]);
  }, []);

  const handleKanjiKnownChange = useCallback((nextSet) => {
    setKanjiKnown(nextSet);
    store.set('jk:known', [...nextSet]);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme !== 'dark' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('mc:theme', next);
    } catch {
      // ignore
    }
  }, [theme]);

  // Sync body classes and dataset.tab with active state
  useEffect(() => {
    const b = document.body;
    b.classList.toggle('intro-open', introOpen);
    b.classList.toggle('started', started);
    b.classList.toggle('kmode', started && activeMode === 'kanji');
    b.classList.toggle(
      'bmode',
      started && (activeMode === 'bash' || activeMode === 'bumpo' || activeMode === 'vbash')
    );
    b.classList.toggle('pmode', started && activeMode === 'bumpo');
    b.classList.toggle('vmode', started && activeMode === 'vbash');
    b.classList.toggle('gmode', started && activeMode === 'progress');
    b.dataset.tab = currentTab || '';
  }, [introOpen, started, activeMode, currentTab]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const start = useCallback((mode) => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setActiveMode(mode);
    setStarted(true);
    setCurrentTab(TABPAGES.has(mode) ? mode : '');
    window.scrollTo(0, 0);
    setIntroLeaving(true);
    hideTimerRef.current = setTimeout(() => {
      setIntroHidden(true);
      setIntroOpen(false);
    }, 700);
  }, []);

  useLayoutEffect(() => {
    if (returningToMenuRef.current && !introHidden) {
      returningToMenuRef.current = false;
      if (introRef.current) {
        introRef.current.scrollTop = 0;
        void introRef.current.offsetWidth;
      }
      setIntroLeaving(false);
    }
  }, [introHidden, started]);

  const goMenu = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    returningToMenuRef.current = true;
    setStarted(false);
    setActiveMode(null);
    setIntroOpen(true);
    setIntroHidden(false);
    setPickerOn(true);
    setCurrentTab('home');
  }, []);

  const introAdvance = useCallback(() => {
    if (!pickerOn) setPickerOn(true);
  }, [pickerOn]);

  const handleSelectTab = useCallback(
    (t) => {
      if (t === 'home') {
        if (currentTab !== 'home') goMenu();
        else introRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        start(t);
      }
    },
    [currentTab, goMenu, start]
  );

  // Intro keyboard shortcuts
  useEffect(() => {
    if (!introOpen) return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (pickerOn) {
        if (e.key === '1') start('vocab');
        else if (e.key === '2') start('kanji');
        else if (e.key === '3') start('bash');
        else if (e.key === '4') start('bumpo');
        else if (e.key === '5') start('vbash');
        else if (e.key === '6') start('progress');
        return;
      }
      if ((e.code === 'Space' || e.key === 'Enter') && !(e.target.closest && e.target.closest('a'))) {
        e.preventDefault();
        introAdvance();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [introOpen, pickerOn, start, introAdvance]);

  return (
    <>
      <MochiSymbol />
      <Petals id="petals" className="petals" count={9} />

      <IntroHome
        introOpen={introOpen}
        introLeaving={introLeaving}
        introHidden={introHidden}
        introRef={introRef}
        pickerOn={pickerOn}
        onIntroAdvance={introAdvance}
        onStart={start}
        theme={theme}
        onToggleTheme={toggleTheme}
        vocabKnownCount={vocabKnown.size}
        kanjiKnownCount={kanjiKnown.size}
      />

      <VocabFlashcards
        active={started && activeMode === 'vocab'}
        started={started}
        knownSet={vocabKnown}
        onKnownChange={handleVocabKnownChange}
        onGoMenu={goMenu}
      />

      <KanjiFlashcards
        active={started && activeMode === 'kanji'}
        knownSet={kanjiKnown}
        onKnownChange={handleKanjiKnownChange}
        onGoMenu={goMenu}
      />

      <KanjiBash active={started && activeMode === 'bash'} onGoMenu={goMenu} />

      <BumpoBash active={started && activeMode === 'bumpo'} onGoMenu={goMenu} />

      <VocabBash active={started && activeMode === 'vbash'} onGoMenu={goMenu} />

      <ProgressPage
        active={started && activeMode === 'progress'}
        onGoMenu={goMenu}
        vocabKnown={vocabKnown}
        kanjiKnown={kanjiKnown}
      />

      <KanaPage active={started && activeMode === 'kana'} onGoMenu={goMenu} />

      <ProfilePage
        active={started && activeMode === 'about'}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <MobileTabBar currentTab={currentTab} onSelectTab={handleSelectTab} />
    </>
  );
}
