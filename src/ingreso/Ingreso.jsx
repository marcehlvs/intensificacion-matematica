import { useEffect, useMemo, useRef, useState } from 'react'
import Rich from '../shared/Rich'
import Dialog from '../shared/Dialog'
import Notice from '../shared/Notice'
import Empty from '../shared/Empty'
import { Timer, Chart, Party, Grid } from '../shared/Icons'
import Ring, { toneOf } from '../shared/Ring'
import Dock, { DockSpace, DockProgress } from '../shared/Dock'
import QuestionSheet from './QuestionSheet'
import { storageAvailable, userKey } from '../shared/storage'
import Figura from './Figura'
import Figura2 from './Figura2'
import Stats from './Stats'
import { TOTAL } from './examData'
import { EXAMS, examById, withoutExam } from './exams'
import { recordAnswers, recordSession } from './studentStats'

const STORAGE_KEY = 'examen-ingreso-2do-2027-v1'
const LETTERS = ['A', 'B', 'C', 'D']
const fmt = (ms) => {
  const t = Math.max(0, Math.floor(ms / 1000))
  const m = String(Math.floor(t / 60)).padStart(2, '0')
  const sec = String(t % 60).padStart(2, '0')
  return `${m}:${sec}`
}

function loadSaved() {
  try {
    const d = JSON.parse(localStorage.getItem(userKey(STORAGE_KEY))) || {}
    // Datos guardados de un modo que ya no existe (simulacro o práctica): se conserva solo lo respondido.
    if (d.mode && !EXAMS.some((e) => e.id === d.mode)) return { answers: d.answers }
    return d
  } catch {
    return {}
  }
}

export default function Ingreso() {
  const saved = useMemo(loadSaved, [])
  const [answers, setAnswers] = useState(saved.answers || {})
  const [mode, setMode] = useState(saved.mode || 'examen') // 'examen' | 'examen2' | 'examen3'
  const [showStats, setShowStats] = useState(false)
  const [submitted, setSubmitted] = useState(saved.submitted || false)
  const [openSol, setOpenSol] = useState({})
  const [onlyWrong, setOnlyWrong] = useState(false)
  const [startedAt, setStartedAt] = useState(saved.startedAt || null)
  const [usedMs, setUsedMs] = useState(saved.usedMs ?? null)
  const [now, setNow] = useState(Date.now())
  const [pending, setPending] = useState(null) // 'submit' | 'reset' | null
  const [mapOpen, setMapOpen] = useState(false)
  const canSave = useMemo(storageAvailable, [])

  useEffect(() => {
    try {
      localStorage.setItem(userKey(STORAGE_KEY), JSON.stringify({ answers, mode, submitted, startedAt, usedMs }))
    } catch {
      /* almacenamiento no disponible: se ignora */
    }
  }, [answers, mode, submitted, startedAt, usedMs])

  const exam = examById(mode)
  const { questions, sections } = exam
  const examMs = exam.minutes * 60 * 1000
  const ref = useRef({})
  ref.current = { answers, questions, mode, startedAt, submitted }

  const answered = questions.filter((q) => answers[q.id] !== undefined).length
  const isCorrect = (q) => answers[q.id] === q.answer
  const score = questions.reduce((s, q) => s + (isCorrect(q) ? q.pts : 0), 0)
  const showScore = submitted

  const bySection = sections.map((sec) => {
    const qs = questions.filter((q) => q.sec === sec.id)
    const earned = qs.reduce((s, q) => s + (isCorrect(q) ? q.pts : 0), 0)
    return { ...sec, qs, earned }
  })

  const choose = (qid, idx) => {
    if (submitted) return
    setAnswers((a) => ({ ...a, [qid]: idx }))
  }

  const finish = () => {
    const { answers: A, questions: Q, mode: m, startedAt: st, submitted: done } = ref.current
    if (done) return
    const used = st ? Math.min(Date.now() - st, examById(m).minutes * 60 * 1000) : null
    recordAnswers(Q.filter((q) => A[q.id] !== undefined).map((q) => ({ sec: q.sec, ok: A[q.id] === q.answer, src: m })))
    const per = {}
    Q.forEach((q) => { per[q.sec] = (per[q.sec] || 0) + (A[q.id] === q.answer ? q.pts : 0) })
    const sc = Q.reduce((t, q) => t + (A[q.id] === q.answer ? q.pts : 0), 0)
    recordSession({ t: Date.now(), mode: m, score: sc, total: TOTAL, usedMs: used, per })
    ref.current.submitted = true
    setUsedMs(used)
    setSubmitted(true)
    setMapOpen(false)
    setPending(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const submit = () => {
    if (questions.length - answered > 0) setPending('submit')
    else finish()
  }

  const reset = () => setPending('reset')

  const doReset = () => {
    setAnswers((a) => withoutExam(a, questions))
    setSubmitted(false)
    setOpenSol({})
    setOnlyWrong(false)
    setStartedAt(null)
    setUsedMs(null)
    setPending(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Cronómetro: cuenta regresiva y corrección automática al llegar a 0
  useEffect(() => {
    if (!startedAt || submitted) return
    const id = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t - startedAt >= examById(ref.current.mode).minutes * 60 * 1000) finish()
    }, 1000)
    return () => clearInterval(id)
  }, [startedAt, submitted])

  const remaining = startedAt ? examMs - (now - startedAt) : examMs
  const timerRunning = startedAt && !submitted

  const goTo = (q) => {
    setMapOpen(false)
    // Se espera a que la hoja se cierre (recupera el scroll y el foco) y recién ahí se va a la pregunta.
    setTimeout(() => {
      const el = document.getElementById(`q-${q.id}`)
      el?.scrollIntoView({ block: 'center' })
      el?.querySelector('.opt')?.focus({ preventScroll: true })
    }, 60)
  }

  const toggleSol = (id) => setOpenSol((o) => ({ ...o, [id]: !o[id] }))

  const renderQuestion = (q, n) => {
    const sel = answers[q.id]
    const reveal = submitted
    return (
      <article key={q.id} className="card" id={`q-${q.id}`} aria-labelledby={`p-${q.id}`}>
        <header className="card-head">
          <span className="qnum">{q.n || q.id}</span>
          <span className="qpts">{q.pts} {q.pts === 1 ? 'punto' : 'puntos'}</span>
          {reveal && (
            <span className={`badge ${sel === undefined ? 'idle' : sel === q.answer ? 'good' : 'bad'}`}>
              <span aria-hidden="true">{sel === undefined ? '–' : sel === q.answer ? '✓' : '✗'}</span>
              {sel === undefined ? 'Sin responder' : sel === q.answer ? 'Correcta' : 'Incorrecta'}
            </span>
          )}
        </header>
        <p className="prompt" id={`p-${q.id}`}><Rich text={q.prompt} /></p>
        {q.fig === true ? <Figura /> : q.fig && <Figura2 tipo={q.fig} />}
        <div className="options" role="radiogroup" aria-labelledby={`p-${q.id}`}>
          {q.options.map((opt, i) => {
            let cls = 'opt'
            if (sel === i) cls += ' sel'
            if (reveal && i === q.answer) cls += ' ok'
            if (reveal && sel === i && i !== q.answer) cls += ' no'
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={sel === i}
                className={cls}
                disabled={submitted}
                onClick={() => choose(q.id, i)}
              >
                <span className="letter">{q.options.length === 2 ? (i === 0 ? 'V' : 'F') : LETTERS[i]}</span>
                <span className="otext"><Rich text={opt} /></span>
                {reveal && i === q.answer && <span className="mark" aria-label="Respuesta correcta">✓</span>}
                {reveal && sel === i && i !== q.answer && <span className="mark" aria-label="Tu respuesta, incorrecta">✗</span>}
              </button>
            )
          })}
        </div>
        {submitted && (
          <>
            <button type="button" className="link" aria-expanded={!!openSol[q.id]} onClick={() => toggleSol(q.id)}>
              {openSol[q.id] ? 'Ocultar desarrollo' : 'Ver desarrollo paso a paso'}
            </button>
            {openSol[q.id] && (
              <ol className="steps">
                {q.steps.map((s, i) => (
                  <li key={i}><Rich text={s} /></li>
                ))}
                <li className="final">
                  Respuesta correcta: <strong><Rich text={q.options[q.answer]} /></strong>
                </li>
              </ol>
            )}
          </>
        )}
      </article>
    )
  }

  return (
    <>
      {submitted && (
        <div className="topbar" role="region" aria-label="Resultado del examen">
          <div className="topbar-row">
            <strong>{score}/{TOTAL} pts</strong>
            <span>{answered}/{questions.length} respondidas</span>
          </div>
        </div>
      )}

      <header className="hero">
        <p className="eyebrow">Ingreso a 2.º año 2027</p>
        <h1>{exam.title}</h1>
        <p className="sub">Matemática · {questions.length} preguntas · {TOTAL} puntos · sin calculadora</p>

        <div className="modes" role="group" aria-label="Elegir examen">
          {EXAMS.map(({ id: m, label, isNew }) => (
            <button
              key={m} type="button" aria-pressed={mode === m}
              className={mode === m ? 'on' : ''} disabled={submitted || !!startedAt}
              onClick={() => { setShowStats(false); setMode(m) }}
            >
              {label}
              {isNew && <span className="tag-new">Nuevo</span>}
            </button>
          ))}
        </div>
        <p className="modehelp">{exam.help}</p>
        <div className="hero-actions">
          {!showStats && !submitted && !startedAt && (
            <button type="button" className="btn" onClick={() => { setNow(Date.now()); setStartedAt(Date.now()) }}>
              <Timer /> Iniciar cronómetro ({exam.minutes} min)
            </button>
          )}
          <button type="button" className="btn ghost" disabled={!!timerRunning} onClick={() => setShowStats((v) => !v)}>
            {showStats ? '← Volver al examen' : <><Chart /> Mis estadísticas</>}
          </button>
        </div>

        {!showStats && (
          <nav className="chips" aria-label="Ir a un ejercicio">
            {sections.map((s) => (
              <button key={s.id} type="button" onClick={() => document.getElementById(`ex-${s.id}`)?.scrollIntoView()}>Ej. {s.id}</button>
            ))}
          </nav>
        )}
      </header>

      {!canSave && <Notice tone="warn">Tu navegador no permite guardar el avance: si cerrás la página, vas a perder tus respuestas.</Notice>}

      {showStats ? <Stats initialExam={mode} onStart={() => setShowStats(false)} /> : (<>
      {submitted && (
        <section className="result" aria-labelledby="resultado">
          <div className="result-head">
            <Ring pct={Math.round((score / TOTAL) * 100)} size={112} stroke={10} animate tone={toneOf(Math.round((score / TOTAL) * 100))}>
              {Math.round((score / TOTAL) * 100)}%
            </Ring>
            <div>
              <h2 id="resultado">Resultado</h2>
              <p className="big">{score}<small> / {TOTAL}</small></p>
            </div>
          </div>
          <p className="pct">
            {Math.round((score / TOTAL) * 100)}% de respuestas puntuadas
            {usedMs !== null && ` · Tiempo usado: ${fmt(usedMs)}`}
          </p>
          <ul className="breakdown">
            {bySection.map((s) => (
              <li key={s.id}>
                <div className="brow"><span>Ej. {s.id} · {s.title}</span><strong>{s.earned}/{s.pts}</strong></div>
                <div className="bar small"><div className="fill" style={{ width: `${(s.earned / s.pts) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          {score === TOTAL
            ? <Notice tone="success">¡Perfecto! Sacaste el puntaje máximo.</Notice>
            : score >= TOTAL * 0.6
              ? <Notice tone="success">¡Muy bien! Repasá los ejercicios con menos puntaje para seguir mejorando.</Notice>
              : <Notice tone="info">Todavía hay temas para repasar. Mirá el desarrollo paso a paso y volvé a intentarlo.</Notice>}
          <label className="check">
            <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
            Mostrar solo las que no acerté
          </label>
          <button type="button" className="btn ghost" onClick={reset}>Volver a intentarlo</button>
        </section>
      )}

      {submitted && onlyWrong && bySection.every((sec) => sec.qs.every(isCorrect)) && (
        <Empty icon={<Party />} title="No hay respuestas incorrectas"
          action={<button type="button" className="btn ghost" onClick={() => setOnlyWrong(false)}>Ver todas las preguntas</button>}>
          Acertaste todas las preguntas de este examen.
        </Empty>
      )}

      {bySection.map((sec) => {
        const list = sec.qs.filter((q) => !(submitted && onlyWrong && isCorrect(q)))
        if (list.length === 0) return null
        return (
          <section key={sec.id} id={`ex-${sec.id}`} className="section">
            <h2>
              <span>Ejercicio {sec.id}</span> {sec.title}
              <em>{sec.pts} pts{showScore ? ` · ${sec.earned} obtenidos` : ''}</em>
            </h2>
            {list.map((q, i) => renderQuestion(q, i))}
          </section>
        )
      })}

      <footer className="footer">
        {!submitted ? (
          <button type="button" className="btn" onClick={submit}>Corregir examen</button>
        ) : (
          <button type="button" className="btn" onClick={reset}>Volver a intentarlo</button>
        )}
        {!submitted && answered > 0 && (
          <button type="button" className="btn ghost" onClick={reset}>Borrar respuestas</button>
        )}
      </footer>
      </>)}


      {!submitted && !showStats && (
        <>
          <DockSpace />
          <Dock label="Avance y corrección">
            <div className="dock-bar">
              <button type="button" className="btn ghost small" onClick={() => setMapOpen(true)} aria-haspopup="dialog">
                <Grid /> Preguntas
              </button>
              {timerRunning && (
                <span role="timer" aria-label={`Tiempo restante: ${fmt(remaining)}`} className={`timer ${remaining < 5 * 60 * 1000 ? 'low' : ''}`}><Timer /> {fmt(remaining)}</span>
              )}
              <div className="grow"><DockProgress count={answered} total={questions.length} label="respondidas" /></div>
              <button type="button" className="btn" onClick={submit}>Corregir</button>
            </div>
          </Dock>
        </>
      )}

      {mapOpen && <QuestionSheet sections={bySection} answers={answers} onPick={goTo} onClose={() => setMapOpen(false)} />}

      {pending && (
        <Dialog
          title={pending === 'submit' ? '¿Corregir igual?' : '¿Empezar de nuevo?'}
          confirmLabel={pending === 'submit' ? 'Corregir' : 'Sí, borrar'}
          onCancel={() => setPending(null)}
          onConfirm={pending === 'submit' ? finish : doReset}
        >
          {pending === 'submit'
            ? `Te ${questions.length - answered === 1 ? 'falta' : 'faltan'} ${questions.length - answered} ${questions.length - answered === 1 ? 'pregunta' : 'preguntas'} sin responder.`
            : `Se borrarán tus respuestas del ${exam.label}. Las de los otros exámenes se conservan.`}
        </Dialog>
      )}
    </>
  )
}
