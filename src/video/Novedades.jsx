import TarjetaVideo from './TarjetaVideo'
import { CAPITULOS, DURACION, TRANSCRIPCION } from './novedadesData'

const base = import.meta.env.BASE_URL
const VIDEO = {
  titulo: 'Novedades', marca: 'en el sitio',
  nombre: 'Novedades en el sitio', ver: 'Ver las novedades del sitio', ocultar: 'Ocultar las novedades por ahora',
  duracion: DURACION, capitulos: CAPITULOS, transcripcion: TRANSCRIPCION,
  archivos: {
    poster: `${base}novedades/novedades-poster.webp`,
    thumb: `${base}novedades/novedades-thumb.webp`,
    sd: `${base}novedades/novedades-720.mp4`,
    hd: `${base}novedades/novedades-1080.mp4`,
  },
}

// El video de Mis cursos.
export default function Novedades() {
  return <TarjetaVideo video={VIDEO} />
}
