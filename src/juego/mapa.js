// Lógica pura del modo aventura (sin React ni canvas, para poder probarla).
import { fieldsOf, countedItems, isItemOk, scoreOf, show } from '../intensificacion/engine/check'
import { MIN_FUEGO } from './objetos'
import { CURSOS_JUEGO } from './cursos'

export const T = 32 // lado de una baldosa, en píxeles (se dibuja a este tamaño y se muestra sin suavizar)
export const COLS = 11
export const MARG = 2 // columnas de bosque que se ven a cada lado en pantallas anchas (solo decoran: no se camina por ahí)
const SEG = 4 // filas por tramo compacto: la fila de la puerta + 3 de piso
const META = 3 // filas de la zona final
export const MIN_APROBADO = 60 // mínimo del juego (cambió de 70 a 60 el 11/12/2026): vence al jefe y cuenta como aprobado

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
    // Aprobar el juego pide el promedio y, si hay examen, haber vencido al jefe: así la tarjeta final no contradice al mapa.
    aprobado: !pendiente && finalScore >= MIN_APROBADO && (examScore === null || examScore >= MIN_APROBADO),
  }
}

// ---- Duelos (Tanda 2) ----
// Cada puerta la cuida un guardián. Los de cada curso están en cursos.js; GUARDIANES y JEFE son los de 1.º (la hoja public/juego/villanos.png).
export const GUARDIANES = CURSOS_JUEGO[1].guardianes
export const JEFE = CURSOS_JUEGO[1].jefe
// Columnas (poses) de la hoja: parado A y B, ataque, golpeado, aturdido, vencido.
export const POSE = { A: 0, B: 1, ATAQUE: 2, GOLPE: 3, ATURDIDO: 4, VENCIDO: 5 }

// Guardián de la puerta i (0 = la primera) del curso `cfg` (por defecto el de 1.º). Los comunes se repiten en orden (si hay tantos como
// puertas de práctica no se repite ninguno); el jefe cuida la puerta del examen.
export function guardianDe(i, total, hayJefe, cfg = CURSOS_JUEGO[1]) {
  return hayJefe && i === total - 1 ? cfg.jefe : cfg.guardianes[i % cfg.guardianes.length]
}

// Vida del guardián = lo que falta para abrir la puerta (ítems sin comprobar bien). Equivocarse no resta nada.
export function vidaGuardian(ok, total) {
  const max = Math.max(0, total), left = Math.max(0, Math.min(max, max - ok))
  return { max, left, pct: max ? left / max : 1 }
}

// Pose del guardián según cómo va el duelo (t en segundos).
export function poseGuardian({ vencido = false, golpeado = false, pct = 1, amenaza = false, t = 0 }) {
  if (vencido) return POSE.VENCIDO
  if (golpeado) return POSE.GOLPE
  if (amenaza && Math.floor(t * 2.5) % 3 === 0) return POSE.ATAQUE
  if (pct < 1 && pct <= 0.34) return POSE.ATURDIDO
  return Math.floor(t * 2) % 2 ? POSE.B : POSE.A
}

// Caída del vencido: primero se lo ve parado, recibe el golpe, se tambalea y recién ahí queda en el piso.
export const FIN_CAIDA = 2400 // ms hasta que toca el piso
export function poseCaida(ms) {
  if (ms < 500) return POSE.A
  if (ms < 800) return POSE.B
  if (ms < 1300) return POSE.GOLPE
  if (ms < FIN_CAIDA) return POSE.ATURDIDO
  return POSE.VENCIDO
}
// Sacudida al recibir el golpe y vaivén del aturdido, en píxeles.
export const sacudidaCaida = (ms) => (ms >= 800 && ms < 1300 ? Math.round(Math.sin(ms / 30) * 3) : ms >= 1300 && ms < FIN_CAIDA ? Math.round(Math.sin(ms / 110) * 2) : 0)

// Vida del jefe (Examen 1). Antes de entregar queda llena: escribir no lo debilita, porque no se sabe qué está bien
// (el avance de los ítems ya lo muestra la barra de abajo del examen). Al entregar NO cae solo: entregar en blanco no lo vence. Mientras el alumno no vea su puntaje queda en espera,
// y al verlo la vida es lo que le falta al puntaje para 100; solo se vence con el mínimo del juego (`MIN_APROBADO`).
export function vidaJefe(prog) {
  const max = prog?.total || 0
  if (!prog || prog.status !== 'done') return { max, left: max, pct: 1, vencido: false, esperando: false, retirado: false }
  if (prog.hidden) return { max, left: max, pct: 1, vencido: false, esperando: true, retirado: false }
  // vencido = sin vida (la barra no puede contradecir al dibujo); si resiste, le queda lo que faltó para 100
  const left = prog.pct >= MIN_APROBADO ? 0 : Math.max(0, Math.min(max, Math.round(max * (1 - prog.pct / 100))))
  return { max, left, pct: max ? left / max : 1, vencido: prog.pct >= MIN_APROBADO, esperando: false, retirado: true }
}

// Qué suena en el duelo cuando cambia la medición (null: nada).
// En el examen no hay golpe al completar un ítem: antes de entregar no se sabe si está bien.
export function sonidoDuelo(prev, next, exam) {
  if (next.vence && !prev.vence) return 'victoria'
  if (exam) return next.retirado && !prev.retirado && !next.vence ? 'jefe' : null
  return next.ok > prev.ok ? 'golpe' : null
}

// ¿Corresponde mostrar la entrada del jefe? Solo en el Examen 1, antes de entregar y una vez por sesión.
export function mostrarEntradaJefe({ exam, medicion, visto }) {
  if (!exam || visto) return false
  return !(medicion?.retirado || medicion?.esperando || medicion?.vence)
}

// ---- Cofres de repaso ----
// Tras superar la puerta de un ejercicio de la práctica, si algún ítem salió mal al 1.er intento (state.first === false),
// aparece al costado un cofre con ese repaso. Es solo repaso: no cambia el puntaje ni lo que se registra.
export function cofresRepaso(practica, state = {}) {
  if (!practica) return []
  const first = state.first || {}, values = state.values || {}
  return practica.exercises
    .map((e, i) => ({ i, n: e.n, titulo: e.title || '', items: countedItems(e, values).filter((it) => first[it.id] === false).map((it) => it.id) }))
    .filter((c) => c.items.length > 0)
}

// Lugar del cofre de la puerta i: en el piso que queda arriba de su puerta, a un costado (alterna izquierda y derecha).
export function lugarCofre(lv, i) {
  const fila = Object.keys(lv.gateAt).map(Number).find((r) => lv.gateAt[r] === i)
  if (fila === undefined) return null
  const r = fila - 2
  const cols = i % 2 === 0 ? [2, 3, 1] : [8, 7, 9]
  const c = cols.find((k) => lv.grid[r]?.[k] === '.')
  if (c === undefined) return null
  return { c, r, x: c * T, y: r * T, cx: c * T + T / 2, cy: r * T + T / 2 }
}

// La respuesta correcta de un casillero, escrita como la tipearía un alumno (cada tipo tiene su formato).
export function respuestaDe(f) {
  if (f.kind === 'polar' || f.kind === 'sci' || f.kind === 'angle') return f.answer.map(String)
  if (f.kind === 'pair') return `(${f.answer[0]} ; ${f.answer[1]})`.replace(/\./g, ',')
  if (['complex', 'surd', 'surdfrac', 'factor', 'conj'].includes(f.kind)) return show(f)
  if (f.kind === 'numset') return f.answer === '∅' ? '∅' : f.answer.join(' ; ')
  if (f.kind === 'line') return `0,${f.b};1,${f.m + f.b}`
  if (f.kind === 'lines') return f.lines.map((l) => `0,${l.b};1,${l.m + l.b}`).join('|')
  if (f.kind === 'ray') return `${f.end}|${f.closed ? 'c' : 'a'}|${f.dir}`
  if (f.kind === 'point') return String(f.value)
  return String(f.answer)
}

// Modo prueba del docente: estado de un examen entregado con todas las respuestas correctas (puntaje todavía sin ver).
export function examenResuelto(activity, previo = {}) {
  const values = {}
  activity.exercises.forEach((e) => e.items.forEach((item) => fieldsOf(item).forEach((f) => {
    values[f.key] = respuestaDe(f)
  })))
  return { values, checked: {}, submitted: true, round: (previo.round || 0) + 1 }
}

// Modo cine: cuánto se agranda el mapa para llenar la pantalla. Si un múltiplo entero queda a menos de un 10 % del máximo,
// se usa ese (el pixel art se ve nítido); si no, se usa el máximo exacto para no dejar franjas grandes.
export function escalaCine(w, h, vw, vh) {
  const fit = Math.min(w / vw, h / vh)
  if (!(fit > 0)) return 1
  const entera = Math.floor(fit)
  return entera >= 1 && entera >= fit * 0.9 ? entera : fit
}

// Cartel del resultado del jefe: aparece una vez, cuando el alumno ve su puntaje durante el duelo (no al reabrir un examen ya visto).
export const mostrarCartelJefe = (prev, next, exam) => Boolean(exam && !prev?.retirado && next?.retirado)

// Qué dice el cartel: vence con el mínimo del juego; la capa es del jefe vencido y la espada de fuego, del premio mayor.
export function cartelJefe(nota) {
  const vence = nota >= MIN_APROBADO
  return { vence, nota, capa: vence, fuego: nota >= MIN_FUEGO }
}
