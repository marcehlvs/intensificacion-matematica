// Estructura: inscripciones por curso, recursantes y alumnos sin cuenta.
import { useState } from 'react'
import Notice from '../../shared/Notice'
import Dialog from '../../shared/Dialog'
import { groupName } from '../common'
import { backend, anioActivo } from '../store'
import { matchesSearch } from '../logic'
import { personLabel, courseLabel, courseSubjectId, enrollmentId, availableSubjects, courseSubjects, enrolled, otherEnrollment, candidates, currentYear, isPartial, checkSoloMaterias, cursosSuperiores, recursanteCandidates, dependentPartials, recursadasDeAlumno, materiasDelCurso, plantelCurso, alumnosSinCuenta, idSinCuenta, uniones } from '../estructuraLogic'
import { missingPeriods } from '../docenteLogic'
import { registrar } from '../historial'
import { FAIL } from './comun.js'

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
export function PerCourse({ data, invites = [], reload }) {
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
