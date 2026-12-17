// Video «Modo aventura»: las escenas de juego las dibuja el propio juego (iniciarLateral) con un reloj virtual;
// encima van los carteles. No modifica nada de src/juego: solo lo usa.
import { loadArt, drawGuardian, drawHero } from '../../src/juego/sprites'
import { iniciarLateral, temaLateral, SEGW } from '../../src/juego/lateral'
import { estados, guardianDe, poseCaida, sacudidaCaida, FIN_CAIDA, POSE } from '../../src/juego/mapa'
import { juegoDelCurso } from '../../src/juego/cursos'
import { FPS, ESCENAS } from './linea.mjs'

const W = 1920, H = 1080
const TINTA = '#141a2b', AZUL = '#1b3fa0', RESALTA = '#ffe566', OK = '#17703f', NO = '#b3261e', SUAVE = '#525c72'
const salida = document.getElementById('salida'), c = salida.getContext('2d')

// ---------- reloj virtual y azar repetible ----------
let reloj = 0, pendiente = null, semilla = 1
window.requestAnimationFrame = (f) => { pendiente = f; return 1 }
window.cancelAnimationFrame = () => { pendiente = null }
performance.now = () => reloj
Math.random = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }

// ---------- lienzo del juego (480×288 lógicos a 4×) ----------
const G = document.createElement('canvas'); G.width = 1920; G.height = 1152
const g = G.getContext('2d')
const artes = {}
let factor = 1, ocultarSombra = null
const setT = g.setTransform.bind(g)
// El juego llama a setTransform al empezar el cuadro y otra vez antes de la barrita de puertas: así se la puede ocultar.
let llamada = 0, sinRiel = false
g.setTransform = (a, b, cc, d, e, f) => {
  llamada++
  g.globalAlpha = sinRiel && llamada >= 2 ? 0 : 1
  setT(a * factor, b * factor, cc * factor, d * factor, e * factor, f * factor)
}
const rellenar = g.fill.bind(g)
g.fill = (...args) => { if (ocultarSombra && g.fillStyle === ocultarSombra) return; rellenar(...args) }
const normalizar = (color) => { const p = document.createElement('canvas').getContext('2d'); p.fillStyle = color; return p.fillStyle }

let detener = null
function juego(curso, { puertas, jefe = true, x = 90, puestos = [], abiertas = 0, cofres = [], sinHeroe = false, riel = true }) {
  detener?.()
  const art = artes[curso], cfg = juegoDelCurso(curso)
  factor = 4 / art.s
  sinRiel = !riel
  const stops = Array.from({ length: puertas }, (_, i) => ({ ok: 0, total: 3, vence: i < abiertas, exam: jefe && i === puertas - 1 }))
  const dones = stops.map((_, i) => i < abiertas)
  const states = estados(dones).states.slice()
  const guards = stops.map((_, i) => guardianDe(i, puertas, jefe, cfg))
  const refs = {
    pos: { current: { x, jy: 0, vy: 0, dir: 'right' } }, anim: { current: dones.map((d) => (d ? 1 : 0)) },
    gfx: { current: stops.map((s) => ({ fade: s.vence ? 0 : 1, caida: s.vence ? FIN_CAIDA + 5000 : 0, hit: 0, dmg: 0, n: 0 })) },
    flash: { current: {} }, pad: { current: [0, 0] }, act: { current: false },
  }
  const obj = { puestos, ganados: puestos }
  ocultarSombra = sinHeroe ? normalizar(temaLateral(art.ambiente).sombraHeroe) : null
  const vacio = document.createElement('canvas')
  const usado = sinHeroe ? { ...art, heroe: vacio, salto: null } : art
  detener = iniciarLateral({ ctx: g, art: usado, stops, states, dones, guards, finished: false, examen: jefe, cofres, abiertos: [], obj, ...refs,
    nuevoGfx: () => [], setMsg: () => {}, setOpen: () => {}, setCofre: () => {}, sinMovimiento: false, tecla: '' })
  return { stops, states, dones, obj, ...refs }
}
const paso = () => { llamada = 0; reloj += 1000 / FPS; const f = pendiente; pendiente = null; f?.(reloj) }
// Lleva al héroe hasta x en este cuadro usando su propia caminata.
const caminar = (j, destino) => {
  const p = j.pos.current, falta = destino - p.x
  if (falta > 0.5) { j.pad.current = [1, 0]; p.x = destino - 118 / FPS } else j.pad.current = [0, 0]
}

// ---------- ayudas de dibujo ----------
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const suave = (v) => { const k = lim(v); return k * k * (3 - 2 * k) }
const rebote = (v) => { const k = lim(v); return 1 - (1 + 9 * k) * Math.exp(-9 * k) }
const caja = (x, y, w, h, r = 32, fondo = '#ffffff', borde = TINTA, grosor = 6) => {
  c.save(); c.shadowColor = 'rgba(10,16,32,0.35)'; c.shadowBlur = 30; c.shadowOffsetY = 12
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fondo; c.fill(); c.restore()
  if (grosor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.lineWidth = grosor; c.strokeStyle = borde; c.stroke() }
}
const fuente = (px, titulo = false, peso = titulo ? 800 : 600) => `${peso} ${px}px '${titulo ? 'Bricolage Grotesque' : 'Figtree'}'`
const texto = (s, x, y, px, { color = TINTA, titulo = false, centro = true, peso } = {}) => {
  c.font = fuente(px, titulo, peso); c.fillStyle = color; c.textAlign = centro ? 'center' : 'left'; c.textBaseline = 'middle'
  c.fillText(s, x, y)
}
// Cartel superior con una o dos líneas; entra con un resorte.
function cartel(lineas, t, { y = 112, px = 72, nota = null, marca = null } = {}) {
  const k = rebote(t / 0.5)
  c.font = fuente(px, true)
  let ancho = Math.max(...lineas.map((l) => c.measureText(l).width))
  if (nota) { c.font = fuente(44); ancho = Math.max(ancho, c.measureText(nota).width) }
  const w = ancho + 120, h = lineas.length * px * 1.18 + (nota ? 68 : 0) + 56
  c.save(); c.translate(0, (1 - k) * -60); c.globalAlpha *= lim(k * 1.4)
  caja(W / 2 - w / 2, y, w, h)
  lineas.forEach((l, i) => texto(l, W / 2, y + 28 + px * 1.18 * (i + 0.5), px, { titulo: true }))
  if (nota) texto(nota, W / 2, y + h - 56, 44, { color: SUAVE })
  if (marca) { caja(W / 2 - w / 2 - 30, y - 34, 220, 80, 40, RESALTA); texto(marca, W / 2 - w / 2 + 80, y + 7, 46, { titulo: true }) }
  c.restore()
}
const fondoJuego = () => c.drawImage(G, 0, 0)
const velo = (a) => { c.fillStyle = `rgba(14,20,38,${a})`; c.fillRect(0, 0, W, H) }
function guardianGrande(curso, fila, pose, x, y, k, dx = 0) {
  const art = artes[curso]
  c.save(); c.translate(x, y); c.scale(k, k); drawGuardian(c, art, fila, pose, 0, 0, { dx }); c.restore()
}
function heroeGrande(x, y, k, puestos, t, dir = 'down') {
  c.save(); c.translate(x, y); c.scale(k, k); drawHero(c, artes[1], 0, 0, dir, 0, false, puestos, true, { t, quieto: false, salto: null }); c.restore()
}
const boton = (x, y, w, rotulo, activo, fondo = AZUL, color = '#fff') => {
  const e = activo ? 0.94 : 1
  c.save(); c.translate(x + w / 2, y + 55); c.scale(e, e)
  caja(-w / 2, -55, w, 110, 26, fondo, TINTA, 4); texto(rotulo, 0, 2, 52, { color, peso: 800 })
  c.restore()
}
const barra = (x, y, w, pct, rotulo) => {
  caja(x, y, w, 44, 22, '#eef3fb', TINTA, 4)
  if (pct > 0.005) { c.beginPath(); c.roundRect(x + 5, y + 5, (w - 10) * pct, 34, 17); c.fillStyle = '#e0334f'; c.fill() }
  texto(rotulo, x + w / 2, y + 90, 48, { peso: 800 })
}
function cursor(x, y, apretado) {
  c.save(); c.translate(x, y); c.scale(apretado ? 3.2 : 3.6, apretado ? 3.2 : 3.6)
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.lineTo(6, 17); c.lineTo(10, 26); c.lineTo(15, 24); c.lineTo(11, 15); c.lineTo(19, 14); c.closePath()
  c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = TINTA; c.stroke(); c.restore()
}
const SABIO = ['.....oo.....', '....oppo....', '...opyppo...', '..opppppo...', 'ooooooooooo.', '..occccco...', '..owcocwo.o.', '..wwwwwww.y.', '..owwwwwo.m.', '.oppwwwppom.', '.opppwppppm.', 'oppppppppom.', 'ooooooooooo.']
const COLOR = { o: '#141a2b', p: '#3949ab', y: '#ffd54f', c: '#f2c29b', w: '#f4f4f8', m: '#8d5a34' }
const sabio = (x, y, k) => SABIO.forEach((f, j) => [...f].forEach((l, i) => { if (COLOR[l]) { c.fillStyle = COLOR[l]; c.fillRect(x + i * k, y + j * k, k + 0.5, k + 0.5) } }))

// ---------- escenas ----------
const ESC = {}

ESC.inicio = {
  crear: () => juego('1', { puertas: 4, x: 100 }),
  antes: (j, t) => caminar(j, Math.min(218, 100 + Math.max(0, t - 0.4) * 46)),
  dibujar: (j, t) => {
    fondoJuego()
    caja(430, 140, 1060, 318, 40)
    texto('Modo aventura', W / 2, 244, 132, { titulo: true })
    texto('Tu práctica de Matemática, hecha juego.', W / 2, 374, 52, { color: AZUL })
    const s = 1 + 0.03 * Math.sin(t * 5)
    c.save(); c.translate(455, 146); c.rotate(-0.08); c.scale(s, s); caja(-120, -48, 240, 96, 48, RESALTA); texto('Nuevo', 0, 3, 58, { titulo: true }); c.restore()
  },
}

ESC.puertas = {
  crear: () => { const j = juego('1', { puertas: 4, x: 220, sinHeroe: true, riel: false }); j.dones.fill(true); return j },
  antes: (j, t) => { j.anim.current.fill(0); j.dones.fill(true); j.pos.current.x = 220 + suave((t - 0.6) / 4.8) * (3 * SEGW) },
  dibujar: (j, t) => { fondoJuego(); cartel(['Cada ejercicio es una puerta', 'con su guardián.'], t) },
}

// Duelo: ejercicios inventados (no son de ninguna práctica ni examen).
ESC.duelo = {
  crear: () => juego('1', { puertas: 4, x: 120, riel: false }),
  antes: () => {},
  dibujar: (j, t) => {
    fondoJuego(); velo(0.62)
    const items = [['3 + 4 · 2 =', '11'], ['√49 + 2 =', '9'], ['5² − 5 =', '20']]
    const golpes = [7.6, 9.2, 10.4]
    const vida = 3 - golpes.filter((h) => t >= h).length
    const idx = t < 8.3 ? 0 : t < 9.7 ? 1 : 2
    const mal = t >= 2.3 && t < 6.2
    const bien = t >= golpes[idx] && vida < 3
    const caida = t >= 10.5 ? (t - 10.5) * 1000 * 2 : null
    const hit = golpes.some((h) => t >= h && t < h + 0.35)
    const entra = rebote(t / 0.5)
    c.save(); c.translate(0, (1 - entra) * 80)
    // guardián
    caja(90, 340, 620, 690, 40)
    texto('Viscoso', 400, 420, 76, { titulo: true })
    const pose = caida !== null ? poseCaida(caida) : hit ? POSE.GOLPE : Math.floor(t * 2) % 2 ? POSE.B : POSE.A
    const dx = caida !== null ? sacudidaCaida(caida) : hit ? Math.round(Math.sin(t * 50) * 2) : 0
    guardianGrande('1', 0, pose, 400, 840, 6.4, dx)
    barra(150, 890, 500, vida / 3, `Vida: ${vida} de 3`)
    // ejercicio
    caja(760, 340, 1070, 690, 40)
    texto(`Ejercicio inventado · ítem ${idx + 1} de 3`, 1295, 415, 46, { color: SUAVE })
    const [pregunta, resp] = items[idx]
    let escrito = ''
    if (idx === 0) escrito = t < 1.0 ? '' : t < 1.4 ? '1' : t < 6.2 ? '14' : t < 6.6 ? '' : t < 6.9 ? '1' : '11'
    else escrito = t < golpes[idx] - 0.6 ? '' : resp
    texto(pregunta, 1190, 540, 120, { titulo: true })
    caja(1500, 472, 240, 136, 22, bien ? '#e4f5ea' : mal ? '#fdeceb' : '#fff', bien ? OK : mal ? NO : '#aeb9d0', 7)
    texto(escrito, 1620, 544, 90, { titulo: true })
    const apreta = [2.3, ...golpes].some((h) => t >= h - 0.15 && t < h + 0.1)
    boton(1075, 650, 440, 'Comprobar', apreta)
    if (mal && t < 3.9) texto('Todavía no. Probá de nuevo.', 1295, 830, 56, { color: NO, peso: 800 })
    if (t >= 3.9 && t < 7.4) {
      caja(800, 790, 990, 205, 28, '#eef2fc', AZUL, 5)
      sabio(825, 822, 11)
      texto('El sabio: ¿qué operación', 1000, 850, 50, { centro: false, peso: 800 })
      texto('se resuelve primero?', 1000, 918, 50, { centro: false, peso: 800 })
      texto('Con pista no suma color al avatar.', 1000, 968, 44, { centro: false, color: SUAVE })
    }
    if (bien && t < 10.6) texto('¡Golpe!', 1295, 850, 90, { titulo: true, color: OK })
    if (t >= 10.6) texto('¡Viscoso vencido!', 1295, 850, 90, { titulo: true, color: OK })
    c.restore()
    if (t < 6.2) cartel(['Equivocarte no te quita nada', 'en el duelo.'], t - 0.2, { y: 40, px: 68 })
    else cartel(['Cada acierto es un golpe', 'al guardián.'], t - 6.2, { y: 40, px: 68 })
    const cx = t < 6 ? 1350 + (1 - suave(t / 2)) * 400 : 1350
    cursor(cx, 715 + (1 - suave(t / 2)) * 250, apreta)
  },
}

ESC.puerta = {
  crear: () => {
    const j = juego('1', { puertas: 4, x: 220 })
    Object.assign(j.gfx.current[0], { caida: FIN_CAIDA + 300 })
    j.stops[0].vence = true
    return j
  },
  antes: (j, t) => {
    if (t >= 0.5 && !j.dones[0]) { j.dones[0] = true; j.states[0] = 'done'; j.states[1] = 'current'; j.flash.current[0] = 1 }
    if (t >= 1.6 && !j.obj.puestos.length) j.obj.puestos.push('aura')
    caminar(j, 220 + Math.max(0, t - 1.4) * 70)
  },
  dibujar: (j, t) => { fondoJuego(); cartel(['La puerta se abre', 'y seguís tu camino.'], t) },
}

ESC.cofre = {
  crear: () => juego('1', { puertas: 4, x: 345, abiertas: 1, puestos: ['aura'], cofres: [{ i: 0, n: 1, items: ['1'] }] }),
  antes: () => {},
  dibujar: (j, t) => {
    fondoJuego()
    cartel(['El cofre guarda lo que te costó,', 'para repasarlo.'], t)
    const k = rebote((t - 1) / 0.5)
    if (t < 1) return
    c.save(); c.translate(0, (1 - k) * 120); c.globalAlpha = lim(k * 1.3)
    caja(360, 370, 1200, 380, 40)
    texto('Cofre de repaso', 960, 448, 76, { titulo: true })
    texto('3 + 4 · 2: primero la multiplicación.', 960, 554, 54, {})
    texto('Te costó al primer intento. Ahora te queda.', 960, 630, 46, { color: SUAVE })
    texto('Es solo repaso: no cambia tu puntaje.', 960, 694, 46, { color: SUAVE })
    c.restore()
  },
}

ESC.objetos = {
  crear: () => juego('1', { puertas: 4, x: 345, abiertas: 1, riel: false }),
  antes: () => {},
  dibujar: (j, t) => {
    fondoJuego(); velo(0.6)
    cartel(['Ganás objetos a medida que avanzás.'], t, { y: 60, px: 70 })
    const cartas = [['Aura', ['aura'], 'Primera puerta'], ['Escudo', ['escudo'], 'Dos tercios de las puertas'], ['Hacha', ['hacha'], 'Todas las puertas']]
    cartas.forEach(([nombre, puestos, como], i) => {
      const k = rebote((t - 0.4 - i) / 0.5)
      if (t < 0.4 + i) return
      const x = 90 + i * 600
      c.save(); c.translate(0, (1 - k) * 100); c.globalAlpha = lim(k * 1.3)
      caja(x, 290, 540, 720, 40)
      heroeGrande(x + 270, 750, 9, puestos, t, 'down')
      texto(nombre, x + 270, 850, 80, { titulo: true })
      texto(como, x + 270, 940, 44, { color: SUAVE })
      c.restore()
    })
  },
}

ESC.jefe = {
  crear: () => juego('1', { puertas: 4, x: 3 * SEGW + 120, abiertas: 3, riel: false, puestos: ['aura', 'escudo', 'hacha'] }),
  antes: () => {},
  dibujar: (j, t) => {
    fondoJuego()
    if (t < 2.5) {
      velo(0.86)
      const k = rebote(t / 0.8)
      guardianGrande('1', 3, Math.floor(t * 2.2) % 2 ? POSE.ATAQUE : POSE.A, 960, 800, 8 * (0.7 + 0.3 * k))
      texto('Caballero Oscuro', 960, 900, 100, { titulo: true, color: '#fff' })
      cartel(['El jefe final es el Examen 1.'], t - 0.2, { y: 60 })
      return
    }
    velo(0.62)
    const visto = t >= 5.6
    const caida = visto ? (t - 5.6) * 1000 : null
    caja(90, 340, 620, 690, 40)
    texto('Caballero Oscuro', 400, 420, 66, { titulo: true })
    guardianGrande('1', 3, caida !== null ? poseCaida(caida) : Math.floor(t * 2) % 2 ? POSE.B : POSE.A, 400, 840, 6.4, caida !== null ? sacudidaCaida(caida) : 0)
    barra(150, 890, 500, visto ? 1 - suave((t - 5.6) / 0.6) : 1, caida !== null && caida >= FIN_CAIDA ? '¡Vencido!' : visto ? '' : 'Vida completa')
    caja(760, 340, 1070, 690, 40)
    texto('Examen 1', 1295, 430, 90, { titulo: true })
    for (let i = 0; i < 3; i++) {
      texto(`${i + 1}.`, 850, 545 + i * 90, 52, { color: SUAVE })
      c.fillStyle = '#dbe1ee'; c.beginPath(); c.roundRect(900, 520 + i * 90, 520 - i * 60, 30, 15); c.fill()
      const w = 200 * suave((t - 2.8 - i * 0.4) / 0.4)
      if (w > 1) { c.fillStyle = AZUL; c.beginPath(); c.roundRect(1520, 520 + i * 90, w, 40, 14); c.fill() }
    }
    if (t < 4.4) boton(1065, 830, 460, 'Entregar', t >= 4.2)
    else if (!visto) boton(985, 830, 620, 'Ver mi puntaje', t >= 5.4, RESALTA, TINTA)
    else texto('82 / 100', 1295, 890, 140, { titulo: true, color: OK })
    if (!visto) { cartel(['Su vida no baja mientras escribís.'], t - 2.5, { y: 60 }); cursor(t < 4.4 ? 1420 : 1500, 900, t >= 4.2 && t < 4.4 || t >= 5.4) }
    else cartel(['Con 60 o más, lo vencés.'], t - 5.6, { y: 40, nota: 'Ganás la capa. Con 90 o más, la espada de fuego.' })
  },
}

ESC.puntaje = {
  crear: () => juego('1', { puertas: 4, x: 3 * SEGW + 300, abiertas: 4, riel: false, puestos: ['aura', 'escudo', 'hacha'] }),
  antes: () => {},
  dibujar: (j, t) => {
    fondoJuego(); velo(0.62)
    cartel(['Tu puntaje sale de dos partes.'], t, { y: 60 })
    const carta = (x, titulo, sub, valor, desde, fondo = '#fff') => {
      const k = rebote((t - desde) / 0.5)
      if (t < desde) return
      c.save(); c.translate(0, (1 - k) * 90); c.globalAlpha = lim(k * 1.3)
      caja(x, 340, 500, 480, 40, fondo)
      texto(titulo, x + 250, 425, 68, { titulo: true })
      texto(sub, x + 250, 505, 44, { color: SUAVE })
      texto(String(Math.round(valor * suave((t - desde) / 0.8))), x + 250, 680, 220, { titulo: true })
      c.restore()
    }
    carta(110, 'Práctica', 'Solo el primer intento', 78, 0.4)
    carta(710, 'Examen 1', 'El jefe', 82, 1.1)
    carta(1310, 'Tu puntaje', 'El promedio', 80, 2.2, '#fff6b8')
    if (t > 1.2) { texto('+', 660, 590, 130, { titulo: true, color: '#fff' }); texto('=', 1260, 590, 130, { titulo: true, color: '#fff' }) }
    if (t > 2.6) { caja(330, 885, 1260, 130, 36); texto('Aprobás con 60 o más y venciendo al jefe.', 960, 953, 56, { peso: 800 }) }
  },
}

const MUNDOS = [['1', '1.º año', 'Bosque', 'Caballero Oscuro'], ['2', '2.º año', 'Cueva de cristales', 'Rey Minotauro'], ['3', '3.º año', 'Pantano encantado', 'Hidra'], ['5', '5.º año', 'Volcán', 'Dragón rojo'], ['6', '6.º año', 'Torre helada', 'Rey Lich']]
const TRAMO = 1.2
ESC.mundos = {
  i: -1,
  crear: () => { ESC.mundos.i = -1; return { j: null } },
  antes: (e, t) => {
    const i = Math.min(4, Math.floor(t / TRAMO))
    if (i !== ESC.mundos.i) {
      ESC.mundos.i = i
      e.j = juego(MUNDOS[i][0], { puertas: 1, x: 150, riel: false })
      for (let k = 0; k < 8; k++) paso()
    }
    caminar(e.j, 150 + (t - i * TRAMO) * 55)
  },
  dibujar: (e, t) => {
    fondoJuego()
    const [, anio, mundo, jefe] = MUNDOS[ESC.mundos.i], k = rebote((t - ESC.mundos.i * TRAMO) / 0.35)
    c.save(); c.globalAlpha = lim(0.4 + k)
    cartel(['Un mundo para cada curso.', `${anio}: ${mundo}`], 1, { y: 50, px: 68, nota: `Jefe: ${jefe}` })
    c.restore()
  },
}

ESC.celular = {
  crear: () => juego('1', { puertas: 4, x: 110, puestos: ['aura', 'escudo', 'hacha'] }),
  antes: (j, t) => caminar(j, Math.min(218, 110 + Math.max(0, t - 1.2) * 50)),
  dibujar: (j, t) => {
    c.fillStyle = '#f6f7fb'; c.fillRect(0, 0, W, H)
    c.strokeStyle = '#e2e8f5'; c.lineWidth = 2
    for (let x = 0; x <= W; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke() }
    for (let y = 0; y <= H; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
    const giro = suave((t - 0.5) / 0.9)
    c.save(); c.translate(545, 540); c.rotate((1 - giro) * -Math.PI / 2)
    caja(-465, -255, 930, 510, 60, TINTA, TINTA, 0)
    c.save(); c.beginPath(); c.roundRect(-440, -232, 880, 464, 40); c.clip()
    c.drawImage(G, 0, 0, 1920, 1012, -440, -232, 880, 464)
    ;[['←', -385, 185], ['→', -295, 185], ['↖', 295, 185], ['↗', 385, 185], ['↑', 340, 105]].forEach(([s, x, y]) => {
      c.beginPath(); c.arc(x, y, 38, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill(); c.lineWidth = 3; c.strokeStyle = TINTA; c.stroke()
      texto(s, x, y + 2, 46, { peso: 800 })
    })
    c.restore(); c.restore()
    texto('Elegí tu curso,', 1470, 190, 82, { titulo: true })
    texto('girá el celular', 1470, 290, 82, { titulo: true })
    texto('y tocá Jugar.', 1470, 390, 82, { titulo: true })
    const s = t > 3 && t < 3.25 ? 0.93 : 1 + 0.025 * Math.sin(t * 6)
    c.save(); c.translate(1470, 570); c.scale(s, s); caja(-250, -80, 500, 160, 80, RESALTA); texto('Jugar', 0, 4, 90, { titulo: true }); c.restore()
    caja(1055, 760, 830, 240, 34, '#fff', '#aeb9d0', 4)
    texto('No reemplaza la intensificación', 1470, 835, 48, { peso: 800 })
    texto('en el aula: te ayuda', 1470, 900, 48, { color: SUAVE })
    texto('a prepararla.', 1470, 960, 48, { color: SUAVE })
  },
}

// ---------- reproducción ----------
let actual = null, estado = null, cuadroLocal = -1
function iris(t, dur, primera, ultima) {
  const abre = primera ? 1 : suave(t / 0.4), cierra = ultima ? 1 : suave((dur - t) / 0.3), k = Math.min(abre, cierra)
  if (k >= 1) return
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.arc(W / 2, H / 2, 1120 * k, 0, Math.PI * 2, true); c.fillStyle = TINTA; c.fill('evenodd'); c.restore()
}
// Cuadros en orden creciente: cada escena se simula desde su comienzo, así el resultado es siempre el mismo.
window.cuadro = (n, dibujar = true) => {
  const ts = n / FPS
  const k = ESCENAS.findIndex(([, a, b]) => ts >= a && ts < b)
  const [nombre, a, b] = ESCENAS[k], local = n - a * FPS
  const e = ESC[nombre]
  if (actual !== nombre || local < cuadroLocal) {
    actual = nombre; semilla = 1000 + k * 77; reloj = 10000 * (k + 1); cuadroLocal = -1; estado = e.crear()
  }
  while (cuadroLocal < local) { cuadroLocal++; e.antes(estado, cuadroLocal / FPS); paso() }
  if (!dibujar) return null
  c.clearRect(0, 0, W, H)
  const t = local / FPS
  e.dibujar(estado, t)
  iris(t, b - a, k === 0, k === ESCENAS.length - 1)
  return salida.toDataURL('image/jpeg', 0.95).split(',')[1]
}

await Promise.all(['1', '2', '3', '5', '6'].map(async (id) => { artes[id] = await loadArt(id) }))
await Promise.all([document.fonts.load("800 60px 'Bricolage Grotesque'"), document.fonts.load("600 60px 'Figtree'")])
window.listo = true
