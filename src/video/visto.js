import { useSyncExternalStore } from 'react'
import { userKey } from '../shared/storage'

// Marca de «visto» de los videos de síntesis: se guarda en este navegador, por cuenta (igual que el avance de las actividades).
const PREFIJO = 'video-visto:'
const EVENTO = 'video-visto'

export const estaVisto = (id) => {
  try { return localStorage.getItem(userKey(PREFIJO + id)) === '1' } catch { return false }
}
export const marcarVisto = (id) => {
  try { localStorage.setItem(userKey(PREFIJO + id), '1') } catch { /* almacenamiento bloqueado: no se marca */ }
  globalThis.dispatchEvent?.(new Event(EVENTO))
}
const suscribir = (cb) => {
  globalThis.addEventListener?.(EVENTO, cb); globalThis.addEventListener?.('storage', cb)
  return () => { globalThis.removeEventListener?.(EVENTO, cb); globalThis.removeEventListener?.('storage', cb) }
}
// Se actualiza solo: la tarjeta de arriba y el botón de cada cuatrimestre cambian juntos.
export const useVisto = (id) => useSyncExternalStore(suscribir, () => estaVisto(id), () => false)

// Se considera visto al llegar al 90 % del video o al terminarlo.
export const PORCENTAJE_VISTO = 0.9
export const llegoAlFinal = (t, duracion) => duracion > 0 && t / duracion >= PORCENTAJE_VISTO
