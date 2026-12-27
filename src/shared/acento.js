// Color de acento elegido por la persona. Queda en el dispositivo; los colores de cada uno están al final de index.css.
export const ACENTOS = [['azul', 'Azul'], ['verde', 'Verde'], ['violeta', 'Violeta'], ['bordo', 'Bordó']]
const KEY = 'acento-matematica'

export const leerAcento = () => {
  try { const v = localStorage.getItem(KEY); return ACENTOS.some(([id]) => id === v) ? v : 'azul' } catch { return 'azul' }
}
export function aplicarAcento(id) {
  if (id === 'azul') document.documentElement.removeAttribute('data-acento')
  else document.documentElement.setAttribute('data-acento', id)
}
export function elegirAcento(id) {
  aplicarAcento(id)
  try { localStorage.setItem(KEY, id) } catch { /* sin almacenamiento */ }
}
