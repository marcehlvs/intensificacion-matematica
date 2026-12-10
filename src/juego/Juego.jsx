import { useEffect, useRef, useState } from 'react'
import Activity from '../intensificacion/engine/Activity'
import { applyHidden } from '../intensificacion/data/hidden'
import { activityKey, activityProgress } from '../shared/progress'
import { estados, nivel, exerciseCount, recienAbiertas, puntajeJuego, T, COLS } from './mapa'
import { buildLevel, drawGate, drawChest, drawHero, drawBubble } from './sprites'
import './aventura.css'

const BASE = '#/intensificacion'
const VIEW_W = COLS * T, VIEW_H = 8 * T
const SPEED = 54 // píxeles por segundo
const HB = 10 // lado del cuerpo del personaje
const KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }
const DPAD_LABELS = { up: 'Subir', left: 'Izquierda', right: 'Derecha', down: 'Bajar' }

const saved = (activity) => {
  if (!activity) return {}
  try { return JSON.parse(localStorage.getItem(activityKey(activity))) || {} } catch { return {} }
}

const shirtAt = (t) => { // remera provisoria: de gris a azul a medida que avanza
  const a = [150, 150, 150], b = [27, 63, 160]
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
}

export default function Juego({ course, sectionId, term }) {
  const [open, setOpen] = useState(null)
  const [msg, setMsg] = useState('')
  const [celebrate, setCelebrate] = useState(false)
  const canvas = useRef(null)
  const pos = useRef(null) // el personaje conserva su lugar al volver del ejercicio
  const anim = useRef(null) // cuánto abierta está cada puerta (0 a 1)
  const prevDones = useRef(null) // detecta puertas recién abiertas al volver al mapa
  const flashes = useRef(null) // destello dorado al abrirse una puerta (1 a 0)
  const pad = useRef([0, 0])
  const act = useRef(false)
  const back = `${BASE}/${course.id}/${sectionId}`
  const practica = term.activities.find((a) => a.mode === 'practica')
  const examen = term.activities.find((a) => a.mode === 'examen')

  let stops = []
  let score = null
  if (practica) {
    const p = applyHidden(practica), pState = saved(p)
    const ex = examen ? applyHidden(examen) : null, eState = saved(ex)
    score = puntajeJuego(p, pState, ex, eState)
    stops = p.exercises.map((e) => {
      const c = exerciseCount(e, pState)
      return { label: `Ejercicio ${e.n}`, title: e.title, anchor: e.items[0].id, activity: practica, ...c, done: c.total > 0 && c.ok === c.total }
    })
    if (examen) {
      const pr = activityProgress(examen)
      stops.push({ label: 'Jefe final: Examen 1', title: examen.title, anchor: '', activity: examen, ok: pr.done, total: pr.total, done: pr.status === 'done', exam: true })
    }
  }
  const dones = stops.map((s) => s.done)
  const openCount = dones.filter(Boolean).length
  const { states, finished, current } = estados(dones)
  const cur = stops[current]
  const hint = finished || !cur
    ? ''
    : cur.exam
      ? 'Resolvé y corregí el Examen 1 para abrir la puerta del jefe.'
      : `${cur.label}: ${cur.ok} de ${cur.total} ítems comprobados bien. Comprobalos todos para abrir la puerta.`

  useEffect(() => {
    if (!open) return
    const el = open.anchor ? document.getElementById(`it-${open.anchor}`) : null
    if (el) el.scrollIntoView(); else window.scrollTo(0, 0)
  }, [open])

  useEffect(() => {
    if (open || !stops.length) return
    const ctx = canvas.current.getContext('2d')
    ctx.imageSmoothingEnabled = false
    const lv = nivel(stops.length), bg = buildLevel(lv)
    if (!pos.current) pos.current = { ...lv.start, dir: 'up' }
    const p = pos.current
    const open01 = (anim.current ||= dones.map((d) => (d ? 1 : 0)))
    const flash01 = (flashes.current ||= dones.map(() => 0))

    if (prevDones.current === null) {
      prevDones.current = [...dones]
    } else {
      const opened = recienAbiertas(prevDones.current, dones)
      prevDones.current = [...dones]
      if (opened.length > 0) {
        opened.forEach((i) => { open01[i] = 0; flash01[i] = 1 })
        setCelebrate(true)
        setMsg(finished
          ? '¡Puerta abierta! Subí hasta el cofre para ver tu resultado final.'
          : opened.length === 1
            ? `¡Puerta ${opened[0] + 1} abierta! (${stops[opened[0]].label})`
            : `¡Puertas ${opened.map((i) => i + 1).join(', ')} abiertas!`)
      }
    }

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
    const bump = (i) => {
      if (states[i] === 'locked') {
        setCelebrate(false)
        setMsg(`Primero superá «${stops[i - 1].label}».`)
      }
    }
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
        if (y > -T && y < VIEW_H) {
          drawGate(ctx, 5 * T, y, {
            st: states[i], label: String(i + 1), boss: i === stops.length - 1 && !!examen,
            open: open01[i], pulse: (Math.sin(t * 5) + 1) / 2, flash: flash01[i] || 0,
          })
        }
      })
      drawChest(ctx, 5 * T, T - cy, finished)
      const fy = p.y - cy + HB / 2
      drawHero(ctx, p.x, fy, p.dir, Math.floor(t * 8) % 2, moving, shirtAt(openCount / stops.length))
      if (near >= 0) drawBubble(ctx, p.x, fy + 3, states[near] === 'locked' ? 'Bloqueada' : '¡Abrir!')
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
      if (act.current) {
        act.current = false
        if (near >= 0 && states[near] !== 'locked') { setCelebrate(false); setMsg(''); setOpen(stops[near]); return }
        else if (near >= 0) bump(near)
      }
      open01.forEach((v, i) => { open01[i] = Math.max(0, Math.min(1, v + ((dones[i] ? 1 : -1) * dt) / 0.55)) })
      flash01.forEach((v, i) => { if (v > 0) flash01[i] = Math.max(0, v - dt / 1.4) })
      cam += (camTarget() - cam) * Math.min(1, dt * 6)
      if (finished && p.y < 2.5 * T) { setCelebrate(true); setMsg('¡Cofre abierto! Completaste todo el recorrido.') }
      draw(near, moving)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dones.join()])

  if (!practica) return null

  if (open) {
    return (
      <>
        <p className="backlink"><button type="button" className="btn ghost small" onClick={() => setOpen(null)}>← Volver al mapa</button></p>
        <Activity key={open.activity.id} activity={open.activity} course={`${course.title} «${sectionId}»`} term={term.title} />
      </>
    )
  }

  const hold = (dir, v) => (
    <button type="button" aria-label={DPAD_LABELS[dir]} className={`dpad ${dir}`}
      onPointerDown={(e) => { e.preventDefault(); pad.current = v }}
      onPointerUp={() => { pad.current = [0, 0] }} onPointerLeave={() => { pad.current = [0, 0] }} onPointerCancel={() => { pad.current = [0, 0] }} />
  )

  return (
    <>
      <nav className="crumbs" aria-label="Ruta de navegación">
        <span><a href={BASE}>Cursos</a></span><span><a href={back}>{course.title} «{sectionId}»</a></span><span><b aria-current="page">Modo aventura</b></span>
      </nav>
      <header className="hero">
        <h1>Modo aventura · {term.title}</h1>
        <p className="sub">Subí por el camino y abrí cada puerta resolviendo su desafío. Usá las flechas o WASD y Enter frente a la puerta (o los botones en pantallas táctiles).</p>
      </header>

      <div className="juego-stage">
        <div className="juego-hud" role="status">
          <span className="status-chip info">Puertas: {openCount} / {stops.length}</span>
          {score?.practica.tried > 0 && (
            <span className="status-chip">1.er intento: {score.practica.score} / 100</span>
          )}
          {score?.examen?.submitted && (
            <span className="status-chip">Examen 1: {score.examen.score} / 100</span>
          )}
        </div>

        <canvas ref={canvas} className="juego-canvas" width={VIEW_W} height={VIEW_H} role="img"
          aria-label={`Mapa del juego: ${openCount} de ${stops.length} puertas abiertas`} />

        <p className={`juego-msg ${celebrate ? 'ok' : ''}`} role="status">{msg || hint}</p>

        <div className="dpad-wrap" role="group" aria-label="Controles táctiles">
          {hold('up', [0, -1])}{hold('left', [-1, 0])}{hold('right', [1, 0])}{hold('down', [0, 1])}
          <button type="button" className="dpad act" aria-label="Abrir puerta" onClick={() => { act.current = true }}>A</button>
        </div>

        {finished && score && score.final !== null && (
          <section className="card juego-final" aria-label="Resultado del cuatrimestre en el juego">
            <div className="juego-final-head">
              <strong>Puntaje del cuatrimestre: {score.final} / 100</strong>
              <span className={`status-chip ${score.aprobado ? 'ok' : 'warn'}`}>
                {score.aprobado ? 'Aprobado en el juego' : 'Para reforzar'} (mínimo {score.min}/100)
              </span>
            </div>
            <p className="qpts">
              Práctica a la primera: {score.practica.score}/100 ({score.practica.ok} de {score.practica.total} ítems)
              {score.examen ? ` · Examen 1: ${score.examen.score}/100` : ''}
            </p>
            <p className="qpts">Es un resultado del juego (aparte de la nota escolar). Para subir el puntaje podés abrir la práctica y tocar «Empezar de nuevo».</p>
          </section>
        )}

        <details className="card juego-desafios">
          <summary>
            <strong>Desafíos del recorrido</strong>
            <span className="qpts">{openCount} de {stops.length} puertas abiertas</span>
          </summary>
          <ul className="juego-rows">
            {stops.map((s, i) => {
              const st = states[i]
              const badge = st === 'done' ? 'Abierta' : st === 'locked' ? 'Bloqueada' : s.exam ? 'Actual' : `${s.ok}/${s.total}`
              const tone = st === 'done' ? 'ok' : st === 'current' ? 'info' : ''
              return (
                <li key={s.label}>
                  <span className="juego-row-title">
                    <span className="qnum">{i + 1}</span>
                    <span>{s.label}{s.title && !s.exam ? <small className="juego-sub"> · {s.title}</small> : null}</span>
                  </span>
                  <span className="juego-row-end">
                    <span className={`status-chip ${tone}`}>{badge}</span>
                    <button type="button" className="btn ghost small" disabled={st === 'locked'} onClick={() => setOpen(s)}>
                      {st === 'done' ? 'Repasar' : 'Abrir'}
                    </button>
                  </span>
                </li>
              )
            })}
          </ul>
        </details>
      </div>

      <p className="backlink"><a href={back}>← Volver a {course.title} «{sectionId}»</a></p>
    </>
  )
}
