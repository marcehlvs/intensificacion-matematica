// Lógica pura del modo aventura (sin React ni canvas, para poder probarla).
import { countedItems, isItemOk, scoreOf } from '../intensificacion/engine/check'

export const T = 32 // lado de una baldosa, en píxeles (se dibuja a este tamaño y se muestra sin suavizar)
export const COLS = 11
const SEG = 4 // filas por tramo compacto: la fila de la puerta + 3 de piso
const META = 3 // filas de la zona final
export const MIN_APROBADO = 70

// dones: un booleano por puerta, en orden. Se avanza de a una: la actual es la primera sin superar.
export function estados(dones) {
  const cur = dones.findIndex((d) => !d)
  return {
    finished: cur === -1,
    current: cur === -1 ? dones.length - 1 : cur,
    states: dones.map((d, i) => (d ? 'done' : i === cur ? 'current' : 'locked')),
  }
}

// Nivel vertical estilo Zelda: se sube por un pasillo y cada puerta (G) cierra el paso hasta superar su desafío.
// '#' = árbol o roca (sólido), '.' = piso. gateAt[fila] = índice de la puerta de esa fila (0 = la primera, abajo).
export function nivel(n) {
  const rows = META + n * SEG
  const grid = [], gateAt = {}
  for (let r = 0; r < rows; r++) {
    const k = r - META
    const gateRow = k >= 0 && k % SEG === 0
    let line = ''
    for (let c = 0; c < COLS; c++) {
      if (c === 0 || c === COLS - 1 || r === 0) line += '#'
      else if (gateRow) line += c === 5 ? 'G' : '#'
      else line += c !== 5 && (c < 4 || c > 6) && (r * 7 + c * 3) % 11 === 0 ? '#' : '.'
    }
    grid.push(line)
    if (gateRow) gateAt[r] = n - 1 - k / SEG
  }
  return { grid, rows, gateAt, start: { x: 5.5 * T, y: (rows - 1.5) * T } }
}

// Ítems de un ejercicio comprobados bien en la práctica guardada (hay que apretar «Comprobar» en cada uno).
export function exerciseCount(e, state) {
  const values = state.values || {}, checked = state.checked || {}
  const items = countedItems(e, values)
  return { ok: items.filter((i) => checked[i.id] && isItemOk(i, values)).length, total: items.length }
}

// Detecta índices de puertas que pasaron de cerradas (false) a abiertas (true).
export function newlyOpened(prevDones, nextDones) {
  if (!prevDones || prevDones.length !== nextDones.length) return []
  return nextDones.reduce((acc, d, i) => (d && !prevDones[i] ? [...acc, i] : acc), [])
}

// Puntaje del juego sobre 100: práctica al 1.er intento (state.first) + Examen 1 si está entregado.
export function puntajeJuego(practica, statePractica = {}, examen = null, progressExamen = null) {
  const first = statePractica.first || {}
  const values = statePractica.values || {}
  const totalItems = practica ? practica.exercises.reduce((s, e) => s + countedItems(e, values).length, 0) : 0
  const firstOk = practica
    ? practica.exercises.reduce((s, e) => s + countedItems(e, values).filter((i) => first[i.id] === true).length, 0)
    : 0

  const practicaScore = practica ? scoreOf(practica.exercises, first).score : 0
  const hasExam = Boolean(examen && progressExamen && progressExamen.status === 'done' && !progressExamen.hidden && typeof progressExamen.pct === 'number')
  const examScore = hasExam ? progressExamen.pct : null
  const finalScore = hasExam ? Math.round((practicaScore + examScore) / 2) : practicaScore

  // Examen entregado pero con el puntaje todavía oculto: no hay resultado final hasta que el alumno lo pida.
  const pendiente = Boolean(progressExamen && progressExamen.status === 'done' && progressExamen.hidden)

  return {
    pendiente,
    practica: Math.round(practicaScore),
    examen: examScore,
    final: pendiente ? null : finalScore,
    aprobado: !pendiente && finalScore >= MIN_APROBADO,
  }
}
