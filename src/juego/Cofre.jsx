// Cofre de repaso: muestra los ítems que costaron al 1.er intento, con la pista del sabio. Es solo repaso.
import { useEffect, useRef } from 'react'
import Rich from '../shared/Rich'
import { pistaDe } from './pistas'

export default function Cofre({ cofre, actividad, onClose, onRepasar }) {
  const primero = useRef(null)
  const ultimo = useRef(null)

  useEffect(() => {
    primero.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') { // el foco se queda entre los dos botones
        const a = document.activeElement
        if (e.shiftKey && a === primero.current) { e.preventDefault(); ultimo.current?.focus() }
        else if (!e.shiftKey && a === ultimo.current) { e.preventDefault(); primero.current?.focus() }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="cofre-fondo" role="dialog" aria-modal="true" aria-labelledby="cofre-titulo" onClick={onClose}>
      <div className="cofre-caja" onClick={(e) => e.stopPropagation()}>
        <h2 id="cofre-titulo">📦 Cofre de repaso</h2>
        <p className="cofre-sub">Ejercicio {cofre.n}{cofre.titulo ? `: ${cofre.titulo}` : ''}</p>
        <p>Estos ítems te costaron al primer intento. Después los resolviste bien: acá va una pista para que te queden.</p>
        <ul className="cofre-lista">
          {cofre.items.map((id) => {
            const pista = pistaDe(actividad, id)
            return (
              <li key={id}>
                <b>Ítem {id}</b>
                <span>{pista ? <Rich text={pista} /> : 'Volvé a mirarlo con calma y fijate en qué paso te trabaste.'}</span>
              </li>
            )
          })}
        </ul>
        <small className="cofre-nota">Es solo repaso: tu puntaje no cambia.</small>
        <div className="cofre-botones">
          <button ref={primero} type="button" className="btn small" onClick={onRepasar}>Repasar el ejercicio</button>
          <button ref={ultimo} type="button" className="btn ghost small" onClick={onClose}>Seguir caminando</button>
        </div>
      </div>
    </div>
  )
}
