import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CARDS } from '../data/vocabData.js';
import { KCARDS } from '../data/kanjiData.js';
import { BUMPO_WORDS } from '../data/bumpoData.js';
import { KANJI_BASH_BANK } from '../utils/kanjiBank.js';
import { Petals } from './Petals.jsx';
import { ArrowRightIcon, ChevronRightIcon, MochiUse } from './Icons.jsx';
import { ProfileSections, ThemeButton } from './SharedControls.jsx';

export function IntroHome({
  introOpen,
  introLeaving,
  introHidden,
  introRef,
  pickerOn,
  onIntroAdvance,
  onStart,
  theme,
  onToggleTheme,
  vocabKnownCount,
  kanjiKnownCount,
}) {
  const [deskView, setDeskView] = useState('home');
  const deskMainRef = useRef(null);
  const dVocabRef = useRef(null);
  const dKanjiRef = useRef(null);

  const counts = useMemo(() => {
    const n5 = CARDS.filter((c) => c.lvl === 5).length;
    const n4 = CARDS.filter((c) => c.lvl === 4).length;
    const n3 = CARDS.filter((c) => c.lvl === 3).length;
    const n2 = CARDS.filter((c) => c.lvl === 2).length;
    return {
      n5,
      n4,
      n3,
      n2,
      vocab: CARDS.length,
      kanji: KCARDS.length,
      bash: KANJI_BASH_BANK.length,
      bumpo: BUMPO_WORDS.length,
    };
  }, []);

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

  const vk = Math.min(counts.vocab, vocabKnownCount);
  const kk = Math.min(counts.kanji, kanjiKnownCount);
  const vPct = counts.vocab ? (vk / counts.vocab) * 100 : 0;
  const kPct = counts.kanji ? (kk / counts.kanji) * 100 : 0;
  const fmt = (n) => n.toLocaleString('en-US');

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
              <div>
                <h1 className="jp">Konnichiwa!</h1>
                <p>
                  Ready for a little Japanese today? Pick a section below, or jump back in where
                  you stopped.
                </p>
                <div className="d-row">
                  <button
                    className="d-btn dark"
                    data-start="vocab"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStart('vocab');
                    }}
                  >
                    Continue vocab
                  </button>
                  <button
                    className="d-btn light"
                    data-start="kanji"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStart('kanji');
                    }}
                  >
                    Continue kanji
                  </button>
                </div>
              </div>
            </section>

            <section id="dVocab" ref={dVocabRef}>
              <h2 className="d-h2">Pick a section</h2>
              <p className="d-sub">Four areas, one app. Two are open now, two are on the way.</p>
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
                      <span id="dnV">{fmt(counts.vocab)} words</span>
                      <button
                        className="d-btn"
                        data-start="vocab"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('vocab');
                        }}
                      >
                        Start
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
                      <span id="dnVB">{fmt(counts.vocab)} words</span>
                      <button
                        className="d-btn amber"
                        data-start="vbash"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('vbash');
                        }}
                      >
                        Start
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
                      <span id="dnP">{fmt(counts.bumpo)} words</span>
                      <button
                        className="d-btn amber"
                        data-start="bumpo"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('bumpo');
                        }}
                      >
                        Start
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
                      <span id="dnK">{fmt(counts.kanji)} kanji</span>
                      <button
                        className="d-btn red"
                        data-start="kanji"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('kanji');
                        }}
                      >
                        Start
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
                      <span id="dnB">{fmt(counts.bash)} words</span>
                      <button
                        className="d-btn amber"
                        data-start="bash"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart('bash');
                        }}
                      >
                        Start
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

            <section id="dProgress">
              <h2 className="d-h2">My progress</h2>
              <p className="d-sub">
                Every Bash answer is tracked on its own page: accuracy, mastered words, weak spots
                and daily activity.
              </p>
              <div className="d-row">
                <button
                  className="d-btn dark"
                  data-start="progress"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStart('progress');
                  }}
                >
                  Open my progress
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
              <span className="bubble jp">こんにちは！</span>
              <MochiUse />
            </div>
            <h1 className="intro-title jp">Mochingo</h1>
            <p className="intro-desc">JLPT N5 to N2 flashcards. Soft, sweet and easy to remember.</p>
          </div>

          <div className="facts">
            <span className="fact">
              <b className="jp">N5</b>
              <span id="introN5">{fmt(counts.n5)}</span> words
            </span>
            <span className="fact n4">
              <b className="jp">N4</b>
              <span id="introN4">{fmt(counts.n4)}</span> words
            </span>
            <span className="fact n3">
              <b className="jp">N3</b>
              <span id="introN3">{fmt(counts.n3)}</span> words
            </span>
            <span className="fact n2">
              <b className="jp">N2</b>
              <span id="introN2">{fmt(counts.n2)}</span> words
            </span>
            <span className="fact k">
              <b className="jp">字</b>
              <span id="introK">{counts.kanji}</span> kanji
            </span>
          </div>

          <section className="progress-card" aria-label="Your progress">
            <div className="pg-row">
              <span>Words you know</span>
              <b>
                <span id="pgV">{fmt(vk)}</span> / <span id="pgVT">{fmt(counts.vocab)}</span>
              </b>
            </div>
            <div className="pg-bar">
              <i id="pgVBar" style={{ width: `${vPct}%` }}></i>
            </div>
            <div className="pg-row">
              <span>Kanji you know</span>
              <b>
                <span id="pgK">{fmt(kk)}</span> / <span id="pgKT">{fmt(counts.kanji)}</span>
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
                  <span id="modeV">{fmt(counts.vocab)}</span> words · N5 to N2
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-kanji"
              data-mode="kanji"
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
                  <span id="modeK">{counts.kanji}</span> kanji · meaning, readings, words
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-bash"
              data-mode="vbash"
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
                  <span id="modeVB">{fmt(counts.vocab)}</span> words · type the reading or the word
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-bash"
              data-mode="bumpo"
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
                  <span id="modeP">{fmt(counts.bumpo)}</span> words · type the verb or adjective
                  form
                </small>
              </span>
              <ChevronRightIcon className="go" size={22} strokeWidth={3} />
            </button>
            <button
              className="mode m-bash"
              data-mode="bash"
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
                  <span id="modeB">{fmt(counts.bash)}</span> words · type the reading, quick-fire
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
