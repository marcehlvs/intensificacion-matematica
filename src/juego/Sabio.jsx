// El sabio: aparece en un ítem mal comprobado y, si se lo piden, da una pista (nunca la respuesta).
import { useState } from 'react'
import Rich from '../shared/Rich'

// Pixel art propio dibujado por código: cada letra es un cuadradito.
const DIBUJO = [
  '.....oo.....',
  '....oppo....',
  '...opyppo...',
  '..opppppo...',
  'ooooooooooo.',
  '..occccco...',
  '..owcocwo.o.',
  '..wwwwwww.y.',
  '..owwwwwo.m.',
  '.oppwwwppom.',
  '.opppwppppm.',
  'oppppppppom.',
  'ooooooooooo.',
]
const COLOR = { o: '#141a2b', p: '#3949ab', y: '#ffd54f', c: '#f2c29b', w: '#f4f4f8', m: '#8d5a34' }

function Retrato() {
  return (
    <svg className="sabio-img" viewBox="0 0 12 13" shapeRendering="crispEdges" aria-hidden="true">
      {DIBUJO.flatMap((fila, y) => [...fila].map((l, x) => COLOR[l] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLOR[l]} />))}
    </svg>
  )
}

// wrong: el ítem está comprobado y mal · solved: ya está bien · onHelp: avisa que se pidió ayuda.
export default function Sabio({ pista, wrong, solved, onHelp }) {
  const [pedida, setPedida] = useState(false)
  if (!pista || solved || !(wrong || pedida)) return null
  if (!pedida) {
    return (
      <button type="button" className="sabio-pedir" onClick={() => { setPedida(true); onHelp() }}>
        <Retrato /><span>Pedir una pista al sabio</span>
      </button>
    )
  }
  return (
    <div className="sabio-pista" role="status">
      <Retrato />
      <div>
        <p><b>El sabio:</b> <Rich text={pista} /></p>
        <small>Con pista, este ítem ya no suma color al avatar. Tu puntaje no cambia.</small>
      </div>
    </div>
  )
}
