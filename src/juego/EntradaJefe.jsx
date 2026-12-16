// Entrada del jefe: pantalla corta que aparece al abrir el desafío del Examen 1, antes del duelo.
// Se muestra una vez por sesión y por actividad, dura unos 10 s (el texto aparece escalonado, con tiempo para leerlo), se puede saltar y respeta «reducir movimiento».
import { useEffect, useRef } from 'react'
import { VIL_W, VIL_H, drawGuardian } from './sprites'
import { POSE, MIN_APROBADO } from './mapa'
import { genero } from './cursos'
import { sonar } from './sonido'

const DURACION = 10000 // ms hasta que se cierra sola (con movimiento normal): da tiempo a leer sin apuro
const quieto = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function EntradaJefe({ guardian, art, onClose }) {
  const canvas = useRef(null)
  const boton = useRef(null)

  useEffect(() => {
    sonar('jefe')
    boton.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') { e.preventDefault(); boton.current?.focus() } // un solo botón: el foco no se escapa
    }
    window.addEventListener('keydown', onKey)
    const id = quieto() ? null : setTimeout(onClose, DURACION)
    return () => { window.removeEventListener('keydown', onKey); if (id) clearTimeout(id) }
  }, [onClose])

  const esc = art?.s || 1, hd = !!art?.hd
  const temaJefe = art?.ambiente === 'nieve' ? ' hielo' : art?.ambiente === 'cueva' ? ' cueva' : art?.ambiente === 'pantano' ? ' pantano' : art?.ambiente === 'volcan' ? ' volcan' : ''

  useEffect(() => {
    const c = canvas.current
    if (!c || !art?.vil) return
    const ctx = c.getContext('2d')
    ctx.setTransform(esc, 0, 0, esc, 0, 0)
    ctx.imageSmoothingEnabled = hd
    if (hd) ctx.imageSmoothingQuality = 'high'
    let t = 0, raf = 0
    const dibujar = () => {
      ctx.clearRect(0, 0, VIL_W, VIL_H)
      drawGuardian(ctx, art, guardian.fila, quieto() ? POSE.A : Math.floor(t / 14) % 2 ? POSE.ATAQUE : POSE.A, VIL_W / 2, VIL_H - 2)
      t += 1
      if (!quieto()) raf = requestAnimationFrame(dibujar)
    }
    dibujar()
    return () => cancelAnimationFrame(raf)
  }, [art, guardian, esc, hd])

  return (
    <div className={`jefe-entrada${temaJefe}`} role="dialog" aria-modal="true" aria-labelledby="jefe-titulo" onClick={onClose}>
      <div className="jefe-flash" aria-hidden="true" />
      <div className="jefe-cuerpo">
        {art?.vil
          ? <canvas ref={canvas} className={`jefe-sprite${hd ? ' hd' : ''}`} width={VIL_W * esc} height={VIL_H * esc} aria-hidden="true" />
          : <span className="jefe-sprite jefe-emoji" aria-hidden="true">🛡️</span>}
        <p className="jefe-rol">Guardián del Examen 1</p>
        <h2 id="jefe-titulo">¡{guardian.nombre}!</h2>
        <p className="jefe-texto">Tu puntaje en el examen {genero(guardian, 'lo')} debilita.</p>
        <p className="jefe-texto jefe-meta">Para vencer{genero(guardian, 'lo')} hacen falta <b>{MIN_APROBADO}/100</b> o más.</p>
        <button ref={boton} type="button" className="jefe-btn" onClick={(e) => { e.stopPropagation(); onClose() }}>Entrar al duelo</button>
        <span className="jefe-tiempo" aria-hidden="true" style={{ '--dur': `${DURACION}ms` }} />
      </div>
    </div>
  )
}
