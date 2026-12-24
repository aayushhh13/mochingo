import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BB_FORMS, BUMPO_WORDS, FORMS_MAP, formExample } from '../data/bumpoData.js';
import { norm } from '../utils/japanese.js';
import { inLevel, levelOptions } from '../utils/level.js';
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

const DEFAULTS = { level: 'all', type: 'all', flv: 'all', form: 'any', rounds: 0 };

/* the single form being practised, unless it is harder than the chosen level */
const oneForm = (cfg) => (cfg.form !== 'any' && FORMS_MAP.get(cfg.form)?.lvl >= cfg.scope ? cfg.form : 'any');

const getBumpoPairs = (cfg) => {
  const out = [];
  const form = oneForm(cfg);
  for (const e of BUMPO_WORDS) {
    if (!inLevel(e.lvl, cfg.level, cfg.scope)) continue;
    if (cfg.type !== 'all' && e.kind !== cfg.type) continue;
    for (const f of BB_FORMS) {
      const k = f[0];
      if (!e.f[k]) continue;
      if (!inLevel(f[2], cfg.flv, cfg.scope)) continue;
      if (form !== 'any' && form !== k) continue;
      out.push([e, k]);
    }
  }
  return out;
};

const checkAnswer = ([e, k], typed) => e.f[k].some((a) => norm(a) === norm(typed));
const getRecordInfo = (cur) => ({
  id: cur[0].id + '|' + cur[1],
  lvl: cur[0].lvl,
  sub: cur[1],
  missItem: cur,
});

export function BumpoBash({ active, onGoMenu }) {
  const mainRef = useRef(null);
  const cardRef = useRef(null);
  const [wordWidth, setWordWidth] = useState(320);

  useInert(mainRef, !active);

  const engine = useBashEngine({
    active,
    cfgKey: 'jbp:cfg',
    bestKey: 'jbp:best',
    defaultCfg: DEFAULTS,
    modeCode: 'p',
    getPool: getBumpoPairs,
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
  const levels = levelOptions(cfg.scope);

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

  const poolCount = useMemo(() => getBumpoPairs(cfg).length, [cfg]);
  const subText =
    screen === 'game'
      ? 'Bumpo bash · typing'
      : screen === 'result'
      ? 'Bumpo bash · score'
      : 'Bumpo bash';

  const curWord = cur ? cur[0] : null;
  const curFormKey = cur ? cur[1] : null;
  const curForm = curFormKey ? FORMS_MAP.get(curFormKey) : null;
  const wordFontSize = curWord
    ? Math.round(
        Math.max(36, Math.min(96, ((wordWidth || 320) - 44) / (curWord.w.length * 1.08)))
      )
    : 48;

  const fbPair = feedback?.item || null;
  const fbWord = fbPair ? fbPair[0] : null;
  const fbFormKey = fbPair ? fbPair[1] : null;
  const fbForm = fbFormKey ? FORMS_MAP.get(fbFormKey) : null;
  const fbAns = fbWord && fbFormKey ? fbWord.f[fbFormKey] : [];

  return (
    <>
      <main className="app" id="pbapp" ref={mainRef} hidden={!active}>
        <AppHeader
          logo="文"
          sub={subText}
          subId="pSub"
          onMenu={onGoMenu}
          menuBtnId="pMenuBtn"
          showFinish={screen === 'game'}
          finishBtnId="pQuit"
          onFinish={finish}
        />

        {/* setup */}
        <section className="b-screen" id="pSetup" hidden={screen !== 'setup'}>
          <div className="b-hero">
            <div className="big jp" aria-hidden="true">
              文
            </div>
            <h2 className="jp">Bumpo Bash</h2>
            <p>
              A word appears with a form to build, like the imperative or the て-form. Type the
              answer in hiragana (or romaji, it turns into kana as you type) and hit Enter.
            </p>
          </div>
          <section className="panel b-panel" aria-label="Bumpo bash settings">
            {levels.length > 2 && (
              <div className="row">
                <span className="lab">Level</span>
                <SegmentedControl
                  dataKey="level"
                  value={cfg.level}
                  onChange={(v) => updateCfg('level', v)}
                  options={levels}
                />
              </div>
            )}
            <div className="row">
              <span className="lab">Words</span>
              <SegmentedControl
                dataKey="type"
                value={cfg.type}
                onChange={(v) => updateCfg('type', v)}
                options={[
                  { v: 'all', label: 'All' },
                  { v: 'v', label: 'Verbs' },
                  { v: 'i', label: 'い-adj' },
                  { v: 'na', label: 'な-adj' },
                  { v: 'n', label: 'Nouns' },
                ]}
              />
            </div>
            {levels.length > 2 && (
              <div className="row">
                <span className="lab">Forms</span>
                <SegmentedControl
                  dataKey="flv"
                  value={cfg.flv}
                  onChange={(v) => updateCfg('flv', v)}
                  options={levels}
                />
              </div>
            )}
            <div className="row">
              <span className="lab">One form</span>
              <select
                className="b-sel"
                id="pFormSel"
                aria-label="Practise one form only"
                value={oneForm(cfg)}
                onChange={(e) => updateCfg('form', e.target.value)}
              >
                <option value="any">Any form</option>
                {BB_FORMS.filter((f) => f[2] >= cfg.scope).map((f) => (
                  <option key={f[0]} value={f[0]}>
                    N{f[2]} · {f[1]}
                  </option>
                ))}
              </select>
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
            <p className="b-pool" id="pPool">
              {poolCount
                ? `${poolCount.toLocaleString('en-US')}${
                    poolCount === 1 ? ' question' : ' questions'
                  } in this set`
                : 'No questions match. Try another word type or form.'}
            </p>
            <p className="b-pool" style={{ fontSize: '.74rem', opacity: 0.85 }}>
              Verb groups and noun types come from JMdict (EDRDG, CC BY-SA 4.0). Answers are made by rules, so
              please report any that look wrong.
            </p>
          </section>
          <button className="cta b-go" id="pStart" disabled={!poolCount} onClick={start}>
            Start bumping
          </button>
          <p className="b-best" id="pBest">
            {best.correct
              ? `Best so far: ${best.correct} correct in one run · longest streak ${best.streak}`
              : 'Your best score will show up here.'}
          </p>
        </section>

        {/* game */}
        <section className="b-screen" id="pGame" hidden={screen !== 'game'}>
          <BashHud
            ids={{
              chOk: 'pChOk',
              ok: 'pOk',
              chNo: 'pChNo',
              no: 'pNo',
              chSt: 'pChSt',
              st: 'pSt',
              rd: 'pRd',
              rdL: 'pRdL',
            }}
            gameState={gameState}
            rounds={cfg.rounds}
            bumpOkKey={bumpOkKey}
            bumpNoKey={bumpNoKey}
          />
          <div
            key={`pcard-${cardInKey}`}
            className={`b-card${cardInKey > 0 ? ' in' : ''}`}
            id="pCard"
            ref={cardRef}
          >
            <div
              className={`stamp jp${curWord && curWord.lvl < 5 ? ` n${curWord.lvl}` : ''}`}
              id="pStamp"
            >
              N{curWord ? curWord.lvl : 5}
            </div>
            <p className="b-q" id="pQ">
              Type this form of
            </p>
            <div className="p-form" id="pForm">
              {curForm ? curForm.name : ''}
            </div>
            <div className="b-word jp" id="pWord" style={{ fontSize: `${wordFontSize}px` }}>
              {curWord ? curWord.w : ''}
            </div>
            <p className="p-kj jp" id="pKj">
              {curWord && curWord.kj ? `（${curWord.kj}）` : ''}
            </p>
            <p className="p-mean" id="pMean">
              {curWord ? curWord.m : ''}
            </p>
            <p className="b-hintbox" id="pHintBox">
              {hintText}
            </p>
          </div>
          <div className="b-answer">
            <input
              ref={inputRef}
              id="pInput"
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
              placeholder="Type the answer"
              aria-label="Type the answer in hiragana"
              value={inputVal}
              onChange={handleInputChange}
              onCompositionEnd={handleCompositionEnd}
              onAnimationEnd={clearShake}
            />
            <div className="b-actions">
              <button
                className="b-btn"
                id="pHint"
                disabled={hintUsed}
                onClick={() =>
                  triggerHint(([e, k]) => 'Pattern: ' + formExample(k, e.kind), false)
                }
              >
                Hint
              </button>
              <button className="b-btn" id="pSkip" onClick={skip}>
                Skip
              </button>
              <button className="b-btn primary" id="pCheck" onClick={submit}>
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
          id="pResult"
          hidden={screen !== 'result'}
          ids={{
            correct: 'prCorrect',
            total: 'prTotal',
            grade: 'prGrade',
            best: 'prBest',
            acc: 'prAcc',
            streak: 'prStreak',
            skip: 'prSkip',
            missedWrap: 'prMissedWrap',
            missed: 'prMissed',
            settings: 'prSettings',
            again: 'prAgain',
          }}
          resultData={resultData}
          emptyGrade="No words answered yet."
          onSettings={showSetup}
          onAgain={start}
          renderMissed={([e, k]) => (
            <div className="b-miss" key={`${e.id}-${k}`}>
              <span className="w jp">{e.w}</span>
              <span className="r jp">{e.f[k].join(' / ')}</span>
              <span className="m">{FORMS_MAP.get(k).name}</span>
            </div>
          )}
        />
      </main>

      <BashFeedbackModal
        id="pFb"
        feedback={feedback}
        nextBtnRef={nextBtnRef}
        nextLabel={feedback?.last ? 'See my score' : 'Next'}
        sayId="pSay"
        nextId="pNext"
        sayText={fbAns[0] || ''}
        onNext={next}
      >
        {fbWord && fbForm && (
          <>
            <div className="fb-main">
              <div className="fb-form">
                {fbForm.name} of {fbWord.w}
                {fbWord.kj ? `（${fbWord.kj}）` : ''}
              </div>
              <div className="fb-ans jp">{fbAns.join(' / ')}</div>
              {feedback.kind !== 'good' && feedback.typed && (
                <div className="fb-yours">
                  You typed <span className="jp">{feedback.typed}</span>
                </div>
              )}
            </div>
            <div className="fb-defs">
              <div className="fb-def">
                <span className="fb-r jp">{fbWord.w}</span>
                <span className="fb-m">{fbWord.m}</span>
              </div>
              <div className="fb-def">
                <span className="fb-r jp">Pattern</span>
                <span className="fb-m jp">{formExample(fbFormKey, fbWord.kind)}</span>
              </div>
            </div>
          </>
        )}
      </BashFeedbackModal>
    </>
  );
}
