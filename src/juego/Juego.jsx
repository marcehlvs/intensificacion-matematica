import { useEffect, useRef, useState } from 'react'
import Activity from '../intensificacion/engine/Activity'
import { applyHidden } from '../intensificacion/data/hidden'
import { activityKey, activityProgress } from '../shared/progress'
import { useAccount, activityChanged } from '../account/store'
import { escalaCine, estados, nivel, exerciseCount, newlyOpened, puntajeJuego, cofresRepaso, lugarCofre, examenResuelto, guardianDe, vidaGuardian, vidaJefe, poseGuardian, poseCaida, sacudidaCaida, FIN_CAIDA, MIN_APROBADO, T, COLS, MARG } from './mapa'
import { loadArt, buildLevel, drawDoor, drawChest, drawHero, drawBubble, drawGuardian, drawHp, drawDamage, drawCofreRepaso, drawAmbiente } from './sprites'
import { juegoDelCurso, genero } from './cursos'
import { iniciarLateral, combinarToques } from './lateral'
import Duelo from './Duelo'
import Dialog from '../shared/Dialog'
import Sabio from './Sabio'
import Cofre from './Cofre'
import Armario from './Armario'
import { OBJETOS, MAX_PUESTOS, objetosGanados, ponerObjeto, migrarObjetos } from './objetos'
import { pistaDe } from './pistas'
import BotonSonido from './BotonSonido'
import { sonar, desbloquear } from './sonido'
import './aventura.css'

const BASE = '#/intensificacion'
const VIEW_H = 9 * T
const SPEED = 104 // píxeles por segundo (poco más de 3 baldosas por segundo)
const HB = 12 // lado del cuerpo del personaje (los pies)
const KEYS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }

const COFRES = 'juego-cofres:' // cofres ya abiertos en este aparato (solo el navegador; no se sube nada)
const leerCofres = (id) => { try { return JSON.parse(localStorage.getItem(COFRES + id)) || [] } catch { return [] } }

const OBJ = 'juego-objetos:' // objetos ganados y puestos del personaje (solo en este aparato)
const leerObj = (id) => { try { return migrarObjetos(JSON.parse(localStorage.getItem(OBJ + id))) } catch { return migrarObjetos(null) } }
const guardarObj = (id, o) => { try { localStorage.setItem(OBJ + id, JSON.stringify(o)) } catch { /* sin almacenamiento: queda en esta sesión */ } }

const saved = (activity) => {
  try { return JSON.parse(localStorage.getItem(activityKey(activity))) || {} } catch { return {} }
}

const movilApaisado = () => !!window.matchMedia?.('(pointer: coarse) and (orientation: landscape) and (max-height: 560px)').matches

export default function Juego({ course, sectionId, term }) {
  const { teacher } = useAccount()
  const [open, setOpen] = useState(null)
  const [msg, setMsg] = useState('')
  const [reiniciar, setReiniciar] = useState(null) // pide confirmación: 'juego' | 'todo' | null
  const [intento, setIntento] = useState(0) // sube al volver a intentar el examen: la actividad se arma de nuevo, en blanco
  const [art, setArt] = useState(undefined) // undefined: cargando · null: no se pudieron cargar los dibujos
  const canvas = useRef(null)
  const pos = useRef(null) // el personaje conserva su lugar al volver del ejercicio
  const anim = useRef(null) // cuánto abierta está cada puerta (0 a 1)
  const prevDones = useRef(null)
  const flash = useRef({}) // destello que le queda a cada puerta recién abierta (1 a 0)
  const stage = useRef(null)
  const [wide] = useState(() => !!window.matchMedia?.('(min-width: 900px)').matches) // la lista arranca abierta si va al costado
  const cineAuto = useRef(movilApaisado()) // true si el modo cine se encendió solo por girar el celular en horizontal
  const [cine, setCine] = useState(() => cineAuto.current) // modo cine: el mapa ocupa toda la pantalla
  const [apaisado, setApaisado] = useState(() => !!window.matchMedia?.('(orientation: landscape)').matches)
  const [caja, setCaja] = useState(null) // tamaño disponible para el mapa en modo cine
  const api = useRef(false) // true si el navegador concedió la pantalla completa (si no, es la versión simulada)
  const area = useRef(null)
  const lateral = juegoDelCurso(course.id)?.estilo === 'lateral' // plataforma de costado (6.º): siempre el campo de visión ancho
  const marg = lateral || wide || (cine && apaisado) ? MARG : 0, viewW = (COLS + 2 * marg) * T // en pantallas anchas se ve bosque a los costados (campo de visión más ancho)
  const gfx = useRef(null) // por puerta: destello de golpe, daño flotante y desvanecimiento del guardián vencido
  const okPrev = useRef(null)
  const golpeMapa = useRef(false) // hay un golpe para hacer sonar al volver al mapa
  const pad = useRef([0, 0])
  const toquesPad = useRef(new Map()) // pointerId -> [dx, dy] para permitir salto diagonal con un botón o con dos dedos a la vez
  const act = useRef(false)
  const back = `${BASE}/${course.id}/${sectionId}`
  const practica = term.activities.find((a) => a.mode === 'practica')
  const examen = term.activities.find((a) => a.mode === 'examen')
  const [cofre, setCofre] = useState(null) // cofre de repaso abierto (null: ninguno)
  const [abiertos, setAbiertos] = useState(() => (practica ? leerCofres(practica.id) : []))
  const [obj, setObj] = useState(() => (practica ? leerObj(practica.id) : { ganados: [], puestos: [] }))

  let stops = []
  let statePractica = {}
  let progExamen = null
  let cofres = []
  if (practica) {
    const p = applyHidden(practica)
    statePractica = saved(p)
    cofres = cofresRepaso(p, statePractica)
    stops = p.exercises.map((e) => {
      const c = exerciseCount(e, statePractica)
      const medir = () => { const m = exerciseCount(e, saved(p)); const d = m.total > 0 && m.ok === m.total; return { ...m, done: d, vence: d, retirado: d } }
      const d = c.total > 0 && c.ok === c.total
      return { label: `Ejercicio ${e.n}`, anchor: e.items[0].id, activity: practica, ...c, done: d, vence: d, retirado: d, medir }
    })
    if (examen) {
      progExamen = activityProgress(examen)
      // `done` abre la puerta (se entregó); `vence` y `retirado` son del jefe: entregar en blanco no lo vence.
      const medir = () => { const m = activityProgress(examen), v = vidaJefe(m); return { ok: v.max - v.left, total: v.max, done: m.status === 'done', vence: v.vencido, retirado: v.retirado, esperando: v.esperando, nota: m.pct } }
      const v0 = medir()
      stops.push({ label: 'Jefe final: Examen 1', anchor: '', activity: examen, ...v0, exam: true, medir })
    }
  }
  const dones = stops.map((s) => s.done)
  const { states, finished, current } = estados(dones)
  const puntaje = puntajeJuego(practica ? applyHidden(practica) : null, statePractica, examen, progExamen)
  const cur = stops[current]
  const ganadosAhora = objetosGanados({ puertas: stops.filter((s) => !s.exam).map((s) => s.done), examen: puntaje.examen })
  const cfgCurso = juegoDelCurso(course.id)
  const guards = stops.map((s, i) => guardianDe(i, stops.length, !!examen, cfgCurso))
  const oks = stops.map((s) => s.ok)
  const vida = cur ? vidaGuardian(cur.ok, cur.total) : null
  const hint = finished || !cur ? '' : cur.exam
    ? `${guards[current].nombre}: entregá el examen para abrir la última puerta; para vencer${genero(guards[current], 'lo')} hace falta sacar ${MIN_APROBADO}/100 o más.`
    : `${cur.label}: ${genero(guards[current], 'el')} ${guards[current].nombre} tiene ${vida.left} de ${vida.max} de vida. Cada ítem comprobado bien (botón «Comprobar») le saca 1; equivocarte no te resta nada.`
  const nuevoGfx = () => stops.map((s) => ({ fade: s.vence ? 0 : 1, caida: 0, hit: 0, dmg: 0, n: 0 }))

  // Al volver de un desafío: cada ítem comprobado bien desde la última vez es un golpe al guardián.
  useEffect(() => {
    if (open) return
    const g = (gfx.current ||= nuevoGfx()), prev = okPrev.current
    if (prev && prev.length === oks.length) {
      let last = -1
      oks.forEach((v, i) => { if (v > prev[i]) { g[i].hit = 1; g[i].dmg = 1; g[i].n = v - prev[i]; last = i } })
      golpeMapa.current = last >= 0 && !stops[last].exam
      if (last >= 0 && !stops[last].done) { const v = vidaGuardian(oks[last], stops[last].total); setMsg(`⚔️ ¡Golpe! ${genero(guards[last], 'Al')} ${guards[last].nombre} le quedan ${v.left} de ${v.max}.`) }
    }
    okPrev.current = oks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, oks.join()])

  useEffect(() => {
    if (open) return
    const recien = newlyOpened(prevDones.current, dones)
    if (recien.length) {
      recien.forEach((i) => { flash.current[i] = 1 })
      const n = recien[recien.length - 1] + 1
      setMsg(`✨ ¡Puerta ${n} abierta!`)
      sonar(recien.some((i) => stops[i].exam) ? 'puertaJefe' : 'puerta') // la del jefe suena más grande
    } else if (golpeMapa.current) sonar('golpe')
    golpeMapa.current = false
    prevDones.current = dones
  }, [open, dones.join()])

  useEffect(() => {
    if (!open) return
    const el = document.getElementById(`it-${open.anchor}`)
    if (el) el.scrollIntoView(); else window.scrollTo(0, 0)
  }, [open])

  useEffect(() => { loadArt(course.id).then(setArt) }, [course.id])

  // Modo cine. Con pantalla completa del navegador si la hay (computadora, Android, iPad); en el iPhone, que no la ofrece,
  // la página simplemente ocupa todo el alto visible. La pantalla completa es de toda la página, así los desafíos se resuelven sin salir.
  const salirPantalla = () => {
    if (!api.current) return
    api.current = false
    try { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {}) } catch { /* ya había salido */ }
  }
  const salirCine = () => { cineAuto.current = false; setCine(false); salirPantalla() }
  const alternarCine = () => {
    if (cine) { salirCine(); return }
    cineAuto.current = false
    setCine(true)
    const el = document.documentElement
    const pedir = el.requestFullscreen || el.webkitRequestFullscreen
    if (!pedir) return
    try { api.current = true; pedir.call(el)?.catch?.(() => { api.current = false }) } catch { api.current = false }
  }
  useEffect(() => {
    // El navegador sale de la pantalla completa por su cuenta (Esc, gesto): el modo cine se apaga con ella.
    const cambio = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement && api.current) { api.current = false; cineAuto.current = false; setCine(false) } }
    document.addEventListener('fullscreenchange', cambio); document.addEventListener('webkitfullscreenchange', cambio)
    const mq = window.matchMedia?.('(orientation: landscape)')
    const mqMovil = window.matchMedia?.('(pointer: coarse) and (orientation: landscape) and (max-height: 560px)')
    const giro = () => {
      if (mq) setApaisado(mq.matches)
      if (mqMovil?.matches) { cineAuto.current = true; setCine(true) }
      else if (cineAuto.current) { cineAuto.current = false; setCine(false); salirPantalla() }
    }
    mq?.addEventListener?.('change', giro)
    mqMovil?.addEventListener?.('change', giro)
    const limpiarToques = () => { if (toquesPad.current.size) { toquesPad.current.clear(); pad.current = [0, 0] } }
    window.addEventListener('blur', limpiarToques)
    return () => {
      document.removeEventListener('fullscreenchange', cambio); document.removeEventListener('webkitfullscreenchange', cambio)
      mq?.removeEventListener?.('change', giro)
      mqMovil?.removeEventListener?.('change', giro)
      window.removeEventListener('blur', limpiarToques)
      salirPantalla()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!cine) return
    const root = document.documentElement
    // Sin barras de desplazamiento detrás del mapa. Solo con el mapa a la vista: dentro de un ejercicio la página tiene que poder
    // desplazarse, porque la barra de arriba y el panel del duelo (con «Mapa») son `sticky` y con `overflow: hidden` se van con el scroll.
    if (!open) root.classList.add('cine-activo')
    const onKey = (e) => { if (e.key === 'Escape' && !open && !cofre) salirCine() }
    window.addEventListener('keydown', onKey)
    return () => { root.classList.remove('cine-activo'); window.removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cine, open, cofre])
  useEffect(() => {
    // Lo que queda detrás del mapa no se alcanza con Tab ni con lectores de pantalla mientras dura el modo cine.
    if (!cine || open) return
    const detras = [...document.querySelectorAll('.nav-wrap, .crumbs, .juego-hero, .juego-lado, .backlink')]
    detras.forEach((el) => { el.inert = true })
    return () => detras.forEach((el) => { el.inert = false })
  }, [cine, open])
  useEffect(() => {
    const el = area.current
    if (!cine || open || !el || typeof ResizeObserver === 'undefined') return
    const medir = () => setCaja({ w: el.clientWidth, h: el.clientHeight })
    medir()
    const ro = new ResizeObserver(medir); ro.observe(el)
    return () => ro.disconnect()
  }, [cine, open, art])

  // El audio se habilita con el primer toque o tecla (regla de los navegadores).
  useEffect(() => {
    const ev = ['pointerdown', 'pointerup', 'keydown']
    ev.forEach((e) => window.addEventListener(e, desbloquear, true))
    return () => ev.forEach((e) => window.removeEventListener(e, desbloquear, true))
  }, [])

  // El mapa se acomoda arriba al volver de un ejercicio (sin tener que desplazarse) y, en pantallas táctiles, también al entrar.
  const huboDesafio = useRef(false)
  useEffect(() => {
    if (open) { huboDesafio.current = true; if (toquesPad.current.size) { toquesPad.current.clear(); pad.current = [0, 0] } return }
    if (art !== undefined && (huboDesafio.current || window.matchMedia?.('(pointer: coarse)').matches)) stage.current?.scrollIntoView({ block: 'start' })
  }, [open, art])

  // Objetos nuevos: se anuncian y se ponen solos (si ocupaban el mismo lugar, reemplazan al anterior).
  useEffect(() => {
    if (!practica) return
    const nuevos = ganadosAhora.filter((id) => !obj.ganados.includes(id))
    if (!nuevos.length) return
    let puestos = obj.puestos
    const guardados = []
    nuevos.forEach((id) => { const r = ponerObjeto(puestos, id); if (r) puestos = r; else guardados.push(id) })
    const next = { ganados: [...obj.ganados, ...nuevos], puestos }
    setObj(next); guardarObj(practica.id, next); sonar('cofre')
    const nombres = nuevos.map((id) => OBJETOS.find((o) => o.id === id)?.nombre).filter(Boolean).join(' y ')
    const resto = guardados.length ? ` Ya llevás ${MAX_PUESTOS} objetos: quedó guardado en «Objetos del personaje».` : ' Ya lo llevás puesto.'
    setMsg((m) => `${m.startsWith('✨') ? `${m} ` : ''}🎁 ¡Ganaste: ${nombres}!${resto}`)
  }, [ganadosAhora.join()])

  useEffect(() => {
    if (open || cofre || !stops.length || !art) return
    const ctx = canvas.current.getContext('2d'), s = art.s || 1, hd = !!art.hd
    ctx.imageSmoothingEnabled = hd
    if (hd) ctx.imageSmoothingQuality = 'high'
    if (lateral) {
      return iniciarLateral({ ctx, art, stops, states, dones, guards, finished, examen, cofres, abiertos, obj, pos, anim, gfx, flash, pad, act, nuevoGfx, setMsg, setOpen, setCofre,
        sinMovimiento: !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, tecla: window.matchMedia?.('(pointer: coarse)').matches ? '' : ' · Enter' })
    }
    const lv = nivel(stops.length), bg = buildLevel(lv, art, marg)
    const visibles = cofres.filter((c) => dones[c.i]).map((c) => ({ ...c, ...lugarCofre(lv, c.i) })).filter((c) => c.cx !== undefined)
    if (!pos.current) pos.current = { ...lv.start, dir: 'up' }
    const p = pos.current
    const open01 = (anim.current ||= dones.map((d) => (d ? 1 : 0)))
    gfx.current ||= nuevoGfx()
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
    const bump = (i) => { if (states[i] === 'locked') setMsg(`Primero superá «${stops[i - 1].label}».`) }
    const move = (dx, dy, dt) => {
      const nx = p.x + dx * SPEED * dt, ny = p.y + dy * SPEED * dt
      const hx = probe(nx, p.y); if (hx === null) p.x = nx; else if (typeof hx === 'number') bump(hx)
      const hy = probe(p.x, ny); if (hy === null) p.y = ny; else if (typeof hy === 'number') bump(hy)
    }

    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const tecla = window.matchMedia?.('(pointer: coarse)').matches ? '' : ' · Enter'
    const draw = (near, moving, nc) => {
      const cy = Math.round(cam * s) / s
      ctx.drawImage(bg, 0, Math.round(cy * s), viewW * s, VIEW_H * s, 0, 0, viewW * s, VIEW_H * s)
      ctx.save(); ctx.scale(s, s)
      ctx.save(); ctx.translate(marg * T, 0) // lo que sigue se dibuja en coordenadas del mapa
      Object.entries(lv.gateAt).forEach(([r, i]) => {
        const y = r * T - cy
        if (y > -2 * T && y < VIEW_H + T) drawDoor(ctx, art, 5 * T, y, { st: states[i], label: String(i + 1), boss: i === stops.length - 1 && !!examen, open: open01[i], pulse: (Math.sin(t * 5) + 1) / 2, flash: flash.current[i] || 0 })
        const g = gfx.current[i]
        if (art.vil && g.fade > 0 && y > -3 * T && y < VIEW_H + T) { // el guardián se para frente a su puerta
          const cx = 5 * T + T / 2, by = y + T - 1, v = vidaGuardian(stops[i].ok, stops[i].total)
          const cayendo = stops[i].vence && !sinMovimiento && g.caida < FIN_CAIDA
          const pose = cayendo ? poseCaida(g.caida) : poseGuardian({ vencido: stops[i].vence, golpeado: g.hit > 0, pct: v.pct, amenaza: near === i && states[i] === 'current', t })
          const h = drawGuardian(ctx, art, guards[i].fila, pose, cx, by, { alpha: g.fade, dx: cayendo ? sacudidaCaida(g.caida) : g.hit > 0 ? Math.round(Math.sin(t * 50) * 2 * g.hit) : 0 })
          if (states[i] === 'current') drawHp(ctx, cx - 8, by - h - 9, v.left, v.max, hd)
          if (g.dmg > 0) drawDamage(ctx, cx, by - h - 12, g.n, g.dmg, hd)
        }
      })
      drawChest(ctx, art, 5 * T, T - cy, finished)
      visibles.forEach((c) => drawCofreRepaso(ctx, art, c.x, c.y - cy, abiertos.includes(String(c.n)), t))
      const fy = p.y - cy + HB / 2
      drawHero(ctx, art, p.x, fy, p.dir, Math.floor(t * 16), moving, obj.puestos, true, { t, quieto: sinMovimiento })
      ctx.restore()
      drawAmbiente(ctx, art, bg, viewW, VIEW_H, cy, marg, t, sinMovimiento)
      if (near >= 0 || nc >= 0) {
        ctx.save(); ctx.translate(marg * T, 0)
        if (near >= 0) drawBubble(ctx, p.x, fy + 4, states[near] === 'locked' ? 'Bloqueada' : stops[near].exam ? `¡Jefe!${tecla}` : `¡Duelo!${tecla}`, hd)
        else drawBubble(ctx, p.x, fy + 4, `¡Cofre!${tecla}`, hd)
        ctx.restore()
      }
      ctx.restore()
    }

    const norm = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const onDown = (e) => {
      const k = norm(e)
      if (KEYS[k]) { held.add(k); e.preventDefault() }
      else if (k === 'Enter' || k === ' ' || k === 'e') {
        // La acción anda aunque el foco haya quedado en otro lado; solo se respeta al escribir y a los botones (Enter y Espacio los activan).
        const t = e.target, tag = t?.tagName
        const escribiendo = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable
        const nativo = k !== 'e' && (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY')
        if (!escribiendo && !nativo) { act.current = true; e.preventDefault() }
      }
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
      const nc = near >= 0 ? -1 : visibles.findIndex((c) => Math.hypot(p.x - c.cx, p.y - c.cy) < 1.2 * T)
      if (act.current) { act.current = false; if (near >= 0 && states[near] !== 'locked') { setMsg(''); setOpen(stops[near]); return } else if (near >= 0) bump(near); else if (nc >= 0) { setMsg(''); setCofre(visibles[nc]); return } }
      open01.forEach((v, i) => { open01[i] = Math.max(0, Math.min(1, v + ((dones[i] ? 1 : -1) * dt) / 0.6)) })
      gfx.current.forEach((g, i) => { g.hit = Math.max(0, g.hit - dt / 0.8); g.dmg = Math.max(0, g.dmg - dt / 1.1); g.caida = stops[i].vence ? g.caida + dt * 1000 : 0
        // se desvanece recién cuando ya estuvo un momento en el piso
        g.fade = stops[i].vence ? (sinMovimiento || g.caida > FIN_CAIDA + 700 ? Math.max(0, g.fade - dt / 1.6) : g.fade) : 1 })
      Object.keys(flash.current).forEach((i) => { flash.current[i] = Math.max(0, flash.current[i] - dt / 1.4) })
      cam += (camTarget() - cam) * Math.min(1, dt * 6)
      if (finished && p.y < 2.5 * T) setMsg('¡Recorriste todo el mapa!')
      draw(near, moving, nc)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cofre, dones.join(), abiertos.join(), obj.puestos.join(), art, marg])

  if (!practica) return null
  const listo = art !== undefined, esc = art?.s || 1

  // Volver a intentar el mismo examen: igual que «Empezar de nuevo» de la actividad (respuestas en blanco, ronda nueva).
  // En el panel del docente sigue contando el primer examen corregido; los reintentos son práctica.
  const reintentarExamen = () => {
    const a = applyHidden(examen)
    try { localStorage.setItem(activityKey(a), JSON.stringify({ values: {}, checked: {}, submitted: false, round: (saved(a).round || 0) + 1 })) } catch { setMsg('El navegador no permite guardar: no se pudo empezar de nuevo.'); return }
    activityChanged(examen.id, 'v2')
    setIntento((n) => n + 1)
    setOpen(stops[stops.length - 1])
    window.scrollTo(0, 0)
  }

  // Empezar el juego de nuevo sin pasar por los desafíos: deja en blanco la práctica y el examen (como «Empezar de nuevo» de cada
  // actividad, en todos los dispositivos), cierra los cofres, devuelve a los guardianes y al personaje a la salida y vuelve a mostrar
  // la entrada del jefe. Los objetos ganados se conservan; solo `todo` (modo prueba del docente) también los borra.
  const reiniciarJuego = (todo) => {
    const blanco = (a) => ({ values: {}, checked: {}, submitted: false, round: (saved(a).round || 0) + 1 })
    try {
      const p = applyHidden(practica)
      localStorage.setItem(activityKey(p), JSON.stringify(blanco(p)))
      if (examen) { const e = applyHidden(examen); localStorage.setItem(activityKey(e), JSON.stringify(blanco(e))) }
      localStorage.removeItem(COFRES + practica.id)
      if (todo) localStorage.removeItem(OBJ + practica.id)
      Object.keys(sessionStorage).filter((k) => k.startsWith('juego-jefe:')).forEach((k) => sessionStorage.removeItem(k))
    } catch { setMsg('El navegador no permite guardar: no se pudo reiniciar el juego.'); setReiniciar(null); return }
    activityChanged(practica.id, 'v1')
    if (examen) activityChanged(examen.id, 'v2')
    setAbiertos([])
    if (todo) setObj(leerObj(practica.id))
    gfx.current = null; okPrev.current = null; pos.current = null
    setIntento((n) => n + 1)
    setReiniciar(null)
    setMsg(todo ? '↺ Juego reiniciado desde cero (también objetos y cofres).' : '↺ Juego reiniciado: los guardianes volvieron. Conservás tus objetos.')
  }

  if (open) {
    return (
      <>
        <p className="backlink"><button type="button" className="btn ghost small" onClick={() => setOpen(null)}>← Volver al mapa</button></p>
        <Duelo key={open.label} stop={open} guardian={guards[Math.max(0, stops.findIndex((s) => s.label === open.label))]} art={art} onVolver={() => setOpen(null)} onReintentar={reintentarExamen} />
        <Activity key={`${open.activity.id}:${intento}`} activity={open.activity} course={`${course.title} «${sectionId}»`} term={term.title}
          extra={open.exam ? undefined : (item, estado) => <Sabio pista={pistaDe(open.activity.id, item.id)} {...estado} />} />
      </>
    )
  }

  const cerrarCofre = (repasar) => {
    const c = cofre
    if (c && !abiertos.includes(String(c.n))) {
      const next = [...abiertos, String(c.n)]
      setAbiertos(next); sonar('cofre')
      try { localStorage.setItem(COFRES + practica.id, JSON.stringify(next)) } catch { /* sin almacenamiento: queda en esta sesión */ }
    }
    setCofre(null)
    if (repasar && c) setOpen(stops[c.i])
  }

  const alternarObjeto = (id) => {
    if (!obj.ganados.includes(id)) return false
    const puestos = obj.puestos.includes(id) ? obj.puestos.filter((p) => p !== id) : ponerObjeto(obj.puestos, id)
    if (!puestos) return false // ya lleva el máximo: primero hay que sacar uno
    const next = { ...obj, puestos }
    setObj(next); guardarObj(practica.id, next)
    return true
  }

  // Solo docente: deja el Examen 1 resuelto y entregado, para probar el final sin completarlo a mano. No se registra puntaje.
  const probarExamen = () => {
    const a = applyHidden(examen)
    try { localStorage.setItem(activityKey(a), JSON.stringify(examenResuelto(a, saved(a)))) } catch { setMsg('El navegador no permite guardar: no se pudo completar el examen.'); return }
    activityChanged(examen.id, 'v2')
    setOpen(stops[stops.length - 1])
  }

  const soltarToque = (id) => {
    if (toquesPad.current.delete(id)) pad.current = combinarToques(toquesPad.current)
  }
  const hold = (cls, label, v) => (
    <button type="button" aria-label={label} className={`dpad ${cls}`}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.setPointerCapture?.(e.pointerId)
        toquesPad.current.set(e.pointerId, v)
        pad.current = combinarToques(toquesPad.current)
      }}
      onPointerUp={(e) => soltarToque(e.pointerId)}
      onPointerCancel={(e) => soltarToque(e.pointerId)}
      onLostPointerCapture={(e) => soltarToque(e.pointerId)}
      onPointerLeave={(e) => { if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) soltarToque(e.pointerId) }} />
  )

  return (
    <>
      <nav className="crumbs" aria-label="Ruta de navegación">
        <span><a href={BASE}>Cursos</a></span><span><a href={back}>{course.title} «{sectionId}»</a></span><span><b aria-current="page">Modo aventura</b></span>
      </nav>
      <header className="hero juego-hero"><h1>Modo aventura · {term.title}</h1>
        <p className="sub">{lateral ? `Avanzá por ${cfgCurso?.ambiente === 'bosque' ? 'el bosque' : cfgCurso?.ambiente === 'cueva' ? 'la cueva' : cfgCurso?.ambiente === 'pantano' ? 'el pantano' : cfgCurso?.ambiente === 'volcan' ? 'el volcán' : 'la torre'}. Moverte: ← → o A y D; saltar: ↑ o W. Abrir una puerta o un cofre: Enter, Espacio, E o un clic. En el celular: las flechas y la A.` : 'Subí por el camino. Moverte: flechas o WASD. Abrir una puerta o un cofre: Enter, Espacio, E o un clic. En el celular: la cruz y la A.'}</p></header>
      <div className="juego-layout">
        <div className={`juego-stage${cine ? ' cine' : ''}`} ref={stage}>
          <div className="juego-barra">
            <div className="juego-hud" role="status">
              <span>🚪 {dones.filter(Boolean).length}/{stops.length} puertas</span>
              <span>⭐ Práctica (1.er intento): <b>{puntaje.practica}/100</b></span>
              {cofres.length > 0 && <span>📦 Cofres: <b>{cofres.filter((c) => abiertos.includes(String(c.n))).length}/{cofres.length}</b></span>}
              {puntaje.examen !== null && <span>🏆 Examen 1: <b>{puntaje.examen}/100</b></span>}
            </div>
            <BotonSonido />
            <button type="button" className="cine-btn" aria-pressed={cine} aria-label="Pantalla completa" title={cine ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa'} onClick={alternarCine}>
              <span aria-hidden="true">{cine ? '✕' : '⛶'}</span><span className="cine-txt"> {cine ? 'Salir' : 'Pantalla completa'}</span>
            </button>
          </div>
          <div className="juego-area" ref={area}>
          {art === null
            ? <p className="juego-msg" role="alert">No se pudieron cargar los dibujos del juego. Podés seguir con la lista de desafíos.</p>
            : <canvas ref={canvas} className={`juego-canvas${art?.hd ? ' hd' : ''}`} width={viewW * esc} height={VIEW_H * esc} style={{ ...(art?.suelo?.pasto?.[0] ? { backgroundColor: art.suelo.pasto[0] } : null), ...(cine && caja ? { width: viewW * escalaCine(caja.w, caja.h, viewW, VIEW_H), height: VIEW_H * escalaCine(caja.w, caja.h, viewW, VIEW_H) } : null) }} onClick={() => { act.current = true }} role="img" aria-label={lateral ? `Escenario lateral (${cfgCurso?.nombre || 'recorrido'}): un sendero con puertas numeradas, cada una custodiada por un guardián` : 'Mapa del juego: un camino con puertas numeradas, cada una custodiada por un guardián'} />}
          {!listo && <p className="juego-msg">Cargando el mapa…</p>}
          <div className={`dpad-wrap${lateral ? ' lateral' : ''}`}>
            {lateral && hold('upleft', 'Saltar hacia atrás', [-1, -1])}
            {hold('up', lateral ? 'Saltar' : 'up', [0, -1])}
            {lateral && hold('upright', 'Saltar hacia adelante', [1, -1])}
            {hold('left', lateral ? 'Izquierda' : 'left', [-1, 0])}
            {hold('right', lateral ? 'Derecha' : 'right', [1, 0])}
            {!lateral && hold('down', 'down', [0, 1])}
            <button type="button" className="dpad act" aria-label="Abrir puerta o cofre" onClick={() => { act.current = true }}>A</button>
          </div>
          </div>
          <p className="juego-msg" role="status" title={msg || hint}>{msg || hint}</p>
          {finished && puntaje.pendiente && (
            <section className="juego-card warn" aria-live="polite">
              <h2>🔒 Cofre cerrado con tu puntaje</h2>
              <p>Abriste todas las puertas. Para conocer tu resultado, mirá primero el puntaje del Examen 1.</p>
              <button type="button" className="btn small" onClick={() => setOpen(stops[stops.length - 1])}>Ir al Examen 1</button>
            </section>
          )}
          {finished && !puntaje.pendiente && (
            <section className={`juego-card ${puntaje.aprobado ? 'ok' : 'warn'}`} aria-live="polite">
              <h2>{puntaje.aprobado ? '🎉 ¡Cuatrimestre completado!' : '📦 Cofre abierto — Seguí practicando'}</h2>
              <p>Resultado del recorrido: <strong>{puntaje.final} / 100</strong> (mínimo en el juego: {MIN_APROBADO}/100).</p>
              <p className="sub">Este puntaje es solo del juego y no reemplaza la nota oficial. Para mejorar tu marca al 1.er intento, usá «Empezar de nuevo» en la práctica.</p>
              {examen && !stops[stops.length - 1].vence && (
                <button type="button" className="btn small" onClick={reintentarExamen}>El jefe resistió: volver a intentar el Examen 1</button>
              )}
            </section>
          )}
        </div>
        <div className="juego-lado">
        <details className="juego-details" open={wide}>
          <summary className="juego-h2">Desafíos del recorrido ({dones.filter(Boolean).length}/{stops.length})</summary>
          <ul className="juego-list">
            {stops.map((s, i) => (
              <li key={s.label}><button type="button" className="btn small" disabled={states[i] === 'locked'} onClick={() => setOpen(s)}>
                {s.label} · {guards[i].nombre} · {states[i] === 'locked' ? 'bloqueado' : s.done ? genero(guards[i], 'vencido') : s.exam ? 'siguiente' : `vida ${s.total - s.ok}/${s.total}`}</button></li>
            ))}
          </ul>
        </details>
        <button type="button" className="btn ghost small juego-reiniciar" onClick={() => setReiniciar('juego')}>↺ Empezar el juego de nuevo</button>
        {teacher && examen && (
          <details className="juego-prueba">
            <summary className="juego-h2">🧪 Modo prueba (solo docente)</summary>
            <button type="button" className="btn small" onClick={probarExamen}>Completar y entregar el Examen 1</button>
            <small>Reemplaza tus respuestas del examen por las correctas. Después tocá «Ver mi puntaje».</small>
            <button type="button" className="btn ghost small" onClick={() => setReiniciar('todo')}>↺ Reiniciar todo (incluye objetos y cofres)</button>
          </details>
        )}
        <Armario art={art} ganados={obj.ganados} puestos={obj.puestos} onAlternar={alternarObjeto} abierto={wide} />
        </div>
      </div>
      <p className="backlink"><a href={back}>← Volver a {course.title} «{sectionId}»</a></p>
      {reiniciar && (
        <Dialog
          title={reiniciar === 'todo' ? '¿Reiniciar todo el juego?' : '¿Empezar el juego de nuevo?'}
          confirmLabel="Sí, empezar de nuevo"
          onCancel={() => setReiniciar(null)}
          onConfirm={() => reiniciarJuego(reiniciar === 'todo')}
        >
          {reiniciar === 'todo'
            ? 'Se borran las respuestas de la práctica y del Examen 1, los cofres abiertos y también los objetos ganados.'
            : 'Se borran tus respuestas de la práctica y del Examen 1 (en todos tus dispositivos) y los guardianes vuelven. Conservás los objetos que ganaste. En el panel de tu docente sigue contando tu primer examen corregido.'}
        </Dialog>
      )}
      {cofre && <Cofre cofre={cofre} actividad={practica.id} onClose={() => cerrarCofre(false)} onRepasar={() => cerrarCofre(true)} />}
    </>
  )
}
