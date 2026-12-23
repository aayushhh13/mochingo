import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KANJI_BASH_BANK, byCh } from '../utils/kanjiBank.js';
import { KAN, kata, norm } from '../utils/japanese.js';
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

const DEFAULTS = { level: 'all', type: 'all', rounds: 0 };

const getKanjiBashPool = (cfg) =>
  KANJI_BASH_BANK.filter(
    (e) =>
      (cfg.level === 'all' || String(e.lvl) === cfg.level) &&
      (cfg.type === 'all' || e.kc >= 2)
  );

const checkAnswer = (cur, typed) => cur.ok.has(norm(typed));
const getRecordInfo = (cur) => ({ id: cur.w, lvl: cur.lvl, missItem: cur });

export function KanjiBash({ active, onGoMenu }) {
  const mainRef = useRef(null);
  const cardRef = useRef(null);
  const [wordWidth, setWordWidth] = useState(320);

  useInert(mainRef, !active);

  const engine = useBashEngine({
    active,
    cfgKey: 'jb:cfg',
    bestKey: 'jb:best',
    defaultCfg: DEFAULTS,
    modeCode: 'k',
    getPool: getKanjiBashPool,
    isCorrect: checkAnswer,
    getRecordInfo,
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

  const poolCount = useMemo(() => getKanjiBashPool(cfg).length, [cfg]);
  const subText =
    screen === 'game'
      ? 'Kanji bash · typing'
      : screen === 'result'
      ? 'Kanji bash · score'
      : 'Kanji bash';

  const wordFontSize = cur
    ? Math.round(Math.max(40, Math.min(112, ((wordWidth || 320) - 44) / (cur.w.length * 1.08))))
    : 48;

  const renderKanjiBreakdown = (word) => {
    const seen = new Set();
    const rows = [];
    for (const ch of word) {
      if (seen.has(ch) || !KAN.test(ch)) continue;
      seen.add(ch);
      const c = byCh.get(ch);
      if (!c) continue;
      const on = c.on.filter((x) => x !== '-').map((x) => kata(x.replace(/[()]/g, '')));
      const kun = c.kun.filter((x) => x !== '-').map((x) => x.replace('-', '.'));
      const rd = [
        on.length ? 'on: ' + on.join('、') : '',
        kun.length ? 'kun: ' + kun.join('、') : '',
      ]
        .filter(Boolean)
        .join('  ·  ');
      rows.push({ ch, en: c.en, rd });
    }
    if (!rows.length) return null;
    return (
      <>
        <div className="fb-sub">Kanji in this word</div>
        <div className="fb-kanji">
          {rows.map((r) => (
            <div className="fb-k" key={r.ch}>
              <span className="ch jp">{r.ch}</span>
              <div>
                <div className="en">{r.en}</div>
                <div className="rd jp">{r.rd}</div>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  return (
    <>
      <main className="app" id="bapp" ref={mainRef} hidden={!active}>
        <AppHeader
          logo="打"
          sub={subText}
          subId="bSub"
          onMenu={onGoMenu}
          menuBtnId="bMenuBtn"
          showFinish={screen === 'game'}
          finishBtnId="bQuit"
          onFinish={finish}
        />

        {/* setup */}
        <section className="b-screen" id="bSetup" hidden={screen !== 'setup'}>
          <div className="b-hero">
            <div className="big jp" aria-hidden="true">
              打
            </div>
            <h2 className="jp">Kanji Bash</h2>
            <p>
              Kanji words appear one at a time. Type the reading in hiragana (or romaji, it turns
              into kana as you type) and hit Enter.
            </p>
          </div>
          <section className="panel b-panel" aria-label="Kanji bash settings">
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
              <span className="lab">Words</span>
              <SegmentedControl
                dataKey="type"
                value={cfg.type}
                onChange={(v) => updateCfg('type', v)}
                options={[
                  { v: 'all', label: 'All words' },
                  { v: 'comp', label: '2+ kanji' },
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
            <p className="b-pool" id="bPool">
              {poolCount}
              {poolCount === 1 ? ' word' : ' words'} in this set
            </p>
          </section>
          <button className="cta b-go" id="bStart" disabled={!poolCount} onClick={start}>
            Start bashing
          </button>
          <p className="b-best" id="bBest">
            {best.correct
              ? `Best so far: ${best.correct} correct in one run · longest streak ${best.streak}`
              : 'Your best score will show up here.'}
          </p>
        </section>

        {/* game */}
        <section className="b-screen" id="bGame" hidden={screen !== 'game'}>
          <BashHud
            ids={{
              chOk: 'bChOk',
              ok: 'bOk',
              chNo: 'bChNo',
              no: 'bNo',
              chSt: 'bChSt',
              st: 'bSt',
              rd: 'bRd',
              rdL: 'bRdL',
            }}
            gameState={gameState}
            rounds={cfg.rounds}
            bumpOkKey={bumpOkKey}
            bumpNoKey={bumpNoKey}
          />
          <div
            key={`bcard-${cardInKey}`}
            className={`b-card${cardInKey > 0 ? ' in' : ''}`}
            id="bCard"
            ref={cardRef}
          >
            <div
              className={`stamp jp${cur && cur.lvl < 5 ? ` n${cur.lvl}` : ''}`}
              id="bStamp"
            >
              N{cur ? cur.lvl : 5}
            </div>
            <p className="b-q">How do you read this?</p>
            <div className="b-word jp" id="bWord" style={{ fontSize: `${wordFontSize}px` }}>
              {cur ? cur.w : ''}
            </div>
            <p className="b-hintbox" id="bHintBox">
              {hintText}
            </p>
          </div>
          <div className="b-answer">
            <input
              ref={inputRef}
              id="bInput"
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
              placeholder="Type the reading"
              aria-label="Type the reading in hiragana"
              value={inputVal}
              onChange={handleInputChange}
              onCompositionEnd={handleCompositionEnd}
              onAnimationEnd={clearShake}
            />
            <div className="b-actions">
              <button
                className="b-btn"
                id="bHint"
                disabled={hintUsed}
                onClick={() =>
                  triggerHint(
                    (c) =>
                      'Meaning: ' +
                      c.defs
                        .map((d) => d.m)
                        .filter((m, i, a) => a.indexOf(m) === i)
                        .join(' · '),
                    true
                  )
                }
              >
                Hint
              </button>
              <button className="b-btn" id="bSkip" onClick={skip}>
                Skip
              </button>
              <button className="b-btn primary" id="bCheck" onClick={submit}>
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
          id="bResult"
          hidden={screen !== 'result'}
          ids={{
            correct: 'rCorrect',
            total: 'rTotal',
            grade: 'rGrade',
            best: 'rBest',
            acc: 'rAcc',
            streak: 'rStreak',
            skip: 'rSkip',
            missedWrap: 'rMissedWrap',
            missed: 'rMissed',
            settings: 'rSettings',
            again: 'rAgain',
          }}
          resultData={resultData}
          emptyGrade="No words answered yet. 打ってみよう！"
          onSettings={showSetup}
          onAgain={start}
          renderMissed={(e) => (
            <div className="b-miss" key={e.w}>
              <span className="w jp">{e.w}</span>
              <span className="r jp">{e.defs[0].r.replace(/\//g, ' / ')}</span>
              <span className="m">
                {e.defs
                  .map((d) => d.m)
                  .filter((m, i, a) => a.indexOf(m) === i)
                  .join(' · ')}
              </span>
            </div>
          )}
        />
      </main>

      <BashFeedbackModal
        id="bFb"
        feedback={feedback}
        nextBtnRef={nextBtnRef}
        nextLabel={feedback?.last ? 'See my score' : 'Next kanji'}
        sayId="bSay"
        nextId="bNext"
        sayText={feedback?.item?.defs[0]?.r || ''}
        sayKanji={feedback?.item?.w}
        onNext={next}
      >
        {feedback && (
          <>
            <div className="fb-main">
              <div className="fb-word jp">{feedback.item.w}</div>
              {feedback.kind !== 'good' && feedback.typed && (
                <div className="fb-yours">
                  You typed <span className="jp">{feedback.typed}</span>
                </div>
              )}
            </div>
            <div className="fb-defs">
              {feedback.item.defs.map((d, i) => (
                <div className="fb-def" key={i}>
                  <span className="fb-r jp">{d.r.replace(/\//g, ' / ')}</span>
                  <span className="fb-m">{d.m}</span>
                </div>
              ))}
            </div>
            {feedback.item.defs.some((d) => d.irr) && (
              <p className="fb-note">
                ★ Special reading. This one is worth memorising as a whole word.
              </p>
            )}
            {renderKanjiBreakdown(feedback.item.w)}
          </>
        )}
      </BashFeedbackModal>
    </>
  );
}
