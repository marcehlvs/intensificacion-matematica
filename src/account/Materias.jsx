// Pantalla del docente de una materia: valoración y nota final de cada cuatrimestre, y faltas de su materia (no van al
// boletín). Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount, anioActivo } from './store'
import { useLoad, Status } from './common'
import { currentYear, alumnosDeMateria, esRecursanteEnPlantel, nombreCurso } from './estructuraLogic'
import { ESTADOS, esDiaHabil, ultimoDiaHabil, resumenEstados, fraccion } from './faltasLogic'
import { FilaAsistencia, AvisoDia, BarraGuardar } from './FilaAsistencia'
import { VALORACIONES, cuatrimestres, parseNota, parseCeldas, casilleros, columnasDe, MIN_CASILLEROS, MAX_GRADES, noteDocs, noteDocId, faltaMateria, anualDocs, finalCalculada, debe1, debe2, CAMPOS_INTENSIFICACION } from './docenteLogic'
import { estadoNota, estadoLabel, chipTone } from './aprobacionNotas'
import { faltaDelta, resumenDesdeRegistros, flagsMini, evaluacionesId } from './miniBoletinLogic'
import { PedidosDocente } from './Pedidos'
import { SolicitudesDocente } from './Solicitudes'
import BarraSesion from './BarraSesion'
import { PlanillaDocente, AvisosPlanillasDocente } from './Planillas'
import { sincronizarPlanilla, temasPorCuatrimestre, usaTemarioDeLaApp } from './planillaLogic'
import GrillaNotas from './GrillaNotas'
import { promedio } from './grillaLogic'

const BAD = 'No se pudo leer. Revisá la conexión y que las reglas estén publicadas.'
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

function Notas({ link, anio, periods, curso }) {
  const { user, teacher: esAdmin } = useAccount()
  const terms = cuatrimestres(periods, anio)
  const [vista, setVista] = useState('ambos')
  const [rows, setRows] = useState({})
  const [base, setBase] = useState({}) // lo guardado: solo se vuelve a guardar lo que cambió
  const [extra, setExtra] = useState(0)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const { data, error } = useRoster(link, anio, async (b, alumnos) => {
    const anual = periods.find((p) => p.anio === anio && p.tipo === 'anual' && p.activo !== false)
    const ids = [...terms, ...(anual ? [anual] : [])].flatMap((p) => alumnos.map((a) => noteDocId(p, link.cursoId, link.asignaturaId, a.uid)))
    const [prev, finals] = terms.length ? await Promise.all([b.getNotasMateria(ids), b.getNotasFinales(ids)]) : [{}, {}]
    const evaluaciones = await b.getEvaluacionesSeguras(terms.map((p) => evaluacionesId({ periodoId: p.id, cursoId: link.cursoId, asignaturaId: link.asignaturaId })))
    return { prev, finals, evaluaciones }
  })
  const idDe = (p, uid) => noteDocId(p, link.cursoId, link.asignaturaId, uid)
  useEffect(() => {
    if (!data) return
    const inicial = Object.fromEntries(data.alumnos.map((a) => [a.uid, Object.fromEntries(terms.flatMap((p, t) => {
      const prev = data.prev[idDe(p, a.uid)]
      return [[`${t}_nota`, prev?.manual != null ? fmt(prev.manual) : ''], [`${t}_val`, prev?.valoracion || ''], ...(prev?.g || []).map((n, i) => [`${t}_p${prev.c?.[i] ?? i}`, fmt(n)])]
    }))]))
    setRows(inicial)
    setBase(inicial)
    setNote(null)
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!terms.length) return <Notice tone="info">Todavía no están creados los cuatrimestres de {anio}. Los crea el docente principal en Estructura → Por curso.</Notice>
  if (!data) return <Skeleton rows={4} />
  if (!data.hasPlantel || !data.alumnos.length) return <Notice tone="info">Todavía no hay alumnos en el listado de este curso para {anio}. Lo arma el docente principal en Estructura.</Notice>

  // Casilleros con algo cargado (guardado o sin guardar): no se pueden quitar.
  const ocupados = [rows, base].flatMap((m) => Object.values(m).flatMap((r) => Object.entries(r).map(([k, v]) => (v && /_p\d+$/.test(k) ? Number(k.split('_p')[1]) + 1 : 0))))
  const n = casilleros(ocupados, extra)
  const indices = Array.from({ length: n }, (_, i) => i)
  const parciales = (uid, t) => indices.map((i) => rows[uid]?.[`${t}_p${i}`] || '')
  const cambiado = (uid, t) => Object.keys({ ...rows[uid], ...base[uid] })
    .some((k) => k.startsWith(`${t}_`) && (rows[uid]?.[k] || '') !== (base[uid]?.[k] || ''))
  const pendientes = data.alumnos.flatMap((a) => terms.map((p, t) => ({ a, p, t }))).filter(({ a, p, t }) => cambiado(a.uid, t)
    || (data.finals[idDe(p, a.uid)]?.nota ?? null) !== (data.prev[idDe(p, a.uid)]?.manual ?? null))
  const set = (uid, patch) => { setNote(null); setRows((r) => ({ ...r, [uid]: { ...r[uid], ...patch } })) }

  const save = async () => {
    if (!pendientes.length) return setNote({ tone: 'info', text: 'No hay cambios para guardar.' })
    const docs = []
    for (const { a, p, t } of pendientes) {
      const falla = (text) => setNote({ tone: 'error', text: `${a.nombre}, ${p.nombre}: ${text}` })
      const { value, error: e1 } = parseNota(rows[a.uid][`${t}_nota`])
      if (e1) return falla(e1)
      const { value: g, error: e2 } = parseCeldas(parciales(a.uid, t))
      if (e2) return falla(e2)
      const out = noteDocs({ periodo: p, periods, cursoId: link.cursoId, asignaturaId: link.asignaturaId, uid: a.uid, nota: value, valoracion: rows[a.uid][`${t}_val`], g, c: columnasDe(parciales(a.uid, t)), prev: data.prev[idDe(p, a.uid)] })
      if (out.error) return falla(out.error)
      docs.push({ id: idDe(p, a.uid), ...out })
    }
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      await Promise.all(docs.map((d) => b.saveNotaAlumno(d.note, d.final, d.partial, d.preliminar))) // un lote por alumno y cuatrimestre
      for (const d of docs) { data.prev[d.id] = d.note; data.finals[d.id] = d.final }
      // Si el alumno ya tenía nota del año, se recalcula con la calificación nueva.
      const anual = periods.find((p) => p.anio === anio && p.tipo === 'anual' && p.activo !== false)
      if (anual) {
        const nuevos = [...new Set(docs.map((d) => d.note.uid))].map((uid) => {
          const id = idDe(anual, uid)
          if (!data.prev[id]) return null
          const [c1, c2] = terms.map((p) => data.finals[idDe(p, uid)]?.nota ?? null)
          const out = anualDocs({ periodo: anual, cursoId: link.cursoId, asignaturaId: link.asignaturaId, uid, c1, c2, values: data.prev[id], manual: data.prev[id].manual ?? null, prev: data.prev[id], prevFinal: data.finals[id] })
          return out.changed ? { id, ...out } : null
        }).filter(Boolean)
        await Promise.all(nuevos.map((d) => b.saveNotaAlumno(d.note, d.final, d.partial)))
        for (const d of nuevos) { data.prev[d.id] = d.note; data.finals[d.id] = d.final }
      }
      setBase(rows)
      // Con las notas ya guardadas, quien desaprobó pasa a la planilla de diciembre. Si esto falla, las notas quedan igual.
      let aviso = ''
      try {
        const deudores = data.alumnos.map((a) => {
          const [c1, c2] = terms.map((p) => data.finals[idDe(p, a.uid)]?.nota ?? null)
          const v = anual ? data.prev[idDe(anual, a.uid)] || {} : {}
          return { alumno: { uid: a.uid, nombre: a.nombre }, debe1: c1 != null && debe1(c1, v), debe2: c2 != null && debe2(c2) }
        }).filter((x) => x.debe1 || x.debe2)
        const { COURSES } = await import('../intensificacion/data/courses')
        const temas = temasPorCuatrimestre(usaTemarioDeLaApp({ esAdmin, asignaturaId: link.asignaturaId, curso }) ? COURSES.find((c) => c.id === String(curso?.anio))?.sections?.[curso?.seccion]?.terms : [])
        const r = await sincronizarPlanilla(b, { anio, link, preceptorUid: curso?.preceptorUid, userUid: user.uid, deudores, temas })
        aviso = {
          actualizada: ' La planilla de diciembre quedó actualizada (ver «Planilla»).',
          cerrada: ' Hay alumnos que deben: la planilla se completa cuando habiliten diciembre.',
          'sin-preceptor': ' Hay alumnos que deben, pero el curso no tiene preceptor asignado: no se pudo crear la planilla.',
          'no-editable': ' La planilla de diciembre ya fue enviada o devuelta: no se modificó.',
        }[r] || ''
      } catch { aviso = ' No se pudo actualizar la planilla: abrila en «Planilla».' }
      setNote({ tone: 'success', text: `Notas guardadas.${aviso}` })
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }

  const visibles = terms.map((p, t) => ({ p, t })).filter(({ p }) => vista === 'ambos' || vista === p.id)
  const juntos = visibles.length > 1
  const valoraciones = juntos ? VALORACIONES.map(([id]) => [id, id || '—']) : VALORACIONES
  const columnas = visibles.flatMap(({ p, t }, orden) => {
    const corte = orden > 0 ? 'corte' : ''
    return [
      ...indices.map((i) => ({ clave: `${t}_p${i}`, titulo: String(i + 1), etiquetaAria: `${p.nombre}, parcial ${i + 1}`, tipo: 'input', clase: `parcial ${i === 0 ? corte : ''}` })),
      { clave: `${t}_prom`, titulo: 'Prom.', tipo: 'calc', t, clase: 'prom' },
      { clave: `${t}_val`, titulo: 'Valoración', etiquetaAria: `${p.nombre}, valoración`, tipo: 'select', opciones: valoraciones, clase: 'valoracion' },
      { clave: `${t}_nota`, titulo: 'Final', etiquetaAria: `${p.nombre}, nota final`, tipo: 'input', ayuda: 'De 0 a 10. Es la que va al boletín', clase: 'parcial' },
      { clave: `${t}_estado`, titulo: 'Estado', tipo: 'calc', t },
    ]
  })
  const grupos = visibles.flatMap(({ p }, orden) => [
    { titulo: `${p.nombre}: parciales`, span: n, clase: orden > 0 ? 'corte' : undefined },
    { titulo: p.nombre, span: 4 },
  ])
  const estadoDe = (uid, t) => estadoNota(data.finals[idDe(terms[t], uid)])

  return (
    <>
      <div className="modes" role="group" aria-label="Cuatrimestre">
        {[...terms.map((p) => [p.id, p.nombre]), ...(terms.length > 1 ? [['ambos', 'Los dos']] : [])].map(([id, text]) => (
          <button key={id} type="button" aria-pressed={vista === id || terms.length === 1} className={vista === id || terms.length === 1 ? 'on' : ''} onClick={() => setVista(id)}>{text}</button>
        ))}
      </div>
      <p className="qpts">Cargá una nota por casillero, la valoración y la final. El promedio es orientativo: al boletín va la final que ponés vos. El preceptor aprueba la final para el boletín.</p>
      <GrillaNotas titulo="Planilla de notas" valores={rows} onCambio={(uid, k, v) => set(uid, { [k]: v })} grupos={grupos} columnas={columnas}
        invalida={(uid, k) => !k.endsWith('_val') && !!parseNota(rows[uid]?.[k]).error}
        filas={data.alumnos.map((a) => {
          const estados = visibles.map(({ t }) => estadoDe(a.uid, t))
          return { id: a.uid, nombre: a.nombre, nombreTexto: a.nombre, clase: estados.includes('revisar') ? 'is-review' : estados.every((e) => e === 'aprobada') ? 'is-ok' : undefined,
            etiqueta: esRecursanteEnPlantel(a) ? <> <span className="status-chip tag">Recursante</span></> : null }
        })}
        celda={(uid, col) => {
          if (col.clave.endsWith('_prom')) {
            const g = parseCeldas(parciales(uid, col.t))
            const m = g.error ? null : promedio(g.value)
            return m == null ? '—' : fmt(m)
          }
          const e = estadoDe(uid, col.t)
          return e === 'sin' ? '—' : <span className={`status-chip${chipTone(e) ? ` ${chipTone(e)}` : ''}`}>{estadoLabel(e)}</span>
        }} />
      <div className="hab-actions">
        {n < MAX_GRADES && <button type="button" className="btn small ghost" onClick={() => setExtra(n + 1)}>Agregar casillero de parcial</button>}
        {n > MIN_CASILLEROS && <button type="button" className="btn small ghost" disabled={Math.max(0, ...ocupados) >= n} onClick={() => setExtra(n - 1)}>Quitar el último casillero</button>}
      </div>
      {n > MIN_CASILLEROS && Math.max(0, ...ocupados) >= n && <p className="qpts">Para quitar el casillero {n}, primero borrá sus notas y guardá.</p>}
      {visibles.map(({ p }) => <Evaluaciones key={p.id} periodo={p} link={link} anio={anio} n={n} inicial={data.evaluaciones} />)}
      {data.alumnos.flatMap((a) => terms.map((p) => {
        const f = data.finals[idDe(p, a.uid)]
        return estadoNota(f) === 'revisar' && f?.aviso ? <Notice key={`${a.uid}-${p.id}`} tone="warn">{a.nombre}, {p.nombre}: el preceptor pide revisar. {f.aviso}</Notice> : null
      }))}
      <p className="qpts">Con Enter o las flechas bajás al alumno siguiente. Podés copiar celdas de Excel y pegarlas acá. Si cambiás una nota aprobada, vuelve a «Cargada» para una nueva aprobación.</p>
      <BarraGuardar resumen={pendientes.length ? `Cambios sin guardar: ${pendientes.length}` : 'Sin cambios pendientes'} note={note} busy={busy} onSave={save} visible={pendientes.length > 0} label="Guardar notas" regionLabel="Guardar notas" />
    </>
  )
}

// Nombre y fecha de cada evaluación (cada columna de parciales): se cargan una vez y valen para todo el curso.
function Evaluaciones({ periodo, link, anio, n, inicial }) {
  const clave = { anio, cursoId: link.cursoId, asignaturaId: link.asignaturaId, periodoId: periodo.id }
  const [lista, setLista] = useState(() => inicial[evaluacionesId(clave)]?.e || {})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (i, patch) => { setNote(null); setLista((l) => ({ ...l, [i]: { n: '', f: '', ...l[i], ...patch } })) }
  const guardar = async () => {
    setBusy(true); setNote(null)
    // Solo los casilleros que existen y tienen algo: al quitar una columna, su nombre se borra.
    const limpia = Object.fromEntries(Object.entries(lista).map(([i, e]) => [i, { n: e.n.trim(), f: e.f }]).filter(([i, e]) => Number(i) < n && (e.n || e.f)))
    try {
      await (await backend()).saveEvaluaciones(clave, limpia)
      inicial[evaluacionesId(clave)] = { e: limpia }
      setLista(limpia); setNote({ tone: 'success', text: 'Evaluaciones guardadas.' })
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }
  return (
    <details className="card att-more">
      <summary>Nombre y fecha de las evaluaciones: {periodo.nombre}</summary>
      {Array.from({ length: n }, (_, i) => (
        <div className="fields" key={i}>
          <label className="field"><span>Evaluación {i + 1}</span><input type="text" maxLength={60} value={lista[i]?.n || ''} onChange={(e) => set(i, { n: e.target.value })} /></label>
          <label className="field"><span>Fecha {i + 1}</span><input type="date" value={lista[i]?.f || ''} onChange={(e) => set(i, { f: e.target.value })} /></label>
        </div>
      ))}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      <div className="hab-actions"><button type="button" className={`btn${busy ? ' loading' : ''}`} disabled={busy} onClick={guardar}>Guardar evaluaciones</button></div>
    </details>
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
      <p className="qpts">Cargá las intensificaciones de quien debe algo: los casilleros con un punto no corresponden. La nota final se calcula sola; el preceptor la aprueba para el boletín. Enter o las flechas bajan al alumno siguiente y podés pegar columnas copiadas de Excel.</p>
      <GrillaNotas titulo="Intensificación y nota final" valores={rows} onCambio={(uid, k, v) => set(uid, { [k]: v })}
        grupos={[{ titulo: 'Cursada', span: 2 }, { titulo: '1.ª int.', span: 1 }, { titulo: 'Diciembre (aprueba con 4)', span: 3 }, { titulo: 'Febrero (aprueba con 4)', span: 3 }, { titulo: 'Nota final', span: 3 }]}
        columnas={[
          { clave: 'c1', titulo: '1.er cuat.', tipo: 'calc' },
          { clave: 'c2', titulo: '2.º cuat.', tipo: 'calc' },
          { clave: 'int1', titulo: '1.er cuat. (con 7)', tipo: 'input', ayuda: ETIQUETAS.int1 },
          { clave: 'dic1', titulo: '1.er cuat.', tipo: 'input', ayuda: ETIQUETAS.dic1 },
          { clave: 'dic2', titulo: '2.º cuat.', tipo: 'input', ayuda: ETIQUETAS.dic2 },
          { clave: 'dic', titulo: 'Completa', tipo: 'input', ayuda: ETIQUETAS.dic },
          { clave: 'feb1', titulo: '1.er cuat.', tipo: 'input', ayuda: ETIQUETAS.feb1 },
          { clave: 'feb2', titulo: '2.º cuat.', tipo: 'input', ayuda: ETIQUETAS.feb2 },
          { clave: 'feb', titulo: 'Completa', tipo: 'input', ayuda: ETIQUETAS.feb },
          { clave: 'manual', titulo: 'A mano', tipo: 'input', ayuda: 'Solo casos especiales' },
          { clave: 'final', titulo: 'Final', tipo: 'calc' },
          { clave: 'estado', titulo: 'Estado', tipo: 'calc' },
        ]}
        filas={data.alumnos.map((a) => ({ id: a.uid, nombre: a.nombre, nombreTexto: a.nombre, etiqueta: esRecursanteEnPlantel(a) ? <> <span className="status-chip tag">Recursante</span></> : null }))}
        deshabilitada={(uid, k) => {
          const r = rows[uid] || {}
          if (r[k]) return false
          const [c1, c2] = cursada(uid)
          const { values } = leer(uid)
          const d1 = debe1(c1, values)
          const d2 = debe2(c2)
          return !{ int1: !(c1 >= 7), dic1: d1, feb1: d1, dic2: d2, feb2: d2, dic: d1 && d2, feb: d1 && d2, manual: true }[k]
        }}
        celda={(uid, col) => {
          const [c1, c2] = cursada(uid)
          if (col.clave === 'c1') return c1 == null ? '—' : fmt(c1)
          if (col.clave === 'c2') return c2 == null ? '—' : fmt(c2)
          const { values } = leer(uid)
          if (col.clave === 'final') { const fin = values.manual ?? finalCalculada(c1, c2, values); return fin == null ? '—' : <strong>{fmt(fin)}</strong> }
          const f = data.finals[idDe(anual, uid)]
          const e = estadoNota(f)
          return f ? <span className={`status-chip${chipTone(e) ? ` ${chipTone(e)}` : ''}`}>{estadoLabel(e)}</span> : '—'
        }} />
      {data.alumnos.map((a) => {
        const f = data.finals[idDe(anual, a.uid)]
        return f && estadoNota(f) === 'revisar' && f.aviso ? <Notice key={a.uid} tone="warn">{a.nombre}: el preceptor pide revisar. {f.aviso}</Notice> : null
      })}
      <button type="button" className="btn" disabled={busy} onClick={save}>Guardar intensificación y final</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

function Faltas({ link, anio }) {
  const [fecha, setFecha] = useState(() => ultimoDiaHabil())
  const [rows, setRows] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const validDate = fecha.startsWith(`${anio}-`) && esDiaHabil(fecha) && /^20\d{2}-\d{2}-\d{2}$/.test(fecha)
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
        {!validDate ? <Notice tone="warn">Elegí un día de lunes a viernes de {anio}.</Notice> : <AvisoDia fecha={fecha} />}
        <p className="qpts">Son las faltas de tu materia: no van al boletín. Ausente y justificado valen 1, tarde ¼. Todos arrancan presentes: tocá solo a quien falta.</p>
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

// El docente decide qué ven los alumnos y sus familias de su materia. Cada casilla es independiente: se puede mostrar
// una nota parcial sin mostrar la final. No reemplaza al boletín oficial y se puede volver a ocultar.
const OCULTO = { valoracion: false, final: false, parciales: false, asistencia: false }
function Mini({ link, anio, periods }) {
  const terms = cuatrimestres(periods, anio)
  const [state, setState] = useState({ loading: true, flags: OCULTO, error: false })
  const [busy, setBusy] = useState(false)
  const [cambios, setCambios] = useState(null) // marcado y sin guardar
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let alive = true
    setState({ loading: true, flags: OCULTO, error: false })
    backend().then((b) => b.getMiniBoletin(anio, link.cursoId, link.asignaturaId))
      .then((m) => alive && setState({ loading: false, flags: flagsMini(m), error: false }))
      .catch(() => alive && setState({ loading: false, flags: OCULTO, error: true }))
    return () => { alive = false }
  }, [link.id, anio])
  const marcar = (key) => { setCambios({ ...(cambios ?? state.flags), [key]: !(cambios ?? state.flags)[key] }); setOk(false) }
  const guardar = async () => {
    setBusy(true); setOk(false)
    try { const b = await backend()
      await b.setMiniBoletin(anio, link.cursoId, link.asignaturaId, cambios)
      if (cambios.valoracion) {
        const alumnos = alumnosDeMateria((await b.getPlantel(anio, link.cursoId))?.alumnos || [], link.asignaturaId)
        await b.copiarPreliminares(terms.flatMap((p) => alumnos.map((a) => noteDocId(p, link.cursoId, link.asignaturaId, a.uid))))
      }
       setState({ loading: false, flags: cambios, error: false }); setCambios(null); setOk(true) } catch { setState((s) => ({ ...s, error: true })) }
    setBusy(false)
  }
  if (state.loading) return null
  const elegido = cambios ?? state.flags
  const pendiente = Object.keys(OCULTO).some((k) => elegido[k] !== state.flags[k])
  const check = (key, text) => (
    <li><label className="hab-row">
      <span className="hab-name">{text}</span>
      <input type="checkbox" role="switch" className="hab-switch" checked={elegido[key]} disabled={busy} onChange={() => marcar(key)} />
    </label></li>
  )
  const partes = [state.flags.valoracion && 'valoración', state.flags.final && 'nota final', state.flags.parciales && 'parciales', state.flags.asistencia && 'asistencia'].filter(Boolean).join(' + ')
  const resumenMini = partes ? partes[0].toUpperCase() + partes.slice(1) : 'Oculto'
  return (
    <details className="card att-more">
      <summary>
        <span>Qué ven los alumnos y sus familias{' '}
          <span className={`status-chip${partes ? ' ok' : ''}`}>{resumenMini}</span>
        </span>
      </summary>
      <div>
        <ul className="hab-list">
          {check('valoracion', 'Mostrar la valoración preliminar')}
          {check('final', 'Mostrar la nota final')}
          {check('parciales', 'Mostrar las notas parciales')}
          {check('asistencia', 'Mostrar la asistencia de mi materia')}
        </ul>
        <p className="qpts">No reemplaza al boletín oficial. Cada interruptor funciona por separado.</p>
        {state.error && <Notice tone="error">No se pudo guardar o leer. Revisá la conexión y las reglas publicadas.</Notice>}
        {ok && <Notice tone="success">Cambios guardados.</Notice>}
        <div className="hab-actions">
          {pendiente && <><span className="status-chip warn">Sin guardar</span><button type="button" className="btn ghost" disabled={busy} onClick={() => setCambios(null)}>Descartar</button></>}
          <button type="button" className={`btn${busy ? ' loading' : ''}`} disabled={!pendiente || busy} onClick={guardar}>Guardar cambios</button>
        </div>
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
  const label = (l) => `${nombreCurso(courses.data, l.cursoId)} · ${subjects.data.find((s) => s.id === l.asignaturaId)?.nombre || l.asignaturaId}`
  return (
    <>
      <header className="hero"><h1>Mis materias</h1></header>
      <BarraSesion email={user.email} rol="Docente" />
      <div className={tab === 'notas' || tab === 'intensificacion' ? 'wide-panel' : 'narrow'}>
        <label className="field"><span>Ciclo lectivo</span><input type="text" inputMode="numeric" maxLength={4} value={anio} onChange={(e) => setAnio(e.target.value)} /></label>
        {!/^20\d{2}$/.test(anio) ? <Notice tone="error">Escribí un año de cuatro cifras.</Notice>
          : !link ? <Notice tone="info">No tenés materias asignadas en {anio}. La escuela te las asigna.</Notice> : (
            <>
              <PedidosDocente key={`p-${anio}`} links={links} periods={periods.data} anio={anio} label={label} />
              <SolicitudesDocente key={`s-${anio}`} links={links} periods={periods.data} anio={anio} label={label} />
              {planillas.data && <AvisosPlanillasDocente links={links} anio={anio} lista={planillas.data.filter((p) => p.anio === anio)} courses={courses.data} subjects={subjects.data} onVista={planillas.reload} />}
              <label className="field"><span>Curso y materia</span>
                <select value={link.id} onChange={(e) => setLid(e.target.value)}>{links.map((l) => <option key={l.id} value={l.id}>{label(l)}</option>)}</select>
              </label>
              <Mini key={`m-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} />
              <div className="tabs" role="group" aria-label="Qué cargar">
                {[['notas', 'Cuatrimestres'], ['intensificacion', 'Final del año'], ['planilla', 'Planilla'], ['faltas', 'Faltas']].map(([id, text]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{text}</button>)}
              </div>
              {tab === 'planilla' ? <PlanillaDocente key={`pl-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} courses={courses.data} subjects={subjects.data} /> : tab === 'intensificacion' ? <Intensificacion key={`i-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} /> : tab === 'notas' ? <Notas key={`n-${link.id}-${anio}`} link={link} anio={anio} periods={periods.data} curso={courses.data.find((c) => c.id === link.cursoId)} /> : <Faltas key={`f-${link.id}-${anio}`} link={link} anio={anio} />}
            </>
          )}
      </div>
    </>
  )
}
