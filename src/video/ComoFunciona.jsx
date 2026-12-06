import { useEffect, useId, useRef, useState } from 'react'
import { PantallaCompleta, GiraElCelular } from './PantallaCompleta'

const base = import.meta.env.BASE_URL
const SRC = {
  mp4: `${base}video/como-funciona.mp4`,
  webm: `${base}video/como-funciona.webm`,
  poster: `${base}video/como-funciona-poster.webp`,
}
const TEXTO = 'Esta plataforma no reemplaza la intensificación en el aula: es una herramienta de ayuda para llevarla a cabo de la mejor manera. Ingresás con tu email, elegís tu curso, sección y cuatrimestre, resolvés ejercicios con corrección y paso a paso, ves tu avance (y tu avatar recupera el color con cada acierto), descargás los exámenes y podés seguir desde otro dispositivo, en modo claro u oscuro.'
const svg = { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }

// Ventana con el video de 60 s. Se abre con un toque (así el navegador deja reproducir con sonido) y no se
// descarga hasta entonces. Escape, la «X» o tocar afuera la cierran; el foco vuelve al botón que la abrió.
function VideoDialog({ onClose }) {
  const root = useRef(null)
  const close = useRef(null)
  const video = useRef(null)
  const titleId = useId()
  const textId = useId()

  useEffect(() => {
    const opener = document.activeElement
    close.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key !== 'Tab') return
      const nodes = [...root.current.querySelectorAll('button, video')]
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

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={root} className="vdialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="vdialog-head">
          <h2 id={titleId}>¿Cómo funciona?</h2>
          <span className="vdialog-actions">
            <PantallaCompleta boxRef={video} videoRef={video} />
            <button ref={close} type="button" className="btn ghost small" onClick={onClose}>Cerrar</button>
          </span>
        </div>
        <GiraElCelular />
        <video ref={video} className="vdialog-video" controls autoPlay playsInline poster={SRC.poster} aria-describedby={textId}>
          <source src={SRC.webm} type="video/webm" />
          <source src={SRC.mp4} type="video/mp4" />
          Tu navegador no puede reproducir el video.
        </video>
        <p className="vdialog-note">Es una ayuda para la intensificación: no la reemplaza. El aula sigue siendo el lugar principal.</p>
        <p id={textId} className="sr-only">{TEXTO}</p>
      </div>
    </div>
  )
}

// Botón flotante de la portada: «Mirá el video».
export default function ComoFunciona() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="fab" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <svg {...svg}><circle cx="12" cy="12" r="9" /><path d="M10 8.5l5.5 3.5-5.5 3.5z" /></svg>
        Mirá el video
      </button>
      {open && <VideoDialog onClose={() => setOpen(false)} />}
    </>
  )
}
