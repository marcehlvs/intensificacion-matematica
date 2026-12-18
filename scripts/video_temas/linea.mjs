// Línea de tiempo de un video de temas: la comparten el dibujo (escenas.js), el audio (audio.py) y los tests.
// Gancho 4 s + un bloque de 14 s por tema + cierre 6 s. Todo en segundos; los cuadros son duración × 30.
export const FPS = 30
export const GANCHO = 4, BLOQUE = 14, CIERRE = 6
export const T_PASOS = [2.2, 4.6, 7.0] // aparición de los pasos del ejemplo dentro de un bloque
export const T_RESALTE = 0.45 // el resaltador llega 0,45 s después del último paso
export const OJO = [10.0, 13.6] // ventana del error frecuente dentro del bloque (3,6 s)
export const T_PUERTA = 11.2 // la puerta se abre
export const T_CAMINA = 11.9 // el héroe sigue hacia la próxima puerta
export const VEL = 118, SEG = 250, PRIMERA = 300, PARADA = 70 // px lógicos del juego
export const paradaX = (i) => PRIMERA + i * SEG - PARADA // dónde se planta el héroe frente a la puerta i
export const duracion = (video) => GANCHO + video.temas.length * BLOQUE + CIERRE
export const cuadros = (video) => duracion(video) * FPS
export const pasosDe = (tema) => (tema.tabla ? 3 : tema.filas.length + (tema.contexto ? 1 : 0))
// Instantes (s) de cada paso del tema (los dos o tres pasos se reparten sobre T_PASOS; con 2 pasos: el 1.º y el 3.º).
export const tPasos = (tema) => (pasosDe(tema) === 2 ? [T_PASOS[0], T_PASOS[2]] : T_PASOS)
export const tResultado = (tema) => tPasos(tema).at(-1) + T_RESALTE
export function eventos(video) {
  const ev = []
  const pasos = (a, b) => { for (let t = a, k = 0; t < b; t += 0.33, k++) ev.push([+t.toFixed(2), k % 2 ? 'paso2' : 'paso']) }
  pasos(0.6, 1.7)
  video.temas.forEach((tema, i) => {
    const o = GANCHO + i * BLOQUE
    ev.push([o + tResultado(tema), 'golpe'], [o + T_PUERTA, 'puerta'])
    pasos(o + T_CAMINA, o + BLOQUE)
  })
  ev.push([GANCHO + video.temas.length * BLOQUE + 0.4, 'victoria'])
  return ev.sort((a, b) => a[0] - b[0])
}
