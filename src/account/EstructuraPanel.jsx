// Solapa «Estructura» del panel docente (paso 2 de README.md): cursos, materias, docente de cada materia en cada
// curso e inscripciones. La usan el docente y el directivo (prop «directivo»). El directivo no lee los perfiles de los
// alumnos: trabaja con el directorio mínimo (nombre, curso y sección) que actualiza el docente. Convive con el curso
// y la sección del perfil del alumno (users.course/section): no reemplaza nada todavía.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { useLoad, Status } from './common'
import { backend } from './store'
import { directorioDiff, buildDirectorio, preceptorOptions } from './estructuraLogic'
import { FAIL } from './estructura/comun.js'
import { Courses, Subjects } from './estructura/Cursos.jsx'
import { PerCourse } from './estructura/Inscripciones.jsx'
import { Teachers, PlanEstudios } from './estructura/Profesores.jsx'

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
