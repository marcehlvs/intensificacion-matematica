// Armario del personaje del mapa: vista previa y objetos para ponerse o sacarse. Los que faltan muestran cómo ganarlos.
import { useEffect, useRef, useState } from 'react'
import { OBJETOS, MAX_PUESTOS } from './objetos'
import { drawHero } from './sprites'

const EMOJI = { casco: '🪖', anteojos: '🕶️', escudo: '🛡️', espada: '🗡️', capa: '🦸', corona: '👑' }

export default function Armario({ art, ganados, puestos, onAlternar, abierto }) {
  const canvas = useRef(null)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const c = canvas.current
    if (!c || !art) return
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, c.width, c.height)
    drawHero(ctx, art, 20, 39, 'down', 0, false, 1, puestos)
  }, [art, puestos.join()])

  const nombres = OBJETOS.filter((o) => puestos.includes(o.id)).map((o) => o.nombre)
  return (
    <details className="juego-details" open={abierto}>
      <summary className="juego-h2">Objetos del personaje ({ganados.length}/{OBJETOS.length})</summary>
      <div className="armario">
        {art && <canvas ref={canvas} className="armario-vista" width={40} height={41} role="img"
          aria-label={nombres.length ? `Tu personaje lleva: ${nombres.join(', ')}` : 'Tu personaje, sin objetos puestos'} />}
        <p className="armario-cuenta" role="status">Puestos: <b>{puestos.length}/{MAX_PUESTOS}</b>{aviso ? ` · ${aviso}` : ''}</p>
        <ul className="armario-lista">
          {OBJETOS.map((o) => {
            const tiene = ganados.includes(o.id), puesto = puestos.includes(o.id)
            return tiene ? (
              <li key={o.id}>
                <button type="button" className={`btn small${puesto ? '' : ' ghost'}`} aria-pressed={puesto} onClick={() => setAviso(onAlternar(o.id) === false ? `Ya llevás ${MAX_PUESTOS} objetos: sacá uno para poner ${o.nombre.toLowerCase()}.` : '')}>
                  {EMOJI[o.id]} {o.nombre} · {puesto ? 'puesto (sacar)' : 'guardado (poner)'}
                </button>
              </li>
            ) : (
              <li key={o.id} className="armario-bloqueado"><b>🔒 {o.nombre}</b><small>{o.como}</small></li>
            )
          })}
        </ul>
      </div>
    </details>
  )
}
