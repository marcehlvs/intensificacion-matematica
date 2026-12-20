// Pantalla del docente de una materia: valoración y nota final de cada cuatrimestre, y faltas de su materia (no van al
// boletín). Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount, anioActivo } from './store'
import { useLoad, Status } from './common'
import { currentYear, alumnosDeMateria, esRecursanteEnPlantel } from './estructuraLogic'
import { ESTADOS, dayOfWeek, resumenEstados, fraccion } from './faltasLogic'
import { FilaAsistencia, AvisoDia, BarraGuardar } from './FilaAsistencia'
import { VALORACIONES, cuatrimestres, parseNota, parseSueltas, noteDocs, noteDocId, faltaMateria, anualDocs, finalCalculada, debe1, debe2, CAMPOS_INTENSIFICACION } from './docenteLogic'
import { estadoNota, estadoLabel, chipTone } from './aprobacionNotas'
import { faltaDelta, resumenDesdeRegistros } from './miniBoletinLogic'
import { PedidosDocente } from './Pedidos'
import { SolicitudesDocente } from './Solicitudes'
import BarraSesion from './BarraSesion'
import { PlanillaDocente, AvisosPlanillasDocente } from './Planillas'

const BAD = 'No se pudo leer. Revisá la conexión y que las reglas estén publicadas.'
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const fmt = (n) => String(n).replace('.', ',')

// Alumnos del curso (plantel) y lo que pida «load»; vuelve a cargar al cambiar el curso, la materia o el año.
function useRoster(link, anio, load, extraKey = '') {
  const [state, setState] = useState({ data: null, error: false })
  useEffect(() => {
    let alive = true
    setState({ data: null, error: false })
    ;(async () => {
      try {
        const b = await backend()
        const plantel = await b.getPlantel(anio, link.cursoId)
        const alumnos = alumnosDeMateria(plantel?.alumnos || [], link.asignaturaId)
        const extra = alumnos.length ? await load(b, alumnos) : {}
        if (alive) setState({ data: { alumnos, hasPlantel: !!plantel, ...extra }, error: false })
      } catch { if (alive) setState({ data: null, error: true }) }
    })()
    return () => { alive = false }
  }, [link.id, anio, extraKey]) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}

function Notas({ link, anio, periods }) {
  const terms = cuatrimestres(periods, anio)
  const [pid, setPid] = useState('')
  const periodo = terms.find((p) => p.id === pid) || terms[0]
  const [rows, setRows] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, error } = useRoster(link, anio, async (b, alumnos) => {
    const anual = periods.find((p) => p.anio === anio && p.tipo === 'anual' && p.activo !== false)
    const ids = [...terms, ...(anual ? [anual] : [])].flatMap((p) => alumnos.map((a) => noteDocId(p, link.cursoId, link.asignaturaId, a.uid)))
    const [prev, finals] = terms.length ? await Promise.all([b.getNotasMateria(ids), b.getNotasFinales(ids)]) : [{}, {}]
    return { prev, finals }
  })
  useEffect(() => {
    if (!data || !periodo) return
    setRows(Object.fromEntries(data.alumnos.map((a) => {
      const prev = data.prev[noteDocId(periodo, link.cursoId, link.asignaturaId, a.uid)]
      return [a.uid, { sueltas: (prev?.g || []).map(fmt).join(' '), nota: prev?.manual != null ? fmt(prev.manual) : '', valoracion: prev?.valoracion || '' }]
    })))
    setNote(null)
  }, [data, periodo?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!terms.length) return <Notice tone="info">Todavía no están creados los cuatrimestres de {anio}. Los crea el docente principal en Estructura → Por curso.</Notice>
  if (!data) return <Skeleton rows={4} />
  if (!data.hasPlantel || !data.alumnos.length) return <Notice tone="info">Todavía no hay alumnos en el listado de este curso para {anio}. Lo arma el docente principal en Estructura.</Notice>
  const set = (uid, patch) => { setNote(null); setRows((r) => ({ ...r, [uid]: { ...r[uid], ...patch } })) }
  const save = async () => {
    const docs = []
    for (const a of data.alumnos) {
      const r = rows[a.uid]
      if (!r) continue
      const { value, error: e1 } = parseNota(r.nota)
      if (e1) return setNote({ tone: 'error', text: `${a.nombre}: ${e1}` })
      const { value: g, error: e2 } = parseSueltas(r.sueltas)
      if (e2) return setNote({ tone: 'error', text: `${a.nombre}: ${e2}` })
      const prev = data.prev[noteDocId(periodo, link.cursoId, link.asignaturaId, a.uid)]
      const out = noteDocs({ periodo, periods, cursoId: link.cursoId, asignaturaId: link.asignaturaId, uid: a.uid, nota: value, valoracion: r.valoracion, g, prev })
      if (out.error) return setNote({ tone: 'error', text: `${a.nombre}: ${out.error}` })
      docs.push(out)
    }
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      await Promise.all(docs.map((d) => b.saveNotaAlumno(d.note, d.final, d.partial))) // un lote por alumno
      // Lo recién guardado pasa a ser lo «anterior», para que cambiar de cuatrimestre no muestre datos viejos.
      for (const d of docs) {
        const id = noteDocId(periodo, link.cursoId, link.asignaturaId, d.note.uid)
        data.prev[id] = d.note
        data.finals[id] = d.final
      }
      // Si el alumno ya tenía nota del año, se recalcula con la calificación nueva.
      const anual = periods.find((p) => p.anio === anio && p.tipo === 'anual' && p.activo !== false)
      if (anual) {
        const nuevos = docs.map((d) => {
          const uid = d.note.uid
          const id = noteDocId(anual, link.cursoId, link.asignaturaId, uid)
          if (!data.prev[id]) return null
          const [c1, c2] = terms.map((p) => data.finals[noteDocId(p, link.cursoId, link.asignaturaId, uid)]?.nota ?? null)
          const out = anualDocs({ periodo: anual, cursoId: link.cursoId, asignaturaId: link.asignaturaId, uid, c1, c2, values: data.prev[id], manual: data.prev[id].manual ?? null, prev: data.prev[id], prevFinal: data.finals[id] })
          return out.changed ? { id, ...out } : null
        }).filter(Boolean)
        await Promise.all(nuevos.map((d) => b.saveNotaAlumno(d.note, d.final, d.partial)))
        for (const d of nuevos) { data.prev[d.id] = d.note; data.finals[d.id] = d.final }
      }
      setNote({ tone: 'success', text: 'Notas guardadas.' })
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }
  const conDatos = data.alumnos.filter((a) => {
    const r = rows[a.uid]
    return r && (String(r.nota || '').trim() || String(r.sueltas || '').trim() || r.valoracion)
  }).length
  return (
    <>
      <label className="field"><span>Cuatrimestre</span>
        <select value={periodo.id} onChange={(e) => setPid(e.target.value)}>{terms.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select>
      </label>
      <p className="qpts">Cargá parciales, valoración y nota final. Si dejás vacía la final, usa el promedio de parciales. El preceptor aprueba la final para el boletín.</p>
      <ul className="card grade-list" aria-label="Planilla de notas">
        {data.alumnos.map((a) => {
          const f = data.finals[noteDocId(periodo, link.cursoId, link.asignaturaId, a.uid)]
          const e = estadoNota(f)
          const tone = chipTone(e)
          return (
            <li key={a.uid} className={`grade-row${e === 'revisar' ? ' is-review' : e === 'aprobada' ? ' is-ok' : ''}`}>
              <div className="grade-head">
                <span className="grade-title">
                  <span>{a.nombre}</span>
                  {esRecursanteEnPlantel(a) && <span className="status-chip tag">Recursante</span>}
                </span>
                {e !== 'sin' && <span className={`status-chip${tone ? ` ${tone}` : ''}`}>{estadoLabel(e)}</span>}
              </div>
              {e === 'revisar' && f?.aviso && <p className="grade-meta">El preceptor pide revisar: {f.aviso}</p>}
              {e === 'aprobada' && <p className="grade-meta">Si cambiás algo, vuelve a «Cargada» para nueva aprobación.</p>}
              <div className="grade-fields">
                <label className="field wide"><span>Parciales (ej.: 7 8,5 6)</span>
                  <input type="text" inputMode="text" value={rows[a.uid]?.sueltas ?? ''} onChange={(ev) => set(a.uid, { sueltas: ev.target.value })} />
                </label>
                <label className="field"><span>Valoración</span>
                  <select value={rows[a.uid]?.valoracion || ''} onChange={(ev) => set(a.uid, { valoracion: ev.target.value })}>{VALORACIONES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
                </label>
                <label className="field"><span>Final (0–10)</span>
                  <input type="text" inputMode="decimal" value={rows[a.uid]?.nota ?? ''} onChange={(ev) => set(a.uid, { nota: ev.target.value })} />
                </label>
              </div>
            </li>
          )
        })}
      </ul>
      <BarraGuardar resumen={`${conDatos} de ${data.alumnos.length} alumnos con carga`} note={note} busy={busy} onSave={save} label="Guardar notas" regionLabel="Guardar notas" />
    </>
  )
}

const ETIQUETAS = {
  int1: '1.ª intensificación, 1.er cuatrimestre (aprueba con 7)',
  dic: 'Diciembre, materia completa (aprueba con 4)', dic1: 'Diciembre, 1.er cuatrimestre', dic2: 'Diciembre, 2.º cuatrimestre',
  feb: 'Febrero, materia completa (aprueba con 4)', feb1: 'Febrero, 1.er cuatrimestre', feb2: 'Febrero, 2.º cuatrimestre',
}

// Intensificaciones y nota final del año. Cada alumno muestra solo los casilleros de lo que debe.
function Intensificacion({ link, anio, periods }) {
  const terms = cuatrimestres(periods, anio)
  const anual = periods.find((p) => p.anio === anio && p.tipo === 'anual' && p.activo !== false)
  const [rows, setRows] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const idDe = (p, uid) => noteDocId(p, link.cursoId, link.asignaturaId, uid)
  const { data, error } = useRoster(link, anio, async (b, alumnos) => {
    if (!anual) return { prev: {}, finals: {} }
    const [prev, finals] = await Promise.all([
      b.getNotasMateria(alumnos.map((a) => idDe(anual, a.uid))),
      b.getNotasFinales([...terms, anual].flatMap((p) => alumnos.map((a) => idDe(p, a.uid)))),
    ])
    return { prev, finals }
  })
  useEffect(() => {
    if (!data || !anual) return
    setRows(Object.fromEntries(data.alumnos.map((a) => {
      const prev = data.prev?.[idDe(anual, a.uid)]
      const text = (n) => (n == null ? '' : fmt(n))
      return [a.uid, Object.fromEntries([...CAMPOS_INTENSIFICACION, 'manual'].map((k) => [k, text(prev?.[k])]))]
    })))
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!anual || terms.length < 2) return <Notice tone="info">Todavía no están creados el año y los cuatrimestres de {anio}.</Notice>
  if (!data) return <Skeleton rows={4} />
  if (!data.hasPlantel || !data.alumnos.length) return <Notice tone="info">Todavía no hay alumnos en el listado de este curso para {anio}.</Notice>
  const set = (uid, patch) => setRows((r) => ({ ...r, [uid]: { ...r[uid], ...patch } }))
  const cursada = (uid) => terms.map((p) => data.finals[idDe(p, uid)]?.nota ?? null)
  const leer = (uid) => {
    const parsed = Object.entries(rows[uid] || {}).map(([k, t]) => [k, parseNota(t)])
    return { error: parsed.find(([, p]) => p.error)?.[1].error || '', values: Object.fromEntries(parsed.map(([k, p]) => [k, p.value])) }
  }
  const save = async () => {
    const docs = []
    for (const a of data.alumnos) {
      const { values, error: e } = leer(a.uid)
      if (e) return setNote({ tone: 'error', text: `${a.nombre}: ${e}` })
      const [c1, c2] = cursada(a.uid)
      const id = idDe(anual, a.uid)
      const out = anualDocs({ periodo: anual, cursoId: link.cursoId, asignaturaId: link.asignaturaId, uid: a.uid, c1, c2, values, manual: values.manual ?? null, prev: data.prev[id], prevFinal: data.finals[id] })
      if (out.changed) docs.push({ id, ...out })
    }
    if (!docs.length) return setNote({ tone: 'info', text: 'No hay cambios para guardar.' })
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      await Promise.all(docs.map((d) => b.saveNotaAlumno(d.note, d.final, d.partial)))
      for (const d of docs) { data.prev[d.id] = d.note; data.finals[d.id] = d.final }
      setNote({ tone: 'success', text: `Guardado (${docs.length}).` })
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }
  return (
    <>
      <p className="qpts">Cargá las intensificaciones de quien debe algo. La nota final se calcula sola; el preceptor la aprueba para el boletín.</p>
      {data.alumnos.map((a) => {
        const r = rows[a.uid] || {}
        const [c1, c2] = cursada(a.uid)
        const { values } = leer(a.uid)
        const d1 = debe1(c1, values)
        const d2 = debe2(c2)
        const ver = {
          int1: !(c1 >= 7), dic1: d1, feb1: d1, dic2: d2, feb2: d2, dic: d1 && d2, feb: d1 && d2,
        }
        const final = values.manual ?? finalCalculada(c1, c2, values)
        const f = data.finals[idDe(anual, a.uid)]
        const e = estadoNota(f)
        const tone = chipTone(e)
        return (
          <article key={a.uid} className="card">
            <h3 className="h3">{a.nombre}{esRecursanteEnPlantel(a) ? <> <span className="status-chip tag">Recursante</span></> : null} {f && <span className={`status-chip${tone ? ` ${tone}` : ''}`}>{estadoLabel(e)}</span>}</h3>
            <p className="qpts">Cursada: 1.º {c1 == null ? 'sin nota' : fmt(c1)} · 2.º {c2 == null ? 'sin nota' : fmt(c2)}. Nota final: <strong>{final == null ? '—' : fmt(final)}</strong></p>
            {f && estadoNota(f) === 'revisar' && f.aviso && <p className="qpts">El preceptor pide revisar: {f.aviso}</p>}
            <div className="fields">
              {CAMPOS_INTENSIFICACION.filter((k) => ver[k] || r[k]).map((k) => (
                <label key={k} className="field"><span>{ETIQUETAS[k]}</span><input type="text" inputMode="decimal" value={r[k] ?? ''} onChange={(e) => set(a.uid, { [k]: e.target.value })} /></label>
              ))}
              <label className="field"><span>Final a mano (solo casos especiales)</span><input type="text" inputMode="decimal" value={r.manual ?? ''} onChange={(e) => set(a.uid, { manual: e.target.value })} /></label>
            </div>
          </article>
        )
      })}
      <button type="button" className="btn" disabled={busy} onClick={save}>Guardar intensificación y final</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

function Faltas({ link, anio }) {
  const [fecha, setFecha] = useState(today)
  const [rows, setRows] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const validDate = fecha.startsWith(`${anio}-`) && dayOfWeek(fecha) !== 0 && /^20\d{2}-\d{2}-\d{2}$/.test(fecha)
  const { data, error } = useRoster(link, anio, async (b, alumnos) => ({ saved: validDate ? await b.getFaltasMateriaDia(link.cursoId, link.asignaturaId, fecha, alumnos.map((a) => a.uid)) : [] }), fecha)
  useEffect(() => {
    if (!data) return
    const by = Object.fromEntries((data.saved || []).map((r) => [r.uid, r]))
    setRows(Object.fromEntries(data.alumnos.map((a) => [a.uid, { estado: by[a.uid]?.estado || 'P', reason: by[a.uid]?.reason || '' }])))
    setNote(null)
  }, [data])
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!data) return <Skeleton rows={4} />
  if (!data.hasPlantel || !data.alumnos.length) return <Notice tone="info">Todavía no hay alumnos en el listado de este curso para {anio}.</Notice>
  const set = (uid, patch) => { setNote(null); setRows((r) => ({ ...r, [uid]: { ...r[uid], ...patch } })) }
  const todosPresentes = () => { setNote(null); setRows((r) => Object.fromEntries(Object.keys(r).map((uid) => [uid, { estado: 'P', reason: '' }]))) }
  const save = async () => {
    for (const a of data.alumnos) { const r = rows[a.uid]; if (r?.estado === 'J' && !r.reason.trim()) return setNote({ tone: 'error', text: `${a.nombre}: un justificado necesita el motivo.` }) }
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      // Cada alumno: la falta del día y, en el mismo lote, la diferencia para el resumen que ve el alumno en su mini boletín.
      const before = Object.fromEntries((data.saved || []).map((r) => [r.uid, r.estado]))
      await Promise.all(data.alumnos.map((a) => b.saveFaltaMateria(link.cursoId, link.asignaturaId,
        { fecha, uid: a.uid, estado: rows[a.uid].estado, reason: rows[a.uid].estado === 'J' ? rows[a.uid].reason.trim() : '' },
        faltaDelta(fecha, before[a.uid], rows[a.uid].estado))))
      setNote({ tone: 'success', text: 'Asistencia de la materia guardada.' })
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }
  const recalc = async () => {
    setBusy(true); setNote(null)
    try {
      const n = await (await backend()).recalcularResumenFaltas(anio, link.cursoId, link.asignaturaId, resumenDesdeRegistros)
      setNote({ tone: 'success', text: n ? `Resumen recalculado para ${n} ${n === 1 ? 'alumno' : 'alumnos'}.` : 'Todavía no hay faltas guardadas en este ciclo.' })
    } catch { setNote({ tone: 'error', text: 'No se pudo recalcular. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }
  const lista = data.alumnos.filter((a) => rows[a.uid])
  return (
    <>
      <div className="card fields">
        <label className="field"><span>Día</span><input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        {!validDate ? <Notice tone="warn">Elegí un día de lunes a sábado de {anio}.</Notice> : <AvisoDia fecha={fecha} />}
        <p className="qpts">Son las faltas de tu materia: no van al boletín. Ausente vale 1 y tarde ¼. Todos arrancan presentes: tocá solo a quien falta.</p>
        {validDate && lista.length > 0 && <div><button type="button" className="btn small ghost" onClick={todosPresentes}>Todos presentes</button></div>}
      </div>
      {validDate && lista.length > 0 && (
        <>
          <ul className="card att-compact" aria-label="Faltas de la materia">
            {lista.map((a) => {
              const r = rows[a.uid]
              const n = faltaMateria(r.estado)
              return <FilaAsistencia key={a.uid} nombre={a.nombre} falta={n > 0 ? fraccion(n) : null}
                grupos={[{ id: 'estado', rotulo: 'Estado', opciones: ESTADOS, value: r.estado, onChange: (v) => set(a.uid, { estado: v }) }]}
                motivo={r.estado === 'J' ? { value: r.reason, onChange: (v) => set(a.uid, { reason: v }) } : null} />
            })}
          </ul>
          <details className="card att-more">
            <summary>Resumen que ven los alumnos</summary>
            <p className="qpts">Usalo una vez para los días que cargaste antes de que existiera el mini boletín, o si el resumen no coincide con tus registros.</p>
            <button type="button" className="btn small ghost" disabled={busy} onClick={recalc}>Recalcular el resumen</button>
          </details>
          <BarraGuardar resumen={resumenEstados(lista.map((a) => rows[a.uid].estado))} note={note} busy={busy} onSave={save} />
        </>
      )}
      {(!validDate || !lista.length) && note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

// El docente decide qué ven los alumnos y sus familias de su materia. La primera casilla es la principal: sin ella no se
// ve nada. Las parciales y la asistencia se marcan aparte. No reemplaza al boletín oficial y se puede volver a ocultar.
const OCULTO = { visible: false, parciales: false, asistencia: false }
function Mini({ link, anio }) {
  const [state, setState] = useState({ loading: true, flags: OCULTO, error: false })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    setState({ loading: true, flags: OCULTO, error: false })
    backend().then((b) => b.getMiniBoletin(anio, link.cursoId, link.asignaturaId))
      .then((m) => alive && setState({ loading: false, flags: { visible: !!m?.visible, parciales: !!m?.parciales, asistencia: !!m?.asistencia }, error: false }))
      .catch(() => alive && setState({ loading: false, flags: OCULTO, error: true }))
    return () => { alive = false }
  }, [link.id, anio])
  const toggle = async (key) => {
    const next = { ...state.flags, [key]: !state.flags[key] }
    setBusy(true)
    try { await (await backend()).setMiniBoletin(anio, link.cursoId, link.asignaturaId, next); setState({ loading: false, flags: next, error: false }) } catch { setState((s) => ({ ...s, error: true })) }
    setBusy(false)
  }
  if (state.loading) return null
  const check = (key, text, disabled) => <p><label><input type="checkbox" checked={state.flags[key]} disabled={busy || disabled} onChange={() => toggle(key)} /> {text}</label></p>
  const resumenMini = !state.flags.visible ? 'Oculto' : ['Nota final', state.flags.parciales && 'parciales', state.flags.asistencia && 'asistencia'].filter(Boolean).join(' + ')
  return (
    <details className="card att-more">
      <summary>
        <span>Qué ven los alumnos y sus familias{' '}
          <span className={`status-chip${state.flags.visible ? ' ok' : ''}`}>{resumenMini}</span>
        </span>
      </summary>
      <div>
        {check('visible', 'Mostrar el mini boletín de esta materia (nota final y valoración)', false)}
        {check('parciales', 'Mostrar también las notas parciales', !state.flags.visible)}
        {check('asistencia', 'Mostrar también la asistencia de mi materia', !state.flags.visible)}
        <p className="qpts">No reemplaza al boletín oficial. Si la primera casilla está sin marcar, no ven nada.</p>
        {state.error && <Notice tone="error">No se pudo guardar o leer. Revisá la conexión y las reglas publicadas.</Notice>}
      </div>
    </details>
  )
}

export default function Materias() {
  const { user, role } = useAccount()
  const mine = useLoad('listMisMaterias', user?.uid)
  const periods = useLoad('listPeriodos')
  const subjects = useLoad('listAsignaturas')
  const courses = useLoad('listCursos')
  const planillas = useLoad('listPlanillasDocente', user?.uid)
  const [lid, setLid] = useState('')
  const [anio, setAnio] = useState(anioActivo())
  const [tab, setTab] = useState('notas')
  if (role !== 'docente') return <Notice tone="info">Esta pantalla es para docentes de materia habilitados por la escuela.</Notice>
  const all = [mine, periods, subjects, courses]
  const bad = all.find((r) => !r.data)
  if (bad) return <Status error={bad.error} reload={() => all.forEach((r) => r.reload())} />
  const links = mine.data.filter((l) => l.activo !== false && l.anio === anio)
  const link = links.find((l) => l.id === lid) || links[0]
  const label = (l) => `${courses.data.find((c) => c.id === l.cursoId)?.nombre || l.cursoId} · ${subjects.data.find((s) => s.id === l.asignaturaId)?.nombre || l.asignaturaId}`
  return (
    <>
      <header className="hero"><h1>Mis materias</h1></header>
      <BarraSesion email={user.email} rol="Docente" />
      <div className="narrow">
        <label className="field"><span>Ciclo lectivo</span><input type="text" inputMode="numeric" maxLength={4} value={anio} onChange={(e) => setAnio(e.target.value)} /></label>
        {!/^20\d{2}$/.test(anio) ? <Notice tone="error">Escribí un año de cuatro cifras.</Notice>
          : !link ? <Notice tone="info">No tenés materias asignadas en {anio}. La escuela te las asigna.</Notice> : (
            <>
              <PedidosDocente key={`p-${anio}`} links={links} periods={periods.data} anio={anio} label={label} />
              <SolicitudesDocente key={`s-${anio}`} links={links} periods={periods.data} anio={anio} label={label} />
              {planillas.data && <AvisosPlanillasDocente lista={planillas.data.filter((p) => p.anio === anio)} courses={courses.data} subjects={subjects.data} onVista={planillas.reload} />}
              <label className="field"><span>Curso y materia</span>
                <select value={link.id} onChange={(e) => setLid(e.target.value)}>{links.map((l) => <option key={l.id} value={l.id}>{label(l)}</option>)}</select>
              </label>
              <Mini key={`m-${link.id}-${anio}`} link={link} anio={anio} />
              <div className="tabs" role="group" aria-label="Qué cargar">
                {[['notas', 'Valoración y nota final'], ['intensificacion', 'Intensificación y final'], ['planilla', 'Planilla de intensificación'], ['faltas', 'Faltas de mi materia']].map(([id, text]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{text}</button>)}
              </div>
              {tab === 'planilla' ? <PlanillaDocente key={`pl-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} courses={courses.data} subjects={subjects.data} /> : tab === 'intensificacion' ? <Intensificacion key={`i-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} /> : tab === 'notas' ? <Notas key={`n-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} /> : <Faltas key={`f-${link.id}-${anio}`} link={link} anio={anio} />}
            </>
          )}
      </div>
    </>
  )
}
