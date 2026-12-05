// Materias pendientes de aprobación de años anteriores (lógica sin Firebase). Los límites coinciden con firestore.rules.
// Como en el proyecto de pagos y boletines, no dependen del ciclo lectivo: siguen al alumno hasta que aprueba.
// Acá la materia es siempre Matemática y hay una por año adeudado.
import { clean } from './consultasLogic'
import { isDay, fmtDay } from './asistenciaLogic'

export const YEARS = ['1', '2', '3', '4', '5', '6']
export const MAX_NOTE = 200
export const pendingId = ({ uid, year }) => `${uid}_${year}`
export const label = (p) => `Matemática ${p.year}°`

// «approvedOn» vacío = todavía la debe.
export const validPending = ({ year, approvedOn, note }) => YEARS.includes(year)
  && (approvedOn === '' || isDay(approvedOn))
  && clean(note).length <= MAX_NOTE

// Primero las que debe; dentro de cada grupo, del año más alto al más bajo.
export const sortPending = (list) => [...list].sort((a, b) => !!a.approvedOn - !!b.approvedOn || b.year.localeCompare(a.year))
export const owed = (list) => list.filter((p) => !p.approvedOn).length
// Las filas de la tabla del boletín.
export const pendingRows = (list) => sortPending(list).map((p) => ({
  subject: label(p), state: p.approvedOn ? 'Aprobada' : 'Pendiente', date: p.approvedOn ? fmtDay(p.approvedOn) : '', note: p.note || '',
}))
