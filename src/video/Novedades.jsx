import { useEffect, useId, useRef, useState } from 'react'
import { PantallaCompleta } from './PantallaCompleta'
import { useCelularParado } from './pantalla'
import { CAPITULOS, DURACION, TRANSCRIPCION, capituloActivo, mmss } from './novedadesData'

const base = import.meta.env.BASE_URL
const ARCHIVOS = {
  poster: `${base}novedades/novedades-poster.webp`,
  thumb: `${base}novedades/novedades-thumb.webp`,
  sd: `${base}novedades/novedades-720.mp4`,
  hd: `${base}novedades/novedades-1080.mp4`,
}
const svg = { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }
const Play = () => <svg {...svg} fill="currentColor" stroke="none"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>

// Ventana con el video. Se abre con un toque (así el navegador deja reproducir con sonido) y el video no se descarga hasta
// entonces: en pantallas grandes se baja la versión de 1080 px y en el resto la de 720 px. Escape, «Cerrar» o tocar afuera la cierran.
function Visor({ onClose }) {
  const root = useRef(null)
  const close = useRef(null)
  const video = useRef(null)
  const titleId = useId()
  const textId = useId()
  const [error, setError] = useState(false)
  const [actual, setActual] = useState(-1)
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
    v.currentTime = CAPITULOS[i].t
    v.play?.().catch(() => {})
  }

  return (
    <div className="overlay nov-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={root} className="nov-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="nov-head">
          <h2 id={titleId}>Novedades <mark>en el sitio</mark></h2>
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
            ref={video} className="nov-video" controls autoPlay playsInline preload="metadata" poster={ARCHIVOS.poster}
            src={hd ? ARCHIVOS.hd : ARCHIVOS.sd} aria-describedby={textId}
            onError={() => setError(true)} onTimeUpdate={(e) => setActual(capituloActivo(e.currentTarget.currentTime))}
          >
            Tu navegador no puede reproducir el video.
          </video>
        )}
        <nav aria-label="Temas del video">
          <ul className="nov-caps">
            {CAPITULOS.map((c, i) => (
              <li key={c.id}>
                <button type="button" className="nov-cap" aria-current={actual === i ? 'true' : undefined} aria-label={`${c.nombre}, desde ${mmss(c.t)}`} onClick={() => ir(i)} disabled={error}>
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <p id={textId} className="sr-only">{TRANSCRIPCION}</p>
      </div>
    </div>
  )
}

// Tarjeta flotante de Mis cursos: aparece cada vez que se entra a la sección. Se puede ocultar (queda un botón redondo)
// y vuelve a aparecer completa la próxima vez que se entra. El video nunca arranca solo.
export default function Novedades() {
  const [open, setOpen] = useState(false)
  const [oculto, setOculto] = useState(false)
  const mini = useRef(null)
  useEffect(() => { if (oculto) mini.current?.focus() }, [oculto])
  return (
    <>
      {oculto ? (
        <button ref={mini} type="button" className="nov-mini no-print" aria-haspopup="dialog" aria-label={`Ver las novedades del sitio, video de ${DURACION} segundos`} onClick={() => setOpen(true)}>
          <Play />
        </button>
      ) : (
        <div className="nov-card no-print" role="group" aria-label="Novedades en el sitio">
          <button type="button" className="nov-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <img className="nov-thumb" src={ARCHIVOS.thumb} alt="" width="96" height="54" />
            <span className="nov-text">
              <strong className="nov-title">Novedades <mark>en el sitio</mark></strong>
              <span className="nov-meta">Video de {DURACION} s · {CAPITULOS.length} temas</span>
            </span>
          </button>
          <button type="button" className="nov-x" aria-label="Ocultar las novedades por ahora" onClick={() => setOculto(true)}>
            <svg {...svg}><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      )}
      {open && <Visor onClose={() => setOpen(false)} />}
    </>
  )
}
