// Video «¿Cómo funciona?» (60 s): lo usan el botón de la portada y la tarjeta de Intensificación.
const base = import.meta.env.BASE_URL
export const ARCHIVOS = {
  mp4: `${base}video/como-funciona.mp4`,
  webm: `${base}video/como-funciona.webm`,
  poster: `${base}video/como-funciona-poster.webp`,
  thumb: `${base}video/como-funciona-thumb.webp`,
}
export const DURACION = 60

// Segundo en que empieza cada tema del video.
export const CAPITULOS = [
  { id: 'aula', t: 9.5, label: '01 El aula', nombre: 'El aula y la plataforma' },
  { id: 'ingreso', t: 15.3, label: '02 Ingreso', nombre: 'Ingreso y perfil' },
  { id: 'curso', t: 21.3, label: '03 Tu curso', nombre: 'Elegir el curso' },
  { id: 'practica', t: 25, label: '04 Práctica', nombre: 'Práctica con paso a paso' },
  { id: 'avatar', t: 36.5, label: '05 Avatar', nombre: 'Tu avatar' },
  { id: 'examen', t: 41.3, label: '06 Examen', nombre: 'Examen y puntaje' },
  { id: 'progreso', t: 45.9, label: '07 Progreso', nombre: 'Mi progreso' },
  { id: 'dispositivos', t: 51.8, label: '08 Celular', nombre: 'Seguir en otro dispositivo' },
]

export const TEXTO = 'Esta plataforma no reemplaza la intensificación en el aula: es una herramienta de ayuda para llevarla a cabo de la mejor manera. Ingresás con tu email, elegís tu curso, sección y cuatrimestre, resolvés ejercicios con corrección y paso a paso, ves tu avance (y tu avatar recupera el color con cada acierto), descargás los exámenes y podés seguir desde otro dispositivo, en modo claro u oscuro.'
