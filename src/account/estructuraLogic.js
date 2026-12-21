// Estructura de la escuela (paso 2 de README.md): cursos, materias, qué docente dicta cada materia en cada curso e
// inscripciones. Lógica sin Firebase: los ids tienen que coincidir con lo que exigen las reglas (firestore.rules).

export const NIVELES = [{ id: 'primaria', label: 'Primaria' }, { id: 'secundaria', label: 'Secundaria' }]
export const TURNOS = [{ id: 'manana', label: 'Mañana' }, { id: 'tarde', label: 'Tarde' }]
// Cursos de la intensificación a los que se puede vincular un curso de la escuela.
export const GRUPOS = ['1-A', '2-A', '3-A', '5-A', '5-B', '6-B']

const labelOf = (list, id) => list.find((x) => x.id === id)?.label || id

export const courseId = ({ nivel, anio, seccion, turno }) => `${nivel}-${anio}-${String(seccion).trim()}-${turno}`
export const courseLabel = (c) => c.nombre?.trim() || `${labelOf(NIVELES, c.nivel)} ${c.anio}.º «${c.seccion}» · ${labelOf(TURNOS, c.turno)}`
export const subjectId = (nombre, nivel) => `${String(nombre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}-${nivel === 'primaria' ? 'prim' : 'sec'}`
// Nombre legible de un curso a partir de su id; si ya no está en la lista, queda el id.
export const nombreCurso = (courses, id) => { const c = courses.find((x) => x.id === id); return c ? courseLabel(c) : id }
// El preceptor se carga cuatro veces: uno para 1.º a 3.º y otro para 4.º a 6.º de cada turno (mañana y tarde). Al elegir
// el preceptor de un curso, se aplica a los cursos de su mismo ciclo y turno.
export const cicloDe = (anio) => (Number(anio) <= 3 ? 'basico' : 'superior')
export const cicloLabel = (anio) => (cicloDe(anio) === 'basico' ? '1.º a 3.º' : '4.º a 6.º')
export const cursosDelPreceptor = (course, courses = []) => courses.filter((c) => c.activo !== false && c.nivel === course.nivel
  && c.turno === course.turno && cicloDe(c.anio) === cicloDe(course.anio))
export const PRECEPTORES_MAX = 4

// Preceptores para elegir en un curso: nombre de la cuenta, si no tiene el email, y si tampoco el código corto (nunca el
// uid entero). «roles»: documentos de roles; «accounts»: cuentas o directorio.
export function preceptorOptions(roles = [], accounts = []) {
  return roles.filter((r) => r.rol === 'preceptor' && r.activo !== false).map((r) => {
    const a = accounts.find((x) => x.uid === r.uid)
    const name = String(a?.name || '').trim()
    const email = String(a?.email || r.email || '').trim()
    return { uid: r.uid, name: name || email || `Preceptor sin nombre (${String(r.uid).slice(0, 6)})`, email: name ? email : '' }
  }).sort((x, y) => x.name.localeCompare(y.name, 'es'))
}

export const courseSubjectId = (cursoId, asignaturaId) => `${cursoId}_${asignaturaId}`
export const enrollmentId = (anio, cursoId, uid) => `${anio}_${cursoId}_${uid}`

// ---------- Alumno recursante: materias sueltas de un curso inferior ----------
// La inscripción en el curso inferior lleva «soloMaterias» (ids de materia) y «principalId» (el curso donde está inscripto
// el alumno y donde sale su boletín). Sin esos campos, cursa todas las materias del curso, como siempre.
export const MAX_SOLO_MATERIAS = 10
export const isPartial = (e) => Array.isArray(e?.soloMaterias) && e.soloMaterias.length > 0
// ¿Cursa esta materia? (una inscripción común cursa todas las del curso)
export const cursaMateria = (e, asignaturaId) => !isPartial(e) || e.soloMaterias.includes(asignaturaId)

// Documento de inscripción tal como lo esperan las reglas (sin los campos de materia suelta si no corresponden).
export const enrollmentDoc = ({ anio, cursoId, uid, soloMaterias, principalId }) => ({
  anio: String(anio), cursoId, uid, activo: true,
  ...(soloMaterias?.length ? { soloMaterias: [...new Set(soloMaterias)], principalId } : {}),
})

// Devuelve el texto del problema o '' si se puede inscribir a «uid» solo en esas materias de «curso» (el curso inferior),
// con «principalId» como curso principal. «courses» son los cursos de la escuela, «links» las materias de cada curso y
// «enrollments» las inscripciones del año.
export function checkSoloMaterias({ anio, curso, uid, principalId, soloMaterias, courses = [], links = [], enrollments = [] }) {
  const ids = [...new Set(soloMaterias || [])]
  if (!ids.length) return 'Elegí al menos una materia.'
  if (ids.length > MAX_SOLO_MATERIAS) return `Como máximo ${MAX_SOLO_MATERIAS} materias.`
  const principal = courses.find((c) => c.id === principalId)
  if (!principal) return 'Elegí el curso principal del alumno.'
  if (principal.id === curso.id) return 'El curso principal tiene que ser otro curso.'
  if (principal.nivel !== curso.nivel) return 'El curso principal tiene que ser del mismo nivel.'
  if (Number(principal.anio) <= Number(curso.anio)) return 'El curso principal tiene que ser de un año superior al del curso donde recursa.'
  const mine = enrollments.filter((e) => e.uid === uid && e.anio === String(anio) && e.activo !== false)
  const main = mine.find((e) => e.cursoId === principalId && !isPartial(e))
  if (!main) return 'El alumno tiene que estar inscripto en el curso principal ese año.'
  if (mine.some((e) => e.cursoId === curso.id)) return 'El alumno ya está inscripto en este curso.'
  const dictadas = new Set(links.filter((l) => l.cursoId === curso.id && l.activo !== false).map((l) => l.asignaturaId))
  const fuera = ids.filter((id) => !dictadas.has(id))
  if (fuera.length) return 'Alguna materia no se dicta en este curso.'
  return ''
}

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
    .map((e) => ({ id: e.id, uid: e.uid, name: accounts.find((a) => a.uid === e.uid)?.name || '', email: accounts.find((a) => a.uid === e.uid)?.email || '', ...(isPartial(e) ? { soloMaterias: e.soloMaterias, principalId: e.principalId } : {}) }))
    .sort((a, b) => (a.name || a.uid).localeCompare(b.name || b.uid, 'es'))
}

// Un alumno en dos cursos el mismo año: las reglas no lo impiden, lo controla la pantalla. La inscripción de materia suelta
// (alumno recursante) no cuenta: ese alumno tiene a propósito un curso principal y algunas materias en otro.
export function otherEnrollment(uid, anio, cursoIdValue, enrollments) {
  const activas = enrollments.filter((e) => e.uid === uid && e.anio === String(anio) && e.activo !== false)
  if (isPartial(activas.find((e) => e.cursoId === cursoIdValue))) return null // aquí cursa solo algunas materias
  return activas.find((e) => e.cursoId !== cursoIdValue && !isPartial(e)) || null
}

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

// Diferencias entre el directorio que debería haber (buildDirectorio) y el que está guardado: cuentas que el directivo
// todavía no ve («nuevos»), con otro nombre, curso o sección («cambiados») y entradas que ya no corresponden («sobran»).
export function directorioDiff(built = [], stored = []) {
  const left = new Map(stored.map((d) => [d.uid, d]))
  const nuevos = []
  const cambiados = []
  for (const b of built) {
    const c = left.get(b.uid)
    if (!c) nuevos.push(b.uid)
    else if (c.name !== b.name || (c.course || '') !== (b.course || '') || (c.section || '') !== (b.section || '')) cambiados.push(b.uid)
    left.delete(b.uid)
  }
  const sobran = [...left.keys()]
  return { nuevos, cambiados, sobran, total: nuevos.length + cambiados.length + sobran.length }
}

export const currentYear = (now = new Date()) => String(now.getFullYear())

// Plantel que lee el preceptor: UID y nombre de cada alumno del curso, ordenado por nombre.
// Si el alumno cursa solo algunas materias del curso (recursante), el plantel del curso inferior las lleva en «materias».
// Si en cambio este es su curso principal y recursa materias sueltas en cursos inferiores, el plantel principal las lleva en
// «recursadas» para que el preceptor del curso principal pueda leerlas, aprobarlas y armar las filas «R» del boletín único.
export const esRecursanteEnPlantel = (a) => Array.isArray(a?.materias) && a.materias.length > 0
export const alumnosRegulares = (alumnos = []) => alumnos.filter((a) => !esRecursanteEnPlantel(a))
export const alumnosDeMateria = (alumnos = [], asignaturaId) => alumnos.filter((a) => !esRecursanteEnPlantel(a) || a.materias.includes(asignaturaId))

const anioDeCursoId = (id) => Number(/^[^-]+-([1-6])-/.exec(String(id || ''))?.[1]) || null

// Cursos activos del mismo nivel y de un año superior a «course» (candidatos a curso principal de un recursante).
export const cursosSuperiores = (course, courses = []) => courses
  .filter((c) => c.activo !== false && c.nivel === course.nivel && Number(c.anio) > Number(course.anio))
  .sort((a, b) => a.anio - b.anio || a.seccion.localeCompare(b.seccion) || a.turno.localeCompare(b.turno))

// Inscripciones de materia suelta que dependen de la inscripción principal del alumno en «principalIdValue».
export const dependentPartials = (uid, anio, principalIdValue, enrollments = []) => enrollments
  .filter((e) => e.uid === uid && e.anio === String(anio) && e.activo !== false && isPartial(e) && e.principalId === principalIdValue)

// Materias que «uid» recursa en cursos inferiores teniendo como curso principal a «principalIdValue».
export function recursadasDeAlumno(uid, anio, principalIdValue, enrollments = [], courses = [], subjects = []) {
  return dependentPartials(uid, anio, principalIdValue, enrollments).map((r) => {
    const c = courses.find((x) => x.id === r.cursoId)
    const anioCurso = c ? Number(c.anio) : anioDeCursoId(r.cursoId)
    return {
      cursoId: r.cursoId,
      cursoNombre: c ? courseLabel(c) : r.cursoId,
      ...(anioCurso ? { anioCurso } : {}),
      materias: r.soloMaterias
        .map((id) => ({ id, nombre: subjects.find((s) => s.id === id)?.nombre || id }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    }
  }).sort((a, b) => (a.anioCurso || 0) - (b.anioCurso || 0) || a.cursoNombre.localeCompare(b.cursoNombre, 'es'))
}

// Alumnos de cursos superiores del mismo nivel que se pueden inscribir como recursantes de materias sueltas en «course».
export function recursanteCandidates({ course, anio, courses = [], enrollments = [], accounts = [], text = '', match = () => true, limit = 8 }) {
  const t = String(text || '').trim()
  if (!t) return { items: [], total: 0 }
  const sup = new Map(cursosSuperiores(course, courses).map((c) => [c.id, c]))
  const yaEnEste = new Set(enrollments.filter((e) => e.cursoId === course.id && e.anio === String(anio) && e.activo !== false).map((e) => e.uid))
  const all = accounts.flatMap((a) => {
    if (yaEnEste.has(a.uid)) return []
    const main = enrollments.find((e) => e.uid === a.uid && e.anio === String(anio) && e.activo !== false && !isPartial(e) && sup.has(e.cursoId))
    if (!main) return []
    const principalLabel = courseLabel(sup.get(main.cursoId))
    return match(a, t, principalLabel) ? [{ ...a, principalId: main.cursoId, principalLabel }] : []
  }).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'es'))
  return { items: all.slice(0, limit), total: all.length }
}

export const plantelAlumnos = (list, { anio, cursoId: principalCursoId, enrollments = [], courses = [], subjects = [] } = {}) => list.map((e) => {
  const rec = !isPartial(e) && principalCursoId && anio && enrollments.length
    ? recursadasDeAlumno(e.uid, anio, principalCursoId, enrollments, courses, subjects)
    : []
  return {
    uid: e.uid,
    nombre: String(e.name || e.nombre || 'Sin nombre').slice(0, 80),
    ...(isPartial(e) ? { materias: [...e.soloMaterias] } : {}),
    ...(rec.length ? { recursadas: rec } : {}),
  }
}).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.uid.localeCompare(b.uid))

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

// Arma alumnos y extras completos para guardar `planteles/{anio}_{cursoIdValue}` con la foto actual de inscripciones.
export const plantelCurso = (cursoIdValue, anio, { enrollments = [], accounts = [], courses = [], subjects = [], links = [], change = null } = {}) => ({
  alumnos: plantelAlumnos(enrolled(cursoIdValue, anio, enrollments, accounts), { anio, cursoId: cursoIdValue, enrollments, courses, subjects }),
  extras: plantelExtras(cursoIdValue, links, subjects, change),
})

// ---------- Solapa «Profesores»: asignar a un docente sus materias en un curso ----------
// Filas de un curso para un docente «uid»: las materias que el curso ya tiene (con su docente) y las del catálogo del
// mismo nivel que todavía no tiene. estado: 'mia' (ya la dicta este docente), 'libre' (el curso la tiene sin docente),
// 'otro' (la dicta otro docente: se cambia en «Por curso») o 'nueva' (se suma al curso al guardar).
export function teacherCourseRows(uid, course, subjects = [], links = [], teacherName = () => '') {
  const own = courseSubjects(course, subjects, links, teacherName).map((r) => ({
    ...r,
    estado: !r.docenteUid ? 'libre' : r.docenteUid === uid ? 'mia' : 'otro',
  }))
  const nuevas = availableSubjects(course, subjects, links).map((s) => ({
    id: courseSubjectId(course.id, s.id), asignaturaId: s.id, nombre: s.nombre, docenteUid: null, docente: '', estado: 'nueva',
  }))
  return [...own, ...nuevas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

// Cambios para dejar al docente con exactamente las materias tildadas (ids de materia) en ese curso. No toca las que dicta
// otro docente. Devuelve [{ id, asignaturaId, docenteUid }]: docenteUid = uid (asignar) o null (soltar la materia).
export function teacherChanges(uid, rows = [], checked = []) {
  const on = new Set(checked)
  return rows.flatMap((r) => {
    if (r.estado === 'otro') return []
    if (on.has(r.asignaturaId) && r.estado !== 'mia') return [{ id: r.id, asignaturaId: r.asignaturaId, docenteUid: uid }]
    if (!on.has(r.asignaturaId) && r.estado === 'mia') return [{ id: r.id, asignaturaId: r.asignaturaId, docenteUid: null }]
    return []
  })
}

// Los vínculos del curso tal como quedan después de aplicar los cambios (para recalcular los docentes del plantel).
export function linksAfter(links = [], cursoIdValue, anio, changes = []) {
  const byId = new Map(changes.map((c) => [c.id, c]))
  const out = links.map((l) => (byId.has(l.id) ? { ...l, docenteUid: byId.get(l.id).docenteUid, activo: true } : l))
  for (const c of changes) {
    if (!out.some((l) => l.id === c.id)) out.push({ id: c.id, cursoId: cursoIdValue, asignaturaId: c.asignaturaId, anio: String(anio), docenteUid: c.docenteUid, activo: true })
  }
  return out
}

// Resumen de todo lo que dicta un docente: [{ cursoId, cursoNombre, materias: [nombre] }] ordenado por curso.
export function teacherSummary(uid, courses = [], subjects = [], links = []) {
  const byCourse = new Map()
  for (const l of links) {
    if (l.docenteUid !== uid || l.activo === false) continue
    const c = courses.find((x) => x.id === l.cursoId)
    if (!c || c.activo === false) continue
    if (!byCourse.has(c.id)) byCourse.set(c.id, { cursoId: c.id, cursoNombre: courseLabel(c), orden: [c.nivel, c.anio, c.seccion, c.turno], materias: [] })
    byCourse.get(c.id).materias.push(subjects.find((s) => s.id === l.asignaturaId)?.nombre || l.asignaturaId)
  }
  return [...byCourse.values()]
    .map((x) => ({ ...x, materias: x.materias.sort((a, b) => a.localeCompare(b, 'es')) }))
    .sort((a, b) => a.orden[0].localeCompare(b.orden[0]) || a.orden[1] - b.orden[1] || String(a.orden[2]).localeCompare(String(b.orden[2])) || a.orden[3].localeCompare(b.orden[3]))
    .map(({ orden, ...rest }) => rest)
}

// Nombre de una persona en las listas de Estructura. El nombre sale del perfil de la cuenta; un docente que entró por
// invitación todavía no lo tiene, así que se usa el nombre que escribió quien lo invitó, después el email de la
// invitación y, si no hay nada, un texto corto (nunca el UID entero). «invites»: invitaciones ya reclamadas (usadaPor).
export function personName(uid, accounts = [], invites = []) {
  return accounts.find((a) => a.uid === uid)?.name || invites.find((i) => i.usadaPor === uid)?.nombre || ''
}
export function personLabel(uid, accounts = [], invites = []) {
  return personName(uid, accounts, invites) || invites.find((i) => i.usadaPor === uid)?.id || `Docente sin nombre (${String(uid).slice(0, 6)})`
}

// ---- Alumnos sin cuenta ----
// Un nombre por línea. Saltea los repetidos y a quienes ya están inscriptos en ese curso y año.
export const idSinCuenta = (bytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n))) =>
  `manual_${Array.from(bytes(12), (b) => b.toString(16).padStart(2, '0')).join('')}`

export function alumnosSinCuenta(text, inscriptos = []) {
  const clave = (s) => String(s || '').trim().toLowerCase()
  const vistos = new Set(inscriptos.map((a) => clave(a.name)))
  const nuevos = []
  const salteados = []
  for (const linea of String(text || '').split(/\r?\n/)) {
    const nombre = linea.replace(/[<>"';\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
    if (!nombre) continue
    if (vistos.has(clave(nombre))) salteados.push(nombre)
    else { vistos.add(clave(nombre)); nuevos.push(nombre) }
  }
  return { nuevos, salteados }
}

// Cuentas que se pueden unir con alumnos sin cuenta del mismo curso: el nombre tiene que ser idéntico y único.
export function uniones(accounts, grupo) {
  const del = accounts.filter((a) => a.course === grupo.course && a.section === grupo.section && a.estado !== 'baja' && a.estado !== 'pendiente')
  const manuales = del.filter((a) => a.manual)
  const cuentas = del.filter((a) => !a.manual)
  const iguales = (lista, name) => lista.filter((x) => x.name === name)
  const pares = manuales.flatMap((m) => {
    const c = iguales(cuentas, m.name)
    return c.length === 1 && iguales(manuales, m.name).length === 1 ? [{ manual: m, cuenta: c[0] }] : []
  })
  // Sin alumnos cargados a mano no hay nada que avisar.
  const sinCoincidencia = manuales.length ? cuentas.filter((c) => !iguales(manuales, c.name).length) : []
  return { pares, sinCoincidencia, manuales }
}
