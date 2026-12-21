// Solapa «Estructura» del panel docente (paso 2 de README.md): cursos, materias, docente de cada materia en cada
// curso e inscripciones. La usan el docente y el directivo (prop «directivo»). El directivo no lee los perfiles de los
// alumnos: trabaja con el directorio mínimo (nombre, curso y sección) que actualiza el docente. Convive con el curso
// y la sección del perfil del alumno (users.course/section): no reemplaza nada todavía.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useLoad, Status, groupName } from './common'
import { backend, anioActivo } from './store'
import { matchesSearch } from './logic'
import { directorioDiff, personName, personLabel,
  NIVELES, TURNOS, GRUPOS, courseId, courseLabel, subjectId, courseSubjectId, enrollmentId, checkCourse, checkSubject,
  availableSubjects, courseSubjects, enrolled, otherEnrollment, candidates, currentYear, plantelExtras, buildDirectorio,
  isPartial, checkSoloMaterias, cursosSuperiores, recursanteCandidates, dependentPartials, recursadasDeAlumno, materiasDelCurso, plantelCurso,
  alumnosSinCuenta, idSinCuenta, uniones, teacherCourseRows, teacherChanges, linksAfter, teacherSummary, cicloLabel, cursosDelPreceptor, preceptorOptions,
} from './estructuraLogic'
import { missingPeriods } from './docenteLogic'
import { planOps } from './planEstudios'
import { DIAS, cleanDiasEF } from './faltasLogic'
import { registrar } from './historial'
import { docenteInvite } from './familiasLogic'
import ImportarAsignaciones from './ImportarAsignaciones'
import { BLOQUEAN, CASCADA, deletePhrase, phraseMatches, deletePlan, deleteBatches } from './borrarCursoLogic'

const FAIL = 'No se pudo guardar. Revisá la conexión y que las reglas estén publicadas (npm run deploy).'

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

function Courses({ courses, preceptors, reload, admin }) {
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

function Subjects({ subjects, reload }) {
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

// Curso y sección que declaró la cuenta («1.º «A»»); vacío si el directorio no lo trae.
const where = (a) => (a.course && a.section ? groupName(a) : '')

function EnrollRecursante({ course, anio, courses, subjects, links, enrollments, accounts, onSaved }) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(null)
  const [elegidas, setElegidas] = useState([])
  const [note, setNote] = useState(null)
  const materias = materiasDelCurso(course.id, links, subjects)
  const { items, total } = recursanteCandidates({
    course, anio, courses, enrollments, accounts, text: query,
    match: (a, t, principalLabel) => matchesSearch({ name: a.name || '', email: `${a.email || ''} ${where(a)} ${principalLabel}` }, t),
  })
  const toggleMateria = (id) => setElegidas((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  const save = async () => {
    if (!picked) return
    const problem = checkSoloMaterias({ anio, curso: course, uid: picked.uid, principalId: picked.principalId, soloMaterias: elegidas, courses, links, enrollments })
    if (problem) return setNote({ tone: 'error', text: problem })
    try {
      const b = await backend()
      const id = enrollmentId(anio, course.id, picked.uid)
      const soloMaterias = [...new Set(elegidas)]
      const nueva = { id, anio: String(anio), cursoId: course.id, uid: picked.uid, soloMaterias, principalId: picked.principalId, activo: true }
      await b.saveInscripcion(id, nueva)
      const next = [...enrollments.filter((x) => x.id !== id), nueva]
      const ctx = { enrollments: next, accounts, courses, subjects, links }
      const pInf = plantelCurso(course.id, anio, ctx)
      const pPrin = plantelCurso(picked.principalId, anio, ctx)
      await b.savePlantel(anio, course.id, pInf.alumnos, pInf.extras)
      await b.savePlantel(anio, picked.principalId, pPrin.alumnos, pPrin.extras)
      setNote({ tone: 'success', text: `${picked.name || picked.uid} quedó inscripto/a como recursante en ${soloMaterias.length === 1 ? '1 materia' : `${soloMaterias.length} materias`}.` })
      setPicked(null); setElegidas([]); setQuery('')
      onSaved()
    } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  return (
    <details className="card">
      <summary><strong>Inscribir alumno recursante (materias sueltas a contraturno)</strong></summary>
      <div className="fields">
        <p className="qpts">Para alumnos inscriptos en un curso superior del mismo nivel en {anio} que recursan acá solo algunas materias. Su boletín único sale en el curso principal.</p>
        {!picked ? (
          <>
            <label className="field"><span>Buscar alumno de un curso superior (nombre, email o curso)</span>
              <input type="search" value={query} autoComplete="off" onChange={(e) => { setQuery(e.target.value); setNote(null) }} />
            </label>
            <p className="qpts" role="status">
              {!query.trim() ? 'Escribí para buscar entre alumnos ya inscriptos en un curso superior.'
                : total === 0 ? 'No hay alumnos de cursos superiores que coincidan (o ya están en este curso).'
                : total > items.length ? `Mostrando ${items.length} de ${total}. Escribí más para acotar.` : `${total} ${total === 1 ? 'coincidencia' : 'coincidencias'}.`}
            </p>
            {items.length > 0 && (
              <ul className="pick">
                {items.map((a) => (
                  <li key={a.uid}><button type="button" onClick={() => { setPicked(a); setElegidas([]); setNote(null) }}><strong>{a.name}</strong><br /><span className="qpts">Curso principal: {a.principalLabel}{a.email ? ` · ${a.email}` : ''}</span></button></li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <p><strong>{picked.name || picked.uid}</strong> · Curso principal: {picked.principalLabel}{' '}
              <button type="button" className="link" onClick={() => { setPicked(null); setElegidas([]) }}>Cambiar alumno</button></p>
            <fieldset className="att-row">
              <legend>Materias que recursa en {courseLabel(course)}</legend>
              <div className="check-grid">
                {materias.map((m) => (
                  <label key={m.id} className="check">
                    <input type="checkbox" checked={elegidas.includes(m.id)} onChange={() => toggleMateria(m.id)} /> {m.nombre}
                  </label>
                ))}
              </div>
            </fieldset>
            <div><button type="button" className="btn small" disabled={!elegidas.length} onClick={save}>Inscribir en materias elegidas</button></div>
          </>
        )}
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </div>
    </details>
  )
}

// Alta por nombre, para calificar a quienes no ingresan. Solo el docente administrador (lo exigen las reglas).
function SinCuenta({ course, anio, ctx, reload }) {
  const [text, setText] = useState('')
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const grupo = { course: String(course.anio), section: course.seccion }
  if (!['1', '2', '3', '5', '6'].includes(grupo.course) || !['A', 'B'].includes(grupo.section)) return null
  const save = async () => {
    const { nuevos, salteados } = alumnosSinCuenta(text, enrolled(course.id, anio, ctx.enrollments, ctx.accounts))
    if (!nuevos.length) return setNote({ tone: 'info', text: 'No hay alumnos nuevos para cargar.' })
    setBusy(true); setNote(null)
    const hechos = []
    const cuentas = []
    let fallo = false
    try {
      const b = await backend()
      try {
        for (const name of nuevos) {
          const uid = idSinCuenta()
          await b.crearAlumnoSinCuenta(uid, { name, ...grupo })
          const id = enrollmentId(anio, course.id, uid)
          const nueva = { id, anio: String(anio), cursoId: course.id, uid, activo: true }
          await b.saveInscripcion(id, nueva)
          hechos.push(nueva)
          cuentas.push({ uid, name, email: '', ...grupo })
        }
      } catch { fallo = true }
      // El listado del curso se guarda una vez, con los que llegaron a inscribirse.
      if (hechos.length) {
        const p = plantelCurso(course.id, anio, { ...ctx, enrollments: [...ctx.enrollments, ...hechos], accounts: [...ctx.accounts, ...cuentas] })
        await b.savePlantel(anio, course.id, p.alumnos, p.extras)
      }
    } catch { fallo = true }
    setBusy(false)
    if (fallo) setNote({ tone: 'error', text: `Se cargaron ${hechos.length} de ${nuevos.length}. ${FAIL}` })
    else {
      setText('')
      setNote({ tone: 'success', text: `Se cargaron ${hechos.length}.${salteados.length ? ` Ya estaban: ${salteados.join(', ')}.` : ''}` })
    }
    if (hechos.length) reload()
  }
  return (
    <details className="card">
      <summary><strong>Cargar alumnos sin cuenta</strong></summary>
      <div className="fields">
        <p className="qpts">Para calificar a quienes no ingresan a la app. Un «Apellido Nombre» por línea. No les generes además un código QR: quedarían dos veces.</p>
        <label className="field"><span>Alumnos de {courseLabel(course)}</span>
          <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div><button type="button" className="btn small" disabled={busy || !text.trim()} onClick={save}>Cargar al curso</button></div>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </div>
    </details>
  )
}

// Cartel de coincidencia: se une solo si el nombre es idéntico.
function Unir({ course, anio, ctx, reload }) {
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const { pares, sinCoincidencia, manuales } = uniones(ctx.accounts, { course: String(course.anio), section: course.seccion })
  const unir = async ({ manual, cuenta }) => {
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      await b.unirAlumno(manual.uid, cuenta.uid)
      const id = enrollmentId(anio, course.id, cuenta.uid)
      const enrollments = [...ctx.enrollments.filter((e) => e.uid !== manual.uid && e.id !== id), { id, anio: String(anio), cursoId: course.id, uid: cuenta.uid, activo: true }]
      const p = plantelCurso(course.id, anio, { ...ctx, enrollments, accounts: ctx.accounts.filter((a) => a.uid !== manual.uid) })
      await b.savePlantel(anio, course.id, p.alumnos, p.extras)
      await b.saveInscripcion(enrollmentId(anio, course.id, manual.uid), { anio: String(anio), cursoId: course.id, uid: manual.uid, activo: false })
      setNote({ tone: 'success', text: `${cuenta.name} quedó unido a su cuenta. Revisá que en la planilla no aparezca dos veces.` })
      reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
    setBusy(false)
  }
  return (
    <>
      {pares.map((par) => (
        <Notice key={par.manual.uid} tone="info">
          {par.cuenta.name} ya tiene cuenta. <button type="button" className="btn small" disabled={busy} onClick={() => unir(par)}>Unir</button>
        </Notice>
      ))}
      {sinCoincidencia.length > 0 && (
        <Notice tone="error">
          No coinciden con ningún nombre cargado: {sinCoincidencia.map((c) => c.name).join(', ')}. Sin cuenta: {manuales.map((m) => m.name).join(', ')}. Si es la misma persona, corregí el nombre para que sea idéntico.
        </Notice>
      )}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </>
  )
}

function Enroll({ course, anio, courses, subjects, links, enrollments, accounts, reload, admin }) {
  const [query, setQuery] = useState('')
  const [note, setNote] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const list = enrolled(course.id, anio, enrollments, accounts)
  const ctx = { enrollments, accounts, courses, subjects, links }
  const superiores = cursosSuperiores(course, courses)
  const materias = materiasDelCurso(course.id, links, subjects)
  const { items, total } = candidates(accounts, anio, enrollments, query, (a, t) => matchesSearch({ name: a.name || '', email: `${a.email || ''} ${where(a)}` }, t))
  const subjectName = (id) => subjects.find((s) => s.id === id)?.nombre || id
  const courseName = (id) => { const c = courses.find((x) => x.id === id); return c ? courseLabel(c) : id }
  const enroll = async (a) => {
    try {
      const b = await backend()
      const id = enrollmentId(anio, course.id, a.uid)
      const nueva = { id, anio: String(anio), cursoId: course.id, uid: a.uid, activo: true }
      await b.saveInscripcion(id, nueva)
      const p = plantelCurso(course.id, anio, { ...ctx, enrollments: [...enrollments.filter((x) => x.id !== id), nueva] })
      await b.savePlantel(anio, course.id, p.alumnos, p.extras)
      setNote({ tone: 'success', text: `${a.name || a.uid} quedó inscripto/a.` })
      setQuery('')
      reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  const remove = async (e) => {
    setConfirm(null)
    try {
      const b = await backend()
      const deps = isPartial(e) ? [] : dependentPartials(e.uid, anio, course.id, enrollments)
      for (const d of deps) await b.removeInscripcion(d.id)
      await b.removeInscripcion(e.id)
      const quitados = new Set([e.id, ...deps.map((d) => d.id)])
      const next = enrollments.filter((x) => !quitados.has(x.id))
      const afectados = [...new Set([course.id, ...(isPartial(e) ? [e.principalId] : deps.map((d) => d.cursoId))].filter(Boolean))]
      for (const cid of afectados) {
        const p = plantelCurso(cid, anio, { ...ctx, enrollments: next })
        await b.savePlantel(anio, cid, p.alumnos, p.extras)
      }
      reload()
    } catch { setNote({ tone: 'error', text: 'No se pudo quitar. Volvé a intentar.' }) }
  }
  return (
    <>
      <h2 className="h3">Alumnos de {courseLabel(course)} en {anio} ({list.length})</h2>
      <label className="field"><span>Inscribir un alumno (nombre, email o curso)</span>
        <input type="search" value={query} autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
      </label>
      <p className="qpts" role="status">
        {!query.trim() ? 'Se listan solo alumnos que todavía no tienen curso en ese año.'
          : total === 0 ? 'No hay alumnos sin inscribir que coincidan.'
          : total > items.length ? `Mostrando ${items.length} de ${total}. Escribí más para acotar.` : `${total} ${total === 1 ? 'coincidencia' : 'coincidencias'}.`}
      </p>
      {items.length > 0 && (
        <ul className="pick">
          {items.map((a) => (
            <li key={a.uid}><button type="button" onClick={() => enroll(a)}><strong>{a.name}</strong><br /><span className="qpts">{[a.email, where(a)].filter(Boolean).join(' · ')}</span></button></li>
          ))}
        </ul>
      )}
      {admin && <Unir key={`u-${course.id}-${anio}`} course={course} anio={anio} ctx={ctx} reload={reload} />}
      {admin && <SinCuenta key={`${course.id}-${anio}`} course={course} anio={anio} ctx={ctx} reload={reload} />}
      {superiores.length > 0 && materias.length > 0 && (
        <EnrollRecursante course={course} anio={anio} courses={courses} subjects={subjects} links={links} enrollments={enrollments} accounts={accounts} onSaved={reload} />
      )}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      <button type="button" className="link" onClick={async () => {
        try {
          const p = plantelCurso(course.id, anio, ctx)
          await (await backend()).savePlantel(anio, course.id, p.alumnos, p.extras)
          setNote({ tone: 'success', text: 'Listado del preceptor actualizado.' })
        } catch { setNote({ tone: 'error', text: FAIL }) }
      }}>Actualizar el listado que ve el preceptor</button>
      {list.length === 0 ? <p className="qpts">Todavía no hay alumnos inscriptos.</p> : (
        <ul className="slist">
          {list.map((e) => {
            const recAqui = isPartial(e)
            const recAbajo = recAqui ? [] : recursadasDeAlumno(e.uid, anio, course.id, enrollments, courses, subjects)
            return (
              <li key={e.id}>
                <span>
                  {e.name || 'Sin perfil de alumno'}{e.email ? ` · ${e.email}` : ''}
                  {recAqui && <><br /><span className="qpts">Recursa: {e.soloMaterias.map(subjectName).join(', ')} · Curso principal: {courseName(e.principalId)}</span></>}
                  {recAbajo.map((r) => <span key={r.cursoId}><br /><span className="qpts">Recursa en {r.cursoNombre}: {r.materias.map((m) => m.nombre).join(', ')}</span></span>)}
                  {otherEnrollment(e.uid, anio, course.id, enrollments) ? <><br /><span className="qpts">⚠ Figura también en otro curso este año.</span></> : null}
                </span>
                <button type="button" className="link" onClick={() => setConfirm(e)}>Quitar</button>
              </li>
            )
          })}
        </ul>
      )}
      {confirm && (() => {
        const deps = isPartial(confirm) ? [] : dependentPartials(confirm.uid, anio, course.id, enrollments)
        return (
          <Dialog title="¿Quitar la inscripción?" confirmLabel="Sí, quitar" onCancel={() => setConfirm(null)} onConfirm={() => remove(confirm)}>
            <p>{confirm.name || confirm.uid} deja de figurar en {courseLabel(course)} en {anio}. Sus notas y su asistencia no se borran.</p>
            {deps.length > 0 && <p>También se quitará su inscripción de materias sueltas en {deps.map((d) => courseName(d.cursoId)).join(', ')}.</p>}
          </Dialog>
        )
      })()}
    </>
  )
}

function PerCourse({ data, invites = [], reload }) {
  const { courses, subjects, links, enrollments, accounts, roles, periods } = data
  const active = courses.filter((c) => c.activo !== false).sort((a, b) => a.nivel.localeCompare(b.nivel) || a.anio - b.anio || a.seccion.localeCompare(b.seccion))
  const [cid, setCid] = useState('')
  const [anio, setAnio] = useState(anioActivo())
  const [pick, setPick] = useState('')
  const [note, setNote] = useState(null)
  const course = active.find((c) => c.id === cid)
  const nameOf = (uid) => personLabel(uid, accounts, invites)
  const teachers = roles.filter((r) => r.rol === 'docente' && r.activo !== false).map((r) => ({ uid: r.uid, name: nameOf(r.uid) }))
  const validYear = /^20[0-9]{2}$/.test(anio)
  const run = async (fn, ok) => {
    setNote(null)
    try { await fn(await backend()); if (ok) setNote({ tone: 'success', text: ok }); reload() } catch { setNote({ tone: 'error', text: FAIL }) }
  }
  return (
    <>
      <label className="field"><span>Curso</span>
        <select value={cid} onChange={(e) => { setCid(e.target.value); setNote(null) }}>
          <option value="">Elegí un curso</option>
          {active.map((c) => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}
        </select>
      </label>
      <label className="field"><span>Ciclo lectivo</span><input type="text" inputMode="numeric" maxLength={4} value={anio} onChange={(e) => setAnio(e.target.value)} /></label>
      {!validYear && <Notice tone="error">Escribí un año de cuatro cifras, por ejemplo {currentYear()}.</Notice>}
      {validYear && (() => {
        const falta = missingPeriods(anio, periods)
        return falta.length === 0
          ? <p className="qpts">Periodos de {anio}: Anual, 1.º y 2.º Cuatrimestre (listos para cargar notas).</p>
          : <div className="field"><p className="qpts">Faltan los periodos de {anio} ({falta.map((p) => p.nombre).join(', ')}): sin ellos los docentes no pueden cargar notas.</p>
            <button type="button" className="btn small" onClick={() => run((b) => b.savePeriodos(falta), 'Periodos creados.')}>Crear los periodos de {anio}</button></div>
      })()}
      {course && validYear && (
        <>
          <h2 className="h3">Materias y docentes de {courseLabel(course)}</h2>
          {(() => {
            const rows = courseSubjects(course, subjects, links, nameOf)
            const free = availableSubjects(course, subjects, links)
            return (
              <>
                {rows.length === 0 ? <p className="qpts">Este curso todavía no tiene materias.</p> : (
                  <ul className="slist">
                    {rows.map((r) => (
                      <li key={r.id}>
                        <span>{r.nombre}</span>
                        <span>
                          <select aria-label={`Docente de ${r.nombre}`} value={r.docenteUid || ''}
                            onChange={(e) => run(async (b) => {
                              const docenteUid = e.target.value || null
                              await b.saveCursoAsignatura(r.id, { cursoId: course.id, asignaturaId: r.asignaturaId, anio, docenteUid })
                              // el docente lee el plantel del curso: se actualiza la lista de docentes sin perder recursadas
                              const p = plantelCurso(course.id, anio, { enrollments, accounts, courses, subjects, links, change: { id: r.id, docenteUid } })
                              await b.savePlantel(anio, course.id, p.alumnos, p.extras)
                              registrar('materia.docente', `${r.nombre} · ${courseLabel(course)}`, docenteUid ? `Docente: ${teachers.find((t) => t.uid === docenteUid)?.name || 'sin nombre'}` : 'Sin docente')
                            }, 'Docente guardado.')}>
                            <option value="">Sin docente</option>
                            {r.docenteUid && !teachers.some((t) => t.uid === r.docenteUid) && <option value={r.docenteUid}>{r.docente}</option>}
                            {teachers.map((t) => <option key={t.uid} value={t.uid}>{t.name}</option>)}
                          </select>
                          <br /><button type="button" className="link" onClick={() => run(async (b) => { await b.removeCursoAsignatura(r.id); registrar('materia.quitada', `${r.nombre} · ${courseLabel(course)}`) }, 'Materia quitada del curso.')}>Quitar del curso</button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {teachers.length === 0 && <p className="qpts">Para elegir docentes, asignales primero el rol Docente en Ajustes → Roles.</p>}
                {free.length > 0 && (
                  <div className="field">
                    <label><span>Sumar una materia al curso</span>
                      <select value={pick} onChange={(e) => setPick(e.target.value)}>
                        <option value="">Elegí una materia</option>
                        {free.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
                      </select>
                    </label>
                    <button type="button" className="btn small" disabled={!pick}
                      onClick={() => run(async (b) => { await b.saveCursoAsignatura(courseSubjectId(course.id, pick), { cursoId: course.id, asignaturaId: pick, anio, docenteUid: null }); registrar('materia.sumada', `${free.find((x) => x.id === pick)?.nombre || pick} · ${courseLabel(course)}`); setPick('') }, 'Materia sumada.')}>
                      Sumar materia
                    </button>
                  </div>
                )}
                {free.length === 0 && subjects.filter((s) => s.nivel === course.nivel).length === 0 && <p className="qpts">No hay materias de este nivel: creálas en la solapa Materias.</p>}
              </>
            )
          })()}
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
          <Enroll course={course} anio={anio} courses={courses} subjects={subjects} links={links} enrollments={enrollments} accounts={accounts} reload={reload} admin={data.admin} />
        </>
      )}
    </>
  )
}

// Solapa «Profesores»: se elige el docente, después el curso y se tildan sus materias. Sirve para el administrador y el
// directivo (las reglas de «cursoAsignaturas» ya dejan escribir al personal). Las materias que dicta otro docente se
// cambian en «Por curso». Una materia que el curso todavía no tiene se suma al curso al guardar.
function Teachers({ data, invites, reload }) {
  const { courses, subjects, links, enrollments, accounts, roles } = data
  const anio = anioActivo()
  const active = courses.filter((c) => c.activo !== false).sort((a, b) => a.nivel.localeCompare(b.nivel) || a.anio - b.anio || a.seccion.localeCompare(b.seccion) || a.turno.localeCompare(b.turno))
  const nameOf = (uid) => personLabel(uid, accounts, invites)
  const teachers = roles.filter((r) => r.rol === 'docente' && r.activo !== false)
    .map((r) => ({ uid: r.uid, name: nameOf(r.uid) })).sort((a, b) => a.name.localeCompare(b.name, 'es'))
  const [uid, setUid] = useState('')
  const [cid, setCid] = useState('')
  const [checked, setChecked] = useState(null) // null = las que ya dicta
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const course = active.find((c) => c.id === cid)
  const rows = uid && course ? teacherCourseRows(uid, course, subjects, links, nameOf) : []
  const current = rows.filter((r) => r.estado === 'mia').map((r) => r.asignaturaId)
  const sel = checked || current
  const changes = teacherChanges(uid, rows, sel)
  const summary = uid ? teacherSummary(uid, courses, subjects, links) : []
  const toggle = (id) => setChecked(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id])
  const save = async () => {
    setNote(null); setBusy(true)
    try {
      const b = await backend()
      for (const c of changes) await b.saveCursoAsignatura(c.id, { cursoId: course.id, asignaturaId: c.asignaturaId, anio, docenteUid: c.docenteUid })
      // cada docente lee el plantel del curso: se actualiza la lista de docentes sin perder recursadas
      const p = plantelCurso(course.id, anio, { enrollments, accounts, courses, subjects, links: linksAfter(links, course.id, anio, changes) })
      await b.savePlantel(anio, course.id, p.alumnos, p.extras)
      const nombre = (id) => rows.find((r) => r.asignaturaId === id)?.nombre || id
      for (const c of changes) {
        if (rows.find((r) => r.asignaturaId === c.asignaturaId)?.estado === 'nueva') registrar('materia.sumada', `${nombre(c.asignaturaId)} · ${courseLabel(course)}`)
        registrar('materia.docente', `${nombre(c.asignaturaId)} · ${courseLabel(course)}`, c.docenteUid ? `Docente: ${personName(uid, accounts, invites) || 'sin nombre'}` : 'Sin docente')
      }
      setChecked(null); setNote({ tone: 'success', text: 'Materias del docente guardadas.' }); reload()
    } catch { setNote({ tone: 'error', text: FAIL }) }
    setBusy(false)
  }
  return (
    <>
      <p className="qpts">Elegí al docente y el curso, y tildá las materias que dicta ahí. El ciclo lectivo es {anio}.</p>
      <label className="field"><span>Docente</span>
        <select value={uid} onChange={(e) => { setUid(e.target.value); setChecked(null); setNote(null) }}>
          <option value="">Elegí un docente</option>
          {teachers.map((t) => <option key={t.uid} value={t.uid}>{t.name}</option>)}
        </select>
      </label>
      {teachers.length === 0 && <p className="qpts">Todavía no hay docentes: invitalos por email más abajo.</p>}
      {uid && (
        <>
          <h2 className="h3">Lo que dicta hoy</h2>
          {summary.length === 0 ? <p className="qpts">Todavía no tiene materias asignadas.</p> : (
            <ul className="slist">{summary.map((x) => <li key={x.cursoId}><span>{x.cursoNombre}</span><span>{x.materias.join(', ')}</span></li>)}</ul>
          )}
          <label className="field"><span>Curso</span>
            <select value={cid} onChange={(e) => { setCid(e.target.value); setChecked(null); setNote(null) }}>
              <option value="">Elegí un curso</option>
              {active.map((c) => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}
            </select>
          </label>
        </>
      )}
      {uid && course && (
        rows.length === 0 ? <p className="qpts">No hay materias de este nivel: creálas en la solapa Materias.</p> : (
          <>
            <ul className="slist">
              {rows.map((r) => (
                <li key={r.asignaturaId}>
                  <label>
                    <input type="checkbox" checked={sel.includes(r.asignaturaId)} disabled={r.estado === 'otro' || busy} onChange={() => toggle(r.asignaturaId)} /> {r.nombre}
                  </label>
                  <span>{r.estado === 'otro' ? `La dicta ${r.docente}` : r.estado === 'nueva' ? 'Se suma al curso' : r.estado === 'libre' ? 'Sin docente' : ''}</span>
                </li>
              ))}
            </ul>
            <button type="button" className="btn" disabled={busy || changes.length === 0} onClick={save}>{busy ? 'Guardando…' : 'Guardar materias'}</button>
          </>
        )
      )}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      <InvitarDocentes invites={invites} reload={reload} />
      <ImportarAsignaciones data={data} invites={invites} reload={reload} />
    </>
  )
}

// Alta de docentes por el directivo (y el administrador): se invita por email y solo con rol Docente. La persona ingresa con
// ese email verificado y recibe el rol sola; no puede pedir otro. Las reglas (firestore.rules, «invitaciones») dejan al
// directivo crear, editar y revocar solo invitaciones sin usar de rol «docente».
function InvitarDocentes({ invites, reload }) {
  const [email, setEmail] = useState('')
  const [nombre, setNombre] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const rows = [...invites].sort((a, b) => Number(!!a.usada) - Number(!!b.usada) || a.id.localeCompare(b.id))
  const send = async (ev) => {
    ev.preventDefault(); setNote(null)
    const r = docenteInvite(email, nombre)
    if (r.error) return setNote({ tone: 'error', text: r.error })
    if (invites.some((i) => i.id === r.invite.email && i.usada)) return setNote({ tone: 'warn', text: 'Ese docente ya reclamó su invitación: aparece en la lista de docentes de arriba.' })
    setBusy(true)
    try {
      const b = await backend()
      await b.saveInvitacion(r.invite.email, r.invite)
      registrar('rol.invitado', r.invite.nombre || r.invite.email, 'Rol: Docente')
      setEmail(''); setNombre(''); setNote({ tone: 'success', text: 'Invitación guardada. Cuando la persona ingrese con ese email verificado, recibe el rol Docente.' }); reload()
    } catch { setNote({ tone: 'error', text: `${FAIL} Si ese email ya tiene otra invitación, la tiene que cambiar el administrador.` }) }
    setBusy(false)
  }
  const revoke = async (i) => {
    setNote(null); setBusy(true)
    try { await (await backend()).deleteInvitacion(i.id); registrar('rol.revocado', i.nombre || i.id, 'Rol: Docente'); reload() } catch { setNote({ tone: 'error', text: FAIL }) }
    setBusy(false)
  }
  return (
    <details className="card att-more">
      <summary><strong>Invitar docente</strong></summary>
      <form className="fields" onSubmit={send}>
        <p className="qpts">Escribí el email con el que va a ingresar. Recibe solo el rol Docente; después le asignás sus materias y cursos acá arriba.</p>
        <label className="field"><span>Email</span><input type="email" value={email} maxLength={254} autoComplete="off" onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field"><span>Nombre (opcional)</span><input type="text" value={nombre} maxLength={80} autoComplete="off" onChange={(e) => setNombre(e.target.value)} /></label>
        <div><button type="submit" className="btn small" disabled={busy}>{busy ? 'Guardando…' : 'Invitar docente'}</button></div>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </form>
      {rows.length > 0 && (
        <ul className="slist">
          {rows.map((i) => (
            <li key={i.id}>
              <span>{i.nombre ? `${i.nombre} · ` : ''}{i.id}</span>
              <span>{i.usada ? 'Reclamada' : <>Pendiente <button type="button" className="link" disabled={busy} onClick={() => revoke(i)}>Revocar</button></>}</span>
            </li>
          ))}
        </ul>
      )}
    </details>
  )
}

// Carga el plan de estudios de la secundaria (12 cursos y sus materias) de una vez. Solo crea lo que falta: no pisa cursos,
// materias ni docentes ya cargados, y se puede repetir. Los docentes se asignan después en la solapa «Profesores».
function PlanEstudios({ data, reload }) {
  const anio = anioActivo()
  const ops = planOps({ courses: data.courses, subjects: data.subjects, links: data.links, anio })
  const total = ops.cursos.length + ops.asignaturas.length + ops.vinculos.length + ops.dias.length
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState(null)
  const load = async () => {
    setNote(null); setBusy(true)
    try {
      const b = await backend()
      const lote = async (items, fn) => { for (let i = 0; i < items.length; i += 20) await Promise.all(items.slice(i, i + 20).map(fn)) }
      // primero cursos y materias: las reglas piden que existan antes de vincularlos
      await lote(ops.cursos, (c) => b.saveCurso(c.id, c))
      await lote(ops.asignaturas, (a) => b.saveAsignatura(a.id, a))
      await lote(ops.vinculos, (v) => b.saveCursoAsignatura(v.id, v))
      await lote(ops.dias, (d) => b.setDiasEF(d.id, d.diasEF))
      if (ops.cursos.length) registrar('curso.creado', `Plan de estudios: ${ops.cursos.length} cursos`)
      if (ops.asignaturas.length) registrar('materia.creada', `Plan de estudios: ${ops.asignaturas.length} materias`)
      if (ops.vinculos.length) registrar('materia.sumada', `Plan de estudios: ${ops.vinculos.length} materias en sus cursos`, `Ciclo ${anio}, sin docente`)
      if (ops.dias.length) registrar('curso.config', `Plan de estudios: días de Educación Física en ${ops.dias.length} cursos`)
      setNote({ tone: 'success', text: 'Plan de estudios cargado. Ahora asigná los docentes en la solapa Profesores.' })
      reload()
    } catch { setNote({ tone: 'error', text: `${FAIL} Si se cortó a la mitad, volvé a apretar: solo crea lo que falta.` }) }
    setBusy(false)
  }
  return (
    <details className="card att-more">
      <summary><strong>Cargar plan de estudios</strong></summary>
      <div className="fields">
        {total === 0 ? <p className="qpts">El plan de estudios ya está completo.</p> : (
          <>
            <p className="qpts">Crea los cursos de secundaria de 1.º a 6.º (A mañana, B tarde) con sus materias para el ciclo {anio}. Falta crear: {ops.cursos.length} cursos, {ops.asignaturas.length} materias, {ops.vinculos.length} materias en sus cursos y los días de Educación Física de {ops.dias.length} cursos. Lo que ya cargaste no se toca.</p>
            <div><button type="button" className="btn small" disabled={busy} onClick={load}>{busy ? 'Cargando…' : 'Cargar plan de estudios'}</button></div>
          </>
        )}
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </div>
    </details>
  )
}

const SECTIONS = [['cursos', 'Cursos'], ['materias', 'Materias'], ['curso', 'Por curso'], ['profesores', 'Profesores']]
const cleanText = (s) => String(s || '').replace(/\s+/g, ' ').trim()

// Encabezado que sale en todos los boletines oficiales (config/escuela). Lo editan el administrador y el directivo.
function SchoolHeader({ initial, onSaved }) {
  const [form, setForm] = useState(initial)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setNote(null)
    try {
      await (await backend()).saveSchool({ school: cleanText(form.school), district: cleanText(form.district), shift: cleanText(form.shift) })
      setNote({ tone: 'success', text: 'Datos de la escuela guardados.' })
      onSaved()
    } catch { setNote({ tone: 'error', text: FAIL }) }
    setBusy(false)
  }
  const summary = [initial.school, initial.district].filter(Boolean).join(' · ')
  return (
    <details className="card">
      <summary><strong>Datos de la escuela para el boletín</strong>{summary ? <span className="qpts"> — {summary}</span> : <span className="qpts"> — sin completar</span>}</summary>
      <form className="fields" onSubmit={save}>
        <label className="field"><span>Escuela</span><input type="text" maxLength={80} value={form.school} onChange={set('school')} /></label>
        <label className="field"><span>Distrito</span><input type="text" maxLength={80} value={form.district} onChange={set('district')} /></label>
        <label className="field"><span>Turno fijo (opcional: vacío usa el turno de cada curso)</span><input type="text" maxLength={80} value={form.shift} onChange={set('shift')} /></label>
        <p className="qpts">Salen en el encabezado de todos los boletines oficiales. El DNI no se guarda: queda una línea para completar a mano.</p>
        <div><button type="submit" className="btn small" disabled={busy}>{busy ? 'Guardando…' : 'Guardar datos de la escuela'}</button></div>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </form>
    </details>
  )
}

// Docente: copia al directorio del directivo el nombre, el curso y la sección de cada cuenta (nunca el email ni las visitas).
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

// Aviso para el administrador: el directorio del directivo no se actualiza solo (salvo el alumno que ingresa por QR).
// Compara lo que debería haber con lo guardado y, si hay diferencias, avisa con un botón para actualizarlo.
function DirectorioAviso({ accounts, roles, onSynced }) {
  const stored = useLoad('listDirectorio')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (stored.error) return null
  if (!stored.data) return null
  const built = buildDirectorio(accounts, roles)
  const d = directorioDiff(built, stored.data)
  if (d.total === 0) return null
  const sync = async () => {
    setBusy(true); setFailed(false)
    try { await (await backend()).syncDirectorio(built); onSynced() } catch { setFailed(true) }
    setBusy(false)
  }
  const partes = [d.nuevos.length && plural(d.nuevos.length, 'cuenta nueva', 'cuentas nuevas'), d.cambiados.length && plural(d.cambiados.length, 'con cambios', 'con cambios'), d.sobran.length && plural(d.sobran.length, 'para quitar', 'para quitar')].filter(Boolean)
  return (
    <Notice tone="warn">
      El directivo todavía no ve los últimos cambios de cuentas: {partes.join(', ')}.{' '}
      <button type="button" className="btn small" disabled={busy} onClick={sync}>{busy ? 'Actualizando…' : 'Actualizar el directorio'}</button>
      {failed && <> {FAIL}</>}
    </Notice>
  )
}

function DirectorioSync({ accounts, roles, onSynced }) {
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const sync = async () => {
    setBusy(true); setNote(null)
    try { const r = await (await backend()).syncDirectorio(buildDirectorio(accounts, roles)); setNote({ tone: 'success', text: `Directorio actualizado: ${r.total} cuentas.` }); onSynced() } catch { setNote({ tone: 'error', text: FAIL }) }
    setBusy(false)
  }
  return (
    <details className="card att-more">
      <summary><strong>Directorio del directivo</strong><span className="qpts"> — sincronizar nombres y cursos</span></summary>
      <div className="fields">
        <p className="qpts">Copia al directorio mínimo del directivo el nombre, curso y sección de cada cuenta (sin email ni visitas). Usalo cuando ingresen alumnos nuevos o cambie un nombre.</p>
        <div><button type="button" className="btn small ghost" disabled={busy} onClick={sync}>{busy ? 'Actualizando…' : 'Actualizar el directorio del directivo'}</button></div>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </div>
    </details>
  )
}

export default function EstructuraPanel({ directivo = false }) {
  const courses = useLoad('listCursos')
  const subjects = useLoad('listAsignaturas')
  const links = useLoad('listCursoAsignaturas')
  const enrollments = useLoad('listInscripciones')
  const roles = useLoad('listRoles')
  const students = useLoad(directivo ? 'listDirectorio' : 'listStudents')
  const periods = useLoad('listPeriodos')
  const school = useLoad('getSchool')
  const invites = useLoad('listInvitacionesDocentes')
  const [section, setSection] = useState('cursos')
  const [dirVersion, setDirVersion] = useState(0)
  const all = [courses, subjects, links, enrollments, roles, students, periods, school, invites]
  const reload = () => all.forEach((r) => r.reload())
  const bad = all.find((r) => !r.data)
  if (bad) return <Status error={bad.error} reload={reload} />
  const data = { admin: !directivo, courses: courses.data, subjects: subjects.data, links: links.data, enrollments: enrollments.data, roles: roles.data, accounts: students.data, periods: periods.data }
  return (
    <>
      {!directivo && <DirectorioAviso key={dirVersion} accounts={data.accounts} roles={data.roles} onSynced={() => setDirVersion((v) => v + 1)} />}
      <div className="subtabs" role="group" aria-label="Estructura">
        {SECTIONS.map(([id, label]) => <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)}>{label}</button>)}
      </div>
      {section === 'cursos' && <PlanEstudios data={data} reload={reload} />}
      {section === 'cursos' ? <Courses admin={!directivo} courses={data.courses} preceptors={preceptorOptions(data.roles, data.accounts)} reload={reload} />
        : section === 'materias' ? <Subjects subjects={data.subjects} reload={reload} />
        : section === 'profesores' ? <Teachers data={data} invites={invites.data} reload={reload} />
        : <PerCourse data={data} invites={invites.data} reload={reload} />}
      <SchoolHeader key={`${school.data.school}|${school.data.district}|${school.data.shift}`} initial={school.data} onSaved={school.reload} />
      {!directivo && <DirectorioSync accounts={data.accounts} roles={data.roles} onSynced={() => setDirVersion((v) => v + 1)} />}
    </>
  )
}
