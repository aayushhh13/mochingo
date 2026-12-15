import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { store } from './utils/storage.js';
import { MochiSymbol } from './components/Icons.jsx';
import { Petals } from './components/Petals.jsx';
import { IntroHome } from './components/IntroHome.jsx';
import { MobileTabBar } from './components/MobileTabBar.jsx';

const modeLoaders = {
  vocab: () => import('./components/VocabFlashcards.jsx'),
  kanji: () => import('./components/KanjiFlashcards.jsx'),
  bash: () => import('./components/KanjiBash.jsx'),
  bumpo: () => import('./components/BumpoBash.jsx'),
  vbash: () => import('./components/VocabBash.jsx'),
  progress: () => import('./components/ProgressPage.jsx'),
  kana: () => import('./components/KanaPage.jsx'),
  about: () => import('./components/ProfilePage.jsx'),
};

const VocabFlashcards = lazy(() =>
  modeLoaders.vocab().then((m) => ({ default: m.VocabFlashcards }))
);
const KanjiFlashcards = lazy(() =>
  modeLoaders.kanji().then((m) => ({ default: m.KanjiFlashcards }))
);
const KanjiBash = lazy(() => modeLoaders.bash().then((m) => ({ default: m.KanjiBash })));
const BumpoBash = lazy(() => modeLoaders.bumpo().then((m) => ({ default: m.BumpoBash })));
const VocabBash = lazy(() => modeLoaders.vbash().then((m) => ({ default: m.VocabBash })));
const ProgressPage = lazy(() => modeLoaders.progress().then((m) => ({ default: m.ProgressPage })));
const KanaPage = lazy(() => modeLoaders.kana().then((m) => ({ default: m.KanaPage })));
const ProfilePage = lazy(() => modeLoaders.about().then((m) => ({ default: m.ProfilePage })));

const TABPAGES = new Set(['progress', 'kana', 'about']);

export default function App() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  );
  const [started, setStarted] = useState(false);
  const [activeMode, setActiveMode] = useState(null);
  const [visitedModes, setVisitedModes] = useState(() => new Set());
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

  const prefetchMode = useCallback((mode) => {
    const load = modeLoaders[mode];
    if (load) load().catch(() => {});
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
    setVisitedModes((prev) => {
      if (prev.has(mode)) return prev;
      const next = new Set(prev);
      next.add(mode);
      return next;
    });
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
        onPrefetch={prefetchMode}
        theme={theme}
        onToggleTheme={toggleTheme}
        vocabKnownCount={vocabKnown.size}
        kanjiKnownCount={kanjiKnown.size}
      />

      <Suspense fallback={null}>
        {visitedModes.has('vocab') && (
          <VocabFlashcards
            active={started && activeMode === 'vocab'}
            started={started}
            knownSet={vocabKnown}
            onKnownChange={handleVocabKnownChange}
            onGoMenu={goMenu}
          />
        )}

        {visitedModes.has('kanji') && (
          <KanjiFlashcards
            active={started && activeMode === 'kanji'}
            knownSet={kanjiKnown}
            onKnownChange={handleKanjiKnownChange}
            onGoMenu={goMenu}
          />
        )}

        {visitedModes.has('bash') && (
          <KanjiBash active={started && activeMode === 'bash'} onGoMenu={goMenu} />
        )}

        {visitedModes.has('bumpo') && (
          <BumpoBash active={started && activeMode === 'bumpo'} onGoMenu={goMenu} />
        )}

        {visitedModes.has('vbash') && (
          <VocabBash active={started && activeMode === 'vbash'} onGoMenu={goMenu} />
        )}

        {visitedModes.has('progress') && (
          <ProgressPage
            active={started && activeMode === 'progress'}
            onGoMenu={goMenu}
            vocabKnown={vocabKnown}
            kanjiKnown={kanjiKnown}
          />
        )}

        {visitedModes.has('kana') && (
          <KanaPage active={started && activeMode === 'kana'} onGoMenu={goMenu} />
        )}

        {visitedModes.has('about') && (
          <ProfilePage
            active={started && activeMode === 'about'}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        )}
      </Suspense>

      <MobileTabBar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        onPrefetch={prefetchMode}
      />
    </>
  );
}
