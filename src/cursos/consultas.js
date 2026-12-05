// Consultas de los alumnos al docente (lógica sin Firebase). Los límites coinciden con firestore.rules.
import { GROUP_IDS } from '../account/access'

export const MAX = { subject: 100, text: 1000, answer: 2000 }

export const clean = (s) => String(s || '').trim()
export const validQuestion = ({ subject, text }) => !!clean(subject) && !!clean(text)
  && clean(subject).length <= MAX.subject && clean(text).length <= MAX.text
export const validAnswer = (s) => !!clean(s) && clean(s).length <= MAX.answer

// Perfiles viejos con una sección sin material (por ejemplo 6.º A) se muestran en el curso del mismo año.
const courseOf = (group) => (GROUP_IDS.includes(group) ? group : GROUP_IDS.find((id) => id.startsWith(`${group.split('-')[0]}-`)) || group)
const time = (c) => c.at?.getTime?.() ?? 0
// Las de un curso: primero las que faltan responder y, dentro de cada grupo, las más nuevas arriba.
export const ofGroup = (list, group) => list.filter((c) => courseOf(c.group) === group)
  .sort((a, b) => (a.answer ? 1 : 0) - (b.answer ? 1 : 0) || time(b) - time(a))
export const pendingByGroup = (list) => list.reduce((out, c) => (c.answer ? out : { ...out, [courseOf(c.group)]: (out[courseOf(c.group)] || 0) + 1 }), {})
