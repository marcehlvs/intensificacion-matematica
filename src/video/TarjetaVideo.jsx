import { useEffect, useId, useRef, useState } from 'react'
import { PantallaCompleta } from './PantallaCompleta'
import { useCelularParado } from './pantalla'
import { capituloActivo, mmss } from './capitulos'
import { llegoAlFinal } from './visto'

const svg = { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }
const Play = () => <svg {...svg} fill="currentColor" stroke="none"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>

// Ventana con el video. Se abre con un toque (así el navegador deja reproducir con sonido) y el video no se descarga hasta
// entonces: en pantallas grandes se baja la versión de 1080 px y en el resto la de 720 px. Escape, «Cerrar» o tocar afuera la cierran.
export function Visor({ video: v_, onClose, onVisto }) {
  const { titulo, marca, archivos, capitulos, transcripcion } = v_
  const root = useRef(null)
  const close = useRef(null)
  const video = useRef(null)
  const titleId = useId()
  const textId = useId()
  const [error, setError] = useState(false)
  const [actual, setActual] = useState(-1)
  const marcado = useRef(false)
  const visto = () => { if (!marcado.current) { marcado.current = true; onVisto?.() } }
  const parado = useCelularParado()
  const [hd] = useState(() => globalThis.matchMedia?.('(min-width: 1100px)').matches ?? false)

  useEffect(() => {
    const opener = document.activeElement
    close.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key !== 'Tab') return
      const nodes = [...root.current.querySelectorAll('button, video[controls]')]
      const first = nodes[0], last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      opener?.focus?.()
    }
  }, [onClose])

  const ir = (i) => {
    const v = video.current
    if (!v) return
    v.currentTime = capitulos[i].t
    v.play?.().catch(() => {})
  }

  return (
    <div className="overlay nov-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={root} className="nov-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="nov-head">
          <h2 id={titleId}>{titulo} <mark>{marca}</mark></h2>
          <span className="nov-actions">
            <PantallaCompleta boxRef={video} videoRef={video} className="nov-btn line" />
            <button ref={close} type="button" className="nov-btn" onClick={onClose}>Cerrar</button>
          </span>
        </div>
        {parado && <p className="nov-girar" role="note">Girá el celular para verlo más grande.</p>}
        {error ? (
          <p className="nov-error" role="alert">No se pudo cargar el video. Revisá tu conexión y volvé a abrirlo.</p>
        ) : (
          <video
            ref={video} className="nov-video" controls autoPlay playsInline preload="metadata" poster={archivos.poster}
            aria-describedby={textId}
            onError={() => setError(true)} onTimeUpdate={(e) => { setActual(capituloActivo(e.currentTarget.currentTime, capitulos)); if (llegoAlFinal(e.currentTarget.currentTime, e.currentTarget.duration)) visto() }} onEnded={visto}
          >
            {archivos.webm && <source src={archivos.webm} type="video/webm" />}
            {/* El error se escucha en la última fuente: si falla, no quedó ninguna que sirva. */}
            <source src={hd && archivos.hd ? archivos.hd : archivos.sd} type="video/mp4" onError={() => setError(true)} />
            Tu navegador no puede reproducir el video.
          </video>
        )}
        <nav aria-label="Temas del video">
          <ul className="nov-caps">
            {capitulos.map((c, i) => (
              <li key={c.id}>
                <button type="button" className="nov-cap" aria-current={actual === i ? 'true' : undefined} aria-label={`${c.nombre}, desde ${mmss(c.t)}`} onClick={() => ir(i)} disabled={error}>
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <p id={textId} className="sr-only">{transcripcion}</p>
      </div>
    </div>
  )
}

// Tarjeta flotante (Mis cursos e Intensificación): aparece cada vez que se entra a la sección. Se puede ocultar (queda un botón redondo)
// y vuelve a aparecer completa la próxima vez que se entra. El video nunca arranca solo.
export default function TarjetaVideo({ video }) {
  const { titulo, marca, nombre, ocultar, ver, duracion, archivos, capitulos } = video
  const [open, setOpen] = useState(false)
  const [oculto, setOculto] = useState(false)
  const mini = useRef(null)
  useEffect(() => { if (oculto) mini.current?.focus() }, [oculto])
  return (
    <>
      {oculto ? (
        <button ref={mini} type="button" className="nov-mini no-print" aria-haspopup="dialog" aria-label={`${ver}, video de ${duracion} segundos`} onClick={() => setOpen(true)}>
          <Play />
        </button>
      ) : (
        <div className="nov-card no-print" role="group" aria-label={nombre}>
          <button type="button" className="nov-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <img className="nov-thumb" src={archivos.thumb} alt="" width="96" height="54" />
            <span className="nov-text">
              <strong className="nov-title">{titulo} <mark>{marca}</mark></strong>
              <span className="nov-meta">Video de {duracion} s · {capitulos.length} temas</span>
            </span>
          </button>
          <button type="button" className="nov-x" aria-label={ocultar} onClick={() => setOculto(true)}>
            <svg {...svg}><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      )}
      {open && <Visor video={video} onClose={() => setOpen(false)} />}
    </>
  )
}
