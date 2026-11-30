// Avatar flotante: una ventanita chica que se puede arrastrar. Al tocarla se abre con el avance.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { STAGES, HEADS, headOf } from './rewards'
import { clamp, loadPosition, savePosition } from './position'

const src = (head, stage) => `${import.meta.env.BASE_URL}avatar/${headOf(head).folder}/e${stage}.jpg`

// Anteojos dibujados encima, en las mismas coordenadas que la imagen (1200 × 896).
// Con la capucha puesta las patillas son cortas: más afuera quedan detrás de la tela.
const TEMPLES = { corta: 'M494 276 L478 274 M699 275 L715 273', larga: 'M494 276 L455 270 M699 275 L737 269' }
const Glasses = ({ short }) => (
  <svg viewBox="0 0 1200 896" aria-hidden="true">
    <g fill="#ffffff" fillOpacity="0.12" stroke="#17161a" strokeWidth="6" strokeLinejoin="round">
      <rect x="494" y="262" width="82" height="50" rx="18" />
      <rect x="617" y="261" width="82" height="50" rx="18" />
    </g>
    <path d={`M576 278 Q596 268 617 277 ${short ? TEMPLES.corta : TEMPLES.larga}`} fill="none" stroke="#17161a" strokeWidth="6" strokeLinecap="round" />
  </svg>
)

const Art = ({ stage, glasses, head }) => (
  <span className="avatar-art">
    <img src={src(head, stage)} width="840" height="627" draggable="false"
      alt={stage ? `Personaje con ${stage} de ${STAGES.length} partes a color` : 'Personaje en blanco y negro'} />
    {glasses && <Glasses short={headOf(head).id === 'capucha'} />}
  </span>
)

const ARROWS = { ArrowLeft: [16, 0], ArrowRight: [-16, 0], ArrowUp: [0, 16], ArrowDown: [0, -16] }

export default function AvatarCard({ progress, glasses, onGlasses, head, onHead, typing }) {
  const { done, total, stage, next } = progress
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(loadPosition) // dónde la dejó
  const [shown, setShown] = useState(position) // dónde entra con el tamaño actual
  const box = useRef(null)
  const drag = useRef(null)
  const dragged = useRef(false)
  const first = useRef(done) // salta solo cuando suma un acierto

  const fit = (p) => (box.current ? clamp(p, { width: box.current.offsetWidth, height: box.current.offsetHeight },
    { width: document.documentElement.clientWidth, height: window.innerHeight }) : p)

  useLayoutEffect(() => { setShown(fit(position)) }, [position, open])
  useEffect(() => {
    const onResize = () => setShown(fit(position))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [position])

  const move = (p) => { const next_ = fit(p); setPosition(next_); setShown(next_); return next_ }
  const handle = {
    onPointerDown: (e) => {
      if (e.button > 0) return
      dragged.current = false
      drag.current = { x: e.clientX, y: e.clientY, from: shown, last: shown }
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    onPointerMove: (e) => {
      const d = drag.current
      if (!d) return
      const dx = e.clientX - d.x, dy = e.clientY - d.y
      if (!dragged.current && Math.hypot(dx, dy) < 6) return // un toque, no un arrastre
      dragged.current = true
      d.last = move({ right: d.from.right - dx, bottom: d.from.bottom - dy })
    },
    onPointerUp: () => {
      if (drag.current && dragged.current) savePosition(drag.current.last)
      drag.current = null
    },
    onPointerCancel: () => { drag.current = null },
    onKeyDown: (e) => {
      const step = ARROWS[e.key]
      if (!step) return
      e.preventDefault()
      savePosition(move({ right: shown.right + step[0], bottom: shown.bottom + step[1] }))
    },
    // Después de arrastrar, el navegador también avisa un clic: ese no abre ni cierra.
    onClick: (e) => { if (e.detail === 0 || !dragged.current) setOpen((o) => !o); dragged.current = false },
  }

  const view = (
    <section ref={box} className={`avatar ${open ? 'open' : ''} ${typing ? 'typing' : ''}`} style={{ right: shown.right, bottom: shown.bottom }} aria-label="Avatar">
      <button type="button" className="avatar-handle" aria-expanded={open} {...handle}
        aria-label={`Avatar: ${done} de ${total} ítems. ${open ? 'Tocá para achicarlo' : 'Tocá para ver el avance'}. Se puede arrastrar o mover con las flechas.`}>
        <span key={done} className={done > first.current ? 'avatar-pop' : undefined}><Art stage={stage} glasses={glasses} head={head} /></span>
        <span className="avatar-count" aria-hidden="true">{done}/{total}</span>
      </button>
      <p className="sr-only" role="status">{done} de {total} ítems.</p>
      {open && (
        <div className="avatar-panel">
          <p>
            <strong>{done} de {total} ítems.</strong>{' '}
            {next ? `${next.left === 1 ? 'Falta 1' : `Faltan ${next.left}`} para: ${next.name}.` : '¡Personaje completo!'}
          </p>
          <div className="avatar-heads" role="group" aria-label="En la cabeza">
            {HEADS.map((h) => (
              <button key={h.id} type="button" aria-pressed={headOf(head).id === h.id} onClick={() => onHead(h.id)}>{h.name}</button>
            ))}
          </div>
          <label className="avatar-opt"><input type="checkbox" checked={glasses} onChange={(e) => onGlasses(e.target.checked)} /> Anteojos</label>
          <p className="qpts">Prueba: lo ves solo vos. Arrastralo para cambiarlo de lugar.</p>
        </div>
      )}
    </section>
  )

  return typeof document === 'undefined' ? view : createPortal(view, document.body)
}
