import TarjetaVideo from './TarjetaVideo'
import { ARCHIVOS, CAPITULOS, DURACION, TEXTO } from './comoFuncionaData'

const VIDEO = {
  titulo: 'Mirá', marca: 'el video',
  nombre: 'Mirá el video: cómo funciona', ver: 'Ver cómo funciona', ocultar: 'Ocultar el video por ahora',
  duracion: DURACION, capitulos: CAPITULOS, transcripcion: TEXTO,
  archivos: { poster: ARCHIVOS.poster, thumb: ARCHIVOS.thumb, webm: ARCHIVOS.webm, sd: ARCHIVOS.mp4 },
}

// El video de Intensificación, con el mismo estilo que el de Mis cursos.
export default function ComoFuncionaTarjeta() {
  return <TarjetaVideo video={VIDEO} />
}
