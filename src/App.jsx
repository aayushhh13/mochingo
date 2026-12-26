import { GoalReminder } from './components/GoalReminder.jsx';
import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { isFirstVisit, isNewcomer, progressTracker, store } from './utils/storage.js';
import { count } from './utils/report.js';
import { runThemeReveal } from './utils/themeReveal.js';
import { MochiSymbol } from './components/Icons.jsx';
import { Petals } from './components/Petals.jsx';
import { IntroHome } from './components/IntroHome.jsx';
import { SideBar } from './components/SideBar.jsx';
import { MobileTabBar } from './components/MobileTabBar.jsx';
import { MochiLoader, PageGate } from './components/Loaders.jsx';
import { AuthPage } from './components/AuthPage.jsx';
import { HelloToast } from './components/Account.jsx';
import { accountsOn, onProgressLoaded, setBusy, useAccount } from './utils/account.js';
import { NotFound, SaveNotice } from './components/States.jsx';
import { StreakToast } from './components/Streak.jsx';
import { StartPage } from './components/StartPage.jsx';
import { TourTip, TourTop } from './components/Tour.jsx';
import { TOUR, stopAt } from './utils/tour.js';
import { WELCOME_KEY, Welcome } from './components/Welcome.jsx';
import { prefetchRoadmap } from './features/roadmap/loadWorld.js';

const modeLoaders = {
  vocab: () => import('./components/VocabFlashcards.jsx'),
  kanji: () => import('./components/KanjiFlashcards.jsx'),
  bash: () => import('./components/KanjiBash.jsx'),
  bumpo: () => import('./components/BumpoBash.jsx'),
  vbash: () => import('./components/VocabBash.jsx'),
  progress: () => import('./components/ProgressPage.jsx'),
  kana: () => import('./features/kana/LearnKana.jsx'),
  about: () => import('./components/ProfilePage.jsx'),
  legal: () => import('./components/LegalPage.jsx'),
  privacy: () => import('./components/PrivacyPage.jsx'),
  terms: () => import('./components/TermsPage.jsx'),
  quiz: () => import('./features/mochi-quiz/MochiQuiz.jsx'),
  mock: () => import('./components/MockTests.jsx'),
};

// The roadmap lives inside the home shell, next to the menu
const RoadmapPage = lazy(() =>
  import('./features/roadmap/RoadmapPage.jsx').then((m) => ({ default: m.RoadmapPage }))
);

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
const KanaPage = lazy(() => modeLoaders.kana().then((m) => ({ default: m.LearnKana })));
const ProfilePage = lazy(() => modeLoaders.about().then((m) => ({ default: m.ProfilePage })));
const LegalPage = lazy(() => modeLoaders.legal().then((m) => ({ default: m.LegalPage })));
const PrivacyPage = lazy(() => modeLoaders.privacy().then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => modeLoaders.terms().then((m) => ({ default: m.TermsPage })));
const MockTests = lazy(() => modeLoaders.mock().then((m) => ({ default: m.MockTests })));
const MochiQuiz = lazy(() => modeLoaders.quiz().then((m) => ({ default: m.MochiQuiz })));

const TABPAGES = new Set(['progress', 'kana', 'about', 'legal', 'privacy', 'terms', 'quiz', 'mock']);
const VALID_MODES = new Set(Object.keys(modeLoaders));

// The only pages that open without logging in: people read them before they sign up
const PUBLIC_PAGES = { legal: LegalPage, privacy: PrivacyPage, terms: TermsPage };
const GUIDE = 'mc:guide'; // the guide is open, also after a reload

function parseHashMode() {
  if (typeof window === 'undefined') return null;
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_MODES.has(raw) ? raw : null;
}

// Screens that live inside the home shell and have their own URL,
// so the browser Back button and a refresh keep you on them.
const HUB_VIEWS = new Set(['jlpt', 'flashcards', 'mochibash']);
const CALM_MODES = new Set(['about', 'legal', 'privacy', 'terms', 'progress']);
const URL_VIEWS = new Set([...HUB_VIEWS, 'roadmap']);

function parseHashView() {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return URL_VIEWS.has(raw) ? raw : 'home';
}

// An address that is not a page: a wrong #name, or a wrong path (the host sends 404.html there)
const BASE = import.meta.env.BASE_URL;
const PLAIN = new Set(['', 'home', 'profile']);

// Sign up and log in fill the screen, like the first-visit guide
const AUTH_VIEWS = new Set(accountsOn ? ['login', 'signup', 'forgot'] : []);
const parseAuth = () => {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return AUTH_VIEWS.has(raw) ? raw : null;
};
const wrongPath = () => ![BASE, BASE.replace(/\/$/, ''), `${BASE}index.html`].includes(window.location.pathname);
const isMissing = () => {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  return wrongPath() || !(PLAIN.has(raw) || AUTH_VIEWS.has(raw) || VALID_MODES.has(raw) || URL_VIEWS.has(raw));
};
const leaveMissing = (hash) => {
  if (wrongPath()) window.location.assign(BASE + hash);
  else window.location.hash = hash;
};

export default function App() {
  const [initialMode] = useState(() => parseHashMode());
  const [missing, setMissing] = useState(isMissing);
  // The guide comes after signing up. Without accounts (a local build), it is for a new device that opened Home.
  const [guide, setGuide] = useState(() =>
    accountsOn ? Boolean(store.get(GUIDE, 0)) : !initialMode && parseHashView() === 'home' && isFirstVisit()
  );
  const showGuide = (on) => {
    store.set(GUIDE, on ? 1 : 0);
    setGuide(on);
  };
  const signedIn = useAccount().status !== 'out';
  const [authHash, setAuthHash] = useState(parseAuth);
  const locked = accountsOn && !signedIn;
  // Before signing up: intro, ask (skippable), tour, then wall. Opening the site again starts over.
  const [guest, setGuest] = useState('intro');
  const [tourStep, setTourStep] = useState(0);
  const [place, setPlace] = useState('map'); // where the visitor is on the roadmap: map, city or lesson
  const [tourNav, setTourNav] = useState(0); // goes up when the browser moved away from the tour's page
  const authView = locked ? authHash : null;
  const welcome = guide && !locked;
  const [theme, setTheme] = useState(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  );
  const [started, setStarted] = useState(() => Boolean(initialMode));
  const [activeMode, setActiveMode] = useState(() => initialMode);
  const [visitedModes, setVisitedModes] = useState(() =>
    initialMode ? new Set([initialMode]) : new Set()
  );
  const [introOpen, setIntroOpen] = useState(() => !initialMode);
  const [introLeaving, setIntroLeaving] = useState(false);
  const [introHidden, setIntroHidden] = useState(() => Boolean(initialMode));
  const [pickerOn, setPickerOn] = useState(true);
  const [deskView, setDeskView] = useState(() => parseHashView());
  // A new object every time the roadmap is opened, so it knows where to go
  const [trip, setTrip] = useState({ to: 'map' });
  const [roadVisited, setRoadVisited] = useState(false);
  const [roadLesson, setRoadLesson] = useState(false);
  const [kanaTask, setKanaTask] = useState(null); // the roadmap's kana lesson, which happens on Learn Kana
  const [currentTab, setCurrentTab] = useState(() =>
    initialMode ? (TABPAGES.has(initialMode) ? initialMode : '') : 'home'
  );

  const PublicPage = locked && !authView && started ? PUBLIC_PAGES[activeMode] : null;
  const touring = locked && guest === 'tour' && !authView && !PublicPage && !missing;
  const stop = stopAt(tourStep, place);
  const showOnly = touring && !TOUR[stop].play;
  const fullPage = missing || (locked && !touring) || welcome;

  const [vocabKnown, setVocabKnown] = useState(() => new Set(store.get('jv:known', [])));
  const [kanjiKnown, setKanjiKnown] = useState(() => new Set(store.get('jk:known', [])));

  const introRef = useRef(null);
  const hideTimerRef = useRef(null);
  const returningToMenuRef = useRef(false);
  const introHiddenRef = useRef(introHidden);
  const activeModeRef = useRef(activeMode);
  const startedRef = useRef(started);

  introHiddenRef.current = introHidden;
  activeModeRef.current = activeMode;
  startedRef.current = started;

  const handleVocabKnownChange = useCallback((nextSet) => {
    setVocabKnown(nextSet);
    store.set('jv:known', [...nextSet]);
  }, []);

  const handleKanjiKnownChange = useCallback((nextSet) => {
    setKanjiKnown(nextSet);
    store.set('jk:known', [...nextSet]);
  }, []);

  const prefetchMode = useCallback((mode) => {
    const load = mode === 'roadmap' ? prefetchRoadmap : modeLoaders[mode];
    if (load) load().catch(() => {});
  }, []);

  // `origin` ({ x, y }) is only passed by the desktop sidebar button. When it is
  // present (and the browser can do it) the change is revealed with a liquid
  // animation starting at the button; otherwise the theme switches instantly.
  const toggleTheme = useCallback(
    (origin) => {
      const next = theme !== 'dark' ? 'dark' : 'light';
      runThemeReveal(() => {
        flushSync(() => setTheme(next));
        document.documentElement.dataset.theme = next;
      }, origin);
      try {
        localStorage.setItem('mc:theme', next);
      } catch {
        // ignore
      }
    },
    [theme]
  );

  // Tab that owns the current screen. Flashcards, Bash, quizzes and mock tests
  // are all opened from JLPT.
  const activeTab =
    currentTab === 'home'
      ? HUB_VIEWS.has(deskView)
        ? 'jlpt'
        : deskView === 'roadmap'
        ? 'roadmap'
        : 'home'
      : ['kana', 'progress', 'about'].includes(currentTab)
      ? currentTab
      : PUBLIC_PAGES[currentTab]
      ? 'about'
      : 'jlpt';

  // The JLPT hub and its pickers use the maroon and ivory colours
  const jlptTheme = currentTab === 'home' && HUB_VIEWS.has(deskView);
  const onRoadmap = introOpen && deskView === 'roadmap';
  if (onRoadmap && !roadVisited) setRoadVisited(true);

  // Progress from the account never changes under an open round, test or lesson
  const inRound = !fullPage && (onRoadmap || (started && !CALM_MODES.has(activeMode)));
  useEffect(() => setBusy(inRound), [inRound]);

  // When it does change, pages that are out of sight are closed so they open with the new progress
  const [loads, setLoads] = useState(0);
  useEffect(
    () =>
      onProgressLoaded(() => {
        setVocabKnown(new Set(store.get('jv:known', [])));
        setKanjiKnown(new Set(store.get('jk:known', [])));
        setVisitedModes((prev) => new Set([...prev].filter((m) => m === activeModeRef.current)));
        setRoadVisited(false);
        setLoads((n) => n + 1);
      }),
    []
  );

  // Desktop: Learn Kana is outside the home shell, so it brings the menu along
  const sideOn = started && activeMode === 'kana' && !fullPage;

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
    b.classList.toggle('jlpt-theme', jlptTheme);
    b.classList.toggle('rm-lesson-open', roadLesson);
    b.classList.toggle('touring', touring);
    b.classList.toggle('side-on', sideOn);
    b.dataset.tab = currentTab || '';
  }, [introOpen, started, activeMode, currentTab, jlptTheme, roadLesson, touring, sideOn]);

  // Counts which pages are used, without saying by whom (see utils/report.js)
  const pageName = missing ? 'missing' : touring ? 'tour' : locked && !PublicPage ? (authView ? 'login' : 'start') : started ? activeMode : deskView;
  useEffect(() => {
    if (pageName) count('page opened', { page: pageName });
  }, [pageName]);

  // Keep the phone status bar the same colour as the top of the page. iOS reads
  // the .top-tint strip, other browsers read the theme-color tags.
  const topTint = missing || PublicPage || touring ? '' : welcome || locked ? 'orange' : jlptTheme ? 'maroon' : onRoadmap && !roadLesson ? 'sea' : '';
  useEffect(() => {
    const strip = document.querySelector('.top-tint');
    if (!strip) return;
    const color = getComputedStyle(strip).getPropertyValue('--tint').trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
      m.content = color;
    });
  }, [topTint, theme, started, activeMode]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const activateMode = useCallback((mode, { pushHistory = true } = {}) => {
    if (!VALID_MODES.has(mode)) return;
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (pushHistory && parseHashMode() !== mode) {
      window.history.pushState(null, '', `#${mode}`);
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
    if (!introHiddenRef.current) {
      const isDesktop =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(min-width: 1000px)').matches;
      if (isDesktop) {
        setIntroLeaving(true);
        hideTimerRef.current = setTimeout(() => {
          setIntroHidden(true);
          setIntroOpen(false);
        }, 700);
      } else {
        setIntroLeaving(false);
        setIntroHidden(true);
        setIntroOpen(false);
      }
    }
    window.scrollTo(0, 0);
  }, []);

  const start = useCallback(
    (mode) => {
      activateMode(mode, { pushHistory: true });
    },
    [activateMode]
  );

  useLayoutEffect(() => {
    if (returningToMenuRef.current && !introHidden) {
      returningToMenuRef.current = false;
      if (introRef.current) {
        introRef.current.scrollTop = 0;
        void introRef.current.offsetWidth;
      }
      window.scrollTo(0, 0);
      setIntroLeaving(false);
    }
  }, [introHidden, started]);

  const openMenu = useCallback(({ pushHistory = true, view = 'home' } = {}) => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (pushHistory && window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    returningToMenuRef.current = true;
    setDeskView(view);
    setStarted(false);
    setActiveMode(null);
    setIntroOpen(true);
    setIntroLeaving(false);
    setIntroHidden(false);
    setPickerOn(true);
    setCurrentTab('home');
  }, []);

  // Move between the screens of the home shell (sidebar, hub tiles, back links)
  const showDeskView = useCallback((view) => {
    const base = window.location.pathname + window.location.search;
    const url = URL_VIEWS.has(view) ? `${base}#${view}` : base;
    if (url !== base + window.location.hash) window.history.pushState(null, '', url);
    setDeskView(view);
  }, []);

  const openRoadmap = useCallback(
    (to = 'map', city) => {
      if (!introOpen) openMenu({ pushHistory: false, view: 'roadmap' });
      setTrip({ to, city });
      showDeskView('roadmap');
    },
    [introOpen, openMenu, showDeskView]
  );

  /* A kana lesson of the roadmap: do it on Learn Kana, then come back to the same city */
  const openKana = useCallback(
    (task) => {
      setKanaTask(task);
      start('kana');
    },
    [start]
  );
  const kanaDone = useCallback(({ city, n }) => {
    const road = progressTracker.road();
    if (road.at === city && road.n === n) progressTracker.setRoad({ at: city, n: n + 1 });
  }, []);
  const kanaBack = useCallback(({ city }) => openRoadmap('city', city), [openRoadmap]);
  if (kanaTask && activeMode !== 'kana') setKanaTask(null);

  const goHomeView = useCallback(() => showDeskView('home'), [showDeskView]);

  const goMenu = useCallback(() => {
    openMenu({ pushHistory: true });
  }, [openMenu]);

  // The tour opens its pages without touching the address bar
  const inTour = useRef(false);
  inTour.current = locked && guest === 'tour';
  const tourPage = touring ? TOUR[tourStep].page : null;
  useEffect(() => {
    if (!tourPage) return;
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
    const quiet = { pushHistory: false };
    if (tourPage === 'roadmap') {
      openMenu({ ...quiet, view: 'roadmap' });
      setTrip({ to: 'map' });
    } else if (tourPage === 'jlpt') openMenu({ ...quiet, view: 'jlpt' });
    else if (tourPage === 'kana') activateMode('kana', quiet);
    else if (window.matchMedia('(min-width: 1000px)').matches) openMenu({ ...quiet, view: 'profile' });
    else activateMode('about', quiet);
  }, [tourPage, tourNav, activateMode, openMenu]);

  // Sync browser Back/Forward and manual hash navigation
  useEffect(() => {
    const syncFromUrl = () => {
      const bad = isMissing();
      setMissing(bad);
      const auth = bad ? null : parseAuth();
      setAuthHash(auth);
      if (bad || auth) return;
      const target = parseHashMode();
      if (inTour.current && !PUBLIC_PAGES[target]) {
        setTourNav((n) => n + 1);
        return;
      }
      if (target) {
        if (target !== activeModeRef.current || !startedRef.current) {
          activateMode(target, { pushHistory: false });
        }
      } else if (startedRef.current || activeModeRef.current !== null) {
        openMenu({ pushHistory: false, view: parseHashView() });
      } else {
        setDeskView(parseHashView());
      }
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, [activateMode, openMenu]);

  // Desktop keeps Profile inside the home shell; phones have it as its own page
  const backToProfile = useCallback(() => {
    if (window.matchMedia('(min-width: 1000px)').matches) openMenu({ view: 'profile' });
    else start('about');
  }, [openMenu, start]);

  const introAdvance = useCallback(() => {
    if (!pickerOn) setPickerOn(true);
  }, [pickerOn]);

  const handleSelectTab = useCallback(
    (t) => {
      if (t === 'roadmap') openRoadmap();
      else if (t === 'home' || t === 'jlpt') {
        if (t === 'jlpt' && currentTab !== 'home') {
          openMenu({ pushHistory: false, view: 'jlpt' });
          showDeskView('jlpt');
        } else if (currentTab !== 'home') goMenu();
        else if (deskView !== t) showDeskView(t);
        else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          introRef.current
            ?.querySelector('.m-scroll')
            ?.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else {
        start(t);
      }
    },
    [currentTab, deskView, goMenu, openMenu, openRoadmap, showDeskView, start]
  );

  const pickFromSide = (id) => {
    if (id === 'profile') openMenu({ view: 'profile' });
    else if (id === activeMode) window.scrollTo({ top: 0, behavior: 'smooth' });
    else handleSelectTab(id);
  };

  // Intro keyboard shortcuts
  useEffect(() => {
    if (fullPage || touring || !introOpen || deskView === 'roadmap') return;
    const onKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (pickerOn) {
        if (e.key === '1') start('vocab');
        else if (e.key === '2') start('kanji');
        else if (e.key === '3') start('bash');
        else if (e.key === '4') start('bumpo');
        else if (e.key === '5') start('vbash');
        else if (e.key === '6') start('progress');
        else if (e.key === '7') start('kana');
        return;
      }
      if ((e.code === 'Space' || e.key === 'Enter') && !(e.target.closest && e.target.closest('a'))) {
        e.preventDefault();
        introAdvance();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [fullPage, touring, introOpen, deskView, pickerOn, start, introAdvance]);

  if (fullPage) {
    return (
      <>
        <MochiSymbol />
        <div className={`top-tint ${topTint}`} key={topTint} aria-hidden="true" />
        {missing ? (
          <NotFound onHome={() => leaveMissing('')} onRoadmap={() => leaveMissing('#roadmap')} />
        ) : authView ? (
          <AuthPage
            view={authView}
            onView={(v) => {
              window.history.replaceState(null, '', `#${v}`);
              setAuthHash(v);
            }}
            onDone={(how) => {
              // after a login, the level and goal come with the account
              showGuide(how === 'signup' && !store.get(WELCOME_KEY, 0) && isNewcomer());
              setGuest('intro');
              window.location.hash = '';
            }}
            onClose={() => {
              window.location.hash = '';
            }}
          />
        ) : PublicPage ? (
          <Suspense fallback={null}>
            <PublicPage
              active
              backLabel="Back to start"
              onBack={() => {
                window.location.hash = '';
              }}
            />
          </Suspense>
        ) : locked ? (
          <StartPage
            view={guest}
            onBack={() => setGuest('intro')}
            onNext={() => {
              setTourStep(0);
              setPlace('map');
              setGuest(guest === 'intro' ? 'ask' : 'tour');
            }}
          />
        ) : (
          <Welcome
            onDone={(mode) => {
              showGuide(false);
              if (mode) start(mode);
            }}
          />
        )}
        <SaveNotice />
        <HelloToast />
      </>
    );
  }

  return (
    <>
      <MochiSymbol />
      {/* A new key gives iOS a fresh element to read when the colour changes. */}
      <div className={`top-tint ${topTint}`} key={`${topTint}-${theme}-${activeMode}`} aria-hidden="true" />
      <Petals id="petals" className="petals" count={9} />
      {touring && <TourTop />}
      {touring && <TourTip index={stop} onStep={setTourStep} />}
      <div className="mc-pages" inert={showOnly ? '' : undefined}>

      <IntroHome
        introOpen={introOpen}
        introLeaving={introLeaving}
        introHidden={introHidden}
        introRef={introRef}
        onStart={start}
        onPrefetch={prefetchMode}
        theme={theme}
        onToggleTheme={toggleTheme}
        vocabKnown={vocabKnown}
        kanjiKnown={kanjiKnown}
        deskView={deskView}
        onDeskView={showDeskView}
        onOpenRoadmap={openRoadmap}
        activeTab={activeTab}
        loads={loads}
        touring={touring}
      >
        {roadVisited && (
          <PageGate
            active={onRoadmap}
            name="the roadmap"
            fallback={
              <div className="rm-wait">
                <MochiLoader title="日本" note="Unfolding the map" />
              </div>
            }
          >
            <RoadmapPage
              active={onRoadmap}
              dark={theme === 'dark'}
              trip={trip}
              onHome={goHomeView}
              onKana={openKana}
              onLessonOpen={setRoadLesson}
              tour={touring ? TOUR[stop].id : null}
              onTourPlace={setPlace}
              onTourDone={() => setGuest('wall')}
            />
          </PageGate>
        )}
      </IntroHome>

      {visitedModes.has('vocab') && (
        <PageGate active={started && activeMode === 'vocab'} shape="cards" name="Vocab flashcards">
          <VocabFlashcards
            active={started && activeMode === 'vocab'}
            knownSet={vocabKnown}
            onKnownChange={handleVocabKnownChange}
            onGoMenu={goMenu}
          />
        </PageGate>
      )}

      {visitedModes.has('kanji') && (
        <PageGate active={started && activeMode === 'kanji'} shape="cards" name="Kanji flashcards">
          <KanjiFlashcards
            active={started && activeMode === 'kanji'}
            knownSet={kanjiKnown}
            onKnownChange={handleKanjiKnownChange}
            onGoMenu={goMenu}
          />
        </PageGate>
      )}

      {visitedModes.has('bash') && (
        <PageGate active={started && activeMode === 'bash'} shape="list" name="Kanji Bash">
          <KanjiBash active={started && activeMode === 'bash'} onGoMenu={goMenu} />
        </PageGate>
      )}

      {visitedModes.has('bumpo') && (
        <PageGate active={started && activeMode === 'bumpo'} shape="list" name="Bumpo Bash">
          <BumpoBash active={started && activeMode === 'bumpo'} onGoMenu={goMenu} />
        </PageGate>
      )}

      {visitedModes.has('vbash') && (
        <PageGate active={started && activeMode === 'vbash'} shape="list" name="Vocab Bash">
          <VocabBash active={started && activeMode === 'vbash'} onGoMenu={goMenu} />
        </PageGate>
      )}

      {visitedModes.has('progress') && (
        <PageGate active={started && activeMode === 'progress'} shape="progress" name="My Progress">
          <ProgressPage
            active={started && activeMode === 'progress'}
            onStart={start}
            onGoMenu={goMenu}
          />
        </PageGate>
      )}

      {sideOn && (
        <SideBar
          fixed
          current={activeMode}
          inert={touring}
          onPick={pickFromSide}
          onPrefetch={prefetchMode}
          onToggleTheme={toggleTheme}
        />
      )}

      {visitedModes.has('kana') && (
        <PageGate active={started && activeMode === 'kana'} shape="list" name="Learn Kana">
          <KanaPage active={started && activeMode === 'kana'} task={kanaTask} onTaskDone={kanaDone} onTaskBack={kanaBack} />
        </PageGate>
      )}

      {visitedModes.has('quiz') && (
        <PageGate active={started && activeMode === 'quiz'} shape="list" name="Mochi Quiz">
          <MochiQuiz active={started && activeMode === 'quiz'} onGoMenu={goMenu} />
        </PageGate>
      )}

      {visitedModes.has('mock') && (
        <PageGate active={started && activeMode === 'mock'} shape="list" name="Mock Tests">
          <MockTests active={started && activeMode === 'mock'} onGoMenu={goMenu} />
        </PageGate>
      )}

      {visitedModes.has('about') && (
        <PageGate active={started && activeMode === 'about'} shape="list" name="Profile">
          <ProfilePage
            active={started && activeMode === 'about'}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </PageGate>
      )}

      {visitedModes.has('legal') && (
        <PageGate active={started && activeMode === 'legal'} shape="list" name="Copyright and data sources">
          <LegalPage active={started && activeMode === 'legal'} onBack={backToProfile} />
        </PageGate>
      )}

      {visitedModes.has('privacy') && (
        <PageGate active={started && activeMode === 'privacy'} shape="list" name="Privacy">
          <PrivacyPage active={started && activeMode === 'privacy'} onBack={backToProfile} />
        </PageGate>
      )}

      {visitedModes.has('terms') && (
        <PageGate active={started && activeMode === 'terms'} shape="list" name="Terms of use">
          <TermsPage active={started && activeMode === 'terms'} onBack={backToProfile} />
        </PageGate>
      )}

      </div>

      <StreakToast />
      <HelloToast />
      <SaveNotice />
      {!touring && <GoalReminder activeMode={started ? activeMode : null} onPractise={() => start('vbash')} />}

      <div className="mc-pages" inert={touring ? '' : undefined}>
        <MobileTabBar currentTab={activeTab} onSelectTab={handleSelectTab} onPrefetch={prefetchMode} />
      </div>
    </>
  );
}
