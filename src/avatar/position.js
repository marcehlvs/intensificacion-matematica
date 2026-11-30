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

const key = () => userKey('avatar-pos')

export function loadPosition() {
  try {
    const saved = JSON.parse(localStorage.getItem(key()))
    return Number.isFinite(saved?.right) && Number.isFinite(saved?.bottom) ? saved : START
  } catch {
    return START
  }
}

export function savePosition(position) {
  try { localStorage.setItem(key(), JSON.stringify(position)) } catch { /* sin almacenamiento */ }
}
