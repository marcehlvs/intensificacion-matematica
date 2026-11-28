import { useState } from 'react'
import Empty from '../shared/Empty'
import { Chart } from '../shared/Icons'
import Dialog from '../shared/Dialog'
import { EXAMS, examById } from './exams'
import { statsFor, weakSections } from './statsData'
import { getStats, clearStats } from './studentStats'

const fmtDate = (t) => new Date(t).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const MODE = { examen: 'Examen 1', examen2: 'Examen 2', examen3: 'Examen 3', simulacro: 'Simulacro' }
const level = (p) => (p >= 75 ? 'good' : p >= 50 ? 'mid' : 'low')

export default function Stats({ initialExam, onStart }) {
  const [examId, setExamId] = useState(initialExam)
  const [, force] = useState(0)
  const [ask, setAsk] = useState(false)
  const st = getStats()
  const exam = examById(examId)
  const own = statsFor(st.log, exam.id, exam.sections)
  const weak = weakSections(own.per)
  const sessions = st.sessions.slice(-8)
  const gp = own.total ? Math.round((100 * own.ok) / own.total) : null

  if (st.log.length === 0) {
    return (
      <Empty icon={<Chart />} title="Todavía no hay estadísticas"
        action={onStart && <button type="button" className="btn" onClick={onStart}>Ir al examen</button>}>
        Resolvé y corregí un examen y acá vas a ver tus aciertos por ejercicio.
      </Empty>
    )
  }

  return (
    <section className="section stats-grid" aria-label="Mis estadísticas">
      <div className="modes" role="group" aria-label="Estadísticas de qué examen" style={{ gridColumn: '1 / -1' }}>
        {EXAMS.map((e) => (
          <button key={e.id} type="button" aria-pressed={exam.id === e.id} className={exam.id === e.id ? 'on' : ''} onClick={() => setExamId(e.id)}>{e.label}</button>
        ))}
      </div>

      <div className="card">
        <p className="statbig">{gp === null ? '—' : `${gp}%`}<small> de aciertos</small></p>
        <p className="qpts">{own.total ? `${own.ok} correctas de ${own.total} respondidas` : 'Todavía no corregiste este examen.'}</p>
      </div>

      <div className="card">
        <h3 className="h3">Aciertos por ejercicio</h3>
        {exam.sections.map((s) => {
          const v = own.per[s.id], p = v.n ? Math.round((100 * v.ok) / v.n) : null
          return (
            <div key={s.id} className="srow">
              <div className="brow"><span>Ej. {s.id} · {s.title}</span><strong>{p === null ? '—' : `${p}%`}</strong></div>
              <div className="bar small"><div className={`fill ${p === null ? '' : level(p)}`} style={{ width: `${p || 0}%` }} /></div>
              <span className="qpts">{v.n ? `${v.ok}/${v.n} correctas` : 'sin datos todavía'}</span>
            </div>
          )
        })}
      </div>

      <div className="card">
        <h3 className="h3">Para reforzar</h3>
        <p className="prompt">
          {weak.length
            ? `Tus puntos más flojos: ${weak.map((w) => `Ej. ${w} (${Math.round((100 * own.per[w].ok) / own.per[w].n)}%)`).join(', ')}.`
            : 'No hay ejercicios por debajo de 75% (se necesitan al menos 3 respuestas por ejercicio).'}
        </p>
      </div>

      {sessions.length > 0 && (
        <div className="card">
          <h3 className="h3">Últimos exámenes</h3>
          <div className="spark" role="img" aria-label={`Puntajes de los últimos ${sessions.length} exámenes`}>
            {sessions.map((s, i) => <div key={i} className={`sbar ${level(s.score)}`} style={{ height: `${Math.max(6, s.score)}%` }} title={`${s.score}/100`} />)}
          </div>
          <ul className="slist">
            {[...sessions].reverse().map((s, i) => (
              <li key={i}><span>{fmtDate(s.t)} · {MODE[s.mode] || s.mode}</span><strong>{s.score}/{s.total}{s.usedMs ? ` · ${Math.round(s.usedMs / 60000)} min` : ''}</strong></li>
            ))}
          </ul>
        </div>
      )}

      <div className="footer" style={{ gridColumn: '1 / -1' }}>
        <button type="button" className="btn ghost" onClick={() => setAsk(true)}>Borrar estadísticas</button>
      </div>
      {ask && (
        <Dialog title="¿Borrar estadísticas?" confirmLabel="Sí, borrar" onCancel={() => setAsk(false)}
          onConfirm={() => { clearStats(); setAsk(false); force((n) => n + 1) }}>
          Se pierde todo tu historial y no se puede deshacer.
        </Dialog>
      )}
    </section>
  )
}
