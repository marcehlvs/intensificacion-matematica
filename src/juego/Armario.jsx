// Armario del personaje del mapa: vista previa y objetos para ponerse o sacarse, en fichas chicas (un ícono por objeto).
// Los que faltan se ven con un candado; al tocarlos dicen cómo ganarlos.
import { useEffect, useRef, useState } from 'react'
import { OBJETOS, MAX_PUESTOS } from './objetos'
import { drawHero } from './sprites'

const EMOJI = { aura: '✨', escudo: '🛡️', hacha: '🪓', capa: '🦸', espadafuego: '🔥' }

export default function Armario({ art, ganados, puestos, onAlternar, abierto }) {
  const canvas = useRef(null)
  const [aviso, setAviso] = useState('')

  const esc = art?.s || 1, hd = !!art?.hd

  // La vista previa solo tiene reloj mientras la ficha está abierta y hay algo animado puesto (aura o espada de fuego);
  // con «reducir movimiento» queda un brillo fijo.
  const [visible, setVisible] = useState(!!abierto)
  useEffect(() => setVisible(!!abierto), [abierto])
  const detalle = useRef(null)
  const animado = puestos.includes('aura') || puestos.includes('espadafuego')
  const sinMov = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    const c = canvas.current
    if (!c || !art) return
    const ctx = c.getContext('2d')
    const dibujar = (t) => {
      ctx.setTransform(esc, 0, 0, esc, 0, 0)
      ctx.imageSmoothingEnabled = hd
      if (hd) ctx.imageSmoothingQuality = 'high'
      ctx.clearRect(0, 0, 48, 49)
      drawHero(ctx, art, 24, 47, 'down', 0, false, puestos, true, { t, quieto: sinMov })
    }
    dibujar(0)
    if (!animado || sinMov || !visible) return undefined
    let raf, t0 = performance.now()
    const bucle = (now) => { if (!document.hidden) dibujar((now - t0) / 1000); raf = requestAnimationFrame(bucle) }
    raf = requestAnimationFrame(bucle)
    return () => cancelAnimationFrame(raf)
  }, [art, puestos.join(), esc, hd, animado, sinMov, visible])

  const nombres = OBJETOS.filter((o) => puestos.includes(o.id)).map((o) => o.nombre)
  const proximo = OBJETOS.find((o) => !ganados.includes(o.id))
  const sugerencia = proximo ? `Próximo: ${proximo.nombre}. ${proximo.como}` : '¡Ganaste todos los objetos!'
  return (
    <details ref={detalle} className="juego-details" open={abierto} onToggle={(e) => setVisible(e.currentTarget.open)}>
      <summary className="juego-h2">Objetos del personaje ({ganados.length}/{OBJETOS.length})</summary>
      <div className="armario">
        {art && <canvas ref={canvas} className={`armario-vista${hd ? ' hd' : ''}`} width={48 * esc} height={49 * esc} style={art?.suelo?.pasto?.[0] ? { backgroundColor: art.suelo.pasto[0] } : undefined} role="img"
          aria-label={nombres.length ? `Tu personaje lleva: ${nombres.join(', ')}` : 'Tu personaje, sin objetos puestos'} />}
        <ul className="armario-lista">
          {OBJETOS.map((o) => {
            const tiene = ganados.includes(o.id), puesto = puestos.includes(o.id)
            return tiene ? (
              <li key={o.id}>
                <button type="button" className={`armario-ficha${puesto ? ' puesto' : ''}`} aria-pressed={puesto} title={`${o.nombre} · ${puesto ? 'puesto (tocá para sacar)' : 'guardado (tocá para poner)'}`}
                  aria-label={`${o.nombre}: ${puesto ? 'puesto, tocá para sacar' : 'guardado, tocá para poner'}`}
                  onClick={() => setAviso(onAlternar(o.id) === false ? `Ya llevás ${MAX_PUESTOS} objetos: sacá uno para poner ${o.nombre.toLowerCase()}.` : '')}>
                  <span aria-hidden="true">{EMOJI[o.id]}</span>
                </button>
              </li>
            ) : (
              <li key={o.id}>
                <button type="button" className="armario-ficha bloqueado" title={`${o.nombre} · ${o.como}`} aria-label={`${o.nombre}, bloqueado. ${o.como}`}
                  onClick={() => setAviso(`${o.nombre}: ${o.como}`)}>
                  <span aria-hidden="true">🔒</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <p className="armario-cuenta" role="status">Puestos: <b>{puestos.length}/{MAX_PUESTOS}</b>. {aviso || sugerencia}</p>
    </details>
  )
}
