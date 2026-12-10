// Lógica pura del modo aventura (sin React ni canvas, para poder probarla).
import { countedItems, isItemOk, itemResult, scoreOf } from '../intensificacion/engine/check'

export const T = 16 // lado de una baldosa, en píxeles (se dibuja chico y se agranda: estilo pixel art)
export const COLS = 11
export const SEG = 4 // filas por tramo: la fila de la puerta + 3 de piso (mapa compacto)
const META = 3 // filas de la zona final (cofre)
export const MIN_APROBADO = 70 // mínimo para aprobar el cuatrimestre en el juego (como el 7 de la escuela)

// dones: un booleano por puerta, en orden. Se avanza de a una: la actual es la primera sin superar.
export function estados(dones) {
  const cur = dones.findIndex((d) => !d)
  return {
    finished: cur === -1,
    current: cur === -1 ? dones.length - 1 : cur,
    states: dones.map((d, i) => (d ? 'done' : i === cur ? 'current' : 'locked')),
  }
}

// Índices de puertas que acaban de pasar de cerradas a abiertas al volver de una actividad.
export const recienAbiertas = (prev, next) =>
  (next || []).flatMap((d, i) => (d && !prev?.[i] ? [i] : []))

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
  const values = state?.values || {}, checked = state?.checked || {}
  const items = countedItems(e, values)
  return { ok: items.filter((i) => checked[i.id] && isItemOk(i, values)).length, total: items.length }
}

// Puntaje sobre 100 del juego: la práctica cuenta la PRIMERA comprobación de cada ítem (state.first) con la misma
// regla que los exámenes (scoreOf: todos los ejercicios pesan igual). El error no quita vida ni bloquea puertas;
// solo impacta en este puntaje. Si hay Examen 1 corregido, el puntaje final del cuatrimestre promedia práctica y examen.
export function puntajeJuego(practica, practicaState = {}, examen = null, examenState = {}) {
  const pVal = practicaState?.values || {}, pChk = practicaState?.checked || {}, pFirst = practicaState?.first || {}
  const allItems = practica.exercises.flatMap((e) => e.items)
  const firstMap = {}
  for (const it of allItems) {
    if (pFirst[it.id] !== undefined) firstMap[it.id] = pFirst[it.id]
    else if (pChk[it.id]) firstMap[it.id] = isItemOk(it, pVal)
  }
  const counted = practica.exercises.flatMap((e) => countedItems(e, pVal))
  const tried = counted.filter((i) => pFirst[i.id] !== undefined || pChk[i.id]).length
  const pRes = scoreOf(practica.exercises, firstMap)

  let ex = null
  if (examen) {
    const eVal = examenState?.values || {}, submitted = !!examenState?.submitted
    const eCounted = examen.exercises.flatMap((e) => countedItems(e, eVal))
    const eMap = submitted ? Object.fromEntries(eCounted.map((i) => [i.id, itemResult(i, eVal)])) : {}
    const eRes = scoreOf(examen.exercises, eMap)
    ex = { submitted, score: submitted ? eRes.score : null, ok: eRes.ok, total: eRes.total }
  }

  const practicaCompleta = counted.length > 0 && counted.every((i) => pChk[i.id] && isItemOk(i, pVal))
  const completo = practicaCompleta && (!ex || ex.submitted)
  const final = ex ? (ex.submitted ? Math.round((pRes.score + ex.score) / 2) : null) : pRes.score
  return {
    practica: { score: pRes.score, ok: pRes.ok, total: pRes.total, tried },
    examen: ex,
    completo,
    final,
    aprobado: completo && final !== null && final >= MIN_APROBADO,
    min: MIN_APROBADO,
  }
}
