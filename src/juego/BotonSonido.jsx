// Botón para silenciar o activar los efectos del juego.
import { useSyncExternalStore } from 'react'
import { sonidoActivo, suscribirSonido, cambiarSonido } from './sonido'

export default function BotonSonido({ className = '' }) {
  const on = useSyncExternalStore(suscribirSonido, sonidoActivo)
  return (
    <button type="button" className={`sonido-btn ${className}`} aria-pressed={on} aria-label="Sonido del juego"
      title={on ? 'Silenciar' : 'Activar sonido'} onClick={(e) => { cambiarSonido(!on); e.currentTarget.blur() }}>
      <span aria-hidden="true">{on ? '🔊' : '🔇'}</span>
    </button>
  )
}
