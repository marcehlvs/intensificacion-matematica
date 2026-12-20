// Qué material puede abrir cada alumno (sin Firebase, para poder probarlo).
// El perfil tiene el curso actual («course» y «section») y, aparte, «intensifica»: los cursos de otros años
// cuyo material habilitó el docente (por ejemplo ['2-A']). El alumno no puede cambiar ninguno de los dos.
import { COURSE_NAMES } from '../intensificacion/data/groups'

export const GROUP_IDS = COURSE_NAMES.flatMap((c) => c.sections.map((s) => `${c.id}-${s}`))
export const groupId = (p) => `${p.course}-${p.section}`

// Conjunto de «curso-sección» que el alumno ve: el suyo y los que intensifica.
// Si su sección no tiene material (datos viejos, como 6.º A), ve todas las del curso, como antes.
export function allowedGroups(profile) {
  if (!profile) return new Set()
  const own = groupId(profile)
  const base = GROUP_IDS.includes(own) ? [own] : GROUP_IDS.filter((id) => id.startsWith(`${profile.course}-`))
  const extra = Array.isArray(profile.intensifica) ? profile.intensifica.filter((id) => GROUP_IDS.includes(id)) : []
  return new Set([...base, ...extra])
}

// Lista que guarda el docente: sin repetidos, solo cursos que existen y sin el curso actual.
export const cleanIntensifica = (list, own) => [...new Set(list)].filter((id) => GROUP_IDS.includes(id) && id !== own).sort()

// ¿Este alumno tiene habilitado el material de ese grupo?
export const intensifies = (student, id) => Array.isArray(student.intensifica) && student.intensifica.includes(id)

// «Mi curso»: si el alumno tiene un solo grupo de material (su curso y nada más), entra directo a esa página en vez de
// pasar por la lista de cursos. Con más de uno (materias que intensifica) ve la lista. «ids»: «curso-sección».
export const rutaMiCurso = (ids = [], base = '#/intensificacion') => {
  if (ids.length !== 1) return null
  const [curso, ...seccion] = ids[0].split('-')
  return curso && seccion.length ? `${base}/${curso}/${seccion.join('-')}` : null
}
