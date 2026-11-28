// Cursos con sus cuatrimestres y ejercicios, para las tablas de progreso.
import { COURSES } from '../intensificacion/data/courses'

export const GROUPS = COURSES.flatMap((c) => Object.keys(c.sections).map((section) => ({
  id: `${c.id}-${section}`, course: c.id, section, label: `${c.title} «${section}»`, short: `${c.id}.º ${section}`, terms: c.sections[section].terms,
})))
