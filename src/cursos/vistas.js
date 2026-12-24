// Respuestas y devoluciones que el alumno ya abrió, por cuenta y en este dispositivo.
import { userKey } from '../shared/storage'

const KEY = 'mat:vistas'
export function leerVistas() {
  try { return new Set(JSON.parse(localStorage.getItem(userKey(KEY))) || []) } catch { return new Set() }
}
export function marcarVistas(claves) {
  if (!claves.length) return
  try { localStorage.setItem(userKey(KEY), JSON.stringify([...new Set([...leerVistas(), ...claves])].slice(-300))) } catch { /* sin almacenamiento: seguirá figurando como nueva */ }
}
