// Resumen de cada hijo para la familia: faltas nuevas y notas visibles. No lee nada de Firestore: usa lo que ya cargan
// MisFaltas y el mini boletín. «Nuevas» = registradas por preceptoría después de la última visita a este dispositivo.
import { userKey } from '../shared/storage'

const clave = (uid) => userKey(`faltas-visto:${uid}`)

export const leerMarca = (uid) => {
  try { const v = localStorage.getItem(clave(uid)); return v == null ? null : Number(v) || 0 } catch { return null }
}
export const guardarMarca = (uid, ms) => { try { localStorage.setItem(clave(uid), String(ms)) } catch { /* sin almacenamiento */ } }

const ms = (r) => r?.at?.toMillis?.() ?? (r?.at instanceof Date ? r.at.getTime() : 0)

// «marca» null = primera visita: no hay nada «nuevo» (todo lo anterior ya estaba cuando la familia entró por primera vez).
export function faltasNuevas(registros, marca) {
  const ultima = registros.reduce((m, r) => Math.max(m, ms(r)), 0)
  const nuevas = marca == null ? [] : registros.filter((r) => ms(r) > marca)
  return { nuevas, ultima }
}

// Cuántas faltas (con su valor) hay en una lista de días ya calculados por detalleFaltas.
export const sumaValor = (dias) => dias.reduce((s, d) => s + d.valor, 0)
