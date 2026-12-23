import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CARDS } from '../data/vocabData.js';
import { nv } from '../utils/japanese.js';
import { progressTracker } from '../utils/storage.js';
import { acceptedVocabAnswers, hasK, meanOk, PROMPT } from '../utils/vocabBashUtils.js';
import { useInert } from '../hooks/useInert.js';
import { useBashEngine } from '../hooks/useBashEngine.js';
import {
  AppHeader,
  BashFeedbackModal,
  BashHud,
  BashResultScreen,
  SegmentedControl,
  SrsNote,
} from './SharedControls.jsx';

const DEFAULTS = { level: 'all', ask: 'mix', focus: 'all', rounds: 0 };

const focusOk = (c, focus) => {
  if (focus === 'all') return true;
  const r = progressTracker.get('v', c.id);
  return focus === 'new' ? !r : !!r && r.b < 3 && r.a > r.c;
};

const getVocabBashPairs = (cfg) => {
  const out = [];
  for (const c of CARDS) {
    if (cfg.level !== 'all' && String(c.lvl) !== cfg.level) continue;
    if (!focusOk(c, cfg.focus)) continue;
    if (cfg.ask !== 'mean' && hasK(c)) out.push([c, 'r']);
    if (cfg.ask !== 'read' && meanOk(c)) out.push([c, 'm']);
  }
  return out;
};

const checkAnswer = ([c, t], typed) => acceptedVocabAnswers(c, t).has(nv(typed));
const getRecordInfo = ([c, t]) => ({ id: c.id, lvl: c.lvl, sub: t, missItem: c });
const getSessionMeta = (cfg) => ({ ask: cfg.ask });

export function VocabBash({ active, onGoMenu }) {
  const mainRef = useRef(null);
  const cardRef = useRef(null);
  const [wordWidth, setWordWidth] = useState(320);

  useInert(mainRef, !active);

  const engine = useBashEngine({
    active,
    cfgKey: 'jvb:cfg',
    bestKey: 'jvb:best',
    defaultCfg: DEFAULTS,
    modeCode: 'v',
    getPool: getVocabBashPairs,
    isCorrect: checkAnswer,
    getRecordInfo,
    onSessionLogMeta: getSessionMeta,
  });

  const {
    cfg,
    updateCfg,
    srsInfo,
    best,
    screen,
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
    start,
    submit,
    skip,
    next,
    finish,
    showSetup,
    handleInputChange,
    handleCompositionEnd,
    triggerHint,
  } = engine;

  const cur = gameState?.cur || null;

  const measureCard = useCallback(() => {
    if (cardRef.current?.clientWidth) {
      setWordWidth(cardRef.current.clientWidth);
    }
  }, []);

  useLayoutEffect(() => {
    if (screen === 'game' && cur) measureCard();
  }, [screen, cur, measureCard]);

  useEffect(() => {
    let rt;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (active && screen === 'game' && cur) measureCard();
      }, 120);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(rt);
      window.removeEventListener('resize', onResize);
    };
  }, [active, screen, cur, measureCard]);

  const poolCount = useMemo(
    () => (active && screen === 'setup' ? getVocabBashPairs(cfg).length : 0),
    [cfg, screen, active]
  );
  const subText =
    screen === 'game'
      ? 'Vocab bash · typing'
      : screen === 'result'
      ? 'Vocab bash · score'
      : 'Vocab bash';

  const curCard = cur ? cur[0] : null;
  const curType = cur ? cur[1] : null;
  const avail = (wordWidth || 320) - 44;
  const wordFontSize = curCard
    ? curType === 'r'
      ? Math.round(Math.max(36, Math.min(104, avail / (curCard.kanji.length * 1.08))))
      : Math.round(
          Math.max(22, Math.min(46, avail / (PROMPT.get(curCard.id).length * 0.62)))
        )
    : 48;

  const fbCard = feedback?.item ? feedback.item[0] : null;

  return (
    <>
      <main className="app" id="vbapp" ref={mainRef} hidden={!active}>
        <AppHeader
          logo="語"
          sub={subText}
          subId="vbSub"
          onMenu={onGoMenu}
          menuBtnId="vbMenuBtn"
          showFinish={screen === 'game'}
          finishBtnId="vbQuit"
          onFinish={finish}
        />

        {/* setup */}
        <section className="b-screen" id="vbSetup" hidden={screen !== 'setup'}>
          <div className="b-hero">
            <div className="big jp" aria-hidden="true">
              語
            </div>
            <h2 className="jp">Vocab Bash</h2>
            <p>
              Words appear one at a time. Type the reading of the kanji, or the Japanese for the
              English meaning. Romaji turns into kana as you type. Every answer is saved to My
              progress.
            </p>
          </div>
          <section className="panel b-panel" aria-label="Vocab bash settings">
            <div className="row">
              <span className="lab">Level</span>
              <SegmentedControl
                dataKey="level"
                value={cfg.level}
                onChange={(v) => updateCfg('level', v)}
                options={[
                  { v: 'all', label: 'All' },
                  { v: '5', label: 'N5' },
                  { v: '4', label: 'N4' },
                  { v: '3', label: 'N3' },
                  { v: '2', label: 'N2' },
                ]}
              />
            </div>
            <div className="row">
              <span className="lab">Ask me</span>
              <SegmentedControl
                dataKey="ask"
                value={cfg.ask}
                onChange={(v) => updateCfg('ask', v)}
                options={[
                  { v: 'mix', label: 'Mixed' },
                  { v: 'read', label: 'Reading' },
                  { v: 'mean', label: 'Meaning' },
                ]}
              />
            </div>
            <div className="row">
              <span className="lab">Focus</span>
              <SegmentedControl
                dataKey="focus"
                value={cfg.focus}
                onChange={(v) => updateCfg('focus', v)}
                options={[
                  { v: 'all', label: 'All words' },
                  { v: 'new', label: 'Not tried' },
                  { v: 'weak', label: 'Weak ones' },
                ]}
              />
            </div>
            <div className="row">
              <span className="lab">Length</span>
              <SegmentedControl
                dataKey="rounds"
                value={cfg.rounds}
                onChange={(v) => updateCfg('rounds', Number(v))}
                options={[
                  { v: '0', label: 'Endless' },
                  { v: '10', label: '10' },
                  { v: '25', label: '25' },
                ]}
              />
            </div>
            <SrsNote info={srsInfo} />
            <p className="b-pool" id="vbPool">
              {poolCount
                ? `${poolCount.toLocaleString('en-US')}${
                    poolCount === 1 ? ' question' : ' questions'
                  } in this set`
                : cfg.focus === 'weak'
                ? 'No weak words yet. Play a few rounds first.'
                : 'No questions match. Try another level or mode.'}
            </p>
            <p className="b-pool" style={{ fontSize: '.74rem', opacity: 0.85 }}>
              Reading shows the kanji and asks for the kana. Meaning shows English and asks for the
              kana. Weak ones are words you missed before.
            </p>
          </section>
          <button className="cta b-go" id="vbStart" disabled={!poolCount} onClick={start}>
            Start bashing
          </button>
          <p className="b-best" id="vbBest">
            {best.correct
              ? `Best so far: ${best.correct} correct in one run · longest streak ${best.streak}`
              : 'Your best score will show up here.'}
          </p>
        </section>

        {/* game */}
        <section className="b-screen" id="vbGame" hidden={screen !== 'game'}>
          <BashHud
            ids={{
              chOk: 'vbChOk',
              ok: 'vbOk',
              chNo: 'vbChNo',
              no: 'vbNo',
              chSt: 'vbChSt',
              st: 'vbSt',
              rd: 'vbRd',
              rdL: 'vbRdL',
            }}
            gameState={gameState}
            rounds={cfg.rounds}
            bumpOkKey={bumpOkKey}
            bumpNoKey={bumpNoKey}
          />
          <div
            key={`vbcard-${cardInKey}`}
            className={`b-card${cardInKey > 0 ? ' in' : ''}`}
            id="vbCard"
            ref={cardRef}
          >
            <div
              className={`stamp jp${curCard && curCard.lvl < 5 ? ` n${curCard.lvl}` : ''}`}
              id="vbStamp"
            >
              N{curCard ? curCard.lvl : 5}
            </div>
            <p className="b-q" id="vbQ">
              {curType === 'r' ? 'How do you read this?' : 'Type this in Japanese'}
            </p>
            <div
              className={`b-word${curType === 'r' ? ' jp' : ''}`}
              id="vbWord"
              style={{ fontSize: `${wordFontSize}px` }}
            >
              {curCard ? (curType === 'r' ? curCard.kanji : PROMPT.get(curCard.id)) : ''}
            </div>
            <p className="p-note" id="vbNote">
              {curCard && curType === 'm' && /ます$/.test(curCard.kana) && curCard.lvl >= 4
                ? 'Verbs here use the ます form'
                : ''}
            </p>
            <p className="b-hintbox" id="vbHintBox">
              {hintText}
            </p>
          </div>
          <div className="b-answer">
            <input
              ref={inputRef}
              id="vbInput"
              className={`b-input jp${inputTone ? ' ' + inputTone : ''}${
                shaking ? ' shake' : ''
              }`}
              type="text"
              lang="ja"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              placeholder={curType === 'r' ? 'Type the reading' : 'Type it in kana'}
              aria-label="Type the answer in hiragana"
              value={inputVal}
              onChange={handleInputChange}
              onCompositionEnd={handleCompositionEnd}
              onAnimationEnd={clearShake}
            />
            <div className="b-actions">
              <button
                className="b-btn"
                id="vbHint"
                disabled={hintUsed}
                onClick={() =>
                  triggerHint(
                    ([c, t]) =>
                      t === 'r'
                        ? 'Meaning: ' + c.en
                        : `Starts with ${c.kana.charAt(0)} · ${
                            nv(c.kana.split('/')[0]).length
                          } kana${c.kanji ? ' · ' + c.kanji : ''}`,
                    false
                  )
                }
              >
                Hint
              </button>
              <button className="b-btn" id="vbSkip" onClick={skip}>
                Skip
              </button>
              <button className="b-btn primary" id="vbCheck" onClick={submit}>
                Check
              </button>
            </div>
            <p className="kbd-hint">
              <span className="kbd-only">
                Press Enter to check. Romaji turns into hiragana as you type.
              </span>
              <span className="touch-only">
                Type in hiragana, or romaji and it converts for you.
              </span>
            </p>
          </div>
        </section>

        {/* score */}
        <BashResultScreen
          id="vbResult"
          hidden={screen !== 'result'}
          ids={{
            correct: 'vbrCorrect',
            total: 'vbrTotal',
            grade: 'vbrGrade',
            best: 'vbrBest',
            acc: 'vbrAcc',
            streak: 'vbrStreak',
            skip: 'vbrSkip',
            missedWrap: 'vbrMissedWrap',
            missed: 'vbrMissed',
            settings: 'vbrSettings',
            again: 'vbrAgain',
          }}
          resultData={resultData}
          emptyGrade="No words answered yet."
          onSettings={showSetup}
          onAgain={start}
          renderMissed={(c) => (
            <div className="b-miss" key={c.id}>
              <span className="w jp">{c.kanji || c.kana}</span>
              <span className="r jp">{c.kana.replace(/\//g, ' / ')}</span>
              <span className="m">{c.en}</span>
            </div>
          )}
        />
      </main>

      <BashFeedbackModal
        id="vbFb"
        feedback={feedback}
        nextBtnRef={nextBtnRef}
        nextLabel={feedback?.last ? 'See my score' : 'Next'}
        sayId="vbSay"
        nextId="vbNext"
        sayText={fbCard ? fbCard.kana : ''}
        sayKanji={fbCard?.kanji}
        onNext={next}
      >
        {fbCard && (
          <>
            <div className="fb-main">
              <div className="fb-word jp">{fbCard.kanji || fbCard.kana}</div>
              <div className="fb-ans jp">{fbCard.kana.replace(/\//g, ' / ')}</div>
              {feedback.kind !== 'good' && feedback.typed && (
                <div className="fb-yours">
                  You typed <span className="jp">{feedback.typed}</span>
                </div>
              )}
            </div>
            <div className="fb-defs">
              <div className="fb-def">
                <span className="fb-r jp">Meaning</span>
                <span className="fb-m">{fbCard.en}</span>
              </div>
              {fbCard.exj && (
                <div className="fb-def">
                  <span className="fb-r jp">
                    {fbCard.hl && fbCard.hl.length ? (
                      <>
                        {fbCard.exj.slice(0, fbCard.hl[0])}
                        <mark>{fbCard.exj.slice(fbCard.hl[0], fbCard.hl[1])}</mark>
                        {fbCard.exj.slice(fbCard.hl[1])}
                      </>
                    ) : (
                      fbCard.exj
                    )}
                  </span>
                  <span className="fb-m">{fbCard.exe || ''}</span>
                </div>
              )}
            </div>
          </>
        )}
      </BashFeedbackModal>
    </>
  );
}
