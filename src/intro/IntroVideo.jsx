import { useEffect, useRef, useState } from 'react'
import Notice from '../shared/Notice'
import { PantallaCompleta, GiraElCelular } from '../video/PantallaCompleta'
import { exitFullscreen } from '../video/pantalla'

const base = import.meta.env.BASE_URL
const SRC = {
  mp4: `${base}intro/intensificacion-hero.mp4`,
  webm: `${base}intro/intensificacion-hero.webm`,
  poster: `${base}intro/intensificacion-poster.webp`,
}
const ALT = 'Matemática · Intensificación: un personaje en blanco y negro recupera el color con cada respuesta correcta en las prácticas, los exámenes y la acreditación del cuatrimestre.'
const svg = { viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }
const SoundOn = () => <svg {...svg}><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg>
const SoundOff = () => <svg {...svg}><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M17 9l5 6M22 9l-5 6" /></svg>

// Video de bienvenida antes del ingreso. Estados: loading → playing → ended; también blocked (el navegador no
// dejó reproducir solo), error (no cargó) y reducido (prefers-reduced-motion: solo el póster).
// Empieza sin sonido porque los navegadores no permiten el autoplay con audio; el botón lo activa.
export default function IntroVideo({ onEnter }) {
  const root = useRef(null)
  const video = useRef(null)
  const main = useRef(null)
  const stage = useRef(null)
  const reduced = useRef(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches).current
  const [status, setStatus] = useState(reduced ? 'ended' : 'loading')
  const [muted, setMuted] = useState(true)

  useEffect(() => { root.current?.focus() }, [])
  useEffect(() => {
    if (reduced) return
    video.current?.play().catch(() => setStatus((s) => (s === 'loading' ? 'blocked' : s)))
  }, [reduced])
  // Cuando aparece el botón principal (Ingresar o Reproducir), el foco pasa a él.
  useEffect(() => { if (status !== 'loading' && status !== 'playing') main.current?.focus() }, [status])

  const play = () => { video.current?.play().then(() => setStatus('playing'), () => setStatus('blocked')) }
  const replay = () => { const v = video.current; if (!v) return; v.currentTime = 0; play() }
  const skip = () => { video.current?.pause(); exitFullscreen(); setStatus('ended') }
  const toggleSound = () => { const v = video.current; if (v) v.muted = !muted; setMuted(!muted) }

  const live = status === 'loading' || status === 'playing'
  return (
    <div ref={root} className="intro" role="dialog" aria-modal="true" aria-labelledby="intro-title" tabIndex={-1}
      onKeyDown={(e) => { if (e.key === 'Escape' && live) skip() }}>
      <h1 id="intro-title" className="sr-only">Matemática · Intensificación</h1>
      <div ref={stage} className="intro-stage">
        {reduced
          ? <img src={SRC.poster} alt={ALT} />
          : (
            <video ref={video} autoPlay muted playsInline preload="auto" poster={SRC.poster} aria-label={ALT}
              onPlaying={() => setStatus('playing')} onEnded={() => { exitFullscreen(); setStatus('ended') }}>
              <source src={SRC.webm} type="video/webm" />
              <source src={SRC.mp4} type="video/mp4" onError={() => setStatus('error')} />
            </video>
          )}
        {status === 'loading' && <p className="intro-badge" role="status">Cargando video…</p>}
      </div>

      {status === 'error' && <div className="intro-note"><Notice tone="warn">No se pudo cargar el video. Podés ingresar igual.</Notice></div>}

      {status !== 'error' && <GiraElCelular />}

      <div className="intro-bar">
        {live && (
          <>
            <PantallaCompleta boxRef={stage} videoRef={video} />
            <button type="button" className="btn ghost" onClick={toggleSound}>
              {muted ? <SoundOff /> : <SoundOn />}{muted ? 'Activar sonido' : 'Silenciar'}
            </button>
            <button type="button" className="btn ghost" onClick={skip}>Saltar intro</button>
          </>
        )}
        {status === 'blocked' && (
          <>
            <button ref={main} type="button" className="btn intro-cta" onClick={play}>Reproducir</button>
            <button type="button" className="btn ghost" onClick={skip}>Saltar intro</button>
          </>
        )}
        {(status === 'ended' || status === 'error') && (
          <>
            <button ref={main} type="button" className="btn intro-cta" onClick={onEnter}>Ingresar</button>
            {status === 'ended' && !reduced && <button type="button" className="btn ghost" onClick={replay}>Ver de nuevo</button>}
          </>
        )}
      </div>
    </div>
  )
}
