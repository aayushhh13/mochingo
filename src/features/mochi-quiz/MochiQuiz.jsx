import React, { useEffect, useRef, useState } from 'react'
import { useInert } from '../../hooks/useInert.js'
import { AppHeader, HoldButton } from '../../components/SharedControls.jsx'
import { CloseIcon, MochiUse } from '../../components/Icons.jsx'
import { store } from '../../utils/storage.js'
import './mochiQuiz.css'

const LEVELS = [['N5', 'Beginner'], ['N4', 'Elementary'], ['N3', 'Intermediate'], ['N2', 'Upper intermediate']]
const KEY = 'mochingo.mochiQuiz.best'

// "{漢字|かんじ}" -> <ruby>
function Ruby({ text }) {
  return text.split(/(\{[^}]+\})/).map((part, i) => {
    const m = part.match(/^\{(.+)\|(.+)\}$/)
    return m ? <ruby key={i}>{m[1]}<rt>{m[2]}</rt></ruby> : part
  })
}

function Player({ quiz, active, onBack, onDone, onNext, onRunning }) {
  const [index, setIndex] = useState(0)
  const [picks, setPicks] = useState([])
  const [furigana, setFurigana] = useState(true)
  const [finished, setFinished] = useState(false)
  const q = quiz.questions[index]
  const picked = picks[index]
  const answered = picked !== undefined
  const score = picks.filter((p, i) => p === quiz.questions[i].answerIndex).length
  const last = index === quiz.questions.length - 1

  const choose = (i) => { if (!answered) setPicks([...picks, i]) }
  const advance = () => {
    if (!answered) return
    if (!last) return setIndex(index + 1)
    setFinished(true)
    onDone(score)
  }

  // Lets the page know a quiz is in progress, so leaving needs a deliberate hold.
  useEffect(() => {
    onRunning(!finished)
    return () => onRunning(false)
  }, [finished, onRunning])

  useEffect(() => {
    const onKey = (e) => {
      if (!active || finished || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (/^[1-4]$/.test(e.key)) choose(Number(e.key) - 1)
      if (e.key === 'Enter' && !e.target.closest?.('button, a')) { e.preventDefault(); advance() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (finished) {
    const missed = quiz.questions.filter((x, i) => picks[i] !== x.answerIndex)
    return (
      <div className="mq-view">
        <div className="mq-result">
          <p className="mq-muted">{quiz.level} · Quiz {quiz.number} complete</p>
          <div className="mq-ring" style={{ '--pct': score * 10 }}><strong>{score}/10</strong></div>
          <div className="mq-actions">
            <button className="d-btn light" onClick={onBack}>All quizzes</button>
            <button className="d-btn light" onClick={() => { setPicks([]); setIndex(0); setFinished(false) }}>Retry</button>
            {onNext && <button className="d-btn dark" onClick={onNext}>Next quiz</button>}
          </div>
        </div>
        {missed.length > 0 && <h3>Review your mistakes</h3>}
        {missed.map((x) => (
          <div className="mq-review" key={x.id}>
            <p lang="ja"><Ruby text={x.questionRuby} /></p>
            <p><b>Answer:</b> <span lang="ja">{x.options[x.answerIndex]}</span></p>
            <p className="mq-muted">{x.explanation}</p>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="mq-view">
      <div className="mq-bar">
        <HoldButton
          id="mqExit"
          className="d-btn light"
          hintAlign="left"
          hint="Keep holding to exit the quiz"
          label="Exit quiz"
          ariaLabel="Exit the quiz. Press and hold to confirm."
          icon={<CloseIcon size={16} strokeWidth={3} />}
          onComplete={onBack}
        />
        <span>{quiz.level} · Quiz {quiz.number} · Question {index + 1} of 10</span>
        <button className="d-btn light" aria-pressed={furigana} onClick={() => setFurigana(!furigana)}>
          Furigana {furigana ? 'on' : 'off'}
        </button>
      </div>
      <div className="mq-progress"><i style={{ width: `${(picks.length) * 10}%` }} /></div>
      <div key={q.id} className={`mq-sheet ${furigana ? '' : 'mq-no-ruby'}`}>
        <div className="mq-prompt" lang="ja">（　）に なにを いれますか。</div>
        <p className="mq-question" lang="ja"><Ruby text={q.questionRuby} /></p>
        <div className="mq-options">
          {q.optionsRuby.map((option, i) => {
            const state = !answered ? '' : i === q.answerIndex ? 'is-right' : i === picked ? 'is-wrong' : 'is-dim'
            return (
              <button key={i} className={`mq-option ${state}`} disabled={answered} onClick={() => choose(i)}>
                <b>{i + 1}</b><span lang="ja"><Ruby text={option} /></span>
                <em>{state === 'is-right' ? '✓' : state === 'is-wrong' ? '✕' : ''}</em>
              </button>
            )
          })}
        </div>
      </div>
      <div className="mq-feedback" aria-live="polite">
        {answered && (
          <div className="mq-explain">
            <p><b>{picked === q.answerIndex ? 'Correct.' : 'Not quite.'}</b> {q.explanation}</p>
            <button className="d-btn dark" onClick={(e) => { e.currentTarget.blur(); advance() }}>
              {last ? 'See results' : 'Next →'}
            </button>
          </div>
        )}
      </div>
      <p className="mq-muted mq-hint">Press 1–4 to answer, Enter to continue</p>
    </div>
  )
}

export function MochiQuiz({ active, onGoMenu, onComplete }) {
  const ref = useRef(null)
  useInert(ref, !active)
  const [quizzes, setQuizzes] = useState(null)
  const [error, setError] = useState(false)
  const [level, setLevel] = useState(null)
  const [quizId, setQuizId] = useState(null)
  const [running, setRunning] = useState(false)
  const [best, setBest] = useState(() => store.get(KEY, {}))

  useEffect(() => {
    import('./quizData.json').then((m) => setQuizzes(m.default.quizzes), () => setError(true))
  }, [])

  // Once the page is left, start again from the level picker next time. A quiz
  // still in progress (browser Back) is kept, the same as a running mock test.
  useEffect(() => {
    if (active || running) return
    setLevel(null)
    setQuizId(null)
  }, [active, running])

  // Holding Home is a confirmed exit, so the quiz in progress is dropped too.
  const holdHome = () => {
    setRunning(false)
    onGoMenu()
  }

  const list = quizzes?.filter((x) => x.level === level) ?? []
  const quiz = list.find((x) => x.id === quizId)

  const done = (score) => {
    const next = { ...best, [quiz.id]: Math.max(score, best[quiz.id] ?? 0) }
    setBest(next)
    store.set(KEY, next)
    onComplete?.({ quizId: quiz.id, level: quiz.level, score, total: 10 }) // hook for Ranked
  }

  let body
  if (error) body = <p>Could not load the quizzes. Please refresh the page.</p>
  else if (!quizzes) body = <p className="mq-muted">Loading quizzes…</p>
  else if (quiz) {
    const following = list[list.indexOf(quiz) + 1]
    body = <Player key={quiz.id} quiz={quiz} active={active} onRunning={setRunning} onDone={done} onBack={() => setQuizId(null)}
      onNext={following && (() => setQuizId(following.id))} />
  } else if (level) {
    body = (
      <div className="mq-view">
        <button className="d-btn light" onClick={() => setLevel(null)}>← Levels</button>
        <h2>{level} quizzes</h2>
        <p className="mq-muted">10 questions each · grammar and vocabulary</p>
        <div className="mq-grid mq-five">
          {list.map((x, i) => (
            <button key={x.id} className="mq-card" style={{ '--i': i }} onClick={() => setQuizId(x.id)}>
              <strong>Quiz {x.number}</strong>
              <span className="mq-muted">{best[x.id] === undefined ? 'Not attempted' : `Best ${best[x.id]}/10`}</span>
              <span className="mq-meter"><i style={{ width: `${(best[x.id] ?? 0) * 10}%` }} /></span>
            </button>
          ))}
        </div>
      </div>
    )
  } else {
    body = (
      <div className="mq-view">
        <div className="mq-lead">
          <div className="mq-mascot" aria-hidden="true"><MochiUse /></div>
          <h2>Choose your level</h2>
          <p className="mq-muted">Ten-question grammar and vocabulary quizzes with instant explanations.</p>
        </div>
        <div className="mq-grid">
          {LEVELS.map(([id, name], i) => {
            const ids = quizzes.filter((x) => x.level === id)
            const tried = ids.filter((x) => best[x.id] !== undefined).length
            return (
              <button key={id} className="mq-card mq-level" style={{ '--i': i }} onClick={() => setLevel(id)}>
                <strong>{id}</strong><span>{name}</span>
                <span className="mq-muted">{tried} of {ids.length} attempted</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <main className="app mq" id="quizapp" ref={ref} hidden={!active}>
      <AppHeader logo="?" sub="Mochi Quizz" onMenu={running ? holdHome : onGoMenu} holdMenu={running} menuBtnId="quizMenuBtn" />
      <div className="mq-desktop">{body}</div>
      <section className="panel soon-card mq-mobile" role="note">
        <div className="soon-mochi" aria-hidden="true"><MochiUse /></div>
        <h2 className="soon-title">Mochi Quizz</h2>
        <p className="soon-sub">Please use a laptop or PC. The mobile version is coming soon.</p>
        <button className="d-btn dark soon-back" onClick={onGoMenu}>Back to home</button>
      </section>
    </main>
  )
}
