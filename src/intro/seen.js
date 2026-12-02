// La intro se muestra una sola vez por dispositivo (si el alumno vuelve, entra directo al ingreso).
// «#/intro» la abre cuando quiera verla de nuevo.
const KEY = 'intro:visto'

export const introSeen = (store = globalThis.localStorage) => {
  try { return store?.getItem(KEY) === '1' } catch { return false }
}

export const markIntroSeen = (store = globalThis.localStorage) => {
  try { store?.setItem(KEY, '1') } catch { /* sin almacenamiento: se vuelve a mostrar y listo */ }
}
