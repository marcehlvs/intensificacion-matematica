// Animación de apertura: solo en la app instalada, una vez por sesión. Se saltea tocando y nunca traba el ingreso.
import { useEffect, useState } from 'react'

function corresponde() {
  try {
    if (!window.matchMedia('(display-mode: standalone)').matches && !window.navigator.standalone) return false
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || sessionStorage.getItem('splash')) return false
    sessionStorage.setItem('splash', '1')
    return true
  } catch { return false }
}

export default function Splash({ skip }) {
  const [ver, setVer] = useState(() => !skip && corresponde())
  const cerrar = () => setVer(false)
  useEffect(() => {
    if (!ver) return
    const t = setTimeout(() => setVer(false), 9000)
    return () => clearTimeout(t)
  }, [ver])
  if (!ver) return null
  return (
    <button type="button" className="splash" onClick={cerrar} aria-label="Saltar la animación">
      <video src="./video/apertura.mp4" autoPlay muted playsInline onEnded={cerrar} onError={cerrar} />
    </button>
  )
}
