// Estructura: cursos (preceptor, Educación Física, borrado) y materias.
import { useEffect, useState } from 'react'
import Notice from '../../shared/Notice'
import Dialog from '../../shared/Dialog'
import { backend } from '../store'
import { NIVELES, TURNOS, GRUPOS, courseId, courseLabel, subjectId, checkCourse, checkSubject, cicloLabel, cursosDelPreceptor } from '../estructuraLogic'
import { DIAS, cleanDiasEF } from '../faltasLogic'
import { registrar } from '../historial'
import { BLOQUEAN, CASCADA, deletePhrase, phraseMatches, deletePlan, deleteBatches } from '../borrarCursoLogic'
import { FAIL } from './comun.js'

// Preceptor a cargo del curso y días de Educación Física: de ahí salen las faltas del boletín.
function CourseConfig({ course, courses = [], preceptors, reload }) {
  const [uid, setUid] = useState(course.preceptorUid || '')
  const [dias, setDias] = useState(cleanDiasEF(course.diasEF))
  const [note, setNote] = useState(null)
  const hermanos = cursosDelPreceptor(course, courses)
  const turnoLabel = course.turno === 'tarde' ? 'tarde' : 'mañana'
  const toggleDay = (d) => setDias((list) => cleanDiasEF(list.includes(d) ? list.filter((x) => x !== d) : [...list, d]))
  const save = async () => {
    try {
      const b = await backend()
      await b.setCursoConfig(course.id, { preceptorUid: uid, diasEF: dias })
      // El mismo preceptor para todo el ciclo y turno (cada curso conserva sus propios días de Educación Física).
      for (const c of hermanos.filter((x) => x.id !== course.id && (x.preceptorUid || '') !== uid)) await b.setCursoConfig(c.id, { preceptorUid: uid, diasEF: cleanDiasEF(c.diasEF) })
      const prec = uid ? (preceptors.find((p) => p.uid === uid)?.name || 'preceptor sin nombre') : 'sin preceptor'
      const ef = dias.length ? DIAS.filter(([d]) => dias.includes(d)).map(([, l]) => l).join(', ') : 'sin Educación Física'
      registrar('curso.config', courseLabel(course), `Preceptor: ${prec}. Educación Física: ${ef}.`)
      setNote({ tone: 'success', text: uid && hermanos.length > 1 ? `Guardado. El preceptor quedó a cargo de los ${hermanos.length} cursos de ${cicloLabel(course.anio)} del turno ${turnoLabel}.` : 'Guardado.' })
      reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  return (
    <div className="fields course-config">
      <label className="field"><span>Preceptor a cargo de {cicloLabel(course.anio)}, turno {turnoLabel}</span>
        <select value={uid} onChange={(e) => setUid(e.target.value)}>
          <option value="">Sin preceptor</option>
          {preceptors.map((p) => <option key={p.uid} value={p.uid}>{p.email ? `${p.name} · ${p.email}` : p.name}</option>)}
        </select>
      </label>
      {hermanos.length > 1 && <p className="qpts">Es el mismo preceptor para los {hermanos.length} cursos de {cicloLabel(course.anio)} del turno {turnoLabel}: al guardar se cambia en todos.</p>}
      <fieldset className="att-row">
        <legend>Días con Educación Física (contra turno)</legend>
        <div className="check-grid">
          {DIAS.map(([d, label]) => <label key={d} className="check"><input type="checkbox" checked={dias.includes(d)} onChange={() => toggleDay(d)} /> {label}</label>)}
        </div>
      </fieldset>
      <button type="button" className="btn small" onClick={save}>Guardar</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </div>
  )
}
// Borrado definitivo (solo el administrador, con el curso de baja y sin registros escolares). Primero revisa qué tiene
// el curso; si algo lo bloquea lo avisa y no abre la ventana. Al confirmar vuelve a revisar, por si cambió algo.
function DeleteCourse({ course, onDone, onCancel }) {
  const [state, setState] = useState({ loading: true, plan: null, busy: false, error: '' })
  const review = async () => deletePlan(course, await (await backend()).revisarBorradoCurso(course.id, { BLOQUEAN, CASCADA }))
  useEffect(() => {
    let alive = true
    review().then((plan) => {
      if (!alive) return
      if (!plan.canDelete) onDone({ tone: 'error', text: `No se puede borrar ${courseLabel(course)}: ${plan.blockers.join(', ')}. Queda dado de baja, así no se pierde nada.` })
      else setState({ loading: false, plan, busy: false, error: '' })
    }).catch(() => alive && onDone({ tone: 'error', text: 'No se pudo revisar el curso. Revisá la conexión y volvé a intentar.' }))
    return () => { alive = false }
  }, [course.id])
  const confirm = async () => {
    setState((st) => ({ ...st, busy: true, error: '' }))
    try {
      const b = await backend()
      const revision = await b.revisarBorradoCurso(course.id, { BLOQUEAN, CASCADA })
      const plan = deletePlan(course, revision)
      if (!plan.canDelete) return onDone({ tone: 'error', text: `No se borró ${courseLabel(course)}: ${plan.blockers.join(', ')}.` })
      await b.borrarCursoDefinitivo(deleteBatches(course.id, revision))
      registrar('curso.borrado', courseLabel(course), plan.items.length ? `Con ${plan.items.join(', ')}.` : '')
      onDone({ tone: 'success', text: `${courseLabel(course)} se borró definitivamente.` }, true)
    } catch {
      setState((st) => ({ ...st, busy: false, error: 'No se pudo borrar. Revisá la conexión y que las reglas estén publicadas (npm run deploy). Si se borró una parte, volvé a intentar: sigue desde donde quedó.' }))
    }
  }
  if (state.loading) return <p className="qpts" role="status">Revisando qué tiene {courseLabel(course)}…</p>
  const { plan } = state
  return (
    <Dialog title={`Borrar ${courseLabel(course)}`} confirmLabel={state.busy ? 'Borrando…' : 'Borrar definitivamente'} onConfirm={confirm} onCancel={state.busy ? () => {} : onCancel}
      phrase={deletePhrase(course)} matches={(t) => phraseMatches(t, course)} disabled={state.busy} danger>
      <p>Se borra de la base de datos y <strong>no se puede deshacer</strong>.</p>
      {plan.items.length > 0 ? <><p>Se borran también:</p><ul>{plan.items.map((t) => <li key={t}>{t}</li>)}</ul></> : <p>No tiene materias, alumnos ni códigos asignados.</p>}
      {plan.kept > 0 && <p>{plan.kept === 1 ? 'Queda 1 código QR ya usado' : `Quedan ${plan.kept} códigos QR ya usados`} como registro (ya no sirve para entrar).</p>}
      {state.error && <Notice tone="error">{state.error}</Notice>}
    </Dialog>
  )
}
export function Courses({ courses, preceptors, reload, admin }) {
  const [open, setOpen] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [delNote, setDelNote] = useState(null)
  const [f, setF] = useState({ nivel: 'secundaria', anio: '1', seccion: 'A', turno: 'manana', nombre: '', grupo: '' })
  const [note, setNote] = useState(null)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const add = async () => {
    const problem = checkCourse(f, courses)
    if (problem) return setNote({ tone: 'error', text: problem })
    const anio = Number(f.anio)
    try {
      await (await backend()).saveCurso(courseId({ ...f, anio }), { ...f, anio, seccion: f.seccion.trim(), nombre: f.nombre.trim() })
      registrar('curso.creado', courseLabel({ ...f, anio, seccion: f.seccion.trim(), nombre: f.nombre.trim() }))
      setNote({ tone: 'success', text: 'Curso creado.' })
      reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  const toggle = async (c) => {
    try {
      await (await backend()).setCursoActivo(c.id, c.activo === false)
      registrar(c.activo === false ? 'curso.alta' : 'curso.baja', courseLabel(c))
      reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  const sorted = [...courses].sort((a, b) => a.nivel.localeCompare(b.nivel) || a.anio - b.anio || a.seccion.localeCompare(b.seccion) || a.turno.localeCompare(b.turno))
  return (
    <>
      <details className="card att-more" open={sorted.length === 0}>
        <summary><strong>+ Nuevo curso</strong></summary>
        <div className="fields">
          <label className="field"><span>Nivel</span>
            <select value={f.nivel} onChange={set('nivel')}>{NIVELES.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}</select>
          </label>
          <label className="field"><span>Año o grado (1 a 6)</span><input type="number" min="1" max="6" value={f.anio} onChange={set('anio')} /></label>
          <label className="field"><span>Sección</span><input type="text" maxLength={6} value={f.seccion} onChange={set('seccion')} autoComplete="off" /></label>
          <label className="field"><span>Turno</span>
            <select value={f.turno} onChange={set('turno')}>{TURNOS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
          </label>
          <label className="field"><span>Nombre (opcional)</span><input type="text" maxLength={80} value={f.nombre} onChange={set('nombre')} autoComplete="off" /></label>
          <label className="field"><span>Curso de la intensificación que le corresponde (opcional)</span>
            <select value={f.grupo} onChange={set('grupo')}><option value="">Ninguno</option>{GRUPOS.map((g) => <option key={g} value={g}>{g}</option>)}</select>
          </label>
          <div><button type="button" className="btn small" onClick={add}>Crear curso</button></div>
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
        </div>
      </details>
      <h2 className="h3">Cursos</h2>
      {delNote && <Notice tone={delNote.tone}>{delNote.text}</Notice>}
      {sorted.length === 0 ? <p className="qpts">Todavía no hay cursos.</p> : (
        <ul className="slist">
          {sorted.map((c) => (
            <li key={c.id} className={open === c.id ? 'wrap' : undefined}>
              <span>{courseLabel(c)}{c.grupo ? <><br /><span className="qpts">Intensificación {c.grupo}</span></> : null}
                <br /><button type="button" className="link" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>{open === c.id ? 'Cerrar' : `Preceptor y Educación Física${c.preceptorUid ? ' ✓' : ''}`}</button></span>
              <span className="qpts end">{c.activo === false ? 'De baja' : 'Activo'}<br /><button type="button" className="link" onClick={() => toggle(c)}>{c.activo === false ? 'Dar de alta' : 'Dar de baja'}</button>
                {admin && c.activo === false && <><br /><button type="button" className="link danger" onClick={() => { setDelNote(null); setDeleting(c) }}>Borrar definitivamente</button></>}</span>
              {open === c.id && <CourseConfig key={c.id} course={c} courses={courses} preceptors={preceptors} reload={reload} />}
            </li>
          ))}
        </ul>
      )}
      {deleting && <DeleteCourse key={deleting.id} course={deleting} onCancel={() => setDeleting(null)}
        onDone={(n, removed) => { setDeleting(null); setDelNote(n); if (removed) { setOpen(null); reload() } }} />}
      <p className="qpts">Un curso se da de baja para no perder las notas ni la asistencia.{admin ? ' Uno de baja y sin notas, faltas ni boletín (por ejemplo, uno de prueba) se puede borrar definitivamente.' : ''}</p>
    </>
  )
}
export function Subjects({ subjects, reload }) {
  const [nombre, setNombre] = useState('')
  const [nivel, setNivel] = useState('secundaria')
  const [note, setNote] = useState(null)
  const add = async () => {
    const problem = checkSubject(nombre, nivel, subjects)
    if (problem) return setNote({ tone: 'error', text: problem })
    try {
      await (await backend()).saveAsignatura(subjectId(nombre, nivel), { nombre: nombre.trim(), nivel })
      registrar('materia.creada', `${nombre.trim()} (${NIVELES.find((n) => n.id === nivel)?.label})`)
      setNote({ tone: 'success', text: 'Materia creada.' })
      setNombre('')
      reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  const toggle = async (s) => {
    try {
      await (await backend()).setAsignaturaActiva(s.id, s.activo === false)
      registrar(s.activo === false ? 'materia.alta' : 'materia.baja', `${s.nombre} (${NIVELES.find((n) => n.id === s.nivel)?.label})`)
      reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  const sorted = [...subjects].sort((a, b) => a.nivel.localeCompare(b.nivel) || a.nombre.localeCompare(b.nombre, 'es'))
  return (
    <>
      <details className="card att-more" open={sorted.length === 0}>
        <summary><strong>+ Nueva materia</strong></summary>
        <div className="fields">
          <label className="field"><span>Nombre</span><input type="text" maxLength={80} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="off" /></label>
          <label className="field"><span>Nivel</span>
            <select value={nivel} onChange={(e) => setNivel(e.target.value)}>{NIVELES.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}</select>
          </label>
          <div><button type="button" className="btn small" onClick={add}>Crear materia</button></div>
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
        </div>
      </details>
      <h2 className="h3">Materias</h2>
      {sorted.length === 0 ? <p className="qpts">Todavía no hay materias.</p> : (
        <ul className="slist">
          {sorted.map((s) => (
            <li key={s.id}>
              <span>{s.nombre}<br /><span className="qpts">{NIVELES.find((n) => n.id === s.nivel)?.label}</span></span>
              <span className="qpts">{s.activo === false ? 'De baja' : 'Activa'}<br /><button type="button" className="link" onClick={() => toggle(s)}>{s.activo === false ? 'Dar de alta' : 'Dar de baja'}</button></span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
