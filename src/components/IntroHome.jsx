import { useDailyGoal } from '../utils/dailyGoal.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DECK_STATS } from '../data/deckStats.js';
import { progressTracker } from '../utils/storage.js';
import { quoteOfTheDay } from '../data/quotes.js';
import { Petals } from './Petals.jsx';
import iconProfile from '../assets/icons/mochi-profile.webp';
import { ChevronRightIcon, MochiUse } from './Icons.jsx';
import { DeskNavIcon, FlashPicker, BashPicker, JlptHub } from './DeskHub.jsx';
import { ProfileSections, ThemeButton } from './SharedControls.jsx';
import { RoadmapCard } from '../features/roadmap/RoadmapCard.jsx';


const WEEKDAYS = [
  { short: 'S', full: 'Sunday' },
  { short: 'M', full: 'Monday' },
  { short: 'T', full: 'Tuesday' },
  { short: 'W', full: 'Wednesday' },
  { short: 'T', full: 'Thursday' },
  { short: 'F', full: 'Friday' },
  { short: 'S', full: 'Saturday' },
];

// The JLPT hub and the pickers opened from it
const JLPT_VIEWS = new Set(['jlpt', 'flashcards', 'mochibash']);

function getGreeting() {
  const hr = new Date().getHours();
  if (hr >= 5 && hr < 11) {
    return {
      jp: 'おはようございます！',
      hero: 'Ohayou!',
      sub: 'Morning focus — fresh mind, fresh Japanese words.',
    };
  }
  if (hr >= 11 && hr < 18) {
    return {
      jp: 'こんにちは！',
      hero: 'Konnichiwa!',
      sub: 'Ready for a little Japanese today? Pick a section below, or jump back in.',
    };
  }
  return {
    jp: 'こんばんは！',
    hero: 'Konbanwa!',
    sub: 'Evening review — lock in what you learned today.',
  };
}

const motionOk = () =>
  typeof window.matchMedia !== 'function' ||
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function IntroHome({
  introOpen,
  introLeaving,
  introHidden,
  introRef,
  onStart,
  onPrefetch,
  theme,
  onToggleTheme,
  vocabKnownCount,
  kanjiKnownCount,
  deskView,
  onDeskView,
  onOpenRoadmap,
  activeTab,
  children,
}) {
  const deskMainRef = useRef(null);
  const phoneScrollRef = useRef(null);

  // The curtain opens when the JLPT tab is entered from another tab, but not
  // when stepping back to the hub from a picker, quiz or session opened from it.
  const [curtainOn, setCurtainOn] = useState(
    () => introOpen && deskView === 'jlpt' && motionOk()
  );
  const [lastTab, setLastTab] = useState(activeTab);
  if (activeTab !== lastTab) {
    setLastTab(activeTab);
    setCurtainOn(activeTab === 'jlpt' && introOpen && deskView === 'jlpt' && motionOk());
  }

  const { target: DAILY_GOAL } = useDailyGoal();
  const goalDone = (n) => n >= DAILY_GOAL;
  const greeting = useMemo(() => getGreeting(), []);
  const quote = useMemo(() => quoteOfTheDay(), []);

  // Recompute live activity whenever this screen comes back
  const activity = useMemo(() => {
    void introOpen;
    void deskView;
    const total = progressTracker.total();
    return {
      streak: progressTracker.streak(),
      today: total.today,
      answers: total.a,
      week: progressTracker.days(7),
      road: progressTracker.road(),
    };
  }, [introOpen, deskView]);
  const onRoadmap = deskView === 'roadmap';

  // Each view starts at the top (the desktop panel and the phone page)
  useEffect(() => {
    if (deskMainRef.current) deskMainRef.current.scrollTop = 0;
    if (phoneScrollRef.current) phoneScrollRef.current.scrollTop = 0;
  }, [deskView, introOpen]);

  const vk = Math.min(DECK_STATS.vocab, vocabKnownCount);
  const kk = Math.min(DECK_STATS.kanji, kanjiKnownCount);
  const fmt = (n) => n.toLocaleString('en-US');

function isKeyboardFocus(el) {
  try {
    return Boolean(el && el.matches(':focus-visible'));
  } catch {
    return false;
  }
}

  const prefetchHandlers = (mode) => ({
    onPointerEnter: (e) => {
      if (e.pointerType === 'mouse') onPrefetch?.(mode);
    },
    onFocus: (e) => {
      if (isKeyboardFocus(e.currentTarget)) onPrefetch?.(mode);
    },
  });

  // Shown in both the desktop and the phone layout
  const weekDots = (
    <ol className="d-wk-days">
      {activity.week.map((day, i) => {
        const label = WEEKDAYS[day.dow];
        const done = day.a > 0;
        return (
          <li
            key={day.key}
            className={`d-wk-day${done ? ' on' : ''}${i === activity.week.length - 1 ? ' today' : ''}`}
            aria-label={`${label.full}: ${done ? 'practised' : 'no practice'}`}
          >
            <span className="dc" aria-hidden="true">
              {done ? '✓' : ''}
            </span>
            <span className="dl" aria-hidden="true">
              {label.short}
            </span>
          </li>
        );
      })}
    </ol>
  );
  const quoteCard = (
    <section className="d-quote" aria-label="Quote of the day">
      <span className="d-q-tag">Quote of the day</span>
      <p className="d-q-jp jp" lang="ja">
        {quote.jp}
      </p>
      <p className="d-q-en">{quote.en}</p>
    </section>
  );
  const hubProps = { onView: onDeskView, onStart, prefetch: prefetchHandlers };
  const jlptView =
    deskView === 'jlpt' ? (
      <JlptHub {...hubProps} vocabKnown={vk} kanjiKnown={kk} />
    ) : deskView === 'flashcards' ? (
      <FlashPicker {...hubProps} />
    ) : deskView === 'mochibash' ? (
      <BashPicker {...hubProps} />
    ) : null;

  return (
    <section
      ref={introRef}
      className={`intro${introLeaving ? ' leaving' : ''}${JLPT_VIEWS.has(deskView) ? ' jlpt-theme' : ''}`}
      id="intro"
      aria-label="Welcome to Mochingo"
      hidden={introHidden}
    >
      <Petals id="introPetals" className="intro-petals" count={12} />
      <div className="desk" id="desk">
        <aside className="d-side">
          <div className="d-logo">
            <MochiUse />
            <span className="jp">Mochingo</span>
          </div>
          <nav className="d-nav" aria-label="Main">
            {[
              { id: 'home', label: 'Home', view: 'home' },
              { id: 'roadmap', label: 'Roadmap', view: 'roadmap' },
              { id: 'jlpt', label: 'JLPT', view: 'jlpt' },
              { id: 'kana', label: 'Kana Bash', mode: 'kana' },
              { id: 'progress', label: 'Ranked Progress', mode: 'progress' },
              { id: 'profile', label: 'Profile', view: 'profile' },
            ].map((n) => {
              const on =
                n.view === deskView ||
                (n.view === 'jlpt' && JLPT_VIEWS.has(deskView));
              return (
                <button
                  key={n.id}
                  className={`dn${on ? ' on' : ''}`}
                  aria-current={on ? 'page' : undefined}
                  {...(n.mode || n.view === 'roadmap' ? prefetchHandlers(n.mode || n.view) : {})}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (n.mode) onStart(n.mode);
                    else if (n.view === 'roadmap') onOpenRoadmap();
                    else onDeskView(n.view);
                  }}
                >
                  <DeskNavIcon name={n.id} />
                  {n.label}
                </button>
              );
            })}
          </nav>
          <ThemeButton onToggle={onToggleTheme} showLabels />
          <p className="d-tag">
            Learn Japanese,
            <br />
            one mochi at a time.
          </p>
        </aside>

        <div className="d-main" id="deskMain" ref={deskMainRef} hidden={onRoadmap}>
          <div className="d-wrap" id="dvHome" hidden={deskView !== 'home'}>
            <div className="d-top">
              <section className="d-hero">
                <MochiUse />
                <div className="d-hero-body">
                  <div className="d-hero-badges">
                    <span className="d-hero-jp jp">{greeting.jp}</span>
                  </div>
                  <h1 className="jp">{greeting.hero}</h1>
                  <p>{greeting.sub}</p>
                  <div className="d-row">
                    <button
                      className="d-btn dark"
                      data-start="vocab"
                      {...prefetchHandlers('vocab')}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStart('vocab');
                      }}
                    >
                      Continue vocab <kbd className="kbd-cap">1</kbd>
                    </button>
                    <button
                      className="d-btn light"
                      data-start="kanji"
                      {...prefetchHandlers('kanji')}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStart('kanji');
                      }}
                    >
                      Continue kanji <kbd className="kbd-cap">2</kbd>
                    </button>
                  </div>
                </div>
              </section>

              <div className="d-top-side">
                <section className="d-week" aria-label="This week's streak">
                  <div className="d-wk-top">
                    <h3>This week</h3>
                    <span className="d-wk-count">
                      🔥 {activity.streak} day{activity.streak === 1 ? '' : 's'} streak
                    </span>
                  </div>
                  {weekDots}
                  <div className="d-goal">
                    <span>
                      🎯 {fmt(Math.min(activity.today, DAILY_GOAL))} / {DAILY_GOAL} answers today
                      {goalDone(activity.today) ? ' ✓' : ''}
                    </span>
                    <div
                      className="d-goal-track"
                      role="progressbar"
                      aria-label="Daily goal"
                      aria-valuemin="0"
                      aria-valuemax={DAILY_GOAL}
                      aria-valuenow={Math.min(activity.today, DAILY_GOAL)}
                    >
                      <i style={{ width: `${Math.min(100, (activity.today / DAILY_GOAL) * 100)}%` }}></i>
                    </div>
                    <button className="d-goal-edit" onClick={() => onStart('about')}>
                      Change goal
                    </button>
                  </div>
                  <p className="d-wk-note">
                    {activity.today > 0
                      ? `${fmt(activity.today)} answers today. Keep it going!`
                      : 'Answer a few questions today to light up the streak.'}
                  </p>
                </section>

                {quoteCard}
              </div>
            </div>

            <RoadmapCard
              id="dRoadTitle"
              road={activity.road}
              onOpen={onOpenRoadmap}
              prefetch={prefetchHandlers('roadmap')}
            />
          </div>

          {jlptView}

          <div className="d-wrap" id="dvProfile" hidden={deskView !== 'profile'}>
            <div>
              <h1 className="d-h2" style={{ fontSize: '2.2rem' }}>
                Profile
              </h1>
              <p className="d-sub">Your account, your data and everything about Mochingo.</p>
            </div>
            <section className="panel ab-card ab-me">
              <div className="ab-av" aria-hidden="true">
                <MochiUse />
              </div>
              <div>
                <h2 className="jp">Guest learner</h2>
                <p>Your progress is saved on this device.</p>
              </div>
            </section>
            <ProfileSections
              theme={theme}
              onToggleTheme={onToggleTheme}
              onOpenLegal={() => onStart('legal')}
              themeBtnId="dabTheme"
              exportBtnId="dabExport"
              vocabCountId="daV"
              kanjiCountId="daK"
              wrappedInGrid
            />
            <div>
              <button
                className="d-btn"
                data-v="home"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeskView('home');
                }}
              >
                Back to home
              </button>
            </div>
          </div>
        </div>

      </div>

      {curtainOn && (
        <div className="d-noren" aria-hidden="true" onAnimationEnd={() => setCurtainOn(false)}>
          <span className="jp">合</span>
          <span className="jp">格</span>
        </div>
      )}

      <div className="intro-inner" hidden={onRoadmap}>
        <header className="m-topbar">
          <button
            className="m-profile"
            aria-label="Profile and settings"
            {...prefetchHandlers('about')}
            onClick={(e) => {
              e.stopPropagation();
              onStart('about');
            }}
          >
            <img src={iconProfile} alt="" width="56" height="56" decoding="async" />
          </button>
          <span className="m-streak" role="img" aria-label={`${activity.streak} day streak`}>
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 2C13 6 18 8 18 14a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 2 1 0-3 0-5 1-7Z"
                fill="#E8742A"
              />
              <path d="M12 12c.5 2 3 3 3 5a3 3 0 0 1-6 0c0-1.5 2-2 3-5Z" fill="#F7C873" />
            </svg>
            <b aria-hidden="true">{activity.streak}</b>
            <span className="m-streak-l" aria-hidden="true">
              day streak
            </span>
          </span>
          <button className="m-bell" aria-label="Notifications">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z" />
              <path d="M10 20a2 2 0 0 0 4 0" />
            </svg>
          </button>
        </header>
        <div className="m-scroll" ref={phoneScrollRef}>
        {jlptView ? (
          <div className="m-body m-jlpt">{jlptView}</div>
        ) : (
        <div className="m-body">
          <section className="m-greet" aria-label="Greeting">
            <div className="m-hill" aria-hidden="true"></div>
            <div className="m-greet-txt">
              <p className="jp" lang="ja">
                {greeting.jp}
              </p>
              <h1>
                Let’s learn
                <br />
                Japanese today!
              </h1>
            </div>
            <div className="m-greet-face" aria-hidden="true">
              <MochiUse />
            </div>
          </section>

          <section className="m-card m-goal" aria-label="Daily goal">
            <h2>Daily Goal</h2>
            <div className="m-goal-num">
              {fmt(Math.min(activity.today, DAILY_GOAL))} / {DAILY_GOAL}
              <small>answers today</small>
            </div>
            <p className="m-sub">
              {goalDone(activity.today)
                ? 'Goal reached today. Nice work!'
                : activity.streak > 0
                ? 'Keep the streak going!'
                : 'Answer a few to start a streak!'}{' '}
              <button className="d-goal-edit" onClick={() => onStart('about')}>
                Change goal
              </button>
            </p>
            <div
              className="m-track"
              role="progressbar"
              aria-label="Answers today"
              aria-valuemin="0"
              aria-valuemax={DAILY_GOAL}
              aria-valuenow={Math.min(activity.today, DAILY_GOAL)}
            >
              <i style={{ width: `${Math.min(100, (activity.today / DAILY_GOAL) * 100)}%` }}></i>
            </div>
            {weekDots}
          </section>

          <RoadmapCard
            id="mRoadTitle"
            road={activity.road}
            onOpen={onOpenRoadmap}
            prefetch={prefetchHandlers('roadmap')}
          />

          <section className="m-cont" aria-label="Continue learning">
            <h2>Continue Learning</h2>
            <p className="m-cont-sub">Vocab flashcards</p>
            <p className="m-cont-big">
              {fmt(vk)} <small>/ {fmt(DECK_STATS.vocab)}</small>
            </p>
            <p className="m-cont-lbl">
              words known
              <br />
              {fmt(kk)} / {fmt(DECK_STATS.kanji)} kanji known
            </p>
            <div className="m-stack" aria-hidden="true">
              <i className="c1"></i>
              <i className="c2">
                <MochiUse />
              </i>
            </div>
            <div className="m-go-row">
              {[
                ['vocab', 'Vocab'],
                ['kanji', 'Kanji'],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  className="m-go"
                  aria-label={`Continue ${mode} flashcards`}
                  {...prefetchHandlers(mode)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStart(mode);
                  }}
                >
                  {label}
                  <ChevronRightIcon size={18} strokeWidth={3} />
                </button>
              ))}
            </div>
          </section>

          {quoteCard}
        </div>
        )}
        </div>
      </div>
      {children}
    </section>
  );
}
