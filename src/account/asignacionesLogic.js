// Cargar de una vez las asignaciones de los docentes pegando una lista «email ; curso ; materia» (una materia por línea).
// La lista se arma en el navegador y no se guarda en ningún lado: ni en el repo ni en Firestore. El docente se identifica por
// su email (el de su invitación) y nunca por su nombre. Solo suma: no suelta lo que el docente ya dicta ni pisa la materia
// de otro docente. Funciones puras, sin Firebase.
import { courseLabel, teacherCourseRows } from './estructuraLogic'

// Sin tildes, en minúscula y solo letras y números separados por un espacio.
export const normTxt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

// Una línea por materia; separa por «;» o tabulación (así se puede pegar desde una planilla). Las líneas vacías y las que
// empiezan con # se ignoran.
export function parseAsignaciones(text) {
  return String(text || '').split(/\r?\n/)
    .map((raw, i) => ({ raw: raw.trim(), linea: i + 1 }))
    .filter(({ raw }) => raw && !raw.startsWith('#'))
    .map(({ raw, linea }) => {
      const cols = raw.split(/;|\t/).map((c) => c.trim())
      return { linea, email: (cols[0] || '').toLowerCase(), curso: cols[1] || '', materia: cols.slice(2).join(' ').trim() }
    })
}

// «1A», «1 A», «1.º A», «1° A», «1ro A», «1.º año A»: año (1 a 9) y sección (una letra). Si no se entiende, null.
export function cursoRef(texto) {
  const m = normTxt(texto).match(/^(\d)\s?(?:ro|do|er|to|vo|mo)?(?:\s?ano)?\s?([a-z])$/)
  return m ? { anio: Number(m[1]), seccion: m[2].toUpperCase() } : null
}

// Cuenta del docente a partir del email de su invitación (reclamada) o, si el administrador la ve, del email de su perfil.
export function resolveDocente(email, { roles = [], invites = [], accounts = [] } = {}) {
  const inv = invites.find((i) => String(i.id).toLowerCase() === email)
  const uid = (inv?.usada ? inv.usadaPor : null) || accounts.find((a) => String(a.email || '').toLowerCase() === email)?.uid
  if (!uid) return { error: inv ? 'Todavía no ingresó con ese email.' : 'Ese email no está invitado como docente: invitalo primero.' }
  const rol = roles.find((r) => r.uid === uid)
  if (!rol || rol.rol !== 'docente' || rol.activo === false) return { error: 'Esa cuenta no tiene el rol Docente.' }
  return { uid }
}

// Revisa cada línea contra lo que hay cargado. Devuelve { items, grupos, ok, ya, errores }:
// items: una fila por línea con estado 'ok' (se va a asignar), 'ya' (ya la tiene) o 'error' (con el motivo);
// grupos: [{ course, changes: [{ id, asignaturaId, docenteUid }] }], por curso, solo con las líneas 'ok'.
export function planAsignaciones(entries, { courses = [], subjects = [], links = [], roles = [], invites = [], accounts = [] } = {}) {
  const activos = courses.filter((c) => c.activo !== false)
  const pedidas = new Map() // curso|materia -> uid, para detectar la misma materia con dos docentes en la lista
  const byCourse = new Map()
  const items = entries.map((e) => {
    const base = { linea: e.linea, email: e.email, curso: e.curso, materia: e.materia }
    const fail = (msg) => ({ ...base, estado: 'error', msg })
    if (!e.email || !e.curso || !e.materia) return fail('Faltan datos: email ; curso ; materia.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(e.email)) return fail('El email no es válido.')
    const ref = cursoRef(e.curso)
    if (!ref) return fail('No se entiende el curso (por ejemplo «1A» o «1.º A»).')
    const posibles = activos.filter((c) => Number(c.anio) === ref.anio && String(c.seccion).toUpperCase() === ref.seccion)
    if (posibles.length === 0) return fail('Ese curso no está cargado.')
    if (posibles.length > 1) return fail('Hay más de un curso con ese año y sección: asignalo desde la solapa.')
    const course = posibles[0]
    const doc = resolveDocente(e.email, { roles, invites, accounts })
    if (doc.error) return fail(doc.error)
    const row = teacherCourseRows(doc.uid, course, subjects, links).find((r) => normTxt(r.nombre) === normTxt(e.materia))
    if (!row) return fail('Esa materia no está en el curso: revisá el nombre.')
    const where = { ...base, cursoNombre: courseLabel(course), asignatura: row.nombre }
    if (row.estado === 'otro') return { ...where, estado: 'error', msg: 'La dicta otro docente: se cambia en «Por curso».' }
    const key = `${course.id}|${row.asignaturaId}`
    if (pedidas.has(key) && pedidas.get(key) !== doc.uid) return { ...where, estado: 'error', msg: 'La lista la asigna a dos docentes distintos.' }
    if (row.estado === 'mia') return { ...where, estado: 'ya', msg: 'Ya la tiene asignada.' }
    if (pedidas.get(key) === doc.uid) return { ...where, estado: 'ya', msg: 'Está repetida en la lista.' }
    pedidas.set(key, doc.uid)
    if (!byCourse.has(course.id)) byCourse.set(course.id, { course, changes: [] })
    byCourse.get(course.id).changes.push({ id: row.id, asignaturaId: row.asignaturaId, docenteUid: doc.uid })
    return { ...where, estado: 'ok', msg: row.estado === 'nueva' ? 'Se suma al curso y se asigna.' : 'Se asigna.' }
  })
  return {
    items, grupos: [...byCourse.values()],
    ok: items.filter((i) => i.estado === 'ok').length, ya: items.filter((i) => i.estado === 'ya').length, errores: items.filter((i) => i.estado === 'error').length,
  }
}
