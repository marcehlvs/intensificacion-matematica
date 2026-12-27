// Racha de práctica: los días en que el alumno respondió algo. Se guarda en el dispositivo (por cuenta): no lee ni escribe
// nada en Firestore, así que no se comparte entre dispositivos.
import { userKey } from './storage'

export const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const ayerDe = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)

// Días seguidos hasta hoy. Si hoy todavía no practicó, la racha de ayer sigue en pie.
export function contarRacha(dias, hoy = new Date()) {
  const hechos = new Set(dias)
  let d = hechos.has(dia(hoy)) ? hoy : ayerDe(hoy)
  let n = 0
  while (hechos.has(dia(d))) { n++; d = ayerDe(d) }
  return { dias: n, hoy: hechos.has(dia(hoy)) }
}

export const leerDias = () => {
  try { const v = JSON.parse(localStorage.getItem(userKey('racha'))); return Array.isArray(v) ? v : [] } catch { return [] }
}
export function marcarDia(hoy = new Date()) {
  const dias = leerDias()
  if (dias.includes(dia(hoy))) return
  try { localStorage.setItem(userKey('racha'), JSON.stringify([...dias, dia(hoy)].slice(-400))) } catch { /* sin almacenamiento */ }
}
