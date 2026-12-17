import TarjetaVideo from './TarjetaVideo'
import { ARCHIVOS, CAPITULOS, DURACION, TEXTO } from './aventuraData'

const VIDEO = {
  titulo: 'Nuevo:', marca: 'modo aventura',
  nombre: 'Nuevo: video del modo aventura', ver: 'Ver cómo se juega', ocultar: 'Ocultar el video por ahora',
  duracion: DURACION, capitulos: CAPITULOS, transcripcion: TEXTO,
  archivos: { poster: ARCHIVOS.poster, thumb: ARCHIVOS.thumb, webm: ARCHIVOS.webm, sd: ARCHIVOS.mp4, hd: ARCHIVOS.hd },
}

// Se muestra en la página del curso solo cuando ese curso tiene modo aventura y quien mira puede verlo (ver Intensificacion.jsx).
export default function AventuraTarjeta() {
  return <TarjetaVideo video={VIDEO} />
}
