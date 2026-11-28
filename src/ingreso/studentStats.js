import { userKey } from '../shared/storage'
// Estadísticas del alumno: se guardan en el navegador (localStorage).
const KEY = 'examen-ingreso-stats-v1'
const empty = () => ({ log: [], sessions: [] })
const load = () => { try { return JSON.parse(localStorage.getItem(userKey(KEY))) || empty() } catch { return empty() } }
const save = (d) => { try { localStorage.setItem(userKey(KEY), JSON.stringify(d)) } catch { /* sin almacenamiento */ } }

// items: [{ sec, ok, src }]  src = 'examen' | 'simulacro' | 'practica'
export function recordAnswers(items) {
  const d = load(), t = Date.now()
  d.log.push(...items.map((i) => ({ t, ...i })))
  d.log = d.log.slice(-3000)
  save(d)
}
export function recordSession(s) {
  const d = load()
  d.sessions.push(s)
  d.sessions = d.sessions.slice(-50)
  save(d)
}
export const getStats = () => load()
export const clearStats = () => { try { localStorage.removeItem(userKey(KEY)) } catch { /* nada */ } }
