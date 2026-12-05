// Mis cursos: qué cursos ve cada persona y qué herramientas tiene cada curso.
// Para habilitar una herramienta cuando esté lista, cambiar su «ready» a true y sumar su pantalla.
import { GROUP_IDS, groupId } from '../account/access'
import { COURSE_NAMES } from '../intensificacion/data/groups'

export const CURSOS = COURSE_NAMES.flatMap((c) => c.sections.map((section) => ({
  id: `${c.id}-${section}`, course: c.id, section, title: `Matemática ${c.title} «${section}»`,
})))

// «open»: si el alumno la ve. Una herramienta lista pero con «open: false» la ve solo el docente, para probarla con
// cuentas de prueba antes de abrirla a los alumnos (cambiar a «open: true» cuando esté lista y publicar).
export const HERRAMIENTAS = [
  { id: 'alumnos', title: 'Alumnos', description: 'La lista del curso.', ready: true, teacherOnly: true },
  { id: 'consultas', title: 'Consultas', description: 'Preguntale tus dudas al profe y recibí la respuesta acá.', ready: true, open: false },
  { id: 'avisos', title: 'Avisos', description: 'Fechas de evaluaciones y novedades del curso.', ready: true, open: false },
  { id: 'material', title: 'Material', description: 'Programa, apuntes y trabajos prácticos.', ready: true, open: false },
  { id: 'trabajos', title: 'Entrega de trabajos', description: 'Consignas, entregas y devoluciones.', ready: true, open: false },
  { id: 'actividades', title: 'Actividades', description: 'Ejercicios y juegos para practicar y participar.', ready: true, open: false },
  { id: 'asistencia', title: 'Asistencia', description: 'Presentes, ausentes, tardes y justificadas.', ready: true, open: false },
  { id: 'notas', title: 'Notas', description: 'Tus calificaciones de la materia.', ready: true, open: false },
  { id: 'calendario', title: 'Calendario escolar', description: 'Feriados y fechas de cada cuatrimestre: es el mismo para todos los cursos.', ready: true, teacherOnly: true },
  { id: 'pendientes', title: 'Materias pendientes', description: 'Matemática de años anteriores que falta aprobar.', ready: true, open: false },
  { id: 'boletin', title: 'Boletín', description: 'Tu informe de la materia en el formato del RITE, para guardar en PDF.', ready: true, open: false },
]

// El docente ve todos. El alumno, solo su curso actual (no los que intensifica). La cuenta de prueba es un alumno.
export function misCursos({ teacher, profile }, accounts = true) {
  if (teacher || !accounts) return CURSOS
  if (!profile) return []
  const own = groupId(profile)
  return CURSOS.filter((c) => (GROUP_IDS.includes(own) ? c.id === own : c.course === String(profile.course)))
}

// Qué herramientas ve cada persona. El docente ve todas. El alumno, las abiertas y las que todavía no están
// («Próximamente»), nunca las de «teacherOnly». La cuenta de prueba ve además las cerradas (open: false), para
// probarlas con las reglas de un alumno antes de abrirlas.
export const toolsFor = (teacher, tester = false) => HERRAMIENTAS.filter((h) => teacher || (!h.teacherOnly && (tester || h.open || !h.ready)))
