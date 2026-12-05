// Trabajos y entregas (lógica sin Firebase). Los límites coinciden con firestore.rules.
import { GROUP_IDS, groupId } from '../account/access'
import { clean } from './consultasLogic'

export const MAX = { title: 120, task: 2000, text: 3000, link: 500, feedback: 2000 }

// Curso en el que un alumno ve los trabajos (un perfil viejo «6.º A» cuenta como 6.º B).
export const taskGroup = (profile) => {
  const own = groupId(profile)
  return GROUP_IDS.includes(own) ? own : own === '6-A' ? '6-B' : own
}
// «2026-12-18» → ese día a las 23:59, hora del dispositivo.
export const dueDate = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '')
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59) : null
}
export const isLate = (work, task) => !!work.at && !!task.due && work.at > task.due
// Solo enlaces https: así no se puede colar «javascript:» ni nada parecido.
export const validLink = (s) => { const v = clean(s); return !v || (v.length <= MAX.link && /^https:\/\/\S+$/.test(v)) }
export const validWork = ({ text, link }) => (!!clean(text) || !!clean(link)) && clean(text).length <= MAX.text && validLink(link)
export const validTask = ({ title, text, due }) => !!clean(title) && clean(title).length <= MAX.title
  && !!clean(text) && clean(text).length <= MAX.task && !!dueDate(due)
export const byName = (a, b) => a.name.localeCompare(b.name, 'es')
