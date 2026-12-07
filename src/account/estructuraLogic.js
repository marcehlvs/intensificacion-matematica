// Estructura de la escuela (paso 2 de docs/ROLES.md): cursos, materias, qué docente dicta cada materia en cada curso e
// inscripciones. Lógica sin Firebase: los ids tienen que coincidir con lo que exigen las reglas (firestore.rules).

export const NIVELES = [{ id: 'primaria', label: 'Primaria' }, { id: 'secundaria', label: 'Secundaria' }]
export const TURNOS = [{ id: 'manana', label: 'Mañana' }, { id: 'tarde', label: 'Tarde' }]
// Cursos de la intensificación a los que se puede vincular un curso de la escuela.
export const GRUPOS = ['1-A', '2-A', '3-A', '5-A', '5-B', '6-B']

const labelOf = (list, id) => list.find((x) => x.id === id)?.label || id

export const courseId = ({ nivel, anio, seccion, turno }) => `${nivel}-${anio}-${String(seccion).trim()}-${turno}`
export const courseLabel = (c) => c.nombre?.trim() || `${labelOf(NIVELES, c.nivel)} ${c.anio}.º «${c.seccion}» · ${labelOf(TURNOS, c.turno)}`
export const subjectId = (nombre, nivel) => `${String(nombre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}-${nivel === 'primaria' ? 'prim' : 'sec'}`
export const courseSubjectId = (cursoId, asignaturaId) => `${cursoId}_${asignaturaId}`
export const enrollmentId = (anio, cursoId, uid) => `${anio}_${cursoId}_${uid}`

// Devuelve el texto del problema o '' si el curso es válido.
export function checkCourse(c, existing = []) {
  if (!NIVELES.some((n) => n.id === c.nivel)) return 'Elegí el nivel.'
  const anio = Number(c.anio)
  if (!Number.isInteger(anio) || anio < 1 || anio > 6) return 'El año tiene que estar entre 1 y 6.'
  if (!/^[A-Za-z0-9]{1,6}$/.test(String(c.seccion || '').trim())) return 'La sección son hasta 6 letras o números, sin espacios (por ejemplo A).'
  if (!TURNOS.some((t) => t.id === c.turno)) return 'Elegí el turno.'
  if (String(c.nombre || '').length > 80) return 'El nombre es demasiado largo (máximo 80).'
  if (existing.some((x) => x.id === courseId({ ...c, anio }))) return 'Ese curso ya existe.'
  return ''
}

export function checkSubject(nombre, nivel, existing = []) {
  const name = String(nombre || '').trim()
  if (!name) return 'Escribí el nombre de la materia.'
  if (name.length > 80) return 'El nombre es demasiado largo (máximo 80).'
  if (!NIVELES.some((n) => n.id === nivel)) return 'Elegí el nivel.'
  const id = subjectId(name, nivel)
  if (!/^[a-z0-9]/.test(id) || !/^[a-z0-9-]{2,60}$/.test(id)) return 'Usá letras o números en el nombre.'
  if (existing.some((x) => x.id === id)) return 'Esa materia ya existe en ese nivel.'
  return ''
}

// Materias que se pueden sumar a un curso: activas, de su mismo nivel y que todavía no tiene.
export const availableSubjects = (course, subjects, links) => subjects
  .filter((s) => s.activo !== false && s.nivel === course.nivel && !links.some((l) => l.id === courseSubjectId(course.id, s.id) && l.activo !== false))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

// Materias de un curso con el nombre y el docente de cada una (null = sin docente todavía).
export function courseSubjects(course, subjects, links, teacherName = () => '') {
  return links
    .filter((l) => l.cursoId === course.id && l.activo !== false)
    .map((l) => ({ id: l.id, asignaturaId: l.asignaturaId, nombre: subjects.find((s) => s.id === l.asignaturaId)?.nombre || l.asignaturaId, docenteUid: l.docenteUid || null, docente: l.docenteUid ? (teacherName(l.docenteUid) || l.docenteUid) : '' }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

// Alumnos inscriptos (activos) en un curso y año, con su nombre.
export function enrolled(courseIdValue, anio, enrollments, accounts) {
  return enrollments
    .filter((e) => e.cursoId === courseIdValue && e.anio === String(anio) && e.activo !== false)
    .map((e) => ({ id: e.id, uid: e.uid, name: accounts.find((a) => a.uid === e.uid)?.name || '', email: accounts.find((a) => a.uid === e.uid)?.email || '' }))
    .sort((a, b) => (a.name || a.uid).localeCompare(b.name || b.uid, 'es'))
}

// Un alumno en dos cursos el mismo año: las reglas no lo impiden, lo controla la pantalla.
export const otherEnrollment = (uid, anio, cursoIdValue, enrollments) => enrollments
  .find((e) => e.uid === uid && e.anio === String(anio) && e.cursoId !== cursoIdValue && e.activo !== false) || null

// Alumnos para inscribir: sin inscripción activa en ese año, y que coincidan con el texto (nombre, email o curso).
export function candidates(accounts, anio, enrollments, text, match, limit = 8) {
  const t = String(text || '').trim()
  if (!t) return { items: [], total: 0 }
  const all = accounts
    .filter((a) => !enrollments.some((e) => e.uid === a.uid && e.anio === String(anio) && e.activo !== false) && match(a, t))
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es'))
  return { items: all.slice(0, limit), total: all.length }
}

// Directorio mínimo que lee el directivo: UID, nombre, curso y sección de las cuentas con nombre (sin los alumnos
// pendientes, salvo que tengan un rol). Sin email ni visitas: el directivo no lee los perfiles completos.
export function buildDirectorio(accounts, roles = []) {
  const withRole = new Set(roles.map((r) => r.uid))
  return accounts
    .filter((a) => a.uid && a.uid.length <= 128 && String(a.name || '').trim() && (a.estado !== 'pendiente' || withRole.has(a.uid)))
    .map((a) => ({
      uid: a.uid,
      name: String(a.name).trim().slice(0, 80),
      ...(['1', '2', '3', '5', '6'].includes(a.course) ? { course: a.course } : {}),
      ...(['A', 'B'].includes(a.section) ? { section: a.section } : {}),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es') || a.uid.localeCompare(b.uid))
}

export const currentYear = (now = new Date()) => String(now.getFullYear())

// Plantel que lee el preceptor: UID y nombre de cada alumno del curso, ordenado por nombre.
export const plantelAlumnos = (list) => list.map((e) => ({ uid: e.uid, nombre: String(e.name || e.nombre || 'Sin nombre').slice(0, 80) }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.uid.localeCompare(b.uid))

// UID de los docentes que dictan alguna materia del curso (para que cada uno lea el plantel). «change» aplica un cambio
// de docente que todavía no está en «links»: { id, docenteUid }.
export const docentesDelCurso = (cursoIdValue, links, change = null) => [...new Set(links
  .filter((l) => l.cursoId === cursoIdValue && l.activo !== false)
  .map((l) => (change && change.id === l.id ? change.docenteUid : l.docenteUid))
  .filter(Boolean))].sort()

// Materias activas del curso ({ id, nombre }), ordenadas por nombre: el preceptor las lee del plantel.
export const materiasDelCurso = (cursoIdValue, links, subjects) => links
  .filter((l) => l.cursoId === cursoIdValue && l.activo !== false)
  .map((l) => ({ id: l.asignaturaId, nombre: subjects.find((s) => s.id === l.asignaturaId)?.nombre || l.asignaturaId }))
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
// Lo que se guarda en el plantel además de los alumnos: docentes de las materias y las materias.
export const plantelExtras = (cursoIdValue, links, subjects, change = null) => ({ docentes: docentesDelCurso(cursoIdValue, links, change), materias: materiasDelCurso(cursoIdValue, links, subjects) })
