// Video «Modo aventura» (60 s). Se genera con scripts/video_aventura/ (ver README.md).
const base = import.meta.env.BASE_URL
export const ARCHIVOS = {
  mp4: `${base}video/aventura.mp4`,
  hd: `${base}video/aventura-1080.mp4`,
  webm: `${base}video/aventura.webm`,
  poster: `${base}video/aventura-poster.webp`,
  thumb: `${base}video/aventura-thumb.webp`,
}
export const DURACION = 60

// Segundo en que empieza cada tema del video.
export const CAPITULOS = [
  { id: 'puertas', t: 5, label: '01 Puertas', nombre: 'Puertas y guardianes' },
  { id: 'duelo', t: 11, label: '02 Duelo', nombre: 'El duelo' },
  { id: 'premios', t: 23, label: '03 Premios', nombre: 'Cofre y objetos' },
  { id: 'jefe', t: 35, label: '04 Jefe', nombre: 'El jefe final' },
  { id: 'puntaje', t: 44, label: '05 Puntaje', nombre: 'Tu puntaje' },
  { id: 'mundos', t: 49, label: '06 Mundos', nombre: 'Un mundo por curso' },
  { id: 'jugar', t: 55, label: '07 Jugar', nombre: 'Cómo entrar' },
]

export const TEXTO = 'Modo aventura: tu práctica de Matemática, hecha juego. Cada ejercicio es una puerta con su guardián. '
  + 'En el duelo, equivocarte no te quita nada; cada ítem comprobado bien es un golpe. Si pedís una pista al sabio, ese ítem no suma color al avatar. '
  + 'Al abrir puertas ganás objetos (aura, escudo, hacha) y el cofre guarda lo que te costó, para repasarlo. '
  + 'El jefe final es el Examen 1: su vida no baja mientras escribís y se lo vence con 60 o más; ganás la capa, y con 90 o más, la espada de fuego. '
  + 'Tu puntaje es el promedio entre la práctica (cuenta el primer intento) y el Examen 1; aprobás con 60 o más y venciendo al jefe. '
  + 'Hay un mundo para cada curso: 1.º Bosque, 2.º Cueva de cristales, 3.º Pantano encantado, 5.º Volcán y 6.º Torre helada. '
  + 'Elegí tu curso, girá el celular y tocá Jugar. No reemplaza la intensificación en el aula: te ayuda a prepararla.'
