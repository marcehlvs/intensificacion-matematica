// Al ingresar: el alumno elige su personaje (si todavía no eligió). Después lo puede cambiar desde la ventanita del avatar.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { CHARACTERS } from './rewards'
import { Art } from './AvatarCard'

const FOCUSABLE = 'button:not([disabled])'

export default function AvatarChooser({ onPick, onLater }) {
  const ref = useRef(null)
  useEffect(() => {
    const opener = document.activeElement
    const root = ref.current
    root.querySelector(FOCUSABLE)?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onLater() }
      if (e.key !== 'Tab') return
      const nodes = [...root.querySelectorAll(FOCUSABLE)]
      const first = nodes[0], last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); opener?.focus?.() }
  }, [onLater])

  return createPortal(
    <div className="overlay">
      <div ref={ref} className="dialog chooser" role="dialog" aria-modal="true" aria-labelledby="chooser-title">
        <h2 id="chooser-title">Elegí tu personaje</h2>
        <p>Tu personaje va a ir mejorando: empieza en blanco y negro y gana color a medida que resolvés ejercicios. Lo podés cambiar cuando quieras.</p>
        <div className="chooser-grid">
          {CHARACTERS.map((c) => (
            <button key={c.id} type="button" className="chooser-card" onClick={() => onPick(c.id)}>
              <Art stage={0} reward={{ character: c.id }} zoom />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
        <div className="drow"><button type="button" className="btn ghost" onClick={onLater}>Elegir después</button></div>
      </div>
    </div>,
    document.body,
  )
}
