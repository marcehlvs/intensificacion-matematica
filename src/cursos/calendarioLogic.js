// Calendario escolar (lógica sin Firebase). Los límites coinciden con firestore.rules.
// Los «días hábiles» son los del calendario oficial: de lunes a viernes entre el inicio y el fin del cuatrimestre,
// menos los feriados y puentes que carga el docente una vez por año. No se calcula ningún feriado solo porque los
// puentes se deciden a fin del año anterior. Es la misma regla que usa el boletín del proyecto de pagos y boletines.
import { clean } from './consultasLogic'
import { isDay } from './asistenciaLogic'

export const MAX_HOLIDAYS = 80
export const MAX_NAME = 120
const DAY = 86400000
const utc = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
const iso = (t) => new Date(t).toISOString().slice(0, 10)
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
export const weekdayName = (s) => WEEKDAYS[new Date(utc(s)).getUTCDay()]
export const isWeekend = (s) => { const d = new Date(utc(s)).getUTCDay(); return d === 0 || d === 6 }

export const emptyCalendar = (year) => ({ year, t1: { from: '', to: '' }, t2: { from: '', to: '' }, holidays: [] })
export const sortHolidays = (list) => [...list].sort((a, b) => a.date.localeCompare(b.date))

// El rango de un cuatrimestre, o null si falta una fecha o está al revés (entonces ese cuatrimestre queda sin calendario).
export function termRange(cal, n) {
  const t = cal?.[`t${n}`]
  return t && isDay(t.from) && isDay(t.to) && t.to >= t.from ? t : null
}
// Los días hábiles entre dos fechas (inclusive), como lista.
export function schoolDayList(from, to, holidays = []) {
  if (!isDay(from) || !isDay(to) || to < from) return []
  const off = new Set(holidays.map((h) => h.date))
  const days = []
  for (let t = utc(from); t <= utc(to); t += DAY) {
    const dow = new Date(t).getUTCDay()
    if (dow !== 0 && dow !== 6 && !off.has(iso(t))) days.push(iso(t))
  }
  return days
}
export const schoolDays = (from, to, holidays) => schoolDayList(from, to, holidays).length
// Días hábiles de un cuatrimestre, o null si no tiene las fechas cargadas.
export const termDays = (cal, n) => { const r = termRange(cal, n); return r ? schoolDays(r.from, r.to, cal.holidays) : null }

// Qué día es: común («ok»), fin de semana o feriado (con su nombre).
export function dayKind(s, cal) {
  if (!isDay(s)) return { kind: 'none' }
  if (isWeekend(s)) return { kind: 'weekend', text: `Es ${weekdayName(s)}.` }
  const h = cal?.holidays?.find((x) => x.date === s)
  return h ? { kind: 'holiday', text: `Es feriado: ${h.name}.` } : { kind: 'ok' }
}

// Devuelve el primer error que encuentra o null si el calendario está bien.
export function validCalendar(cal) {
  for (const n of [1, 2]) {
    const { from, to } = cal[`t${n}`]
    const filled = [from, to].filter(Boolean).length
    if (filled === 1) return `${n}.º cuatrimestre: cargá el inicio y el fin.`
    if (filled === 2) {
      if (!isDay(from) || !isDay(to)) return `${n}.º cuatrimestre: las fechas no son válidas.`
      if (to < from) return `${n}.º cuatrimestre: el fin es anterior al inicio.`
      if (from.slice(0, 4) !== cal.year || to.slice(0, 4) !== cal.year) return `${n}.º cuatrimestre: las fechas tienen que ser de ${cal.year}.`
    }
  }
  if (termRange(cal, 1) && termRange(cal, 2) && cal.t1.to >= cal.t2.from) return 'El 1.º cuatrimestre tiene que terminar antes de que empiece el 2.º.'
  if (cal.holidays.length > MAX_HOLIDAYS) return `Hasta ${MAX_HOLIDAYS} feriados.`
  const seen = new Set()
  for (const h of cal.holidays) {
    if (!isDay(h.date) || h.date.slice(0, 4) !== cal.year) return `Cada feriado tiene que tener una fecha de ${cal.year}.`
    if (seen.has(h.date)) return 'Hay un feriado repetido.'
    seen.add(h.date)
    if (!clean(h.name) || h.name.length > MAX_NAME) return 'Cada feriado necesita un nombre de hasta 120 letras.'
  }
  return null
}
