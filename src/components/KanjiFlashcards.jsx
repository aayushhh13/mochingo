import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KCARDS } from '../data/kanjiData.js';
import { enSize, kata } from '../utils/japanese.js';
import { canSpeak, speak } from '../utils/speech.js';
import { progressTracker } from '../utils/storage.js';
import { inLevel, levelsIn } from '../utils/level.js';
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
  lesson: 'all',
  order: 'shuffle',
  filter: 'all',
  dir: 'jp',
  ex: true,
};

const getKanjiPool = (s) =>
  KCARDS.filter(
    (c) =>
      inLevel(c.lvl, s.deck, s.scope) &&
      (s.lesson === 'all' || c.lvl + '-' + c.ln === s.lesson)
  );

function KunReading({ text }) {
  const i = text.indexOf('-');
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="ok">{text.slice(i + 1)}</span>
    </>
  );
}

export function KanjiFlashcards({ active, knownSet, onKnownChange, onGoMenu }) {
  const mainRef = useRef(null);
  const [cardDims, setCardDims] = useState({ w: 320, h: 340 });
  const [resizeTick, setResizeTick] = useState(0);

  useInert(mainRef, !active);

  const counts = useMemo(
    () => ({
      all: KCARDS.length,
      5: KCARDS.filter((c) => c.lvl === 5).length,
      4: KCARDS.filter((c) => c.lvl === 4).length,
      3: KCARDS.filter((c) => c.lvl === 3).length,
      2: KCARDS.filter((c) => c.lvl === 2).length,
    }),
    []
  );

  const speakKanjiCard = useCallback((arg, kanji) => {
    if (typeof arg === 'string') speak(arg, kanji);
    else if (arg && arg.show && arg.show[0]) speak(arg.show[0][1], arg.show[0][0]);
  }, []);

  const markKanjiCard = useCallback((card, good) => {
    progressTracker.recCard('k', card.id, card.lvl, good);
  }, []);

  const deck = useFlashcardDeck({
    active,
    settingsKey: 'jk:settings',
    defaultSettings: DEFAULTS,
    knownSet,
    onKnownChange,
    getPool: getKanjiPool,
    onSpeakCard: speakKanjiCard,
    ignoreSelectInKbd: true,
    onMarkCard: markKanjiCard,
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

  const lessonGroups = useMemo(() => {
    const levels = settings.deck === 'all' ? levelsIn(settings.scope) : [Number(settings.deck)];
    return levels.map((L) => {
      const seen = [];
      KCARDS.filter((item) => item.lvl === L).forEach((item) => {
        if (!seen.includes(item.ln)) seen.push(item.ln);
      });
      return {
        level: L,
        options: seen.map((n) => {
          const list = KCARDS.filter((item) => item.lvl === L && item.ln === n);
          return {
            value: `${L}-${n}`,
            label: `N${L} · Lesson ${n} · ${list[0].lname} (${list.length})`,
          };
        }),
      };
    });
  }, [settings.deck, settings.scope]);

  const validLessonValues = useMemo(() => {
    const vals = new Set(['all']);
    lessonGroups.forEach((g) => g.options.forEach((o) => vals.add(o.value)));
    return vals;
  }, [lessonGroups]);

  const activeLesson = validLessonValues.has(settings.lesson) ? settings.lesson : 'all';

  const fit = useCallback(() => {
    const w = wrapRef.current?.clientWidth || 320;
    const h = cardRef.current?.clientHeight || 340;
    setCardDims({ w, h });
    const back = backRef.current;
    if (!back) return;
    back.classList.remove('dense');
    if (back.scrollHeight > back.clientHeight + 1) back.classList.add('dense');
  }, [wrapRef, cardRef, backRef]);

  useLayoutEffect(() => {
    if (!active || !c) return;
    fit();
    const raf = requestAnimationFrame(() => fit());
    return () => cancelAnimationFrame(raf);
  }, [active, c, settings.dir, settings.ex, resizeTick, fit]);

  useEffect(() => {
    let rt;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (active) setResizeTick((t) => t + 1);
      }, 120);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(rt);
      window.removeEventListener('resize', onResize);
    };
  }, [active]);

  const bigFontSize = Math.round(
    Math.max(80, Math.min(cardDims.w * 0.56, cardDims.h * 0.5, 240))
  );
  const pct = deckPool.length ? Math.round((knownCount / deckPool.length) * 100) : 0;
  const isEmpty = !queue.length;
  const firstWord = c && c.show[0] ? c.show[0][1] : '';

  const renderReadings = (card) => {
    const on = card.on.filter((x) => x !== '-');
    const kun = card.kun.filter((x) => x !== '-');
    return (
      <div className="rd-row">
        <div className="rd">
          <span className="rl">音 on-yomi</span>
          <div className="rchips">
            {on.length ? (
              on.map((x, i) => (
                <span className="rchip jp" key={i}>
                  {kata(x.replace(/[()]/g, ''))}
                </span>
              ))
            ) : (
              <span className="rnone">none</span>
            )}
          </div>
        </div>
        <div className="rd">
          <span className="rl">訓 kun-yomi</span>
          <div className="rchips">
            {kun.length ? (
              kun.map((x, i) => (
                <span className="rchip jp" key={i}>
                  <KunReading text={x} />
                </span>
              ))
            ) : (
              <span className="rnone">none</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderWords = (card) => {
    if (!settings.ex || !card.show.length) return null;
    return (
      <div className="kwords">
        {card.show.map((w, i) => (
          <button
            key={`${w[0]}-${i}`}
            className="kw"
            tabIndex={-1}
            data-say={w[1]}
            data-kanji={w[0]}
            aria-label={`Hear ${w[0]}`}
          >
            <span className="kw-w jp">{w[0]}</span>
            <span className="kw-r jp">{w[1].replace(/\//g, ' / ')}</span>
            <span className="kw-m">{w[2]}</span>
            {w[3] ? (
              <span className="kw-i" title="Special (irregular) reading">
                special
              </span>
            ) : null}
          </button>
        ))}
      </div>
    );
  };

  return (
    <main className="app" id="kapp" ref={mainRef} hidden={!active}>
      <AppHeader
        logo="字"
        sub="JLPT N5 to N2 kanji"
        onMenu={onGoMenu}
        menuBtnId="kMenuBtn"
        optBtnId="kOptBtn"
        optPanelId="kOptPanel"
        optOpen={optOpen}
        onToggleOpt={() => setOptOpen((o) => !o)}
      />

      <DeckTabs
        id="kDecks"
        ariaLabel="Choose a kanji deck"
        counts={counts}
        scope={settings.scope}
        selected={settings.deck}
        onSelect={(d) => updateSetting('deck', d, { lesson: 'all' })}
      />

      <div className={`panel-wrap${optOpen ? ' open' : ''}`} id="kOptPanelWrap">
        <div>
          <section className="panel" id="kOptPanel" aria-label="Kanji options">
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
              <label className="lab" htmlFor="kLesson">
                Lesson
              </label>
              <select
                className="sel"
                id="kLesson"
                value={activeLesson}
                onChange={(e) => updateSetting('lesson', e.target.value)}
              >
                <option value="all">All lessons</option>
                {lessonGroups.map((g) => (
                  <optgroup key={g.level} label={`N${g.level}`}>
                    {g.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="row">
              <span className="lab">Front of card</span>
              <SegmentedControl
                dataKey="dir"
                value={settings.dir}
                onChange={(v) => updateSetting('dir', v)}
                options={[
                  { v: 'jp', label: 'Kanji' },
                  { v: 'en', label: 'Meaning' },
                ]}
              />
            </div>
            <div className="row">
              <span className="lab" id="kLblEx">
                Show example words
              </span>
              <ToggleSwitch
                labelId="kLblEx"
                dataKey="ex"
                checked={settings.ex}
                onToggle={() => toggleSetting('ex')}
              />
            </div>
            <div className="panel-actions">
              <button className="small-btn" id="kReshuffle" onClick={reshuffle}>
                Reshuffle cards
              </button>
              <button className="small-btn danger" id="kReset" onClick={handleResetClick}>
                {resetLabel}
              </button>
            </div>
            <p style={{ fontSize: '.75rem', color: 'var(--muted)', marginTop: '8px' }}>
              Kanji data: KANJIDIC2 (EDRDG) and, for N3 and N2,{' '}
              <a
                href="https://hanabira.org"
                target="_blank"
                rel="noopener"
                style={{ color: 'inherit' }}
              >
                hanabira.org
              </a>
              ,{' '}
              <a
                href="https://creativecommons.org/licenses/by-sa/4.0/"
                target="_blank"
                rel="noopener"
                style={{ color: 'inherit' }}
              >
                CC BY-SA 4.0
              </a>
              . Adapted, with added example words. More under Profile, Copyright and data sources.
            </p>
          </section>
        </div>
      </div>

      <div className="progress" aria-live="polite">
        <div className="stats">
          <span id="kPosText">
            {queue.length ? `Card ${idx + 1} of ${queue.length}` : 'No cards'}
          </span>
          <span key={`kk-${bumpKey}`} className={bumpKey > 0 ? 'bump' : undefined} id="kKnownText">
            Known <b>{knownCount}</b> of {deckPool.length}
          </span>
        </div>
        <div
          className="bar"
          role="progressbar"
          aria-label="Kanji you know"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={pct}
          id="kBarA11y"
        >
          <i id="kBarFill" style={{ width: `${pct}%` }}></i>
        </div>
      </div>

      <section className="stage" id="kStage">
        <div
          className={`card-wrap${animClass ? ' ' + animClass : ''}`}
          id="kCardWrap"
          ref={wrapRef}
          hidden={isEmpty}
        >
          <div
            className={`card${flipped ? ' flipped' : ''}${noAnim ? ' noanim' : ''}`}
            id="kCard"
            ref={cardRef}
            role="button"
            tabIndex={0}
            aria-label={
              c
                ? flipped
                  ? `Answer: ${c.en}. Press to flip back.`
                  : 'Kanji flashcard. Press to flip.'
                : 'Kanji flashcard. Press to flip.'
            }
            onClick={handleCardClick}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
          >
            <div className="face front" id="kFront">
              {c && (
                <>
                  <div className={`stamp jp n${c.lvl}`}>N{c.lvl}</div>
                  {knownSet.has(c.id) && <span className="known-mark">✓ known</span>}
                  {settings.dir === 'jp' ? (
                    <>
                      <div className="word kbig jp" style={{ fontSize: `${bigFontSize}px` }}>
                        {c.ch}
                      </div>
                      <div className="hint">Tap the card to see the meaning and readings</div>
                    </>
                  ) : (
                    <>
                      <div className="word-en" style={{ fontSize: `${enSize(c.en)}rem` }}>
                        {c.en.replace(/\//g, ' / ')}
                      </div>
                      <div className="hint">Tap the card to see the kanji</div>
                    </>
                  )}
                </>
              )}
            </div>

            <div className="face back" id="kBack" ref={backRef}>
              {c && (
                <>
                  <div className={`stamp jp n${c.lvl}`}>N{c.lvl}</div>
                  {knownSet.has(c.id) && <span className="known-mark">✓ known</span>}
                  {canSpeak && firstWord && (
                    <button
                      className="speak"
                      data-say={firstWord}
                      data-kanji={c.show[0][0]}
                      tabIndex={-1}
                      aria-label="Hear an example word"
                    >
                      <SpeakerIcon />
                    </button>
                  )}
                  {settings.dir === 'jp' ? (
                    <>
                      <div className="kmini jp">{c.ch}</div>
                      <div className={`kans${c.en.length > 34 ? ' long' : ''}`}>
                        {c.en.replace(/\//g, ' / ')}
                      </div>
                    </>
                  ) : (
                    <div className="answer kmini jp">{c.ch}</div>
                  )}
                  {renderReadings(c)}
                  {renderWords(c)}
                  <div className="chips">
                    <span className="chip">
                      Lesson {c.ln} · {c.lname}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="empty" id="kEmpty" hidden={!isEmpty}>
          <div className="empty-mochi">
            <MochiUse />
          </div>
          <h2>You know every kanji here</h2>
          <p>Nothing is left in this deck. Go through it again, or move to another one.</p>
          <button className="cta" id="kShowAll" onClick={showAllCards}>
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

      <div className="dock" id="kDock" hidden={isEmpty}>
        <div className="controls">
          <button className="ghost" id="kPrev" aria-label="Previous card" onClick={() => go(-1)}>
            <ChevronLeftIcon />
          </button>
          <button className="pill warn" id="kAgain" onClick={() => mark(false)}>
            <RetryIcon />
            Still learning
          </button>
          <button className="pill good" id="kGood" onClick={() => mark(true)}>
            <CheckIcon />
            I know it
          </button>
          <button className="ghost" id="kNext" aria-label="Next card" onClick={() => go(1)}>
            <ChevronRightIcon />
          </button>
        </div>
        <p className="kbd-hint">
          <span className="kbd-only">
            Space flips the card. Arrow keys move. Press 1 for still learning, 2 for I know it, S
            to hear a word.
          </span>
          <span className="touch-only">
            Tap the card to flip it. Tap a word to hear it. Swipe left or right to change cards.
          </span>
        </p>
      </div>
    </main>
  );
}
