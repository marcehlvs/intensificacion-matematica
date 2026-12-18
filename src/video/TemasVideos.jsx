import { useState } from 'react'
import { Visor } from './TarjetaVideo'
import { VIDEOS_TEMAS, videosVisibles } from './temasData'
import { mmss } from './capitulos'

// Videos de síntesis por tema, filtrables por cuatrimestre. No muestra nada si no hay videos con la bandera `visible` encendida.
export default function TemasVideos({ curso, lista = VIDEOS_TEMAS }) {
  const [cuatri, setCuatri] = useState(null)
  const [abierto, setAbierto] = useState(null)
  const delCurso = videosVisibles({ curso }, lista)
  if (!delCurso.length) return null
  const cuatrimestres = [...new Set(delCurso.map((v) => v.cuatrimestre))].sort()
  const mostrar = delCurso.filter((v) => cuatri == null || v.cuatrimestre === cuatri)
  const v = delCurso.find((x) => x.id === abierto)
  return (
    <section className="section no-print" aria-labelledby="videos-temas">
      <h2 id="videos-temas">Videos de síntesis<em>Un repaso corto de cada cuatrimestre</em></h2>
      {cuatrimestres.length > 1 && (
        <div className="stack" role="group" aria-label="Filtrar por cuatrimestre">
          <button type="button" className="btn small ghost" aria-pressed={cuatri == null} onClick={() => setCuatri(null)}>Todos</button>
          {cuatrimestres.map((c) => (
            <button key={c} type="button" className="btn small ghost" aria-pressed={cuatri === c} onClick={() => setCuatri(c)}>{c === 1 ? '1.er' : `${c}.º`} cuatrimestre</button>
          ))}
        </div>
      )}
      <div className="tiles tight">
        {mostrar.map((x) => (
          <button key={x.id} type="button" className="tile" aria-haspopup="dialog" onClick={() => setAbierto(x.id)}>
            <h3>{x.titulo}</h3>
            <p>Video de {mmss(x.duracion)} · {x.capitulos.length} temas</p>
            <span className="cta">Ver el video</span>
          </button>
        ))}
      </div>
      {v && <Visor video={{ titulo: v.titulo, marca: v.marca, capitulos: v.capitulos, transcripcion: v.transcripcion, archivos: { poster: v.archivos.poster, thumb: v.archivos.thumb, webm: v.archivos.webm, sd: v.archivos.mp4, hd: v.archivos.hd } }} onClose={() => setAbierto(null)} />}
    </section>
  )
}
