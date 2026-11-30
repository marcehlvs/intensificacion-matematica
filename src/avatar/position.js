// Dónde queda la ventanita del avatar: distancia al borde derecho y al borde inferior, en píxeles.
// Se guarda en este navegador, igual que el resto de la prueba.
import { userKey } from '../shared/storage'

export const MARGIN = 8
export const FLOOR = 96 // deja libre la barra de abajo
export const START = { right: 12, bottom: FLOOR + 8 }

// Mantiene la ventanita entera dentro de la pantalla. Si no entra, se apoya en el margen.
export function clamp({ right, bottom }, box, view) {
  const within = (v, min, max) => Math.round(Math.max(min, Math.min(v, max)))
  return {
    right: within(right, MARGIN, view.width - box.width - MARGIN),
    bottom: within(bottom, FLOOR, view.height - box.height - MARGIN),
  }
}

// Lugar automático (mientras no se la haya arrastrado): en el margen izquierdo, sin tapar los ejercicios,
// si ese margen alcanza; si no, abajo a la derecha, donde las tarjetas suelen tener espacio libre.
export const GAP = 12
export const SIDE_MIN = 120 // ancho mínimo para que se vea bien en el margen
export const SIDE_MAX = 210

// gutter: píxeles libres a la izquierda del contenido. Devuelve el ancho que entra ahí, o null.
export function sideWidth(gutter) {
  const free = Math.floor(gutter - GAP - MARGIN)
  return free >= SIDE_MIN ? Math.min(free, SIDE_MAX) : null
}

// Pegada al contenido (no al borde de la pantalla). Abierta es más ancha: no se sale por la izquierda.
export const sidePosition = (gutter, boxWidth, viewWidth) => ({
  right: viewWidth - Math.max(MARGIN, gutter - GAP - boxWidth) - boxWidth,
  bottom: START.bottom,
})

const key = () => userKey('avatar-pos')

export function loadPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(key()))
    return Number.isFinite(saved?.right) && Number.isFinite(saved?.bottom) ? saved : null // null: automático
  } catch {
    return null
  }
}

export function clearPosition() {
  try { localStorage.removeItem(key()) } catch { /* sin almacenamiento */ }
}

export function savePosition(position) {
  try { localStorage.setItem(key(), JSON.stringify(position)) } catch { /* sin almacenamiento */ }
}
