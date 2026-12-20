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
// Un tema de hasta 3 pasos dura BLOQUE; cada paso de más agrega PASO s (los tiempos del bloque se corren juntos).
export const PASO = 2.4
export const pasosTabla = (tema) => (tema.tabla.pasos ? Math.max(...tema.tabla.pasos) + 2 : 3)
// Con tabla, `despues` son filas de respuestas que entran después de la tabla (cada una es un paso más, y hay un paso de pausa
// para que la tabla completa quede a la vista antes de reemplazarla).
export const pasosDe = (tema) => (tema.tabla ? pasosTabla(tema) + (tema.despues ? tema.despues.length + 1 : 0) : tema.filas.length + (tema.contexto ? 1 : 0))
export const extraDe = (tema) => Math.max(0, pasosDe(tema) - 3) * PASO
export const bloqueDe = (tema) => +(BLOQUE + extraDe(tema)).toFixed(6)
export const ojoDe = (tema) => [OJO[0] + extraDe(tema), OJO[1] + extraDe(tema)]
export const tPuertaDe = (tema) => T_PUERTA + extraDe(tema)
export const tCaminaDe = (tema) => T_CAMINA + extraDe(tema)
// Instantes (s) de cada paso: con 2 pasos, el 1.º y el 3.º de T_PASOS; con 3, T_PASOS; con más, uno cada PASO s desde el primero.
export const tPasos = (tema) => {
  const n = pasosDe(tema)
  if (n === 2) return [T_PASOS[0], T_PASOS[2]]
  if (n <= 3) return T_PASOS
  return Array.from({ length: n }, (_, k) => +(T_PASOS[0] + k * PASO).toFixed(6))
}
export const tResultado = (tema) => tPasos(tema).at(-1) + T_RESALTE
// Inicio (s) de cada bloque y fin de todos (índice n): el gancho, los bloques en orden y el cierre.
export const inicios = (video) => {
  const r = [GANCHO]
  video.temas.forEach((t) => r.push(+(r.at(-1) + bloqueDe(t)).toFixed(6)))
  return r
}
export const inicioTema = (video, i) => inicios(video)[i]
export const finBloques = (video) => inicios(video).at(-1)
export const duracion = (video) => +(finBloques(video) + CIERRE).toFixed(6)
export const cuadros = (video) => Math.round(duracion(video) * FPS)
// Índice del tema que se ve en el instante t (-1 en el gancho; el último después de los bloques).
export const temaEn = (video, t) => {
  const ini = inicios(video)
  if (t < GANCHO) return -1
  for (let i = 0; i < video.temas.length; i++) if (t < ini[i + 1]) return i
  return video.temas.length - 1
}
export function eventos(video) {
  const ev = []
  const pasos = (a, b) => { for (let t = a, k = 0; t < b; t += 0.33, k++) ev.push([+t.toFixed(2), k % 2 ? 'paso2' : 'paso']) }
  pasos(0.6, 1.7)
  const ini = inicios(video)
  video.temas.forEach((tema, i) => {
    const o = ini[i]
    ev.push([o + tResultado(tema), 'golpe'], [o + tPuertaDe(tema), 'puerta'])
    pasos(o + tCaminaDe(tema), o + bloqueDe(tema))
  })
  ev.push([finBloques(video) + 0.4, 'victoria'])
  return ev.sort((a, b) => a[0] - b[0])
}
