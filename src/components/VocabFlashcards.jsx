import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CARDS, TAGS } from '../data/vocabData.js';
import { enSize, jpSize } from '../utils/japanese.js';
import { canSpeak, speak } from '../utils/speech.js';
import { progressTracker } from '../utils/storage.js';
import { inLevel } from '../utils/level.js';
import { useInert } from '../hooks/useInert.js';
import { useFlashcardDeck } from '../hooks/useFlashcardDeck.js';
import {
  AppHeader,
  DeckTabs,
  SegmentedControl,
  ToggleSwitch,
} from './SharedControls.jsx';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MochiUse,
  RetryIcon,
  SpeakerIcon,
} from './Icons.jsx';

const DEFAULTS = {
  deck: 'all',
  order: 'shuffle',
  filter: 'all',
  dir: 'jp',
  kanji: false,
  ex: true,
};

const getVocabPool = (s) => CARDS.filter((c) => inLevel(c.lvl, s.deck, s.scope));

export function VocabFlashcards({ active, knownSet, onKnownChange, onGoMenu }) {
  const mainRef = useRef(null);
  const kanjiRef = useRef(null);
  const [wrapWidth, setWrapWidth] = useState(320);
  const [resizeTick, setResizeTick] = useState(0);

  useInert(mainRef, !active);

  const counts = useMemo(
    () => ({
      all: CARDS.length,
      5: CARDS.filter((c) => c.lvl === 5).length,
      4: CARDS.filter((c) => c.lvl === 4).length,
      3: CARDS.filter((c) => c.lvl === 3).length,
      2: CARDS.filter((c) => c.lvl === 2).length,
    }),
    []
  );

  const speakCard = useCallback((arg, kanji) => {
    if (typeof arg === 'string') speak(arg, kanji);
    else if (arg && arg.kana) speak(arg.kana, arg.kanji);
  }, []);

  const markVocabCard = useCallback((card, good) => {
    progressTracker.recCard('v', card.id, card.lvl, good);
  }, []);

  const deck = useFlashcardDeck({
    active,
    settingsKey: 'jv:settings',
    defaultSettings: DEFAULTS,
    knownSet,
    onKnownChange,
    getPool: getVocabPool,
    onSpeakCard: speakCard,
    onMarkCard: markVocabCard,
  });

  const {
    settings,
    queue,
    idx,
    currentCard: c,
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
  } = deck;

  // Measure card width & fit kanji on back face (never scrolling)
  const fitKanji = useCallback(() => {
    if (wrapRef.current && wrapRef.current.clientWidth) {
      setWrapWidth(wrapRef.current.clientWidth);
    }
    const back = backRef.current;
    if (!back) return;
    back.classList.remove('dense');
    const k = kanjiRef.current;
    if (!k) {
      if (back.scrollHeight > back.clientHeight + 1) back.classList.add('dense');
      return;
    }
    const txt = k.dataset.k || '';
    const n = Math.max(1, ...txt.split(' / ').map((x) => [...x].length));
    const w = Math.max(120, (back.clientWidth || 320) - 40);
    const max = Math.min(150, Math.floor(w / (n * 1.08)));
    const run = () => {
      let fs = max;
      k.style.fontSize = fs + 'px';
      while (fs > 40 && back.scrollHeight > back.clientHeight + 1) {
        fs -= 4;
        k.style.fontSize = fs + 'px';
      }
      return back.scrollHeight <= back.clientHeight + 1;
    };
    if (!run()) {
      back.classList.add('dense');
      run();
    }
  }, [backRef, wrapRef]);

  useLayoutEffect(() => {
    if (!active || !c) return;
    fitKanji();
    const raf = requestAnimationFrame(() => fitKanji());
    return () => cancelAnimationFrame(raf);
  }, [active, c, settings.dir, settings.ex, settings.kanji, resizeTick, fitKanji]);

  useEffect(() => {
    let rt;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => setResizeTick((t) => t + 1), 120);
    };
    window.addEventListener('resize', onResize);
    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) setResizeTick((t) => t + 1);
      });
    }
    return () => {
      cancelled = true;
      clearTimeout(rt);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const pct = deckPool.length ? Math.round((knownCount / deckPool.length) * 100) : 0;
  const isEmpty = !queue.length;
  const kanjiText = c && c.kanji ? c.kanji.replace(/\//g, ' / ') : '';

  return (
    <main className="app" id="app" ref={mainRef} hidden={!active}>
      <AppHeader
        logo={<MochiUse />}
        logoClassName="logo mochi-logo"
        sub="JLPT N5–N2 vocabulary"
        onMenu={onGoMenu}
        menuBtnId="menuBtn"
        optBtnId="optBtn"
        optPanelId="optPanel"
        optOpen={optOpen}
        onToggleOpt={() => setOptOpen((o) => !o)}
      />

      <DeckTabs
        id="decks"
        ariaLabel="Choose a deck"
        counts={counts}
        scope={settings.scope}
        selected={settings.deck}
        onSelect={(d) => updateSetting('deck', d)}
      />

      <div className={`panel-wrap${optOpen ? ' open' : ''}`} id="optPanelWrap">
        <div>
          <section className="panel" id="optPanel" aria-label="Options">
            <div className="row">
              <span className="lab">Card order</span>
              <SegmentedControl
                dataKey="order"
                value={settings.order}
                onChange={(v) => updateSetting('order', v)}
                options={[
                  { v: 'shuffle', label: 'Shuffle' },
                  { v: 'seq', label: 'In order' },
                ]}
              />
            </div>
            <div className="row">
              <span className="lab">Cards to study</span>
              <SegmentedControl
                dataKey="filter"
                value={settings.filter}
                onChange={(v) => updateSetting('filter', v)}
                options={[
                  { v: 'all', label: 'All cards' },
                  { v: 'learning', label: 'Still learning' },
                ]}
              />
            </div>
            <div className="row">
              <span className="lab">Front of card</span>
              <SegmentedControl
                dataKey="dir"
                value={settings.dir}
                onChange={(v) => updateSetting('dir', v)}
                options={[
                  { v: 'jp', label: 'Japanese' },
                  { v: 'en', label: 'English' },
                ]}
              />
            </div>
            <div className="row">
              <span className="lab" id="lblEx">
                Show example sentences
              </span>
              <ToggleSwitch
                labelId="lblEx"
                dataKey="ex"
                checked={settings.ex}
                onToggle={() => toggleSetting('ex')}
              />
            </div>
            <div className="row">
              <span className="lab" id="lblKj">
                Show kanji on the answer
              </span>
              <ToggleSwitch
                labelId="lblKj"
                dataKey="kanji"
                checked={settings.kanji}
                onToggle={() => toggleSetting('kanji')}
              />
            </div>
            <div className="panel-actions">
              <button className="small-btn" id="reshuffle" onClick={reshuffle}>
                Reshuffle cards
              </button>
              <button className="small-btn danger" id="reset" onClick={handleResetClick}>
                {resetLabel}
              </button>
            </div>
            <p style={{ fontSize: '.75rem', color: 'var(--muted)', marginTop: '8px' }}>
              N5 to N2 vocabulary:{' '}
              <a
                href="https://hanabira.org"
                target="_blank"
                rel="noopener"
                style={{ color: 'inherit' }}
              >
                hanabira.org
              </a>
              , level list based on{' '}
              <a
                href="https://www.tanos.co.uk/jlpt/"
                target="_blank"
                rel="noopener"
                style={{ color: 'inherit' }}
              >
                Jonathan Waller
              </a>{' '}
              (
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener"
                style={{ color: 'inherit' }}
              >
                CC BY
              </a>
              ). Edited, with added examples.
            </p>
          </section>
        </div>
      </div>

      <div className="progress" aria-live="polite">
        <div className="stats">
          <span id="posText">
            {queue.length ? `Card ${idx + 1} of ${queue.length}` : 'No cards'}
          </span>
          <span key={`vk-${bumpKey}`} className={bumpKey > 0 ? 'bump' : undefined} id="knownText">
            Known <b>{knownCount}</b> of {deckPool.length}
          </span>
        </div>
        <div
          className="bar"
          role="progressbar"
          aria-label="Cards you know"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={pct}
          id="barA11y"
        >
          <i id="barFill" style={{ width: `${pct}%` }}></i>
        </div>
      </div>

      <section className="stage" id="stage">
        <div
          className={`card-wrap${animClass ? ' ' + animClass : ''}`}
          id="cardWrap"
          ref={wrapRef}
          hidden={isEmpty}
        >
          <div
            className={`card${flipped ? ' flipped' : ''}${noAnim ? ' noanim' : ''}`}
            id="card"
            ref={cardRef}
            role="button"
            tabIndex={0}
            aria-label={
              c
                ? flipped
                  ? `Answer: ${c.en}. Press to flip back.`
                  : 'Flashcard. Press to flip.'
                : 'Flashcard. Press to flip.'
            }
            onClick={handleCardClick}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
          >
            <div className="face front" id="front">
              {c && (
                <>
                  <div className={`stamp jp n${c.lvl}`}>N{c.lvl}</div>
                  {knownSet.has(c.id) && <span className="known-mark">✓ known</span>}
                  {settings.dir === 'jp' ? (
                    <>
                      {canSpeak && (
                        <button
                          className="speak"
                          data-say={c.kana}
                          data-kanji={c.kanji}
                          tabIndex={-1}
                          aria-label="Hear the pronunciation"
                        >
                          <SpeakerIcon />
                        </button>
                      )}
                      <div
                        className="word jp"
                        style={{ fontSize: `${jpSize(c.kana, wrapWidth)}px` }}
                      >
                        {c.kana}
                      </div>
                      <div className="hint">Tap the card to see the meaning</div>
                    </>
                  ) : (
                    <>
                      <div
                        className="word-en"
                        style={{ fontSize: `${enSize(c.en)}rem` }}
                      >
                        {c.en}
                      </div>
                      {c.tag && (
                        <div className="chips">
                          <span
                            className="chip"
                            style={{
                              background: 'var(--primary-soft)',
                              color: 'var(--primary)',
                            }}
                          >
                            {TAGS[c.tag] || c.tag}
                          </span>
                        </div>
                      )}
                      <div className="hint">Tap the card to see the Japanese</div>
                    </>
                  )}
                </>
              )}
            </div>

            <div className="face back" id="back" ref={backRef}>
              {c && (
                <>
                  <div className={`stamp jp n${c.lvl}`}>N{c.lvl}</div>
                  {knownSet.has(c.id) && <span className="known-mark">✓ known</span>}
                  {canSpeak && (
                    <button
                      className="speak"
                      data-say={c.kana}
                      data-kanji={c.kanji}
                      tabIndex={-1}
                      aria-label="Hear the pronunciation"
                    >
                      <SpeakerIcon />
                    </button>
                  )}
                  {settings.dir === 'jp' ? (
                    <>
                      <div className="mini-jp jp">{c.kana}</div>
                      {settings.kanji && c.kanji && (
                        <div className="kanji-big jp" data-k={kanjiText} ref={kanjiRef}>
                          {kanjiText}
                        </div>
                      )}
                      <div className="answer" style={{ fontSize: `${enSize(c.en)}rem` }}>
                        {c.en}
                      </div>
                      <div className="reading">
                        <span>reading</span>
                        <b>{c.ro}</b>
                      </div>
                      {c.tag && (
                        <div className="chips">
                          <span className="chip">{TAGS[c.tag] || c.tag}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div
                        className="answer jp"
                        style={{ fontSize: `${jpSize(c.kana, wrapWidth) / 16}rem` }}
                      >
                        {c.kana}
                      </div>
                      <div className="reading">
                        <span>reading</span>
                        <b>{c.ro}</b>
                      </div>
                      {settings.kanji && c.kanji && (
                        <div className="kanji-big jp" data-k={kanjiText} ref={kanjiRef}>
                          {kanjiText}
                        </div>
                      )}
                    </>
                  )}
                  {settings.ex && c.exj && (
                    <div className="example">
                      <div className="ex-jp jp">
                        {c.hl ? (
                          <>
                            {c.exj.slice(0, c.hl[0])}
                            <mark className="hl">{c.exj.slice(c.hl[0], c.hl[1])}</mark>
                            {c.exj.slice(c.hl[1])}
                          </>
                        ) : (
                          c.exj
                        )}
                      </div>
                      {c.exe && <div className="ex-en">{c.exe}</div>}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="empty" id="empty" hidden={!isEmpty}>
          <div className="empty-mochi">
            <MochiUse />
          </div>
          <h2>You know every card here</h2>
          <p>Nothing is left in this deck. Go through it again, or move to another one.</p>
          <button className="cta" id="showAll" onClick={showAllCards}>
            Show all cards
          </button>
          {settings.scope < 5 && (
            <button
              className="state-link"
              onClick={() => mainRef.current.querySelector('.deck[aria-selected="false"]')?.focus()}
            >
              Choose another deck
            </button>
          )}
        </div>
      </section>

      <div className="dock" id="dock" hidden={isEmpty}>
        <div className="controls" id="controls">
          <button className="ghost" id="prev" aria-label="Previous card" onClick={() => go(-1)}>
            <ChevronLeftIcon />
          </button>
          <button className="pill warn" id="again" onClick={() => mark(false)}>
            <RetryIcon />
            Still learning
          </button>
          <button className="pill good" id="good" onClick={() => mark(true)}>
            <CheckIcon />
            I know it
          </button>
          <button className="ghost" id="next" aria-label="Next card" onClick={() => go(1)}>
            <ChevronRightIcon />
          </button>
        </div>
        <p className="kbd-hint" id="kbdHint">
          <span className="kbd-only">
            Space flips the card. Arrow keys move. Press 1 for still learning, 2 for I know it, S
            to hear it.
          </span>
          <span className="touch-only">
            Tap the card to flip it. Swipe left or right to change cards.
          </span>
        </p>
      </div>
    </main>
  );
}
