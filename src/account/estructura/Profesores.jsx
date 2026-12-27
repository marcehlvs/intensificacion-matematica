// Estructura: docentes, invitaciones y plan de estudios.
import { useState } from 'react'
import Notice from '../../shared/Notice'
import { backend, anioActivo } from '../store'
import { personName, personLabel, courseLabel, plantelCurso, teacherCourseRows, teacherChanges, linksAfter, teacherSummary } from '../estructuraLogic'
import { planOps } from '../planEstudios'
import { registrar } from '../historial'
import { docenteInvite } from '../familiasLogic'
import ImportarAsignaciones from '../ImportarAsignaciones'
import { FAIL } from './comun.js'

// Solapa «Profesores»: se elige el docente, después el curso y se tildan sus materias. Sirve para el administrador y el
// directivo (las reglas de «cursoAsignaturas» ya dejan escribir al personal). Las materias que dicta otro docente se
// cambian en «Por curso». Una materia que el curso todavía no tiene se suma al curso al guardar.
export function Teachers({ data, invites, reload }) {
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
export function PlanEstudios({ data, reload }) {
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
