import { useState } from 'react'
import { Visor } from './TarjetaVideo'
import { VIDEOS_TEMAS, videosVisibles } from './temasData'
import { mmss } from './capitulos'
import { marcarVisto, useVisto } from './visto'

const Play = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
  </svg>
)

const Check = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)

function VisorDe({ v, onClose }) {
  const a = v.archivos
  return <Visor onClose={onClose} onVisto={() => marcarVisto(v.id)} video={{ titulo: v.titulo, marca: v.marca, capitulos: v.capitulos, transcripcion: v.transcripcion, archivos: { poster: a.poster, thumb: a.thumb, webm: a.webm, sd: a.mp4, hd: a.hd } }} />
}

function TarjetaTema({ v: x, onAbrir }) {
  const visto = useVisto(x.id)
  return (
    <button type="button" className="tile tile-video" aria-haspopup="dialog" onClick={onAbrir}>
      <span className="tv-thumb">
        <img src={x.archivos.thumb} alt="" width="320" height="180" loading="lazy" decoding="async" />
        <span className="tv-play"><Play /></span>
        {visto && <span className="tv-visto"><Check />Visto</span>}
      </span>
      <span className="tv-text">
        <span className="tv-title">{x.titulo} <mark>{x.marca}</mark></span>
        <span className="tv-meta">Video de {mmss(x.duracion)}</span>
        <span className="tv-cta">{visto ? 'Ver de nuevo' : 'Ver el video'}</span>
      </span>
    </button>
  )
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
      <h2 id="videos-temas">Videos de síntesis<em>Repasos cortos de cada cuatrimestre</em></h2>
      <div className="tiles tight tv-grid">
        {delCurso.map((x) => <TarjetaTema key={x.id} v={x} onAbrir={() => setAbierto(x.id)} />)}
      </div>
      {v && <VisorDe v={v} onClose={() => setAbierto(null)} />}
    </section>
  )
}

// Botones dentro de cada cuatrimestre: uno por video de ese cuatrimestre, sin tener que buscarlos arriba.
// Con varios videos (uno por tema), cada botón lleva el nombre del tema, que es el final del título.
function BotonDeVideo({ v, unico }) {
  const [abierto, setAbierto] = useState(false)
  const visto = useVisto(v.id)
  const tema = v.titulo.split(' · ').at(-1)
  const texto = unico
    ? (visto ? 'Ver de nuevo el video de este cuatrimestre' : 'Ver el video de este cuatrimestre')
    : (visto ? `Ver de nuevo: ${tema}` : `Ver el video: ${tema}`)
  return (
    <>
      <button type="button" className="tv-term-btn" aria-haspopup="dialog" onClick={() => setAbierto(true)}>
        <Play /><span>{texto}</span><small>{visto ? <><Check /> Visto</> : mmss(v.duracion)}</small>
      </button>
      {abierto && <VisorDe v={v} onClose={() => setAbierto(false)} />}
    </>
  )
}

export function VideoDelCuatrimestre({ curso, cuatrimestre, lista = VIDEOS_TEMAS }) {
  const videos = videosVisibles({ curso, cuatrimestre: Number(cuatrimestre) }, lista)
  if (!videos.length) return null
  return (
    <div className="tv-term no-print">
      {videos.map((v) => <BotonDeVideo key={v.id} v={v} unico={videos.length === 1} />)}
    </div>
  )
}
