// Cartel del resultado del jefe: aparece al ver el puntaje del Examen 1 y dice si se lo venció o no.
// No se cierra solo: el alumno elige (ver la corrección, volver al mapa o, si el jefe resistió, volver a intentar).
// Respeta «reducir movimiento» (sin animaciones) y mantiene el foco dentro del cartel.
import { useEffect, useRef } from 'react'
import { VIL_W, VIL_H, drawGuardian } from './sprites'
import { POSE, MIN_APROBADO, cartelJefe, poseCaida, sacudidaCaida } from './mapa'
import { MIN_FUEGO } from './objetos'
import { genero } from './cursos'
import useCaida from './useCaida'

export default function ResultadoJefe({ guardian, art, nota, onCerrar, onMapa, onReintentar }) {
  const canvas = useRef(null)
  const principal = useRef(null)
  const r = cartelJefe(nota)
  const caida = useCaida(r.vence, true) // parado → golpe → aturdido → al piso

  useEffect(() => {
    principal.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onCerrar()
      if (e.key === 'Tab') { // el foco da vueltas solo entre los botones del cartel
        const btns = [...document.querySelectorAll('.jefe-res button')]
        if (!btns.length) return
        const i = btns.indexOf(document.activeElement)
        e.preventDefault()
        btns[(i + (e.shiftKey ? btns.length - 1 : 1)) % btns.length].focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCerrar])

  const esc = art?.s || 1, hd = !!art?.hd

  useEffect(() => {
    const c = canvas.current
    if (!c || !art?.vil) return
    const ctx = c.getContext('2d')
    ctx.setTransform(esc, 0, 0, esc, 0, 0)
    ctx.imageSmoothingEnabled = hd
    if (hd) ctx.imageSmoothingQuality = 'high'
    ctx.clearRect(0, 0, VIL_W, VIL_H)
    const pose = !r.vence ? POSE.A : caida === null ? POSE.VENCIDO : poseCaida(caida)
    drawGuardian(ctx, art, guardian.fila, pose, VIL_W / 2, VIL_H - 2, { dx: caida === null ? 0 : sacudidaCaida(caida) })
  }, [art, guardian, r.vence, caida, esc, hd])

  return (
    <div className={`jefe-res ${r.vence ? 'gana' : 'resiste'}`} role="alertdialog" aria-modal="true" aria-labelledby="jefe-res-titulo" aria-describedby="jefe-res-texto">
      <div className="jefe-res-cuerpo">
        {art?.vil
          ? <canvas ref={canvas} className={`jefe-res-sprite${hd ? ' hd' : ''}`} width={VIL_W * esc} height={VIL_H * esc} aria-hidden="true" />
          : <span className="jefe-res-sprite jefe-res-emoji" aria-hidden="true">{r.vence ? '🏆' : '🛡️'}</span>}
        <p className="jefe-res-rol">{r.vence ? 'Examen 1 · vencido' : 'Examen 1 · no alcanzó'}</p>
        <h2 id="jefe-res-titulo">{r.vence ? `¡Venciste ${genero(guardian, 'al')} ${guardian.nombre}!` : `${genero(guardian, 'El')} ${guardian.nombre} resistió`}</h2>
        <p className="jefe-res-nota"><b>{nota}</b><small> / 100</small></p>
        <p id="jefe-res-texto" className="jefe-res-texto">
          {r.vence
            ? (r.fuego ? 'Ganaste la capa 🦸 y la espada de fuego 🔥.' : `Ganaste la capa 🦸. Con ${MIN_FUEGO}/100 o más, también la espada de fuego 🔥.`)
            : `Hacen falta ${MIN_APROBADO}/100 para vencer${genero(guardian, 'lo')}. Podés volver a intentar el mismo examen, en blanco.`}
        </p>
        {!r.vence && <p className="jefe-res-chico">Para tu docente cuenta tu primer examen; los reintentos son práctica.</p>}
        <div className="jefe-res-botones">
          {r.vence
            ? <>
              <button ref={principal} type="button" className="jefe-btn" onClick={onMapa}>Volver al mapa</button>
              <button type="button" className="jefe-btn sec" onClick={onCerrar}>Ver mi corrección</button>
            </>
            : <>
              <button ref={principal} type="button" className="jefe-btn" onClick={onReintentar}>Volver a intentar</button>
              <button type="button" className="jefe-btn sec" onClick={onCerrar}>Ver mi corrección</button>
              <button type="button" className="jefe-btn sec" onClick={onMapa}>Volver al mapa</button>
            </>}
        </div>
      </div>
    </div>
  )
}
