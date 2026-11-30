// La intro se muestra una vez por sesión del navegador (si el alumno vuelve, entra directo al ingreso).
const KEY = 'intro:visto'

export const introSeen = (store = globalThis.sessionStorage) => {
  try { return store?.getItem(KEY) === '1' } catch { return false }
}

export const markIntroSeen = (store = globalThis.sessionStorage) => {
  try { store?.setItem(KEY, '1') } catch { /* sin almacenamiento: se vuelve a mostrar y listo */ }
}
