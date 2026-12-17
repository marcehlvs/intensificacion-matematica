// Fecha límite de carga (la pone el directivo) y pedido de calificaciones del preceptor a los docentes, con «leído».
// Estas pantallas no protegen nada por sí solas: lo controlan las reglas de Firestore.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, anioActivo } from './store'
import { useLoad, Status } from './common'
import { currentYear, alumnosDeMateria } from './estructuraLogic'
import { cuatrimestres, noteDocId } from './docenteLogic'
import { MAX_MENSAJE, pedidoId, pedidoDoc, checkMensaje, fechaCorta, cargadas, estadoPedido, pedidoTone } from './pedidosLogic'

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

function FechaCuatrimestre({ periodo, actual, onSaved }) {
  const [fecha, setFecha] = useState(actual || '')
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const save = async (value) => {
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      if (value) await b.setFechaCarga(periodo, value); else await b.deleteFechaCarga(periodo.id)
      setFecha(value); setNote({ tone: 'success', text: value ? 'Fecha guardada.' : 'Fecha quitada.' }); onSaved()
    } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  return (
    <article className="card">
      <h3 className="h3">{periodo.nombre}</h3>
      <label className="field"><span>Fecha límite de carga</span><input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      <button type="button" className="btn small" disabled={busy || !fecha} onClick={() => save(fecha)}>Guardar fecha</button>
      {actual && <button type="button" className="btn small ghost" disabled={busy} onClick={() => save('')}>Quitar</button>}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </article>
  )
}

// Directivo: una fecha por cuatrimestre para toda la escuela.
export function FechasCarga() {
  const [anio, setAnio] = useState(anioActivo())
  const periods = useLoad('listPeriodos')
  const terms = periods.data ? cuatrimestres(periods.data, anio) : []
  const fechas = useData((b) => b.getFechasCarga(terms.map((p) => p.id)), terms.map((p) => p.id).join())
  if (!periods.data) return <Status error={periods.error} reload={periods.reload} />
  return (
    <>
      <label className="field"><span>Ciclo lectivo</span><input type="text" inputMode="numeric" maxLength={4} value={anio} onChange={(e) => setAnio(e.target.value)} /></label>
      <p className="qpts">La ven los preceptores y los docentes. Es informativa: no impide cargar notas después.</p>
      {!terms.length ? <Notice tone="info">Todavía no están creados los cuatrimestres de {anio}. Se crean en Estructura.</Notice>
        : fechas.error ? <Notice tone="error">{BAD}</Notice> : !fechas.data ? <Skeleton rows={2} />
          : terms.map((p) => <FechaCuatrimestre key={p.id} periodo={p} actual={fechas.data[p.id]?.fecha} onSaved={fechas.reload} />)}
    </>
  )
}

// Preceptor: pide las calificaciones de un curso y cuatrimestre, y ve quién leyó y cuánto falta.
export function PedidoCarga({ course, periodo, materias, alumnos }) {
  const [mensaje, setMensaje] = useState('')
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const deMateria = (m) => alumnosDeMateria(alumnos, m.id)
  const idsDe = (m) => deMateria(m).map((a) => noteDocId(periodo, course.id, m.id, a.uid))
  const { data, error, reload } = useData(async (b) => {
    const [pedidos, fechas, finals] = await Promise.all([
      b.getPedidos(materias.map((m) => pedidoId(periodo.id, course.id, m.id))),
      b.getFechasCarga([periodo.id]),
      b.getNotasFinales(materias.flatMap(idsDe)),
    ])
    return { pedidos, finals, fecha: fechas[periodo.id]?.fecha }
  }, `${course.id}|${periodo.id}|${materias.length}|${alumnos.length}`)
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!data) return <Skeleton rows={2} label="Cargando pedidos…" />
  const pedir = async (list) => {
    const problem = checkMensaje(mensaje)
    if (problem) return setNote({ tone: 'error', text: problem })
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      await Promise.all(list.map((m) => b.pedirCarga(pedidoDoc({ periodo, cursoId: course.id, asignaturaId: m.id, mensaje }))))
      setNote({ tone: 'success', text: list.length === 1 ? 'Pedido enviado.' : `Pedido enviado a ${list.length} materias.` })
      reload()
    } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  const completas = materias.filter((m) => { const tot = deMateria(m).length; return tot > 0 && cargadas(data.finals, idsDe(m)) === tot }).length
  return (
    <details className="card att-more">
      <summary>
        <span>Pedido de calificaciones · {periodo.nombre}{' '}
          <span className={`status-chip${completas === materias.length && materias.length ? ' ok' : ''}`}>{completas}/{materias.length} materias completas</span>
        </span>
      </summary>
      <div className="fields">
        <p className="qpts">{data.fecha ? `Fecha límite de carga: ${fechaCorta(data.fecha)}.` : 'La dirección todavía no cargó la fecha límite.'} El docente lo ve al entrar a la app.</p>
        <label className="field"><span>Mensaje (opcional)</span><input type="text" maxLength={MAX_MENSAJE} value={mensaje} onChange={(e) => setMensaje(e.target.value)} /></label>
        <ul className="slist">
          {materias.map((m) => {
            const pedido = data.pedidos[pedidoId(periodo.id, course.id, m.id)]
            const tone = pedidoTone(pedido)
            return (
              <li key={m.id}>
                <span><strong>{m.nombre}</strong> <span className={`status-chip${tone ? ` ${tone}` : ''}`}>{estadoPedido(pedido)}</span><br /><span className="qpts">Cargadas {cargadas(data.finals, idsDe(m))} de {deMateria(m).length}</span></span>
                <button type="button" className="btn small ghost" disabled={busy} onClick={() => pedir([m])} aria-label={`${pedido ? 'Volver a pedir' : 'Pedir'} ${m.nombre}`}>{pedido ? 'Volver a pedir' : 'Pedir'}</button>
              </li>
            )
          })}
        </ul>
        {materias.length > 1 && <div><button type="button" className="btn small" disabled={busy} onClick={() => pedir(materias)}>Pedir a todas las materias</button></div>}
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </div>
    </details>
  )
}

// Docente: la fecha límite de cada cuatrimestre y los pedidos de sus materias.
export function PedidosDocente({ links, periods, anio, label }) {
  const terms = cuatrimestres(periods, anio)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, error, reload } = useData(async (b) => {
    const [pedidos, fechas] = await Promise.all([
      b.getPedidos(terms.flatMap((p) => links.map((l) => pedidoId(p.id, l.cursoId, l.asignaturaId)))),
      b.getFechasCarga(terms.map((p) => p.id)),
    ])
    return { pedidos, fechas }
  }, `${anio}|${terms.map((p) => p.id).join()}|${links.map((l) => l.id).join()}`)
  if (error) return <Notice tone="error">No se pudieron leer los pedidos del preceptor.</Notice>
  if (!data) return null
  const leer = async (id) => {
    setBusy(true); setNote(null)
    try { await (await backend()).marcarPedidoLeido(id); reload() } catch { setNote({ tone: 'error', text: BAD_SAVE }) }
    setBusy(false)
  }
  const fechas = terms.filter((p) => data.fechas[p.id])
  const pedidos = terms.flatMap((p) => links.map((l) => ({ p, l, id: pedidoId(p.id, l.cursoId, l.asignaturaId) }))).filter((x) => data.pedidos[x.id])
    .sort((a, b) => Number(!!data.pedidos[a.id].leidoPor) - Number(!!data.pedidos[b.id].leidoPor))
  return (
    <>
      {fechas.length > 0 && <Notice tone="info">Fecha límite de carga: {fechas.map((p) => `${p.nombre}, ${fechaCorta(data.fechas[p.id].fecha)}`).join(' · ')}.</Notice>}
      {pedidos.map(({ p, l, id }) => {
        const pedido = data.pedidos[id]
        const tone = pedidoTone(pedido)
        return (
          <article key={id} className="card">
            <h3 className="h3">El preceptor pide calificaciones <span className={`status-chip${tone ? ` ${tone}` : ''}`}>{estadoPedido(pedido)}</span></h3>
            <p>{label(l)} · {p.nombre}</p>
            {pedido.mensaje && <p>{pedido.mensaje}</p>}
            {!pedido.leidoPor && <button type="button" className="btn small" disabled={busy} onClick={() => leer(id)}>Marcar como leído</button>}
          </article>
        )
      })}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}
