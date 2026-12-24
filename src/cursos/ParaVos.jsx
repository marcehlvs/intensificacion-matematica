// Lo nuevo del curso para el alumno. Cada herramienta se consulta solo si está a la vista para él.
import { useAccount } from '../account/store'
import { useLoad } from '../account/common'
import { fmtDate } from '../account/logic'
import { todayStr, fmtDay } from './asistenciaLogic'
import { paraVos } from './avisosLogic'
import { respuestasNuevas, devolucionesNuevas, porVencer } from './novedadesLogic'
import { leerVistas } from './vistas'

// Sin la herramienta no se llama a la base: el nombre «nada» devuelve una lista vacía.
export function useParaVos(group, ids) {
  const { user } = useAccount()
  const si = (id, name) => (ids.includes(id) ? name : 'nada')
  const notices = useLoad(si('avisos', 'listMyNotices'), group)
  const reads = useLoad(si('avisos', 'listMyReads'), user?.uid)
  const questions = useLoad(si('consultas', 'listQuestions'), user?.uid)
  const tasks = useLoad(si('trabajos', 'listTasks'), group)
  const works = useLoad(si('trabajos', 'listMyWorks'), user?.uid)
  const vistas = leerVistas()
  return {
    avisos: notices.data ? paraVos(notices.data, reads.data, todayStr()) : null,
    respuestas: respuestasNuevas(questions.data || [], vistas),
    devoluciones: devolucionesNuevas(works.data || [], vistas),
    // Sin las entregas no se puede saber qué falta.
    vencen: tasks.data && works.data ? porVencer(tasks.data, works.data) : [],
    tasks: tasks.data || [],
  }
}

export function contadores(info) {
  if (!info) return {}
  const n = (x, uno, varios) => (x ? `${x} ${x === 1 ? uno : varios}` : '')
  return {
    avisos: n(info.avisos?.total, 'sin leer', 'sin leer'),
    consultas: n(info.respuestas.length, 'respuesta nueva', 'respuestas nuevas'),
    trabajos: info.devoluciones.length ? n(info.devoluciones.length, 'devolución nueva', 'devoluciones nuevas') : n(info.vencen.length, 'por vencer', 'por vencer'),
  }
}

export default function ParaVos({ info, base }) {
  if (!info) return null
  const fila = (key, tool, title, detail) => <li key={key}><a href={`${base}/${tool}`}>{title}</a><span className="qpts">{detail}</span></li>
  const aviso = (n, nuevo) => fila(n.id, 'avisos', n.title,
    [nuevo && 'Sin leer', n.type === 'calendario' && fmtDay(n.date)].filter(Boolean).join(' · '))
  const filas = [
    ...info.respuestas.slice(0, 3).map((c) => fila(c.id, 'consultas', c.subject, 'Te respondió el profe')),
    ...info.devoluciones.slice(0, 3).map((w) => fila(w.id, 'trabajos', info.tasks.find((t) => t.id === w.task)?.title || 'Tu entrega', 'Tiene devolución')),
    ...info.vencen.slice(0, 3).map((t) => fila(t.id, 'trabajos', t.title, `Entregar hasta el ${fmtDate(t.due)}`)),
    ...(info.avisos?.nuevos || []).map((n) => aviso(n, true)),
    ...(info.avisos?.fechas || []).map((n) => aviso(n, false)),
  ]
  if (!filas.length) return null
  return (
    <section className="card" aria-label="Para vos">
      <h2 className="h3">Para vos</h2>
      <ul className="slist">{filas}</ul>
    </section>
  )
}
