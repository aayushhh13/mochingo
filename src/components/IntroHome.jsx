import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DECK_STATS } from '../data/deckStats.js';
import { progressTracker } from '../utils/storage.js';
import { Petals } from './Petals.jsx';
import { ArrowRightIcon, ChevronRightIcon, MochiUse } from './Icons.jsx';
import { ProfileSections, ThemeButton } from './SharedControls.jsx';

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

export function IntroHome({
  introOpen,
  introLeaving,
  introHidden,
  introRef,
  pickerOn,
  onIntroAdvance,
  onStart,
  onPrefetch,
  theme,
  onToggleTheme,
  vocabKnownCount,
  kanjiKnownCount,
}) {
  const [deskView, setDeskView] = useState('home');
  const deskMainRef = useRef(null);
  const dVocabRef = useRef(null);
  const dKanjiRef = useRef(null);

  const greeting = useMemo(() => getGreeting(), []);

  // Recompute live bash activity when intro is visible
  const activity = useMemo(() => {
    void introOpen;
    const total = progressTracker.total();
    return {
      streak: progressTracker.streak(),
      today: total.today,
      answers: total.a,
    };
  }, [introOpen]);

  useEffect(() => {
    if (introOpen && !introLeaving) {
      setDeskView('home');
    }
  }, [introOpen, introLeaving]);

  const switchDeskView = (v) => {
    setDeskView(v);
    if (deskMainRef.current) deskMainRef.current.scrollTop = 0;
  };

  const scrollDeskSection = (ref) => {
    setDeskView('home');
    requestAnimationFrame(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const vk = Math.min(DECK_STATS.vocab, vocabKnownCount);
  const kk = Math.min(DECK_STATS.kanji, kanjiKnownCount);
  const vPct = DECK_STATS.vocab ? (vk / DECK_STATS.vocab) * 100 : 0;
  const kPct = DECK_STATS.kanji ? (kk / DECK_STATS.kanji) * 100 : 0;
  const fmt = (n) => n.toLocaleString('en-US');

  const prefetchHandlers = (mode) => ({
    onPointerEnter: () => onPrefetch?.(mode),
    onFocus: () => onPrefetch?.(mode),
  });

  return (
    <section
      ref={introRef}
      className={introLeaving ? 'intro leaving' : 'intro'}
      id="intro"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Mochingo"
      hidden={introHidden}
      onClick={(e) => {
        if (e.target.closest('.modes') || e.target.closest('.desk')) return;
        onIntroAdvance();
      }}
    >
      <Petals id="introPetals" className="intro-petals" count={12} />
      <ThemeButton onToggle={onToggleTheme} />

      <div className="desk" id="desk">
        <aside className="d-side">
          <div className="d-logo">
            <MochiUse />
            <span className="jp">Mochingo</span>
          </div>
          <nav className="d-nav" aria-label="Main">
            <button
              className={`dn${deskView === 'home' ? ' on' : ''}`}
              data-v="home"
              onClick={(e) => {
                e.stopPropagation();
                switchDeskView('home');
              }}
            >
              Home
            </button>
            <button
              className="dn"
              data-go="dVocab"
              onClick={(e) => {
                e.stopPropagation();
                scrollDeskSection(dVocabRef);
              }}
            >
              Vocab and Grammar
            </button>
            <button
              className="dn"
              data-go="dKanji"
              onClick={(e) => {
                e.stopPropagation();
                scrollDeskSection(dKanjiRef);
              }}
            >
              Kanji
            </button>
            <button
              className={`dn${deskView === 'kana' ? ' on' : ''}`}
              data-v="kana"
              onClick={(e) => {
                e.stopPropagation();
                switchDeskView('kana');
              }}
            >
              <span>
                <span className="jp">あ</span> Kana
              </span>{' '}
              <span className="d-pill">Soon</span>
            </button>
            <button className="dn" disabled>
              Mochi Quizz <span className="d-pill">Soon</span>
            </button>
            <button className="dn" disabled>
              JLPT Mock tests <span className="d-pill">Soon</span>
            </button>
            <button
              className="dn"
              data-start="progress"
              {...prefetchHandlers('progress')}
              onClick={(e) => {
                e.stopPropagation();
                onStart('progress');
              }}
            >
              My progress
            </button>
            <button
              className={`dn${deskView === 'profile' ? ' on' : ''}`}
              data-v="profile"
              onClick={(e) => {
                e.stopPropagation();
                switchDeskView('profile');
              }}
            >
              Profile
            </button>
          </nav>
          <ThemeButton onToggle={onToggleTheme} showLabels />
          <p className="d-tag">
            Learn Japanese,
            <br />
            one mochi at a time.
          </p>
        </aside>

        <div className="d-main" id="deskMain" ref={deskMainRef}>
          <div className="d-wrap" id="dvHome" hidden={deskView !== 'home'}>
            <section className="d-hero">
              <MochiUse />
              <div className="d-hero-body">
                <div className="d-hero-badges">
                  <span className="d-hero-jp jp">{greeting.jp}</span>
                  {activity.streak > 0 && (
                    <span className="d-hero-stat">
                      🔥 {activity.streak} day{activity.streak === 1 ? '' : 's'} streak
                    </span>
                  )}
                  {activity.today > 0 && (
                    <span className="d-hero-stat">{fmt(activity.today)} today</span>
                  )}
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

            <section id="dVocab" ref={dVocabRef}>
              <h2 className="d-h2">Pick a section</h2>
              <p className="d-sub">
                Five active practice modes across N5–N2, plus more on the way. Press 1–6 to jump
                straight in.
              </p>
              <div className="d-grid">
                <div className="d-card vocab">
                  <div className="d-ch">
                    <div>
                      <span
                        className="d-ico jp"
                        style={{ background: '#ff9a52', color: '#3a2013' }}
                        aria-hidden="true"
                      >
                        あ
                      </span>
                      <h3>Vocab and Grammar</h3>
                    </div>
                  </div>
                  <div className="d-tile">
                    <div className="t">
                      <h4>Vocab practice</h4>
                      <span className="d-pill ok">Open</span>
                    </div>
                    <p>Flashcards for N5 to N2 with examples, kanji and readings.</p>
                    <div className="f">
                      <span id="dnV">{fmt(DECK_STATS.vocab)} words</span>
                      <button
                        className="d-btn"
                        data-start="vocab"
                        {...prefetchHandlers('vocab')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('vocab');
                        }}
                      >
                        Start <kbd className="kbd-cap">1</kbd>
                      </button>
                    </div>
                  </div>
                  <div className="d-tile">
                    <div className="t">
                      <h4>Vocab Bash</h4>
                      <span className="d-pill ok">Open</span>
                    </div>
                    <p>Type the reading or the Japanese word, quick-fire.</p>
                    <div className="f">
                      <span id="dnVB">{fmt(DECK_STATS.vocab)} words</span>
                      <button
                        className="d-btn amber"
                        data-start="vbash"
                        {...prefetchHandlers('vbash')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('vbash');
                        }}
                      >
                        Start <kbd className="kbd-cap">5</kbd>
                      </button>
                    </div>
                  </div>
                  <div className="d-tile">
                    <div className="t">
                      <h4>Bumpo Bash</h4>
                      <span className="d-pill ok">Open</span>
                    </div>
                    <p>Type the verb or adjective form asked, quick-fire.</p>
                    <div className="f">
                      <span id="dnP">{fmt(DECK_STATS.bumpo)} words</span>
                      <button
                        className="d-btn amber"
                        data-start="bumpo"
                        {...prefetchHandlers('bumpo')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('bumpo');
                        }}
                      >
                        Start <kbd className="kbd-cap">4</kbd>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="d-card kanji" id="dKanji" ref={dKanjiRef}>
                  <div className="d-ch">
                    <div>
                      <span
                        className="d-ico jp"
                        style={{ background: '#c9474a' }}
                        aria-hidden="true"
                      >
                        字
                      </span>
                      <h3>Kanji</h3>
                    </div>
                  </div>
                  <div className="d-tile">
                    <div className="t">
                      <h4>Kanji practice</h4>
                      <span className="d-pill ok">Open</span>
                    </div>
                    <p>Meaning, on and kun readings and example words.</p>
                    <div className="f">
                      <span id="dnK">{fmt(DECK_STATS.kanji)} kanji</span>
                      <button
                        className="d-btn red"
                        data-start="kanji"
                        {...prefetchHandlers('kanji')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('kanji');
                        }}
                      >
                        Start <kbd className="kbd-cap">2</kbd>
                      </button>
                    </div>
                  </div>
                  <div className="d-tile">
                    <div className="t">
                      <h4>Kanji Bash</h4>
                      <span className="d-pill ok">Open</span>
                    </div>
                    <p>Type the reading, quick-fire.</p>
                    <div className="f">
                      <span id="dnB">{fmt(DECK_STATS.bash)} words</span>
                      <button
                        className="d-btn amber"
                        data-start="bash"
                        {...prefetchHandlers('bash')}
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('bash');
                        }}
                      >
                        Start <kbd className="kbd-cap">3</kbd>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="d-card quiz">
                  <div className="d-ch">
                    <div>
                      <span className="d-ico" style={{ background: '#2f8f64' }} aria-hidden="true">
                        ?
                      </span>
                      <h3>Mochi Quizz</h3>
                    </div>
                    <span className="d-pill">Coming soon</span>
                  </div>
                  <p>Short quizzes that mix vocab and kanji.</p>
                </div>

                <div className="d-card mock">
                  <div className="d-ch">
                    <div>
                      <span className="d-ico" style={{ background: '#7a4fd0' }} aria-hidden="true">
                        N
                      </span>
                      <h3>JLPT Mock tests</h3>
                    </div>
                    <span className="d-pill">Coming soon</span>
                  </div>
                  <p>Timed practice papers in the real exam format.</p>
                </div>
              </div>
            </section>

            <section id="dProgress" className="d-prog">
              <div className="t">
                <h3>Your study snapshot</h3>
                <span>
                  {activity.answers
                    ? `${fmt(activity.answers)} Bash answers logged`
                    : 'Every flashcard & Bash answer is saved on this device'}
                </span>
              </div>
              <div className="d-lv">
                <div className="l">
                  <span>Vocab flashcards</span>
                  <span>
                    {fmt(vk)} / {fmt(DECK_STATS.vocab)} known
                  </span>
                </div>
                <div className="d-track">
                  <i style={{ width: `${vPct}%`, background: 'linear-gradient(90deg, #ffb340, #ee6a0b)' }}></i>
                </div>
              </div>
              <div className="d-lv">
                <div className="l">
                  <span>Kanji flashcards</span>
                  <span>
                    {fmt(kk)} / {fmt(DECK_STATS.kanji)} known
                  </span>
                </div>
                <div className="d-track">
                  <i style={{ width: `${kPct}%`, background: 'linear-gradient(90deg, #de5a62, #c44350)' }}></i>
                </div>
              </div>
              <div className="d-row">
                <button
                  className="d-btn dark"
                  data-start="progress"
                  {...prefetchHandlers('progress')}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStart('progress');
                  }}
                >
                  Open my progress <kbd className="kbd-cap">6</kbd>
                </button>
              </div>
            </section>

            <footer className="d-foot">
              <span>Mochingo, made with care for JLPT learners.</span>
              <button
                className="d-link"
                data-v="profile"
                onClick={(e) => {
                  e.stopPropagation();
                  switchDeskView('profile');
                }}
              >
                Profile and credits
              </button>
            </footer>
          </div>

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
                  switchDeskView('home');
                }}
              >
                Back to home
              </button>
            </div>
          </div>

          <div className="d-wrap" id="dvKana" hidden={deskView !== 'kana'}>
            <section className="soon">
              <div className="soon-mochi" aria-hidden="true">
                <MochiUse />
              </div>
              <span className="d-pill">Coming soon</span>
              <h2 className="jp">ひらがな・カタカナ</h2>
              <p>
                Hiragana and katakana practice is on its way: stroke order, sound matching and quick
                drills to get every kana sorted before you start on words.
              </p>
              <button
                className="d-btn"
                data-v="home"
                onClick={(e) => {
                  e.stopPropagation();
                  switchDeskView('home');
                }}
              >
                Back to home
              </button>
            </section>
          </div>
        </div>
      </div>

      <div className="intro-inner">
        <div className="intro-main">
          <div className="hero">
            <span className="sun" aria-hidden="true"></span>
            <div className="hero-mochi" aria-hidden="true">
              <span className="bubble jp">{greeting.jp}</span>
              <MochiUse />
            </div>
            <h1 className="intro-title jp">Mochingo</h1>
            <p className="intro-desc">JLPT N5 to N2 flashcards. Soft, sweet and easy to remember.</p>
          </div>

          <div className="facts">
            <span className="fact">
              <b className="jp">N5</b>
              <span id="introN5">{fmt(DECK_STATS.n5)}</span> words
            </span>
            <span className="fact n4">
              <b className="jp">N4</b>
              <span id="introN4">{fmt(DECK_STATS.n4)}</span> words
            </span>
            <span className="fact n3">
              <b className="jp">N3</b>
              <span id="introN3">{fmt(DECK_STATS.n3)}</span> words
            </span>
            <span className="fact n2">
              <b className="jp">N2</b>
              <span id="introN2">{fmt(DECK_STATS.n2)}</span> words
            </span>
            <span className="fact k">
              <b className="jp">字</b>
              <span id="introK">{fmt(DECK_STATS.kanji)}</span> kanji
            </span>
          </div>

          <section className="progress-card" aria-label="Your progress">
            {(activity.streak > 0 || activity.today > 0) && (
              <div className="pg-chips">
                {activity.streak > 0 && (
                  <span className="pg-chip">
                    🔥 {activity.streak} day{activity.streak === 1 ? '' : 's'} streak
                  </span>
                )}
                {activity.today > 0 && (
                  <span className="pg-chip">{fmt(activity.today)} answers today</span>
                )}
              </div>
            )}
            <div className="pg-row">
              <span>Words you know</span>
              <b>
                <span id="pgV">{fmt(vk)}</span> / <span id="pgVT">{fmt(DECK_STATS.vocab)}</span>
              </b>
            </div>
            <div className="pg-bar">
              <i id="pgVBar" style={{ width: `${vPct}%` }}></i>
            </div>
            <div className="pg-row">
              <span>Kanji you know</span>
              <b>
                <span id="pgK">{fmt(kk)}</span> / <span id="pgKT">{fmt(DECK_STATS.kanji)}</span>
              </b>
            </div>
            <div className="pg-bar k">
              <i id="pgKBar" style={{ width: `${kPct}%` }}></i>
            </div>
          </section>

          <button
            className="start"
            id="startBtn"
            hidden={pickerOn}
            onClick={(e) => {
              e.stopPropagation();
              onIntroAdvance();
            }}
          >
            Tap to start
            <ArrowRightIcon />
          </button>

          <div className="modes" id="modes" hidden={!pickerOn}>
            <p className="modes-title">Pick a mode</p>
            <button
              className="mode m-vocab"
              data-mode="vocab"
              {...prefetchHandlers('vocab')}
              onClick={(e) => {
                e.stopPropagation();
                onStart('vocab');
              }}
            >
              <span className="mi" aria-hidden="true">
                <MochiUse />
              </span>
              <span className="mt">
                <b>Vocab practice</b>
                <small>
                  <span id="modeV">{fmt(DECK_STATS.vocab)}</span> words · N5 to N2
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-kanji"
              data-mode="kanji"
              {...prefetchHandlers('kanji')}
              onClick={(e) => {
                e.stopPropagation();
                onStart('kanji');
              }}
            >
              <span className="mi jp" aria-hidden="true">
                字
              </span>
              <span className="mt">
                <b>Kanji practice</b>
                <small>
                  <span id="modeK">{fmt(DECK_STATS.kanji)}</span> kanji · meaning, readings, words
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-bash"
              data-mode="vbash"
              {...prefetchHandlers('vbash')}
              onClick={(e) => {
                e.stopPropagation();
                onStart('vbash');
              }}
            >
              <span className="mi jp" aria-hidden="true">
                語
              </span>
              <span className="mt">
                <b>Vocab bash</b>
                <small>
                  <span id="modeVB">{fmt(DECK_STATS.vocab)}</span> words · type the reading or the
                  word
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-bash"
              data-mode="bumpo"
              {...prefetchHandlers('bumpo')}
              onClick={(e) => {
                e.stopPropagation();
                onStart('bumpo');
              }}
            >
              <span className="mi jp" aria-hidden="true">
                文
              </span>
              <span className="mt">
                <b>Bumpo bash</b>
                <small>
                  <span id="modeP">{fmt(DECK_STATS.bumpo)}</span> words · type the verb or adjective
                  form
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-bash"
              data-mode="bash"
              {...prefetchHandlers('bash')}
              onClick={(e) => {
                e.stopPropagation();
                onStart('bash');
              }}
            >
              <span className="mi jp" aria-hidden="true">
                打
              </span>
              <span className="mt">
                <b>Kanji bash</b>
                <small>
                  <span id="modeB">{fmt(DECK_STATS.bash)}</span> words · type the reading, quick-fire
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
