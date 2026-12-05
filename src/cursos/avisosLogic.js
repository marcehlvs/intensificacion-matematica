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
