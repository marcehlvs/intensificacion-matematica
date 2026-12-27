import { useEffect, useState } from 'react'

const KEY = 'texto-matematica'
// Tres tamaños: normal, grande y muy grande. Escalan toda la letra porque el diseño usa rem (ver «data-texto» en index.css).
export const TAMANOS = [
  { id: 'normal', label: 'normal' },
  { id: 'grande', label: 'grande' },
  { id: 'muygrande', label: 'muy grande' },
]
export const siguienteTamano = (id) => TAMANOS[(Math.max(0, TAMANOS.findIndex((t) => t.id === id)) + 1) % TAMANOS.length].id
const read = () => { try { const v = localStorage.getItem(KEY); return TAMANOS.some((t) => t.id === v) ? v : 'normal' } catch { return 'normal' } }

export function aplicarTamano(id, root = document.documentElement) {
  if (id === 'normal') root.removeAttribute('data-texto')
  else root.setAttribute('data-texto', id)
}

// Botón «A» de la barra: cada toque pasa al tamaño siguiente y se recuerda en este dispositivo (no usa la cuenta ni Firestore).
export default function TextSizeToggle() {
  const [tam, setTam] = useState(read)
  useEffect(() => { aplicarTamano(tam) }, [tam])
  const cambiar = () => {
    const next = siguienteTamano(tam)
    setTam(next)
    try { localStorage.setItem(KEY, next) } catch { /* sin almacenamiento */ }
  }
  const actual = TAMANOS.find((t) => t.id === tam).label
  return (
    <button type="button" className="theme-toggle text-size" onClick={cambiar} data-tam={tam}
      aria-label={`Tamaño de letra: ${actual}. Tocá para cambiarlo`} title={`Tamaño de letra: ${actual}`}>
      <span aria-hidden="true"><small>A</small>A</span>
    </button>
  )
}
