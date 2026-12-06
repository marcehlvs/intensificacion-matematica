// Pantalla del preceptor: asistencia del boletín de los cursos a su cargo, con la regla de Educación Física
// (src/account/faltasLogic.js). Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import { backend, useAccount } from './store'
import { useLoad, Status } from './common'
import { courseLabel } from './estructuraLogic'
import { ESTADOS, ESTADOS_EF, DIAS, tieneEF, faltasDelDia, fraccion, checkFalta, dayOfWeek } from './faltasLogic'

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

function Day({ course }) {
  const [fecha, setFecha] = useState(today)
  const [plantel, setPlantel] = useState(undefined) // undefined = cargando, null = sin armar
  const [rows, setRows] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const anio = fecha.slice(0, 4)
  const ef = tieneEF(fecha, course.diasEF || [])
  const validDate = /^20\d{2}-\d{2}-\d{2}$/.test(fecha) && dayOfWeek(fecha) !== 0

  useEffect(() => {
    let alive = true
    setPlantel(undefined); setNote(null)
    if (!validDate) return undefined
    ;(async () => {
      try {
        const b = await backend()
        const p = await b.getPlantel(anio, course.id)
        const saved = p?.alumnos?.length ? await b.getFaltasDelDia(course.id, fecha, p.alumnos.map((a) => a.uid)) : []
        if (!alive) return
        const byUid = Object.fromEntries(saved.map((r) => [r.uid, r]))
        // Todos arrancan presentes: se cambia solo a quien falta.
        setRows(Object.fromEntries((p?.alumnos || []).map((a) => [a.uid, byUid[a.uid]
          ? { clase: byUid[a.uid].clase, ef: byUid[a.uid].ef, reason: byUid[a.uid].reason || '' }
          : { clase: 'P', ef: ef ? 'P' : null, reason: '' }])))
        setPlantel(p)
      } catch { if (alive) { setPlantel(null); setNote({ tone: 'error', text: 'No se pudo leer. Revisá la conexión y las reglas publicadas.' }) } }
    })()
    return () => { alive = false }
  }, [course.id, fecha]) // eslint-disable-line react-hooks/exhaustive-deps

  const change = (uid, patch) => setRows((r) => ({ ...r, [uid]: { ...r[uid], ...patch } }))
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

  return (
    <>
      <label className="field"><span>Día</span><input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
      {!validDate ? <Notice tone="warn">Elegí un día de lunes a sábado.</Notice>
        : <p className="qpts">{ef ? 'Este día el curso tiene Educación Física: la falta se reparte mitad clase y mitad Educación Física.' : 'Este día el curso no tiene Educación Física: ausente vale 1 falta y tarde ¼.'}</p>}
      {validDate && plantel === undefined && <p role="status">Cargando…</p>}
      {validDate && plantel === null && !note && <Notice tone="info">Todavía no hay listado de alumnos para este curso y año. Lo arma el docente en Panel docente → Ajustes → Estructura.</Notice>}
      {validDate && plantel?.alumnos?.length === 0 && <Notice tone="info">El listado está vacío: no hay alumnos inscriptos.</Notice>}
      {validDate && plantel?.alumnos?.length > 0 && (
        <>
          {plantel.alumnos.map((a) => {
            const r = rows[a.uid]
            if (!r) return null
            return (
              <article key={a.uid} className="card">
                <h3 className="h3">{a.nombre} <span className="status-chip">{fraccion(faltasDelDia(record(a.uid), course.diasEF || []))}</span></h3>
                <div className="fields">
                  <label className="field"><span>Clase</span>
                    <select value={r.clase} onChange={(e) => change(a.uid, { clase: e.target.value })}>{ESTADOS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
                  </label>
                  {ef && (
                    <label className="field"><span>Educación Física</span>
                      <select value={r.ef || 'P'} onChange={(e) => change(a.uid, { ef: e.target.value })}>{ESTADOS_EF.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
                    </label>
                  )}
                  {(r.clase === 'J' || (ef && r.ef === 'J')) && (
                    <label className="field"><span>Motivo (obligatorio en justificado)</span>
                      <input type="text" maxLength={200} value={r.reason} onChange={(e) => change(a.uid, { reason: e.target.value })} />
                    </label>
                  )}
                </div>
              </article>
            )
          })}
          <button type="button" className="btn" disabled={busy} onClick={save}>Guardar asistencia</button>
        </>
      )}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

export default function Preceptor() {
  const { user, role } = useAccount()
  const { data, error, reload } = useLoad('listMisCursos', user?.uid)
  const [cid, setCid] = useState('')
  if (role !== 'preceptor') return <Notice tone="info">Esta pantalla es para preceptores habilitados por la escuela.</Notice>
  const logout = async () => (await backend()).logout()
  if (!data) return <Status error={error} reload={reload} />
  const courses = data.filter((c) => c.activo !== false).sort((a, b) => a.anio - b.anio || a.seccion.localeCompare(b.seccion))
  const course = courses.find((c) => c.id === cid) || courses[0]
  return (
    <>
      <header className="hero"><h1>Preceptor</h1><p className="sub">{user.email}</p></header>
      <div className="narrow">
        {courses.length === 0 ? <Notice tone="info">Todavía no tenés cursos a cargo. La escuela te los asigna.</Notice> : (
          <>
            <label className="field"><span>Curso</span>
              <select value={course.id} onChange={(e) => setCid(e.target.value)}>{courses.map((c) => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}</select>
            </label>
            <p className="qpts">Asistencia del boletín. Las faltas de cada materia las carga cada docente y no van al boletín.</p>
            {(course.diasEF || []).length === 0 && <Notice tone="warn">Este curso todavía no tiene cargados los días de Educación Física: se cuenta como si no tuviera.</Notice>}
            <Day key={course.id} course={course} />
          </>
        )}
        <button type="button" className="btn ghost" onClick={logout}>Cerrar sesión</button>
      </div>
    </>
  )
}
