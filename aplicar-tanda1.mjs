import fs from 'node:fs'

// 1. JUEGO.md unificado (conserva sprites PNG propios + mejoras de Tanda 1)
const juegoMd = `# Modo aventura (juego de la intensificación)

Estado: **prototipo, oculto** (sin mosaico para los alumnos y cargado con \`lazy\` para no sumar peso al resto de la app). Solo para 1.º año. Se entra por la dirección \`#/intensificacion/1/A/1/juego\` (primer cuatrimestre) y \`.../2/juego\` (segundo).

Última actualización: 9 de diciembre de 2026.

## Idea

Convertir la práctica y el Examen 1 de cada cuatrimestre en un recorrido de juego 2D, vista desde arriba (estilo Zelda clásico). No se vuelve a cargar ningún ejercicio: el juego usa los mismos datos (\`src/intensificacion/data\`) y el mismo motor de corrección (\`engine/Activity.jsx\`, \`engine/check.js\`). Es solo práctica; no reemplaza al examen escrito.

## Cómo se juega hoy

- Un camino vertical compacto (\`SEG = 4\` filas por tramo) con una puerta por ejercicio de la práctica y, al final, una puerta del jefe (Examen 1) y un cofre en la meta.
- El personaje camina con flechas o WASD; los botones en pantalla (\`.dpad-wrap\`) se muestran **solo en pantallas táctiles** (\`pointer: coarse\`).
- Frente a la puerta que toca aparece «¡Abrir!»; con Enter, Espacio, \`E\` o el botón \`A\` se abre la actividad real posicionada en ese ejercicio.
- **La puerta se abre cuando todos los ítems del ejercicio están comprobados bien** (botón «Comprobar» de cada ítem). Al volver al mapa, la puerta recién superada se desliza con un **destello dorado de chispas** y el aviso **«¡Puerta N abierta!»**.
- Arriba del mapa una barra muestra cuántas puertas están abiertas, el puntaje de práctica al **1.er intento** (\`X / 100\`) y, si ya se entregó, el del Examen 1.
- Al abrir todas las puertas y llegar al cofre se muestra la tarjeta de **resultado del cuatrimestre en el juego** (\`X / 100\`, aprobado desde **70/100**).
- El avance se lee de lo que ya guarda la app en el navegador (\`localStorage\`, incluido \`state.first\`): el juego no escribe nada propio en Firebase.
- Debajo del mapa hay un bloque plegable **«Desafíos del recorrido»** como alternativa accesible sin teclado ni cruceta.

## Decisiones tomadas

- **Se abre la actividad completa, no un ejercicio suelto.** Con un ejercicio solo, la etapa del avatar subiría antes de tiempo y esa etapa no baja nunca.
- **Estilo Zelda y no Mario:** sin saltos ni física; solo baldosas y choques. Es lo más simple y se lleva bien con pixel art.
- **Arte propio en pixel art.** Héroe, árboles, muro, puertas, faroles, cofre y humo son dibujos propios generados con IA (Nano Banana 3), reducidos al tamaño del juego y guardados en \`public/juego/\` (\`heroe.png\`, \`escenario.png\`, \`objetos.png\`). El suelo se dibuja por código. Baldosas de 32 px, mostradas sin suavizar.
- **El héroe empieza en gris y gana color** con cada puerta superada, igual que los avatares de la app.
- **El error no resta vida ni bloquea; el resultado es un puntaje sobre 100, como un examen.** Se calcula con los resultados de la primera comprobación de cada ítem (\`state.first\`, que \`Activity.jsx\` ya guarda) y con la misma cuenta de los exámenes (\`scoreOf\`: todos los ejercicios valen lo mismo). Ejemplo: 9 de 10 ítems bien a la primera = 90/100. La puerta igual se abre recién cuando todo está bien.
- **Aprobado o no en el juego (mínimo fijado en 70/100):** se muestra al completar todas las puertas del cuatrimestre (promediando práctica a la primera y Examen 1). \`70/100\` equivale al 7 de la escuela. Es un resultado del juego, aparte de la nota oficial; para mejorarlo se repite la práctica con «Empezar de nuevo».
- **Sin mosaico visible** hasta que esté pulido (regla del proyecto: nada nuevo se muestra a los alumnos sin abrirlo a propósito).

## Registro de avances

| Fecha | Qué se hizo |
|---|---|
| 9/12/2026 | Primer prototipo: mapa en zigzag con paradas. No convenció (parecía tablero, no juego). |
| 9/12/2026 | Segunda versión estilo Zelda: camino con puertas, personaje que camina, ejercicios reales al abrir cada puerta. |
| 9/12/2026 | Corrección: la puerta pedía todos los ítems pero no lo decía. Ahora el mapa muestra «N de M ítems comprobados bien». |
| 9/12/2026 | Pixel art, personaje con cuatro direcciones y pasos, cámara suave, botón de acción con globo «¡Abrir!», animación de puerta. |
| 9/12/2026 | Se acordó el criterio de puntaje (sobre 100, sin castigo) y el duelo como próxima mecánica. |
| 9/12/2026 | Primer arte propio integrado en \`public/juego/*.png\` (héroe en gris que gana color, escenario, puertas, cofre y humo). |
| 9/12/2026 | **Tanda 1 integrada:** se ocultó el mosaico en \`Intensificacion.jsx\`, se pasó \`Juego\` a carga diferida (\`lazy\`), se acortó el mapa (\`SEG = 4\`), se ocultaron los botones táctiles en escritorio (\`pointer: coarse\`), se sumaron el destello dorado de chispas y el aviso «¡Puerta abierta!», la lista plegable de desafíos y el puntaje sobre 100 (\`puntajeJuego\`, mínimo \`70/100\`) con tarjeta final al abrir el cofre. |

## Próximos pasos

1. **Tanda 2 — Duelos:** cada puerta la cuida un guardián. Cada ítem del ejercicio es un golpe: se responde y se comprueba; si está bien, el guardián pierde vida; si no, se queda igual y se muestra la pista. Sin castigo: lo que cuenta el error es el puntaje sobre 100 (ver Decisiones). El jefe final es el examen, con más vida.
2. **Más mecánicas:** un sabio que da pistas (ya existen los pasos de resolución en los datos), cofres de repaso, objetos para el avatar.
3. **Arte restante:** hojas de sprites de Leo, Sofía, Ada y Alan (parado y caminando en cuatro direcciones) y guardianes por tramo en grilla 3×3.
4. Si convence: otros cursos (2.º, 3.º, 5.º, 6.º) y abrirlo a los alumnos.

## Archivos

- \`src/juego/Juego.jsx\`: pantalla del juego, movimiento, celebración de puertas, puntaje y apertura de ejercicios.
- \`src/juego/mapa.js\`: lógica pura (nivel compacto, puertas, detección de puertas recién abiertas, avance por ejercicio y puntaje sobre 100 con mínimo 70).
- \`src/juego/sprites.js\`: dibujo (suelo por código, sprites PNG propios, héroe en gris a color, puertas con destello de chispas, cofre y globo).
- \`public/juego/*.png\`: hojas de dibujos (héroe 3×3 de 40 px, escenario 4×2 de 56 px, objetos 4×2 de 40 px).
- \`src/juego/aventura.css\`: estilos (HUD, controles táctiles con \`pointer: coarse\`, tarjeta final y desafíos plegables).
- \`tests/juego.test.js\`: pruebas de la lógica, del puntaje y de que el mosaico permanezca oculto.
- Ruta: \`src/intensificacion/Intensificacion.jsx\` (\`slug === 'juego'\`, cargado con \`lazy\`).
`
fs.writeFileSync('JUEGO.md', juegoMd)

// 2. Intensificacion.jsx -> lazy + Suspense
let intx = fs.readFileSync('src/intensificacion/Intensificacion.jsx', 'utf8')
intx = intx.replace(
  /import Juego from ['"]\.\.\/juego\/Juego['"]/,
  "import { lazy, Suspense } from 'react'\nconst Juego = lazy(() => import('../juego/Juego'))"
)
intx = intx.replace(
  /return <Juego course=\{course\} sectionId=\{sectionId\} term=\{term\} \/>/,
  "return (\n      <Suspense fallback={<p className=\"juego-msg\">Cargando modo aventura…</p>}>\n        <Juego course={course} sectionId={sectionId} term={term} />\n      </Suspense>\n    )"
)
fs.writeFileSync('src/intensificacion/Intensificacion.jsx', intx)

// 3. src/juego/mapa.js
fs.writeFileSync('src/juego/mapa.js', `// Lógica pura del modo aventura (sin React ni canvas, para poder probarla).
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

  const practicaScore = practica ? scoreOf(practica, first, values) : (totalItems ? Math.round((firstOk / totalItems) * 100) : 0)
  const hasExam = Boolean(examen && progressExamen && progressExamen.status === 'done' && typeof progressExamen.score === 'number')
  const examScore = hasExam ? Math.round(progressExamen.score) : null
  const finalScore = hasExam ? Math.round((practicaScore + examScore) / 2) : practicaScore

  return {
    practica: Math.round(practicaScore),
    examen: examScore,
    final: finalScore,
    aprobado: finalScore >= MIN_APROBADO,
  }
}
`)

// 4. src/juego/sprites.js (destello dorado de chispas en drawDoor)
let sprites = fs.readFileSync('src/juego/sprites.js', 'utf8')
sprites = sprites.replace(
  /if \(open > 0 && open < 1\) \{ ctx\.globalAlpha = Math\.sin\(open \* Math\.PI\); put\(ctx, a\.obj, 4, cx, by - 4, 1\.2\); ctx\.globalAlpha = 1 \}/,
  `if (open > 0 && open < 1) {
    const flash = Math.sin(open * Math.PI)
    ctx.save()
    ctx.globalAlpha = flash
    put(ctx, a.obj, 4, cx, by - 4, 1.2)
    ctx.fillStyle = '#ffe566'
    for (let k = 0; k < 8; k++) {
      const ang = (k * Math.PI) / 4 + open * 2.5
      const dist = 6 + open * 18
      ctx.fillRect(Math.round(cx + Math.cos(ang) * dist) - 1, Math.round(by - 16 + Math.sin(ang) * dist) - 1, 3, 3)
    }
    ctx.restore()
  }`
)
fs.writeFileSync('src/juego/sprites.js', sprites)

// 5. src/juego/Juego.jsx
fs.writeFileSync('src/juego/Juego.jsx', `import { useEffect, useRef, useState } from 'react'
import Activity from '../intensificacion/engine/Activity'
import { applyHidden } from '../intensificacion/data/hidden'
import { activityKey, activityProgress } from '../shared/progress'
import { estados, nivel, exerciseCount, newlyOpened, puntajeJuego, MIN_APROBADO, T, COLS } from './mapa'
import { loadArt, buildLevel, drawDoor, drawChest, drawHero, drawBubble } from './sprites'
import './aventura.css'

const BASE = '#/intensificacion'
const VIEW_W = COLS * T, VIEW_H = 9 * T
const SPEED = 104 // píxeles por segundo (poco más de 3 baldosas por segundo)
const HB = 12 // lado del cuerpo del personaje (los pies)
const KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }

const saved = (activity) => {
  try { return JSON.parse(localStorage.getItem(activityKey(activity))) || {} } catch { return {} }
}

export default function Juego({ course, sectionId, term }) {
  const [open, setOpen] = useState(null)
  const [msg, setMsg] = useState('')
  const [art, setArt] = useState(undefined) // undefined: cargando · null: no se pudieron cargar los dibujos
  const canvas = useRef(null)
  const pos = useRef(null) // el personaje conserva su lugar al volver del ejercicio
  const anim = useRef(null) // cuánto abierta está cada puerta (0 a 1)
  const prevDones = useRef(null)
  const pad = useRef([0, 0])
  const act = useRef(false)
  const back = \`\${BASE}/\${course.id}/\${sectionId}\`
  const practica = term.activities.find((a) => a.mode === 'practica')
  const examen = term.activities.find((a) => a.mode === 'examen')

  let stops = []
  let statePractica = {}
  let progExamen = null
  if (practica) {
    const p = applyHidden(practica)
    statePractica = saved(p)
    stops = p.exercises.map((e) => {
      const c = exerciseCount(e, statePractica)
      return { label: \`Ejercicio \${e.n}\`, anchor: e.items[0].id, activity: practica, ...c, done: c.total > 0 && c.ok === c.total }
    })
    if (examen) {
      progExamen = activityProgress(examen)
      stops.push({ label: 'Jefe final: Examen 1', anchor: '', activity: examen, ok: progExamen.done, total: progExamen.total, done: progExamen.status === 'done', exam: true })
    }
  }
  const dones = stops.map((s) => s.done)
  const { states, finished, current } = estados(dones)
  const puntaje = puntajeJuego(practica ? applyHidden(practica) : null, statePractica, examen, progExamen)
  const cur = stops[current]
  const hint = finished || !cur ? '' : cur.exam ? 'Resolvé y entregá el examen para abrir la última puerta.' : \`\${cur.label}: \${cur.ok} de \${cur.total} ítems comprobados bien. Hay que comprobarlos todos (botón «Comprobar») para abrir la puerta.\`

  useEffect(() => {
    if (open) return
    const recien = newlyOpened(prevDones.current, dones)
    if (recien.length) {
      const n = recien[recien.length - 1] + 1
      setMsg(\`✨ ¡Puerta \${n} abierta!\`)
    }
    prevDones.current = dones
  }, [open, dones.join()])

  useEffect(() => {
    if (!open) return
    const el = document.getElementById(\`it-\${open.anchor}\`)
    if (el) el.scrollIntoView(); else window.scrollTo(0, 0)
  }, [open])

  useEffect(() => { loadArt().then(setArt) }, [])

  useEffect(() => {
    if (open || !stops.length || !art) return
    const ctx = canvas.current.getContext('2d')
    ctx.imageSmoothingEnabled = false
    const lv = nivel(stops.length), bg = buildLevel(lv, art)
    if (!pos.current) pos.current = { ...lv.start, dir: 'up' }
    const p = pos.current
    const open01 = (anim.current ||= dones.map((d) => (d ? 1 : 0)))
    const held = new Set()
    const camTarget = () => Math.max(0, Math.min(p.y - VIEW_H / 2, lv.rows * T - VIEW_H))
    let cam = camTarget(), t = 0, last = performance.now(), raf

    // 'wall' si choca con un sólido, el índice si choca con una puerta cerrada, null si el paso está libre.
    const probe = (x, y) => {
      for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const c = Math.floor((x + (cx * HB) / 2) / T), r = Math.floor((y + (cy * HB) / 2) / T)
        const ch = lv.grid[r]?.[c]
        if (ch === undefined || ch === '#') return 'wall'
        if (ch === 'G' && !dones[lv.gateAt[r]]) return lv.gateAt[r]
      }
      return null
    }
    const bump = (i) => { if (states[i] === 'locked') setMsg(\`Primero superá «\${stops[i - 1].label}».\`) }
    const move = (dx, dy, dt) => {
      const nx = p.x + dx * SPEED * dt, ny = p.y + dy * SPEED * dt
      const hx = probe(nx, p.y); if (hx === null) p.x = nx; else if (typeof hx === 'number') bump(hx)
      const hy = probe(p.x, ny); if (hy === null) p.y = ny; else if (typeof hy === 'number') bump(hy)
    }

    const draw = (near, moving) => {
      const cy = Math.round(cam)
      ctx.drawImage(bg, 0, cy, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H)
      Object.entries(lv.gateAt).forEach(([r, i]) => {
        const y = r * T - cy
        if (y > -2 * T && y < VIEW_H + T) drawDoor(ctx, art, 5 * T, y, { st: states[i], label: String(i + 1), boss: i === stops.length - 1 && !!examen, open: open01[i], pulse: (Math.sin(t * 5) + 1) / 2 })
      })
      drawChest(ctx, art, 5 * T, T - cy, finished)
      const fy = p.y - cy + HB / 2
      drawHero(ctx, art, p.x, fy, p.dir, Math.floor(t * 8), moving, dones.filter(Boolean).length / stops.length)
      if (near >= 0) drawBubble(ctx, p.x, fy + 4, states[near] === 'locked' ? 'Bloqueada' : '¡Abrir!')
    }

    const norm = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const onDown = (e) => {
      const k = norm(e)
      if (KEYS[k]) { held.add(k); e.preventDefault() }
      else if ((k === 'Enter' || k === ' ' || k === 'e') && e.target === document.body) { act.current = true; e.preventDefault() }
    }
    const onUp = (e) => held.delete(norm(e))
    window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp)

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
      let dx = pad.current[0], dy = pad.current[1]
      held.forEach((k) => { dx += KEYS[k][0]; dy += KEYS[k][1] })
      dx = Math.sign(dx); dy = Math.sign(dy)
      const moving = !!(dx || dy)
      if (moving) { const n = Math.hypot(dx, dy); move(dx / n, dy / n, dt); p.dir = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right' }
      const gi = lv.gateAt[Math.floor(p.y / T) - 1]
      const near = gi !== undefined && !dones[gi] && Math.abs(p.x - 5.5 * T) < T ? gi : -1
      if (act.current) { act.current = false; if (near >= 0 && states[near] !== 'locked') { setMsg(''); setOpen(stops[near]); return } else if (near >= 0) bump(near) }
      open01.forEach((v, i) => { open01[i] = Math.max(0, Math.min(1, v + ((dones[i] ? 1 : -1) * dt) / 0.6)) })
      cam += (camTarget() - cam) * Math.min(1, dt * 6)
      if (finished && p.y < 2.5 * T) setMsg('¡Recorriste todo el mapa!')
      draw(near, moving)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dones.join(), art])

  if (!practica) return null
  const listo = art !== undefined

  if (open) {
    return (
      <>
        <p className="backlink"><button type="button" className="btn ghost small" onClick={() => setOpen(null)}>← Volver al mapa</button></p>
        <Activity key={open.activity.id} activity={open.activity} course={\`\${course.title} «\${sectionId}»\`} term={term.title} />
      </>
    )
  }

  const hold = (label, v) => (
    <button type="button" aria-label={label} className={\`dpad \${label}\`}
      onPointerDown={(e) => { e.preventDefault(); pad.current = v }}
      onPointerUp={() => { pad.current = [0, 0] }} onPointerLeave={() => { pad.current = [0, 0] }} onPointerCancel={() => { pad.current = [0, 0] }} />
  )

  return (
    <>
      <nav className="crumbs" aria-label="Ruta de navegación">
        <span><a href={BASE}>Cursos</a></span><span><a href={back}>{course.title} «{sectionId}»</a></span><span><b aria-current="page">Modo aventura</b></span>
      </nav>
      <header className="hero"><h1>Modo aventura · {term.title}</h1>
        <p className="sub">Subí por el camino. Frente a cada puerta, apretá Enter (o el botón A) para abrir su desafío. Mover: flechas o WASD; en el celular, los botones.</p></header>
      <div className="juego-hud" role="status">
        <span>🚪 {dones.filter(Boolean).length}/{stops.length} puertas</span>
        <span>⭐ Práctica (1.er intento): <b>{puntaje.practica}/100</b></span>
        {puntaje.examen !== null && <span>🏆 Examen 1: <b>{puntaje.examen}/100</b></span>}
      </div>
      {art === null
        ? <p className="juego-msg" role="alert">No se pudieron cargar los dibujos del juego. Podés seguir con la lista de desafíos de abajo.</p>
        : <canvas ref={canvas} className="juego-canvas" width={VIEW_W} height={VIEW_H} role="img" aria-label="Mapa del juego: un camino con puertas numeradas" />}
      {!listo && <p className="juego-msg">Cargando el mapa…</p>}
      <p className="juego-msg" role="status">{msg || hint}</p>
      <div className="dpad-wrap">
        {hold('up', [0, -1])}{hold('left', [-1, 0])}{hold('right', [1, 0])}{hold('down', [0, 1])}
        <button type="button" className="dpad act" aria-label="Abrir puerta" onClick={() => { act.current = true }}>A</button>
      </div>
      {finished && (
        <section className={\`juego-card \${puntaje.aprobado ? 'ok' : 'warn'}\`} aria-live="polite">
          <h2>{puntaje.aprobado ? '🎉 ¡Cuatrimestre completado!' : '📦 Cofre abierto — Seguí practicando'}</h2>
          <p>Resultado del recorrido: <strong>{puntaje.final} / 100</strong> (mínimo en el juego: {MIN_APROBADO}/100).</p>
          <p className="sub">Este puntaje es solo del juego y no reemplaza la nota oficial. Para mejorar tu marca al 1.er intento, usá «Empezar de nuevo» en la práctica.</p>
        </section>
      )}
      <details className="juego-details">
        <summary className="juego-h2">Desafíos del recorrido ({dones.filter(Boolean).length}/{stops.length})</summary>
        <ul className="juego-list">
          {stops.map((s, i) => (
            <li key={s.label}><button type="button" className="btn small" disabled={states[i] === 'locked'} onClick={() => setOpen(s)}>
              {s.label} · {states[i] === 'locked' ? 'bloqueado' : s.exam ? (s.done ? 'superado' : 'siguiente') : \`\${s.ok}/\${s.total}\`}</button></li>
          ))}
        </ul>
      </details>
      <p className="backlink"><a href={back}>← Volver a {course.title} «{sectionId}»</a></p>
    </>
  )
}
`)

// 6. src/juego/aventura.css
fs.writeFileSync('src/juego/aventura.css', `.juego-canvas { display: block; width: 100%; max-width: 352px; margin: .5rem auto; border: 3px solid var(--border-strong, #aeb9d0); border-radius: 8px; image-rendering: pixelated; background: #86c06c; }
.juego-hud { display: flex; flex-wrap: wrap; justify-content: center; gap: .75rem 1.25rem; font-size: .95rem; margin: .5rem auto; padding: .4rem .75rem; max-width: 480px; border-radius: 8px; background: var(--surface, #f4f6fb); border: 1px solid var(--border-strong, #aeb9d0); }
.juego-msg { text-align: center; min-height: 1.5rem; margin: .25rem 0; color: var(--text-muted, #525c72); font-weight: 500; }
.dpad-wrap { display: none; }
@media (pointer: coarse) {
  .dpad-wrap { display: grid; grid-template-columns: repeat(3, 64px) 84px; grid-template-rows: repeat(2, 64px); gap: 6px 6px; justify-content: center; margin: .5rem auto 1rem; touch-action: none; user-select: none; }
}
.dpad { border: 2px solid var(--border-strong, #aeb9d0); border-radius: 12px; background: var(--surface, #fff); color: var(--primary, #1b3fa0); font-size: 24px; touch-action: none; }
.dpad:active { background: var(--primary-soft, #e6ecfb); }
.dpad.up { grid-area: 1 / 2; } .dpad.left { grid-area: 2 / 1; } .dpad.down { grid-area: 2 / 2; } .dpad.right { grid-area: 2 / 3; }
.dpad.up::before { content: '▲'; } .dpad.left::before { content: '◀'; } .dpad.down::before { content: '▼'; } .dpad.right::before { content: '▶'; }
.dpad.act { grid-area: 1 / 4 / 3 / 5; margin-left: 10px; border-radius: 50%; font-weight: 700; font-size: 28px; background: var(--primary, #1b3fa0); color: var(--on-primary, #fff); }
.juego-card { max-width: 480px; margin: .75rem auto; padding: .9rem 1rem; border-radius: 10px; border: 2px solid #2e7d32; background: #eef8f0; text-align: center; }
.juego-card.warn { border-color: #c77700; background: #fff8eb; }
.juego-card h2 { font-size: 1.05rem; margin: 0 0 .35rem; }
.juego-card p { margin: .25rem 0; }
.juego-details { max-width: 480px; margin: 1rem auto; padding: .5rem .75rem; border: 1px solid var(--border-strong, #aeb9d0); border-radius: 8px; }
.juego-h2 { font-size: 1rem; cursor: pointer; font-weight: 600; }
.juego-list { list-style: none; padding: .5rem 0 0; margin: 0; display: flex; flex-wrap: wrap; gap: .5rem; }
`)

// 7. tests/juego.test.js
fs.writeFileSync('tests/juego.test.js', `import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { estados, nivel, exerciseCount, newlyOpened, puntajeJuego, MIN_APROBADO, T, COLS } from '../src/juego/mapa'
import { COURSES } from '../src/intensificacion/data/courses'

describe('modo aventura', () => {
  it('la puerta actual es la primera sin superar', () => {
    const r = estados([true, true, false, false])
    expect(r.states).toEqual(['done', 'done', 'current', 'locked'])
    expect(r.finished).toBe(false)
  })
  it('con todo superado, termina en la última puerta', () => {
    const r = estados([true, true])
    expect(r.finished).toBe(true)
    expect(r.current).toBe(1)
  })
  it('hay una puerta por desafío, numeradas de abajo hacia arriba', () => {
    const lv = nivel(5)
    expect(Object.keys(lv.gateAt)).toHaveLength(5)
    const rows = Object.keys(lv.gateAt).map(Number).sort((a, b) => b - a)
    expect(rows.map((r) => lv.gateAt[r])).toEqual([0, 1, 2, 3, 4])
    rows.forEach((r) => expect(lv.grid[r].split('G')).toHaveLength(2))
  })
  it('se puede llegar a la meta pasando por todas las puertas', () => {
    const lv = nivel(6)
    const sc = Math.floor(lv.start.x / T), sr = Math.floor(lv.start.y / T)
    expect(lv.grid[sr][sc]).toBe('.')
    const seen = new Set([\`\${sc},\${sr}\`]), q = [[sc, sr]]
    while (q.length) {
      const [c, r] = q.shift()
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, ch = lv.grid[nr]?.[nc]
        if (nc < 0 || nc >= COLS || !ch || ch === '#' || seen.has(\`\${nc},\${nr}\`)) continue
        seen.add(\`\${nc},\${nr}\`); q.push([nc, nr])
      }
    }
    expect(seen.has('5,1')).toBe(true)
  })
  it('una puerta se abre solo cuando todos los ítems del ejercicio están comprobados bien', () => {
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const e = practica.exercises[0]
    const solve = (items) => ({
      values: Object.fromEntries(items.flatMap((i) => i.fields.map((f) => [f.key, f.answer]))),
      checked: Object.fromEntries(items.map((i) => [i.id, true])),
    })
    expect(exerciseCount(e, {})).toEqual({ ok: 0, total: e.items.length })
    expect(exerciseCount(e, solve(e.items.slice(0, 1))).ok).toBe(1)
    expect(exerciseCount(e, solve(e.items.slice(0, 1))).ok).toBeLessThan(e.items.length)
    const all = exerciseCount(e, solve(e.items))
    expect(all.ok).toBe(all.total)
  })
  it('las hojas de dibujos existen y tienen el tamaño que espera el juego', () => {
    const size = (f) => { const b = fs.readFileSync(\`public/juego/\${f}\`); return [b.readUInt32BE(16), b.readUInt32BE(20)] }
    expect(size('heroe.png')).toEqual([120, 120]) // 3×3 celdas de 40
    expect(size('escenario.png')).toEqual([224, 112]) // 4×2 celdas de 56
    expect(size('objetos.png')).toEqual([160, 80]) // 4×2 celdas de 40
  })
  it('detecta puertas recién abiertas y calcula el puntaje sobre 100 con mínimo 70', () => {
    expect(newlyOpened([true, false, false], [true, true, false])).toEqual([1])
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const allIds = practica.exercises.flatMap((e) => e.items.map((i) => i.id))
    const first = Object.fromEntries(allIds.map((id, idx) => [id, idx < Math.ceil(allIds.length * 0.8)]))
    const res = puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', score: 80 })
    expect(res.practica).toBeGreaterThanOrEqual(70)
    expect(res.final).toBeGreaterThanOrEqual(MIN_APROBADO)
    expect(res.aprobado).toBe(true)
  })
  it('el mosaico del juego sigue oculto en Intensificacion.jsx', () => {
    const src = fs.readFileSync('src/intensificacion/Intensificacion.jsx', 'utf8')
    expect(src).not.toContain('Jugar<Arrow')
    expect(src).toContain("slug === 'juego'")
    expect(src).toContain('lazy(')
  })
})
`)

console.log('¡Tanda 1 aplicada manteniendo los sprites PNG! Corré: npm test')