import { enterFullscreen, puedePantallaCompleta, useCelularParado } from './pantalla'

const svg = { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }

// Botón «Pantalla completa». «boxRef» es lo que se agranda (el video, o el cuadro que lo contiene).
export function PantallaCompleta({ boxRef, videoRef, className = 'btn ghost small' }) {
  if (!puedePantallaCompleta()) return null
  return (
    <button type="button" className={className} onClick={() => enterFullscreen(boxRef.current, videoRef.current)}>
      <svg {...svg}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
      Pantalla completa
    </button>
  )
}

// Aviso solo para el celular parado: invita a girarlo.
export function GiraElCelular() {
  if (!useCelularParado()) return null
  return (
    <p className="girar" role="note">
      <svg {...svg}><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M20 8a8 8 0 0 1-3 12M4 16a8 8 0 0 1 3-12" /></svg>
      Girá el celular para verlo más grande.
    </p>
  )
}
