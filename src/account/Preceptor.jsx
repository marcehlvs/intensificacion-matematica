// Pantalla del preceptor: asistencia del boletín de los cursos a su cargo, con la regla de Educación Física
// (src/account/faltasLogic.js). Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { textoIntensificacion } from './docenteLogic'
import { PedidoCarga } from './Pedidos'
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount, anioActivo } from './store'
import { useLoad, Status } from './common'
import { courseLabel, alumnosRegulares, alumnosDeMateria, esRecursanteEnPlantel } from './estructuraLogic'
import { ESTADOS, ESTADOS_EF, DIAS, tieneEF, faltasDelDia, fraccion, checkFalta, esDiaHabil, ultimoDiaHabil, resumenEstados } from './faltasLogic'
import { FilaAsistencia, AvisoDia, BarraGuardar } from './FilaAsistencia'
import { cuatrimestres, noteDocId } from './docenteLogic'
import BoletinCurso from './BoletinCurso'
import BarraSesion from './BarraSesion'
import Indicadores from '../shared/Indicadores'
import { indicadoresAsistencia } from './indicadoresLogic'
import { PlanillasPreceptor } from './Planillas'
import { aprobarPendientes } from './planillaLogic'
import { estadoNota, estadoLabel, chipTone, aprobable, checkAviso, MAX_AVISO, revisadoPorLabel, recursadasParaAprobar } from './aprobacionNotas'


function Day({ course }) {
  const [fecha, setFecha] = useState(() => ultimoDiaHabil())
  const [plantel, setPlantel] = useState(undefined) // undefined = cargando, null = sin armar
  const [rows, setRows] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const anio = fecha.slice(0, 4)
  const ef = tieneEF(fecha, course.diasEF || [])
  const validDate = /^20\d{2}-\d{2}-\d{2}$/.test(fecha) && esDiaHabil(fecha)

  useEffect(() => {
    let alive = true
    setPlantel(undefined); setNote(null)
    if (!validDate) return undefined
    ;(async () => {
      try {
        const b = await backend()
        const p = await b.getPlantel(anio, course.id)
        const regulares = alumnosRegulares(p?.alumnos || [])
        const saved = regulares.length ? await b.getFaltasDelDia(course.id, fecha, regulares.map((a) => a.uid)) : []
        if (!alive) return
        const byUid = Object.fromEntries(saved.map((r) => [r.uid, r]))
        // Todos arrancan presentes: se cambia solo a quien falta. Los recursantes toman asistencia general en su curso principal.
        setRows(Object.fromEntries(regulares.map((a) => [a.uid, byUid[a.uid]
          ? { clase: byUid[a.uid].clase, ef: byUid[a.uid].ef, reason: byUid[a.uid].reason || '' }
          : { clase: 'P', ef: ef ? 'P' : null, reason: '' }])))
        setPlantel(p ? { ...p, alumnos: regulares } : p)
      } catch { if (alive) { setPlantel(null); setNote({ tone: 'error', text: 'No se pudo leer. Revisá la conexión y las reglas publicadas.' }) } }
    })()
    return () => { alive = false }
  }, [course.id, fecha]) // eslint-disable-line react-hooks/exhaustive-deps

  const change = (uid, patch) => { setNote(null); setRows((r) => ({ ...r, [uid]: { ...r[uid], ...patch } })) }
  const record = (uid) => ({ fecha, uid, clase: rows[uid].clase, ef: ef ? rows[uid].ef : null, reason: rows[uid].reason.trim() })
  const save = async () => {
    const list = plantel.alumnos
    for (const a of list) { const problem = checkFalta(record(a.uid)); if (problem) return setNote({ tone: 'error', text: `${a.nombre}: ${problem}` }) }
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      await Promise.all(list.map((a) => b.saveFaltaDia(course.id, record(a.uid))))
      setNote({ tone: 'success', text: 'Asistencia guardada.' })
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }

  const todosPresentes = () => { setNote(null); return setRows((r) => Object.fromEntries(Object.keys(r).map((uid) => [uid, { clase: 'P', ef: ef ? 'P' : null, reason: '' }]))) }
  const lista = plantel?.alumnos?.filter((a) => rows[a.uid]) || []

  return (
    <>
      <div className="card fields">
        <label className="field"><span>Día</span><input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        {!validDate ? <Notice tone="warn">Elegí un día de lunes a viernes.</Notice> : <AvisoDia fecha={fecha} />}
        {validDate && <p className="qpts">{ef ? 'Día con Educación Física: la falta se reparte mitad clase y mitad Educación Física (tarde en EF no suma).' : 'Día sin Educación Física: ausente vale 1 falta y tarde ¼.'} Todos arrancan presentes: tocá solo a quien falta.</p>}
        {lista.length > 0 && <div><button type="button" className="btn small ghost" onClick={todosPresentes}>Todos presentes</button></div>}
      </div>
      {validDate && plantel === undefined && <Skeleton rows={4} />}
      {validDate && plantel === null && !note && <Notice tone="info">Todavía no hay listado de alumnos para este curso y año. Lo arma el docente en Panel docente → Ajustes → Estructura.</Notice>}
      {validDate && plantel === null && note && <Notice tone={note.tone}>{note.text}</Notice>}
      {validDate && plantel?.alumnos?.length === 0 && <Notice tone="info">El listado está vacío: no hay alumnos inscriptos.</Notice>}
      {validDate && lista.length > 0 && (
        <>
          <Indicadores titulo="Resumen de la asistencia del día" items={indicadoresAsistencia(lista.map((a) => rows[a.uid].clase))} />
          <ul className="card att-compact" aria-label="Asistencia del día">
            {lista.map((a) => {
              const r = rows[a.uid]
              const n = faltasDelDia(record(a.uid), course.diasEF || [])
              const grupos = [{ id: 'clase', rotulo: 'Clase', opciones: ESTADOS, value: r.clase, onChange: (v) => change(a.uid, { clase: v }) }]
              if (ef) grupos.push({ id: 'ef', rotulo: 'EF', opciones: ESTADOS_EF, value: r.ef || 'P', onChange: (v) => change(a.uid, { ef: v }) })
              const pideMotivo = r.clase === 'J' || (ef && r.ef === 'J')
              return <FilaAsistencia key={a.uid} nombre={a.nombre} falta={n > 0 ? fraccion(n) : null} grupos={grupos} motivo={pideMotivo ? { value: r.reason, onChange: (v) => change(a.uid, { reason: v }) } : null} />
            })}
          </ul>
          <BarraGuardar resumen={resumenEstados(lista.map((a) => rows[a.uid].clase))} note={note} busy={busy} onSave={save} />
        </>
      )}
    </>
  )
}

function FilaNotaAprobar({ docId, titulo, esRecursante, periodo, f, userUid, busy, open, setOpen, avisos, setAvisos, setNote, run }) {
  const e = estadoNota(f)
  const tone = chipTone(e)
  const quien = revisadoPorLabel(f, userUid)
  return (
    <li className={`grade-row${e === 'revisar' ? ' is-review' : e === 'aprobada' ? ' is-ok' : ''}`}>
      <div className="grade-head">
        <span className="grade-title">
          <span>{titulo}</span>
          {esRecursante && <span className="status-chip tag">Recursante</span>}
          <span className={`status-chip${tone ? ` ${tone}` : ''}`}>{estadoLabel(e)}</span>
        </span>
        {aprobable(f) && (
          <span className="grade-actions">
            <button type="button" className="btn small" disabled={busy || e === 'aprobada'} onClick={() => run((b) => b.aprobarNota(docId), 'Aprobada.')}>Aprobar</button>
            <button type="button" className="link" onClick={() => setOpen(open === docId ? null : docId)}>{open === docId ? 'Cancelar' : 'Pedir revisión'}</button>
          </span>
        )}
      </div>
      <p className="grade-meta">
        {periodo.tipo === 'anual'
          ? <>Nota final: <strong>{f?.nota ?? '—'}</strong> · Diciembre: <strong>{textoIntensificacion(f, 'dic') || '—'}</strong> · Febrero: <strong>{textoIntensificacion(f, 'feb') || '—'}</strong></>
          : <>Nota final: <strong>{f?.nota ?? '—'}</strong> · Valoración: <strong>{f?.valoracion || '—'}</strong></>}
        {quien ? ` · ${quien}` : ''}
      </p>
      {e === 'revisar' && f?.aviso && <p className="grade-meta">Aviso al docente: {f.aviso}</p>}
      {open === docId && (
        <div className="fields">
          <label className="field"><span>¿Qué tiene que revisar el docente?</span>
            <input type="text" maxLength={MAX_AVISO} value={avisos[docId] || ''} onChange={(ev) => setAvisos({ ...avisos, [docId]: ev.target.value })} />
          </label>
          <div><button type="button" className="btn small" disabled={busy} onClick={() => { const p = checkAviso(avisos[docId]); if (p) return setNote({ tone: 'error', text: p }); setOpen(null); run((b) => b.pedirRevision(docId, avisos[docId].trim()), 'Aviso enviado al docente.') }}>Enviar aviso</button></div>
        </div>
      )}
    </li>
  )
}

// Notas finales de una materia y cuatrimestre: el preceptor las aprueba para el boletín o le pide al docente que las revise.
// Nunca las cambia. Si en el curso hay alumnos que recursan materias en un curso inferior, también las ve y aprueba acá.
function Aprobar({ course, userUid }) {
  const periods = useLoad('listPeriodos')
  const [anio, setAnio] = useState(anioActivo())
  const [pid, setPid] = useState('')
  const [mid, setMid] = useState('')
  const [state, setState] = useState({ plantel: undefined, finals: {}, error: false })
  const [avisos, setAvisos] = useState({})
  const [open, setOpen] = useState(null)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const terms = periods.data ? cuatrimestres(periods.data, anio) : []
  const anual = periods.data?.find((p) => p.anio === anio && p.tipo === 'anual' && p.activo !== false)
  const opciones = anual ? [...terms, { ...anual, nombre: 'Nota final e intensificación' }] : terms
  const periodo = opciones.find((p) => p.id === pid) || terms[0]
  const materias = state.plantel?.materias || []
  const materia = materias.find((m) => m.id === mid) || materias[0]
  const alumnos = state.plantel?.alumnos || []
  const alumnosMateria = materia ? alumnosDeMateria(alumnos, materia.id) : []
  const recursadas = recursadasParaAprobar(alumnos)
  useEffect(() => {
    let alive = true
    setState({ plantel: undefined, finals: {}, error: false })
    if (!/^20\d{2}$/.test(anio)) return undefined
    backend().then((b) => b.getPlantel(anio, course.id)).then((plantel) => alive && setState((s) => ({ ...s, plantel }))).catch(() => alive && setState({ plantel: null, finals: {}, error: true }))
    return () => { alive = false }
  }, [course.id, anio])
  useEffect(() => {
    if (!periodo || (!materia && !recursadas.length) || !alumnos.length) return undefined
    const regIds = materia ? alumnosMateria.map((a) => noteDocId(periodo, course.id, materia.id, a.uid)) : []
    const recIds = recursadas.map((r) => noteDocId(periodo, r.cursoId, r.asignaturaId, r.uid))
    const allIds = [...new Set([...regIds, ...recIds])]
    if (!allIds.length) return undefined
    let alive = true
    backend().then((b) => b.getNotasFinales(allIds))
      .then((finals) => alive && setState((s) => ({ ...s, finals, error: false }))).catch(() => alive && setState((s) => ({ ...s, error: true })))
    return () => { alive = false }
  }, [course.id, periodo?.id, materia?.id, state.plantel, version]) // eslint-disable-line react-hooks/exhaustive-deps
  if (periods.error || state.error) return <Notice tone="error">No se pudo leer. Revisá la conexión y las reglas publicadas.</Notice>
  if (!periods.data || state.plantel === undefined) return <Skeleton rows={4} />
  const idOf = (a) => noteDocId(periodo, course.id, materia.id, a.uid)
  const recIdOf = (r) => noteDocId(periodo, r.cursoId, r.asignaturaId, r.uid)
  const run = async (fn, ok) => {
    setBusy(true); setNote(null)
    try { await fn(await backend()); setNote({ tone: 'success', text: ok }); setVersion((v) => v + 1) } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }
  const pendientes = alumnosMateria.filter((a) => aprobable(state.finals[idOf(a)]) && estadoNota(state.finals[idOf(a)]) === 'cargada')
  return (
    <>
      <label className="field"><span>Ciclo lectivo</span><input type="text" inputMode="numeric" maxLength={4} value={anio} onChange={(e) => setAnio(e.target.value)} /></label>
      {!terms.length ? <Notice tone="info">Todavía no están creados los cuatrimestres de {anio}. Los crea el docente principal.</Notice>
        : !materias.length ? <Notice tone="info">El curso todavía no tiene materias en el listado. Lo actualiza el docente principal en Estructura.</Notice> : (
          <>
            <label className="field"><span>Periodo</span><select value={periodo.id} onChange={(e) => setPid(e.target.value)}>{opciones.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
            <label className="field"><span>Materia</span><select value={materia.id} onChange={(e) => setMid(e.target.value)}>{materias.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></label>
            {alumnos.length > 0 && periodo.tipo === 'cuatrimestre' && <PedidoCarga course={course} periodo={periodo} materias={materias} alumnos={alumnos} />}
            <p className="qpts">Aprobá lo que cargó el docente para que entre al boletín. No podés cambiar una nota: si algo no está bien, pedile que lo revise.</p>
            <ul className="card grade-list" aria-label={`Notas de ${materia.nombre}`}>
              {alumnosMateria.map((a) => (
                <FilaNotaAprobar key={a.uid} docId={idOf(a)} titulo={a.nombre} esRecursante={esRecursanteEnPlantel(a)} periodo={periodo} f={state.finals[idOf(a)]}
                  userUid={userUid} busy={busy} open={open} setOpen={setOpen} avisos={avisos} setAvisos={setAvisos} setNote={setNote} run={run} />
              ))}
            </ul>
            {recursadas.length > 0 && (
              <>
                <h2 className="h3">Materias recursadas en cursos inferiores</h2>
                <p className="qpts">Tanto vos como el preceptor del curso inferior ven el mismo estado y pueden aprobarlas para el boletín único del alumno.</p>
                <ul className="card grade-list" aria-label="Materias recursadas">
                  {recursadas.map((r) => (
                    <FilaNotaAprobar key={recIdOf(r)} docId={recIdOf(r)} titulo={`${r.nombre} · ${r.asignatura} (${r.cursoNombre})`} esRecursante={false} periodo={periodo}
                      f={state.finals[recIdOf(r)]} userUid={userUid} busy={busy} open={open} setOpen={setOpen} avisos={avisos} setAvisos={setAvisos} setNote={setNote} run={run} />
                  ))}
                </ul>
              </>
            )}
            {pendientes.length > 1 && (
              <BarraGuardar resumen={`${pendientes.length} notas de ${materia.nombre} listas para aprobar`} note={note} busy={busy}
                onSave={() => run((b) => Promise.all(pendientes.map((a) => b.aprobarNota(idOf(a)))), 'Todas aprobadas.')}
                label={`Aprobar las ${pendientes.length} cargadas`} regionLabel="Aprobar notas cargadas" />
            )}
          </>
        )}
      {note && pendientes.length <= 1 && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

export default function Preceptor() {
  const { user, role } = useAccount()
  const { data, error, reload } = useLoad('listMisCursos', user?.uid)
  const planillas = useLoad('listPlanillasPreceptor', user?.uid)
  const [cid, setCid] = useState('')
  const [tab, setTab] = useState('asistencia')
  if (role !== 'preceptor') return <Notice tone="info">Esta pantalla es para preceptores habilitados por la escuela.</Notice>
  if (!data) return <Status error={error} reload={reload} />
  const courses = data.filter((c) => c.activo !== false).sort((a, b) => a.anio - b.anio || a.seccion.localeCompare(b.seccion))
  const course = courses.find((c) => c.id === cid) || courses[0]
  const porAprobar = planillas.data ? aprobarPendientes(planillas.data).length : 0
  return (
    <>
      <header className="hero"><h1>Preceptor</h1></header>
      <BarraSesion email={user.email} rol="Preceptor" />
      <div className="narrow">
        {courses.length === 0 ? <Notice tone="info">Todavía no tenés cursos a cargo. La escuela te los asigna.</Notice> : (
          <>
            <label className="field"><span>Curso</span>
              <select value={course.id} onChange={(e) => setCid(e.target.value)}>{courses.map((c) => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}</select>
            </label>
            <div className="tabs" role="group" aria-label="Qué hacer">
              {[['asistencia', 'Asistencia'], ['notas', 'Aprobar notas'], ['planillas', `Planillas${porAprobar ? ` (${porAprobar})` : ''}`], ['boletin', 'Boletín']].map(([id, text]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{text}</button>)}
            </div>
            {tab === 'asistencia' ? (
              <>
                <p className="qpts">Asistencia del boletín. Las faltas de cada materia las carga cada docente y no van al boletín.</p>
                {(course.diasEF || []).length === 0 && <Notice tone="warn">Este curso todavía no tiene cargados los días de Educación Física: se cuenta como si no tuviera.</Notice>}
                <Day key={course.id} course={course} />
              </>
            ) : tab === 'planillas' ? <PlanillasPreceptor key={`pl-${course.id}-${planillas.data?.length ?? 0}`} course={course} /> : tab === 'boletin' ? <BoletinCurso key={course.id} course={course} /> : <Aprobar key={course.id} course={course} userUid={user?.uid} />}
          </>
        )}
      </div>
    </>
  )
}
