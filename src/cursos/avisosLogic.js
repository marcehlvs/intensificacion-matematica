// Avisos (lógica sin Firebase). Los límites coinciden con firestore.rules.
// Un aviso es general (scope «all», lo ven todos los cursos) o de un curso (scope = «3-A»). Hay tres tipos, como en el
// proyecto de pagos y boletines: Importante, Calendario (lleva una fecha) y Aviso.
import { clean } from './consultasLogic'
import { isDay } from './asistenciaLogic'

export const ALL = 'all'
export const TYPES = [
  { id: 'importante', label: 'Importante' },
  { id: 'calendario', label: 'Calendario' },
  { id: 'aviso', label: 'Aviso' },
]
export const MAX = { title: 100, text: 500 }
export const typeLabel = (id) => TYPES.find((t) => t.id === id)?.label || 'Aviso'

// El título y el texto son obligatorios. El tipo Calendario necesita fecha; los otros no la llevan.
export const validNotice = ({ type, title, text, date }) => TYPES.some((t) => t.id === type)
  && !!clean(title) && clean(title).length <= MAX.title
  && !!clean(text) && clean(text).length <= MAX.text
  && (type === 'calendario' ? isDay(date) : date === '')

const time = (n) => n.at?.getTime?.() ?? 0
// «Próximas fechas»: los de tipo Calendario que todavía no pasaron, del más cercano al más lejano.
// El resto, del más nuevo al más viejo (incluye las fechas que ya pasaron).
export function arrange(list, today) {
  const upcoming = list.filter((n) => n.type === 'calendario' && n.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const rest = list.filter((n) => !upcoming.includes(n)).sort((a, b) => time(b) - time(a))
  return { upcoming, rest }
}

// ---------- Lecturas ----------
// Alumno: los ids de los avisos que ya marcó como leídos.
export const readIds = (reads) => new Set(reads.map((r) => r.notice))
export const unreadCount = (list, reads) => { const seen = readIds(reads); return list.filter((n) => !seen.has(n.id)).length }

// Docente: de los alumnos del curso, quién leyó el aviso y quién no (los de prueba solo aparecen si leyeron, y no cuentan
// como faltantes). «roster» = [{uid, name, prueba?}], «reads» = lecturas del curso.
export function readersOf(noticeId, roster, reads) {
  const at = new Map(reads.filter((r) => r.notice === noticeId).map((r) => [r.uid, r.at]))
  const byName = (a, b) => a.name.localeCompare(b.name, 'es')
  const real = roster.filter((s) => !s.prueba)
  const read = roster.filter((s) => at.has(s.uid)).map((s) => ({ ...s, at: at.get(s.uid) })).sort(byName)
  const pending = real.filter((s) => !at.has(s.uid)).sort(byName)
  return { read, pending, total: real.length, readReal: real.length - pending.length }
}
