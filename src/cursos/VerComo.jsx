// «Ver como»: la ficha de un alumno, solo lectura y solo para el docente. Junta lo que ya hay cargado de esa persona
// y dice qué herramientas ve hoy. No prueba los permisos: para eso está la cuenta de prueba.
import { useEffect, useState } from 'react'
import { backend } from '../account/store'
import { Status } from '../account/common'
import { fmtDate } from '../account/logic'
import { HERRAMIENTAS } from './data'
import { summarize, fmtAbs } from './asistenciaLogic'
import { status, finalGrade, fmtGrade, STATUS_LABEL } from './notasLogic'
import { label as pendingLabel, owed, sortPending } from './pendientesLogic'
import { pendingByGroup } from './consultasLogic'

// Lo que ve hoy un alumno: las herramientas abiertas y las que siguen cerradas (nunca las del docente).
export function toolState() {
  const own = HERRAMIENTAS.filter((h) => !h.teacherOnly)
  return { open: own.filter((h) => h.open || !h.ready), closed: own.filter((h) => h.ready && !h.open) }
}

const names = (list) => (list.length ? list.map((h) => h.title).join(', ') : 'ninguna')

export async function loadSheet(uid) {
  const b = await backend()
  const [profile, attendance, grades, pending, works, questions, progress] = await Promise.all([
    b.getProfile(uid), b.listMyAttendance(uid), b.listGradesOf(uid), b.listMyPending(uid), b.listMyWorks(uid), b.listQuestions(uid), b.getProgress(uid),
  ])
  return { profile, attendance, grades, pending, works, questions, progress }
}

export default function VerComo({ uid }) {
  const [state, setState] = useState({ data: null, error: false })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let alive = true
    loadSheet(uid).then((data) => alive && setState({ data, error: false })).catch(() => alive && setState({ data: null, error: true }))
    return () => { alive = false }
  }, [uid, version])
  const { data, error } = state
  if (!data) return <Status error={error} reload={() => setVersion((v) => v + 1)} />
  if (!data.profile) return <p className="qpts">No encontramos a ese alumno. Pudo haberse borrado su registro.</p>

  const { profile: p, attendance, grades, pending, works, questions, progress } = data
  const att = summarize(attendance)
  const tools = toolState()
  const unanswered = Object.values(pendingByGroup(questions)).reduce((a, b) => a + b, 0)
  return (
    <div className="narrow">
      <p className="qpts">Solo lectura. Esto es lo que hay cargado de {p.name}; no prueba los permisos de un alumno (para eso usá la cuenta de prueba).</p>
      <article className="card">
        <h2 className="h3">{p.name}</h2>
        <p className="qpts">{p.email} · {p.course}.º «{p.section}»</p>
        {p.intensifica?.length > 0 && <p className="qpts">Intensifica: {p.intensifica.join(', ')}</p>}
        <p className="qpts">{p.visits} ingresos · último ingreso: {fmtDate(p.lastVisitAt?.toDate?.() ?? p.lastVisitAt)}</p>
      </article>
      <article className="card">
        <h3 className="h3">Qué ve hoy</h3>
        <p className="qpts"><b>Abiertas:</b> {names(tools.open)}.</p>
        <p className="qpts"><b>Cerradas (todavía no las ve):</b> {names(tools.closed)}.</p>
      </article>
      <article className="card">
        <h3 className="h3">Asistencia</h3>
        <p className="qpts">{attendance.length ? `Inasistencias: ${fmtAbs(att.total)} (1.º: ${fmtAbs(att.t1)} · 2.º: ${fmtAbs(att.t2)}). Presente ${att.counts.P}, ausente ${att.counts.A}, tarde ${att.counts.T}, justificado ${att.counts.J}.` : 'Sin registros.'}</p>
      </article>
      <article className="card">
        <h3 className="h3">Notas</h3>
        {grades.length === 0 && <p className="qpts">Sin notas cargadas.</p>}
        {[...grades].sort((a, b) => b.year.localeCompare(a.year)).map((g) => (
          <p key={g.id} className="qpts">
            {g.year} · {g.group}: {STATUS_LABEL[status(g)]}, final {fmtGrade(finalGrade(g))}. {g.published ? 'Publicadas: las ve.' : 'Sin publicar: no las ve.'}
            {(g.obs1 || g.obs2) ? ` Observaciones: ${[g.obs1, g.obs2].filter(Boolean).join(' / ')}` : ''}
          </p>
        ))}
      </article>
      <article className="card">
        <h3 className="h3">Materias pendientes</h3>
        {pending.length === 0 ? <p className="qpts">No debe ninguna.</p> : (
          <>
            <p className="qpts">Debe {owed(pending)} de {pending.length}.</p>
            <ul className="slist">{sortPending(pending).map((x) => <li key={x.id || `${x.uid}_${x.year}`}><span>{pendingLabel(x)}</span><span className="qpts">{x.approvedOn ? `Aprobada ${x.approvedOn}` : 'Pendiente'}{x.note ? ` · ${x.note}` : ''}</span></li>)}</ul>
          </>
        )}
      </article>
      <article className="card">
        <h3 className="h3">Entregas, consultas y práctica</h3>
        <p className="qpts">{works.length} {works.length === 1 ? 'entrega' : 'entregas'} · {questions.length} {questions.length === 1 ? 'consulta' : 'consultas'} ({unanswered} sin responder) · {Object.keys(progress).length} {Object.keys(progress).length === 1 ? 'actividad' : 'actividades'} con resultados.</p>
      </article>
    </div>
  )
}
