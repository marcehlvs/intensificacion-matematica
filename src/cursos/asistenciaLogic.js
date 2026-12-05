// Asistencia (lógica sin Firebase). Los límites y estados coinciden con firestore.rules.
import { clean } from './consultasLogic'

// Cuánto suma cada estado a las inasistencias: ausente 1, justificado 1 (cuenta igual que ausente), tarde 1/4.
export const STATES = [
  { id: 'P', label: 'Presente', weight: 0 },
  { id: 'A', label: 'Ausente', weight: 1 },
  { id: 'T', label: 'Tarde', weight: 0.25 },
  { id: 'J', label: 'Justificado', weight: 1 },
]
export const stateOf = (id) => STATES.find((s) => s.id === id)
export const MAX_REASON = 200

// «2026-12-04» → válida solo si es un día real del calendario.
export const isDay = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '')
  if (!m) return false
  const d = new Date(+m[1], +m[2] - 1, +m[3])
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3]
}
// Hoy, con la fecha del dispositivo.
export const todayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const fmtDay = (s) => (isDay(s) ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—')

// El motivo se pide para justificado y se puede anotar también en un ausente.
export const takesReason = (status) => status === 'A' || status === 'J'
export const validEntry = ({ status, reason }) => !!stateOf(status)
  && clean(reason).length <= MAX_REASON
  && (status !== 'J' || !!clean(reason))
  && (takesReason(status) || !clean(reason))

// 1.º cuatrimestre: marzo a junio. 2.º cuatrimestre: julio a diciembre (igual que la planilla de calificaciones).
export const term = (date) => (+date.slice(5, 7) <= 6 ? 1 : 2)

// Inasistencias de una lista de registros {date, status}. Se suma en cuartos para no arrastrar decimales.
export const absences = (records) => records.reduce((sum, r) => sum + (stateOf(r.status)?.weight ?? 0) * 4, 0) / 4
export function summarize(records) {
  const counts = { P: 0, A: 0, T: 0, J: 0 }
  records.forEach((r) => { if (r.status in counts) counts[r.status] += 1 })
  return {
    counts,
    t1: absences(records.filter((r) => term(r.date) === 1)),
    t2: absences(records.filter((r) => term(r.date) === 2)),
    total: absences(records),
  }
}
// 1,25 (como se escribe en Argentina).
export const fmtAbs = (n) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 })
export const byDateDesc = (a, b) => b.date.localeCompare(a.date)

// ---------- Grilla del mes ----------
// Un casillero es «fecha|alumno». Lo cambiado y todavía sin guardar vive en «edits»; lo guardado, en «saved».
export const cellKey = (date, uid) => `${date}|${uid}`
export const shiftMonth = (month, step) => todayStr(new Date(+month.slice(0, 4), +month.slice(5, 7) - 1 + step, 1)).slice(0, 7)
export const monthEnd = (month) => todayStr(new Date(+month.slice(0, 4), +month.slice(5, 7), 0))
// Las columnas: los días hábiles del mes más los días fuera de calendario que ya tienen algo cargado (una clase un sábado).
export const gridDays = (month, schoolDays, otherDays) => [...new Set([...schoolDays, ...otherDays.filter((d) => d.startsWith(`${month}-`))])].sort()
export const nextStatus = (status) => STATES[(STATES.findIndex((s) => s.id === status) + 1) % STATES.length].id

// Tocar un casillero. Si el día está vacío, se abre con todos presentes (como en «Tomar asistencia»).
// Si ya tiene datos, el casillero pasa al estado siguiente (y uno vacío pasa a presente).
export function tapCell(edits, saved, date, uid, uids) {
  const get = (u) => edits[cellKey(date, u)] ?? saved[cellKey(date, u)]
  if (!uids.some(get)) return openDay(edits, saved, date, uids)
  const now = get(uid)
  const status = now ? nextStatus(now.status) : 'P'
  const reason = takesReason(status) ? now?.reason || '' : ''
  return put(edits, saved, cellKey(date, uid), { status, reason })
}
// Completa con «presente» los casilleros vacíos de un día.
export function openDay(edits, saved, date, uids) {
  const next = { ...edits }
  uids.forEach((u) => { const k = cellKey(date, u); if (!next[k] && !saved[k]) next[k] = { status: 'P', reason: '' } })
  return next
}
// Guarda el cambio solo si difiere de lo que ya está guardado.
export function put(edits, saved, key, value) {
  const next = { ...edits, [key]: value }
  const old = saved[key]
  if (old && old.status === value.status && (old.reason || '') === value.reason) delete next[key]
  return next
}
