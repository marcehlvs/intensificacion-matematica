// Armario del personaje del mapa: vista previa y objetos para ponerse o sacarse, en fichas chicas (un ícono por objeto).
// Los que faltan se ven con un candado; al tocarlos dicen cómo ganarlos.
import { useEffect, useRef, useState } from 'react'
import { OBJETOS, MAX_PUESTOS } from './objetos'
import { drawHero } from './sprites'

const EMOJI = { casco: '🪖', escudo: '🛡️', hacha: '🪓', capa: '🦸', espadafuego: '🔥' }

export default function Armario({ art, ganados, puestos, onAlternar, abierto }) {
  const canvas = useRef(null)
  const [aviso, setAviso] = useState('')

  const esc = art?.s || 1, hd = !!art?.hd

  useEffect(() => {
    const c = canvas.current
    if (!c || !art) return
    const ctx = c.getContext('2d')
    ctx.setTransform(esc, 0, 0, esc, 0, 0)
    ctx.imageSmoothingEnabled = hd
    if (hd) ctx.imageSmoothingQuality = 'high'
    ctx.clearRect(0, 0, 48, 49)
    drawHero(ctx, art, 24, 47, 'down', 0, false, puestos)
  }, [art, puestos.join(), esc, hd])

  const nombres = OBJETOS.filter((o) => puestos.includes(o.id)).map((o) => o.nombre)
  const proximo = OBJETOS.find((o) => !ganados.includes(o.id))
  const sugerencia = proximo ? `Próximo: ${proximo.nombre}. ${proximo.como}` : '¡Ganaste todos los objetos!'
  return (
    <details className="juego-details" open={abierto}>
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
