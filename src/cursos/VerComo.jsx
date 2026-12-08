// «Ver como»: la ficha de un alumno, solo lectura y solo para el docente. Junta lo que ya hay cargado de esa persona
// en Mis cursos e Intensificación y dice qué herramientas ve hoy. Las notas y la asistencia oficiales van por el circuito
// de la escuela (Mis materias, Preceptor y Directivo). No prueba los permisos: para eso está la cuenta de prueba.
import { useEffect, useState } from 'react'
import { backend } from '../account/store'
import { Status } from '../account/common'
import { fmtDate } from '../account/logic'
import { HERRAMIENTAS } from './data'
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
  const [profile, pending, works, questions, progress] = await Promise.all([
    b.getProfile(uid), b.listMyPending(uid), b.listMyWorks(uid), b.listQuestions(uid), b.getProgress(uid),
  ])
  return { profile, pending, works, questions, progress }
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

  const { profile: p, pending, works, questions, progress } = data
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
        <p className="qpts">Las calificaciones, las inasistencias y el boletín oficial se cargan y consultan desde Mis materias, Preceptor y Directivo.</p>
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
