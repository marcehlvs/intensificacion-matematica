import { useState } from 'react'
import { Visor } from './TarjetaVideo'
import { VIDEOS_TEMAS, videosVisibles } from './temasData'
import { mmss } from './capitulos'

const Play = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
  </svg>
)

function VisorDe({ v, onClose }) {
  const a = v.archivos
  return <Visor onClose={onClose} video={{ titulo: v.titulo, marca: v.marca, capitulos: v.capitulos, transcripcion: v.transcripcion, archivos: { poster: a.poster, thumb: a.thumb, webm: a.webm, sd: a.mp4, hd: a.hd } }} />
}

// Videos de síntesis por tema: una tarjeta con miniatura por cuatrimestre, arriba de las actividades.
// No muestra nada si no hay videos con la bandera `visible` encendida.
export default function TemasVideos({ curso, lista = VIDEOS_TEMAS }) {
  const [abierto, setAbierto] = useState(null)
  const delCurso = videosVisibles({ curso }, lista).sort((a, b) => a.cuatrimestre - b.cuatrimestre)
  if (!delCurso.length) return null
  const v = delCurso.find((x) => x.id === abierto)
  return (
    <section className="section no-print" aria-labelledby="videos-temas">
      <h2 id="videos-temas">Videos de síntesis<em>Un repaso corto de cada cuatrimestre</em></h2>
      <div className="tiles tight">
        {delCurso.map((x) => (
          <button key={x.id} type="button" className="tile tile-video" aria-haspopup="dialog" onClick={() => setAbierto(x.id)}>
            <span className="tv-thumb">
              <img src={x.archivos.thumb} alt="" width="320" height="180" loading="lazy" decoding="async" />
              <span className="tv-play"><Play /></span>
            </span>
            <span className="tv-text">
              <span className="tv-title">{x.titulo} <mark>{x.marca}</mark></span>
              <span className="tv-meta">Video de {mmss(x.duracion)} · {x.capitulos.length} temas</span>
              <span className="tv-cta">Ver el video</span>
            </span>
          </button>
        ))}
      </div>
      {v && <VisorDe v={v} onClose={() => setAbierto(null)} />}
    </section>
  )
}

// Botón dentro de cada cuatrimestre: abre el video de ese cuatrimestre sin tener que buscarlo arriba.
export function VideoDelCuatrimestre({ curso, cuatrimestre, lista = VIDEOS_TEMAS }) {
  const [abierto, setAbierto] = useState(false)
  const v = videosVisibles({ curso, cuatrimestre: Number(cuatrimestre) }, lista)[0]
  if (!v) return null
  return (
    <div className="tv-term no-print">
      <button type="button" className="tv-term-btn" aria-haspopup="dialog" onClick={() => setAbierto(true)}>
        <Play /><span>Ver el video de este cuatrimestre</span><small>{mmss(v.duracion)}</small>
      </button>
      {abierto && <VisorDe v={v} onClose={() => setAbierto(false)} />}
    </div>
  )
}
