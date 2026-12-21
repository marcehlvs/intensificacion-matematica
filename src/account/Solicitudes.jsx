// Pedido del directivo para ver las notas PARCIALES de una materia (firestore.rules: solicitudesNotas) y respuesta del
// docente. El directivo pide con un motivo; el docente de esa materia acepta, rechaza o revoca. Mientras no acepte, el
// directivo no lee nada: lo controlan las reglas, no esta pantalla. El directivo no ve el nombre del docente.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount } from './store'
import { alumnosDeMateria } from './estructuraLogic'
import { MAX_MOTIVO, noteId, solicitudId, canAskAgain, canSeePartials, checkSolicitud, emptySolicitud, solicitudEstado, parcialesRows } from './periodosLogic'

const BAD = 'No se pudo leer. Revisá la conexión y que las reglas estén publicadas.'
const BAD_SAVE = 'No se pudo guardar. Revisá la conexión y las reglas publicadas.'

// Carga con «load» y vuelve a hacerlo cuando cambia «key» o se llama a reload().
function useData(load, key) {
  const [state, setState] = useState({ key: null, data: null, error: false })
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let alive = true
    backend().then(load)
      .then((data) => alive && setState({ key, data, error: false }))
      .catch(() => alive && setState({ key, data: null, error: true }))
    return () => { alive = false }
  }, [key, version]) // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = state.key === key
  return { data: fresh ? state.data : null, error: fresh && state.error, reload: () => setVersion((v) => v + 1) }
}

function VerParciales({ ctx, alumnos }) {
  const { data, error } = useData(async (b) => b.getNotasMateria(alumnos.map((a) => noteId({ ...ctx, uid: a.uid }))), `${ctx.periodoId}|${ctx.cursoId}|${ctx.asignaturaId}`)
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!data) return <Skeleton rows={3} />
  const rows = parcialesRows(alumnos, data, ctx)
  if (rows.length === 0) return <Notice tone="info">Este curso todavía no tiene alumnos para esta materia.</Notice>
  return (
    <div className="ptable-wrap" tabIndex={0} role="region" aria-label="Notas parciales">
      <table className="ptable">
        <thead><tr><th scope="col">Alumno</th><th scope="col">Notas sueltas</th><th scope="col">Promedio</th><th scope="col">Valoración</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.uid}><th scope="row">{r.nombre}</th><td>{r.g.length ? r.g.join(' · ') : '—'}</td><td>{r.promedio ?? '—'}</td><td>{r.valoracion || '—'}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Directivo: por curso, las materias con el estado de su pedido en el periodo elegido.
export function ParcialesDirectivo({ course, anio }) {
  const { user } = useAccount()
  const [periodoId, setPeriodoId] = useState('')
  const [motivos, setMotivos] = useState({})
  const [ver, setVer] = useState('')
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, error, reload } = useData(async (b) => {
    const [periods, subjects, links, sols, plantel] = await Promise.all([b.listPeriodos(), b.listAsignaturas(), b.listCursoAsignaturas(), b.listSolicitudesDirectivo(user.uid), b.getPlantel(anio, course.id)])
    return { periods, subjects, links, sols, plantel }
  }, `${course.id}|${anio}`)
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!data) return <Skeleton rows={4} />
  const periodos = data.periods.filter((p) => p.anio === anio && p.activo !== false).sort((a, b) => String(a.fechaInicio || '').localeCompare(String(b.fechaInicio || '')) || a.nombre.localeCompare(b.nombre, 'es'))
  if (periodos.length === 0) return <Notice tone="info">Todavía no hay periodos cargados para {anio}. Se crean en Estructura → Por curso.</Notice>
  const pid = periodos.some((p) => p.id === periodoId) ? periodoId : periodos[0].id
  const periodo = periodos.find((p) => p.id === pid)
  const materias = data.links.filter((l) => l.cursoId === course.id && l.anio === anio && l.activo !== false)
    .map((l) => ({ ...l, nombre: data.subjects.find((s) => s.id === l.asignaturaId)?.nombre || l.asignaturaId }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const idDe = (l) => solicitudId({ periodoId: pid, cursoId: course.id, asignaturaId: l.asignaturaId, directivoUid: user.uid })
  const solDe = (l) => data.sols.find((s) => s.id === idDe(l))
  const run = async (fn) => {
    setNote(null); setBusy(true)
    try { await fn(await backend()); reload() } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  const pedir = (l) => {
    const s = emptySolicitud({ anio, cursoId: course.id, asignaturaId: l.asignaturaId, periodoId: pid, directivoUid: user.uid, docenteUid: l.docenteUid, motivo: motivos[l.asignaturaId] })
    const err = checkSolicitud(s, periodo)
    if (err) return setNote({ tone: 'error', text: err })
    run(async (b) => { await b.saveSolicitud(idDe(l), s); setMotivos((m) => ({ ...m, [l.asignaturaId]: '' })) })
  }
  const viendo = ver && materias.find((l) => l.asignaturaId === ver && canSeePartials(solDe(l)))
  return (
    <>
      <p className="qpts">Las notas sueltas (parciales) son del docente: para verlas de una materia, en un periodo, le pedís permiso con un motivo. Mientras no lo acepte no ves nada. Las notas finales están en la otra solapa.</p>
      <label className="field"><span>Periodo</span>
        <select value={pid} onChange={(e) => { setPeriodoId(e.target.value); setVer('') }}>{periodos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
      </label>
      {materias.length === 0 && <Notice tone="info">Este curso todavía no tiene materias en {anio}.</Notice>}
      {materias.map((l) => {
        const sol = solDe(l)
        const est = solicitudEstado(sol)
        return (
          <article key={l.id} className="card pedido">
            <h3 className="h3">{l.nombre} <span className={`status-chip${est.tone ? ` ${est.tone}` : ''}`}>{est.texto}</span></h3>
            {sol?.motivo && <p className="qpts">Tu motivo: {sol.motivo}</p>}
            {sol?.respuesta && <p>Respuesta del docente: {sol.respuesta}</p>}
            {!l.docenteUid ? <p className="qpts">Esta materia todavía no tiene docente asignado.</p> : (
              <>
                {canAskAgain(sol) && (
                  <>
                    <label className="field"><span>Motivo del pedido</span>
                      <textarea rows={3} maxLength={MAX_MOTIVO} value={motivos[l.asignaturaId] || ''} onChange={(e) => setMotivos((m) => ({ ...m, [l.asignaturaId]: e.target.value }))} />
                    </label>
                    <div><button type="button" className="btn small" disabled={busy} onClick={() => pedir(l)}>{sol ? 'Volver a pedir' : 'Pedir permiso'}</button></div>
                  </>
                )}
                {sol?.estado === 'pendiente' && <div><button type="button" className="btn small ghost" disabled={busy} onClick={() => run((b) => b.deleteSolicitud(idDe(l)))}>Cancelar el pedido</button></div>}
                {canSeePartials(sol) && <div><button type="button" className="btn small" onClick={() => setVer(ver === l.asignaturaId ? '' : l.asignaturaId)}>{ver === l.asignaturaId ? 'Ocultar las notas' : 'Ver las notas parciales'}</button></div>}
              </>
            )}
          </article>
        )
      })}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {viendo && <VerParciales key={`${pid}|${viendo.asignaturaId}`} ctx={{ periodoId: pid, cursoId: course.id, asignaturaId: viendo.asignaturaId }} alumnos={alumnosDeMateria(data.plantel?.alumnos || [], viendo.asignaturaId)} />}
    </>
  )
}

// Docente: los pedidos del directivo sobre sus materias. Acepta, rechaza o, ya aceptado, revoca; la respuesta es opcional.
export function SolicitudesDocente({ links, periods, anio, label }) {
  const { user } = useAccount()
  const [resp, setResp] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, error, reload } = useData(async (b) => b.listSolicitudesDocente(user.uid), `${anio}|${links.map((l) => l.id).join()}`)
  if (error) return <Notice tone="error">No se pudieron leer los pedidos del directivo.</Notice>
  if (!data) return null
  const rows = data.filter((s) => s.anio === anio && s.estado !== 'rechazada' && s.estado !== 'revocada' && links.some((l) => l.cursoId === s.cursoId && l.asignaturaId === s.asignaturaId))
    .sort((a, b) => Number(a.estado === 'aceptada') - Number(b.estado === 'aceptada'))
  if (rows.length === 0) return null
  const answer = async (s, estado) => {
    setNote(null); setBusy(true)
    try { await (await backend()).answerSolicitud(s.id, estado, resp[s.id]); setResp((r) => ({ ...r, [s.id]: '' })); reload() } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  return (
    <>
      {rows.map((s) => {
        const l = links.find((x) => x.cursoId === s.cursoId && x.asignaturaId === s.asignaturaId)
        const est = solicitudEstado(s)
        return (
          <details key={`${s.id}-${s.estado}`} className="card pedido" open={s.estado === 'pendiente'}>
            <summary><strong>El directivo pide ver tus notas parciales</strong> <span className={`status-chip${est.tone ? ` ${est.tone}` : ''}`}>{est.texto}</span></summary>
            <p>{label(l)} · {periods.find((p) => p.id === s.periodoId)?.nombre || s.periodoId}</p>
            <p>Motivo: {s.motivo}</p>
            <label className="field"><span>Tu respuesta (opcional)</span>
              <input type="text" maxLength={200} value={resp[s.id] || ''} onChange={(e) => setResp((r) => ({ ...r, [s.id]: e.target.value }))} />
            </label>
            <div>
              {s.estado === 'pendiente' ? (
                <>
                  <button type="button" className="btn small" disabled={busy} onClick={() => answer(s, 'aceptada')}>Aceptar</button>{' '}
                  <button type="button" className="btn small ghost" disabled={busy} onClick={() => answer(s, 'rechazada')}>Rechazar</button>
                </>
              ) : <button type="button" className="btn small ghost" disabled={busy} onClick={() => answer(s, 'revocada')}>Revocar el permiso</button>}
            </div>
          </details>
        )
      })}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}
