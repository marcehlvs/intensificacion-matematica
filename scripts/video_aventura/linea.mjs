// Línea de tiempo del video «Modo aventura»: la comparten el dibujo (escenas.js) y el audio (audio.py).
export const FPS = 30
export const DURACION = 60
export const ESCENAS = [
  ['inicio', 0, 5], ['puertas', 5, 11], ['duelo', 11, 23], ['puerta', 23, 27], ['cofre', 27, 31],
  ['objetos', 31, 35], ['jefe', 35, 44], ['puntaje', 44, 49], ['mundos', 49, 55], ['celular', 55, 60],
]
// [segundo, efecto de src/juego/sonido.js]
export const SONIDOS = [
  ...[0.5, 0.83, 1.16, 1.49, 1.82, 2.15, 2.48, 2.81].map((t, i) => [t, i % 2 ? 'paso2' : 'paso']),
  [13.2, 'chasquido'], [18.6, 'golpe'], [20.2, 'golpe'], [21.4, 'golpe'], [21.5, 'victoria'],
  [23.5, 'puerta'], [24.6, 'cofre'], [28.0, 'cofre'], [31.4, 'cofre'], [32.4, 'cofre'], [33.4, 'cofre'],
  [35.1, 'jefe'], [40.6, 'golpe'], [42.9, 'victoria'], [47.0, 'puertaJefe'],
  [49.0, 'salto'], [50.2, 'salto'], [51.4, 'salto'], [52.6, 'salto'], [53.8, 'salto'], [58.0, 'puerta'],
]
