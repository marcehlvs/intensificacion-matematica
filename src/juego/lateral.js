// Modo aventura, estilo lateral (plataforma de costado). Lo usan los cursos con `estilo: 'lateral'` en cursos.js (hoy 6.º, Torre helada).
// El héroe camina de izquierda a derecha por un pasillo de la torre; cada puerta cierra el paso hasta superar su desafío y su guardián se
// para delante, mirando al héroe. Las reglas son las de siempre (vida = ítems que faltan, puntaje sobre 100, jefe, cofres de repaso,
// objetos): solo cambian el movimiento y el dibujo. Este archivo trae la lógica pura (se prueba sin navegador), las capas del fondo y
// el ciclo de dibujo.
import { T, vidaGuardian, poseGuardian, poseCaida, sacudidaCaida, FIN_CAIDA } from './mapa'
import { sonar, viento, sincronizarViento } from './sonido'
import { drawDoor, drawChest, drawHero, drawBubble, drawGuardian, drawHp, drawDamage, drawCofreRepaso, put, sombraElipse, rrect, hash } from './sprites'

export const VW = 480 // ancho visible, en unidades lógicas (igual que el mapa ancho de arriba; alto: 9 baldosas)
export const VH = 9 * T
export const GY = 236 // altura de los pies del héroe, de los guardianes y de las puertas
export const SUELO = 208 // dónde empieza el terreno (arriba: cielo, montañas y pinos lejanos)
export const SEGW = 250 // distancia entre puertas
const SPEED = 118 // píxeles por segundo
const G = 900, V0 = 300 // salto: gravedad y velocidad inicial (sube unos 50 px y vuelve en ~0,67 s)
const FRENO = 80 // el héroe se frena a esta distancia de la puerta cerrada (delante de su guardián)
const ALCANCE = 46 // desde cuánto antes del freno se puede abrir el desafío
const BUFER = 0.12 // salto apretado un poco antes de caer: se guarda este tiempo (s) y sale al tocar el piso
const SQ = 0.16 // duración (s) del aplastón al aterrizar
const PASO = 0.33 // segundos entre pasos (dos por ciclo de caminata)

// ---------- lógica pura ----------

export function nivelLateral(n) {
  const gateX = Array.from({ length: n }, (_, i) => 300 + i * SEGW)
  const metaX = (gateX[n - 1] ?? 300) + 190
  return { n, gateX, startX: 90, metaX, ancho: metaX + 230 }
}

const primeraCerrada = (dones) => dones.findIndex((d) => !d)

// Hasta dónde puede avanzar: delante de la primera puerta sin superar (o hasta el final si están todas abiertas).
export const limiteX = (lv, dones) => { const i = primeraCerrada(dones); return i < 0 ? lv.ancho - 30 : lv.gateX[i] - FRENO }
// Índice de la puerta que se puede abrir desde x (la primera sin superar, si se está lo bastante cerca), o -1.
export const puertaCerca = (lv, dones, x) => { const i = primeraCerrada(dones); return i >= 0 && x >= lv.gateX[i] - FRENO - ALCANCE ? i : -1 }
// El cofre de repaso de la puerta i queda del otro lado de la puerta, en el piso.
export const lugarCofreLateral = (lv, i) => (lv.gateX[i] === undefined ? null : { cx: lv.gateX[i] + 96, cy: GY - 10, x: lv.gateX[i] + 96 - T / 2, y: GY - T + 2 })

// Un paso de movimiento: dx = -1, 0 o 1; salto = true si la tecla de salto está apretada; pulso = true solo en el instante en que se aprieta.
// Modifica p = { x, jy, vy, dir, buf } y devuelve el suceso del paso: 'salto', 'aterrizaje' o '' (el juego lo usa para sonidos, polvo y aplastón).
// El salto es solo de adorno: no cambia nada de lo que se registra.
export function avanzar(p, { dx = 0, salto = false, pulso = false }, dt, lv, dones) {
  if (dx) { p.x += dx * SPEED * dt; p.dir = dx < 0 ? 'left' : 'right' }
  const lim = limiteX(lv, dones)
  if (p.x > lim) p.x = Math.max(lim, p.x - 260 * dt) // si una puerta se vuelve a cerrar con el héroe pasado, lo devuelve deslizando
  p.x = Math.max(24, Math.min(p.x, lv.ancho - 24))
  p.buf = pulso ? BUFER : Math.max(0, (p.buf || 0) - dt) // salto apretado justo antes de caer: sale igual al aterrizar
  let suceso = ''
  if ((salto || p.buf > 0) && p.jy === 0 && p.vy === 0) { p.vy = V0; p.buf = 0; suceso = 'salto' }
  if (p.jy > 0 || p.vy > 0) {
    p.vy -= G * dt; p.jy += p.vy * dt
    if (p.jy <= 0) { p.jy = 0; p.vy = 0; suceso ||= 'aterrizaje' }
  }
  return suceso
}

// Barrita de orientación: dónde están las puertas, la meta y el héroe, como fracciones (0 a 1) del recorrido que va de la salida a la meta.
export function marcasOrientacion(lv, x) {
  const span = Math.max(1, lv.metaX - lv.startX), f = (v) => Math.max(0, Math.min(1, (v - lv.startX) / span))
  return { puertas: lv.gateX.map(f), heroe: f(x), meta: 1 }
}

// Que se sienta vivo (funciones puras: se prueban sin navegador).
// Respiración del guardián: un leve estiramiento vertical, con la fase distinta en cada uno.
export const respiracion = (t, i) => { const w = Math.sin(t * 2.2 + i * 1.3); return { sx: 1 - 0.012 * w, sy: 1 + 0.026 * w } }
// Sacudón de cámara: `hit` es el golpe del guardián (1 → 0 en 0,8 s); solo se siente el primer tramo (~0,35 s). Devuelve el desplazamiento en píxeles.
// («+ 0» evita el -0)
export function sacudida(hit, t, fuerza = 1) { const k = Math.max(0, Math.min(1, (hit - 0.55) / 0.45)) * fuerza; return { dx: Math.sin(t * 70) * 2.4 * k + 0, dy: Math.cos(t * 53) * 1.5 * k + 0 } }
// Al abrirse la puerta del jefe (destello 1 → 0) tiembla un poco más que con un golpe, solo al principio.
export const sacudidaJefe = (f, t) => sacudida(0.55 + 0.45 * Math.max(0, (f - 0.7) / 0.3), t, 1.3)
export const DURACION_DESTELLO = { puerta: 1.4, jefe: 2.6 } // segundos que dura el destello de una puerta; el del jefe es más largo

// Árboles, arbustos, rocas y carteles del paisaje, repartidos con orden fijo (el mismo en cada visita). Dejan libres la salida, las
// puertas con su guardián, los cofres de repaso y la meta.
export function propsLateral(lv) {
  const out = []
  for (let x = 40; x < lv.ancho; x += 46) {
    const h = hash(x, 9)
    const libre = lv.gateX.some((g) => Math.abs(x - g) < 96 || Math.abs(x - (g + 96)) < 44) || Math.abs(x - lv.metaX) < 70 || Math.abs(x - lv.startX) < 36
    if (libre) continue
    const tipo = h < 0.3 ? 0 : h < 0.5 ? 1 : h < 0.62 ? 2 : h < 0.66 ? 7 : -1
    if (tipo < 0) continue
    out.push({ tipo, x: Math.round(x + (hash(x, 3) - 0.5) * 20), by: Math.round(219 + hash(x, 5) * 7), k: tipo === 0 ? 1.15 + hash(x, 7) * 0.5 : 1 })
  }
  out.push({ tipo: 7, x: lv.startX + 70, by: 224, k: 1 }) // cartel junto a la salida
  return out.sort((a, b) => a.by - b.by)
}

// ---------- capas del fondo (se arman una sola vez por curso) ----------

const capasPorArte = new WeakMap()
function capas(art) {
  if (capasPorArte.has(art)) return capasPorArte.get(art)
  const s = art.s || 1
  // k = resolución del lienzo. Las capas lejanas (montañas y pinos, que se mueven despacio y llevan bruma) se guardan a 2× como
  // máximo: ahorran la mitad de la memoria (unos 8 MB menos en 6.º) y no se nota a esa distancia.
  const lienzo = (w, h, k = s) => {
    const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; cv._k = k
    const c = cv.getContext('2d'); c.scale(k, k); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'
    return [cv, c]
  }
  const KLEJOS = Math.min(s, 2)
  const TW = 960

  // Montañas nevadas y, entre ellas, la torre helada a lo lejos (con ventanas encendidas). Se repite sin costura cada 960 px.
  const [lejos, f] = lienzo(TW, SUELO + 22, KLEJOS)
  const cresta = (base, a1, k1, p1, a2, k2, p2) => (x) => base - (a1 * (Math.sin((2 * Math.PI * k1 * x) / TW + p1) + 1)) / 2 - (a2 * (Math.sin((2 * Math.PI * k2 * x) / TW + p2) + 1)) / 2
  const rango = (fy, top, c0, c1) => {
    const g = f.createLinearGradient(0, top, 0, SUELO + 22); g.addColorStop(0, c0); g.addColorStop(1, c1)
    f.fillStyle = g; f.beginPath(); f.moveTo(0, SUELO + 22)
    for (let x = 0; x <= TW; x += 6) f.lineTo(x, fy(x))
    f.lineTo(TW, SUELO + 22); f.closePath(); f.fill()
  }
  rango(cresta(196, 78, 3, 1, 26, 7, 2), 110, '#f2f8ff', '#a8c2e0')
  const tx = 640
  f.fillStyle = '#93add0'; f.fillRect(tx - 28, 92, 56, 140)
  f.fillStyle = '#a3bbdb'; f.fillRect(tx - 28, 92, 14, 140)
  for (let k = 0; k < 4; k++) f.fillRect(tx - 28 + k * 15, 84, 10, 10) // almenas
  f.fillStyle = '#93add0'; f.beginPath(); f.moveTo(tx - 20, 84); f.lineTo(tx, 36); f.lineTo(tx + 20, 84); f.closePath(); f.fill()
  f.fillStyle = 'rgba(255, 226, 150, 0.85)'
  for (const [wx, wy] of [[-10, 110], [6, 110], [-10, 140], [6, 140], [-2, 170]]) { rrect(f, tx + wx, wy, 6, 12, 3); f.fill() }
  rango(cresta(212, 46, 4, 0.4, 14, 9, 1.3), 140, '#d3e2f3', '#8fabd1')

  // Pinos lejanos teñidos de azul y bruma a ras del suelo.
  const [medio, m] = lienzo(TW, SUELO + 22, KLEJOS)
  const pinos = Array.from({ length: 19 }, (_, k) => ({ x: k * 50.5 + hash(k, 1) * 22, by: 212 + hash(k, 2) * 9, k: 1.05 + hash(k, 3) * 0.75 })).sort((a, b) => a.by - b.by)
  pinos.forEach((p) => { for (const dx of [-TW, 0, TW]) put(m, art.esc, 0, p.x + dx, p.by, p.k) })
  m.globalCompositeOperation = 'source-atop'; m.fillStyle = 'rgba(132, 168, 214, 0.55)'; m.fillRect(0, 0, TW, SUELO + 22)
  m.globalCompositeOperation = 'source-over'
  const bruma = m.createLinearGradient(0, SUELO - 38, 0, SUELO + 22); bruma.addColorStop(0, 'rgba(236, 246, 255, 0)'); bruma.addColorStop(1, 'rgba(236, 246, 255, 0.7)')
  m.fillStyle = bruma; m.fillRect(0, SUELO - 38, TW, 60)

  // Terreno: manto de nieve con lomadas, senda de lajas heladas por donde camina el héroe y nieve honda adelante. Se repite cada 480 px.
  const TG = 480, HG = VH - SUELO
  const [suelo, g] = lienzo(TG, HG)
  const ola = (x) => 3 + 2 * Math.sin((2 * Math.PI * 3 * x) / TG) + 1.2 * Math.sin((2 * Math.PI * 8 * x) / TG + 1)
  const gAtras = g.createLinearGradient(0, 0, 0, 16); gAtras.addColorStop(0, '#f5faff'); gAtras.addColorStop(1, '#e1ecf7')
  g.fillStyle = gAtras; g.beginPath(); g.moveTo(0, 20)
  for (let x = 0; x <= TG; x += 4) g.lineTo(x, ola(x))
  g.lineTo(TG, 20); g.closePath(); g.fill()
  const gFrente = g.createLinearGradient(0, 14, 0, HG); gFrente.addColorStop(0, '#dde9f5'); gFrente.addColorStop(1, '#bccfe3')
  g.fillStyle = gFrente; g.fillRect(0, 14, TG, HG - 14)
  const y0 = 14, banda = 30 // la senda ocupa de y=14 a y=44 (relativo al terreno): los pies del héroe quedan en el medio
  g.fillStyle = 'rgba(120, 146, 176, 0.45)'; g.fillRect(0, y0 - 2, TG, banda + 4)
  const ton = ['#b9c5d3', '#c3cedb', '#aebbc9', '#cad4e0']
  const lw = TG / 14
  for (let r = 0; r < 2; r++) {
    for (let i = -1; i <= 14; i++) {
      const x = i * lw + (r % 2) * (lw / 2), y = y0 + r * (banda / 2) + 0.8, hh = hash(i + 5, r + 11)
      rrect(g, x + 0.8, y + 0.8, lw - 2.4, banda / 2 - 1.4, 3.4); g.fillStyle = 'rgba(98, 114, 134, 0.36)'; g.fill()
      rrect(g, x + 0.8, y, lw - 2.4, banda / 2 - 1.8, 3.4); g.fillStyle = ton[Math.floor(hh * ton.length) % ton.length]; g.fill()
      g.strokeStyle = 'rgba(104, 121, 142, 0.5)'; g.lineWidth = 0.7; g.stroke()
      g.strokeStyle = 'rgba(248, 252, 255, 0.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + 4, y + 1.3); g.lineTo(x + lw - 5, y + 1.3); g.stroke()
    }
  }
  for (let i = 0; i < 24; i++) { // nieve que pisa los bordes de la senda, para fundirla con el paisaje
    const h = hash(i * 3 + 1, 41), x = i * (TG / 24) + h * 8, r = 5 + h * 5
    for (const d of [-TG, 0, TG]) { sombraElipse(g, x + d, y0 - 1, r, r * 0.5, '#eaf2fa'); sombraElipse(g, x + d + 4, y0 + banda + 1, r, r * 0.5, '#e7f0f9') }
  }
  for (let i = 0; i < 16; i++) { // montículos de nieve y destellos de escarcha
    const h = hash(i * 7 + 2, 17), x = i * (TG / 16) + h * 20
    for (const d of [-TG, 0, TG]) sombraElipse(g, x + d, HG - 6 - h * 14, 22 + h * 18, 6 + h * 4, 'rgba(255, 255, 255, 0.5)') // se repite a los lados para que no haya costura
    if (h > 0.4) { const sx = (x + 40) % TG, sy = y0 + banda + 8 + h * 22; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(sx, sy - 2); g.lineTo(sx + 0.8, sy - 0.8); g.lineTo(sx + 2, sy); g.lineTo(sx + 0.8, sy + 0.8); g.lineTo(sx, sy + 2); g.lineTo(sx - 0.8, sy + 0.8); g.lineTo(sx - 2, sy); g.lineTo(sx - 0.8, sy - 0.8); g.closePath(); g.fill() }
  }

  const res = { lejos, medio, suelo, TW, TG }
  capasPorArte.set(art, res)
  return res
}

// Efecto grande al abrirse la puerta del jefe: halo de luz, dos ondas que se expanden, rayos que giran y chispas.
// f = destello restante (1 → 0). Con «reducir movimiento» queda solo el halo que se apaga.
function efectoJefe(ctx, gx, f, t, quieto) {
  const p = 1 - f, cy = GY - 45
  ctx.save()
  const r = 44 + p * 110, g = ctx.createRadialGradient(gx, cy, 4, gx, cy, r)
  g.addColorStop(0, `rgba(255, 246, 190, ${(0.7 * f).toFixed(3)})`); g.addColorStop(0.5, `rgba(255, 190, 70, ${(0.38 * f).toFixed(3)})`); g.addColorStop(1, 'rgba(255, 150, 40, 0)')
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, cy, r, 0, Math.PI * 2); ctx.fill()
  if (!quieto) {
    ctx.fillStyle = '#ffe27a'; ctx.globalAlpha = Math.min(1, f * 1.3) * 0.5
    for (let k = 0; k < 14; k++) { // rayos finos que giran
      const a = (k / 14) * Math.PI * 2 + t * 0.6, len = 40 + p * 150, w = 0.07
      ctx.beginPath(); ctx.moveTo(gx, cy); ctx.lineTo(gx + Math.cos(a - w) * len, cy + Math.sin(a - w) * len); ctx.lineTo(gx + Math.cos(a + w) * len, cy + Math.sin(a + w) * len); ctx.closePath(); ctx.fill()
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 2.2
    for (const [off, col] of [[0, '255, 236, 160'], [0.22, '255, 160, 60']]) { // ondas
      const q = Math.max(0, p - off) / (1 - off)
      if (q <= 0) continue
      ctx.strokeStyle = `rgba(${col}, ${(0.85 * (1 - q)).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(gx, cy, 20 + q * 150, 14 + q * 95, 0, 0, Math.PI * 2); ctx.stroke()
    }
    for (let k = 0; k < 20; k++) { // chispas que salen disparadas
      const h = hash(k, 61), a = (k / 20) * Math.PI * 2 + h, d = 24 + p * (70 + h * 90)
      ctx.globalAlpha = Math.min(1, f * 1.6); ctx.fillStyle = k % 2 ? '#fff3b0' : '#ffb02e'
      ctx.beginPath(); ctx.arc(gx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.7 - p * 12, 1.6 + h * 1.4, 0, Math.PI * 2); ctx.fill()
    }
  }
  ctx.restore()
}

// Dibuja la barrita arriba de la pantalla: un riel con un círculo numerado por puerta (dorado si ya se abrió, la actual late, el del jefe
// lleva ★), la meta y una cabecita que marca dónde está el héroe. No tapa el juego: queda en el cielo, arriba del todo.
function drawOrientacion(ctx, lv, stops, dones, x, t, hd, quieto) {
  const m = marcasOrientacion(lv, x), x0 = 72, x1 = VW - 72, y = 12, px = (f) => x0 + (x1 - x0) * f
  const actual = dones.findIndex((d) => !d)
  ctx.save()
  ctx.fillStyle = 'rgba(18, 34, 58, 0.55)'; rrect(ctx, x0 - 20, y - 9, x1 - x0 + 40, 18, 9); ctx.fill()
  ctx.strokeStyle = 'rgba(214, 232, 250, 0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke()
  ctx.strokeStyle = '#ffd25a'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(px(m.heroe), y); ctx.stroke() // lo ya recorrido
  ctx.font = `bold ${hd ? 6.5 : 7}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  m.puertas.forEach((f, i) => {
    const jefe = !!stops[i]?.exam, hecha = !!dones[i], late = i === actual && !quieto ? 0.6 + 0.4 * Math.sin(t * 5) : 1, cx = px(f)
    ctx.beginPath(); ctx.arc(cx, y, jefe ? 6.2 : 5, 0, Math.PI * 2)
    ctx.fillStyle = hecha ? '#ffd25a' : i === actual ? `rgba(255, 255, 255, ${late.toFixed(3)})` : '#9fb6d0'; ctx.fill()
    ctx.strokeStyle = '#142238'; ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = '#142238'; ctx.fillText(jefe ? '★' : String(i + 1), cx, y + 0.4)
  })
  ctx.fillStyle = dones.every(Boolean) ? '#ffd25a' : '#9fb6d0'; ctx.fillRect(px(m.meta) + 7, y - 3.5, 7, 7) // cofre de la meta
  ctx.strokeStyle = '#142238'; ctx.lineWidth = 1; ctx.strokeRect(px(m.meta) + 7, y - 3.5, 7, 7)
  const hx = px(m.heroe) // cabecita del héroe
  ctx.beginPath(); ctx.moveTo(hx, y - 4.5); ctx.lineTo(hx - 3.2, y - 9); ctx.lineTo(hx + 3.2, y - 9); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#142238'; ctx.lineWidth = 0.8; ctx.stroke()
  ctx.restore()
}

// ---------- ciclo de dibujo y entrada ----------

const TECLAS = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }
const SALTOS = ['ArrowUp', 'w']

// Arranca el ciclo del mapa lateral. `e` trae el contexto, el arte, los desafíos y las referencias que comparte con Juego.jsx;
// devuelve la función que lo detiene.
export function iniciarLateral(e) {
  const { ctx, art, stops, states, dones, guards, finished, examen, cofres, abiertos, obj, pos, anim, gfx, flash, pad, act, nuevoGfx, setMsg, setOpen, setCofre, sinMovimiento, tecla } = e
  const s = art.s || 1, hd = !!art.hd
  const lv = nivelLateral(stops.length), cp = capas(art), props = propsLateral(lv)
  const visibles = cofres.filter((c) => dones[c.i]).map((c) => ({ ...c, ...lugarCofreLateral(lv, c.i) })).filter((c) => c.cx !== undefined)
  if (!pos.current) pos.current = { x: lv.startX, jy: 0, vy: 0, dir: 'right' }
  const p = pos.current
  const open01 = (anim.current ||= dones.map((d) => (d ? 1 : 0)))
  gfx.current ||= nuevoGfx()
  const held = new Set()
  let pulsoSalto = false, padSalto = false, pasoT = PASO / 2, crepT = 0.5, vientoT = 0
  const polvo = [] // partículas de polvo de nieve (despegue y aterrizaje)
  const soplar = (x, n, fuerza) => {
    if (sinMovimiento) return
    for (let i = 0; i < n; i++) polvo.push({ x: x + (Math.random() - 0.5) * 8, y: GY - 1, vx: (Math.random() - 0.5) * 46 * fuerza, vy: -(8 + Math.random() * 22) * fuerza, vida: 0, max: 0.35 + Math.random() * 0.25, r: 1.2 + Math.random() * 1.6 })
  }
  viento(true)
  const objetivo = () => Math.max(0, Math.min(p.x - VW / 2 + (p.dir === 'right' ? 36 : -36), lv.ancho - VW))
  let cam = Math.max(0, Math.min(p.x - VW / 2, lv.ancho - VW)), t = 0, last = performance.now(), raf

  const gCielo = ctx.createLinearGradient(0, 0, 0, SUELO + 22)
  gCielo.addColorStop(0, '#4d7cb6'); gCielo.addColorStop(0.55, '#a9cbe8'); gCielo.addColorStop(1, '#e6f2fb')
  const capa = (cv, ancho, desp, y = 0) => {
    const o = Math.round((-(((desp % ancho) + ancho) % ancho)) * s) / s, w = cv.width / (cv._k || s), h = cv.height / (cv._k || s)
    for (let x = o; x < VW; x += ancho) ctx.drawImage(cv, x, y, w, h)
  }

  const draw = (near, moving, nc) => {
    ctx.setTransform(s, 0, 0, s, 0, 0)
    ctx.fillStyle = gCielo; ctx.fillRect(0, 0, VW, VH)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)' // nubes que pasan despacio
    for (let i = 0; i < 5; i++) {
      const x = ((((i * 210 + t * 5 - cam * 0.05) % (VW + 220)) + VW + 220) % (VW + 220)) - 110
      ctx.beginPath(); ctx.ellipse(x, 28 + ((i * 37) % 70), 46 + (i % 3) * 16, 8 + (i % 2) * 3, 0, 0, Math.PI * 2); ctx.fill()
    }
    capa(cp.lejos, cp.TW, cam * 0.12)
    capa(cp.medio, cp.TW, cam * 0.32)
    capa(cp.suelo, cp.TG, cam, SUELO)
    const camR = Math.round(cam * s) / s
    let sk = { dx: 0, dy: 0 } // sacudón de cámara (solo el mundo; el cielo y los fondos lejanos quedan quietos)
    if (!sinMovimiento) {
      const golpe = Math.max(0, ...gfx.current.map((g) => g.hit))
      const jefe = Math.max(0, ...stops.map((st, i) => (st.exam ? flash.current[i] || 0 : 0)))
      const a = sacudida(golpe, t), b = sacudidaJefe(jefe, t)
      sk = { dx: a.dx + b.dx, dy: a.dy + b.dy }
    }
    ctx.save(); ctx.translate(-camR + Math.round(sk.dx * s) / s, Math.round(sk.dy * s) / s)
    const visible = (x, margen = 80) => x > camR - margen && x < camR + VW + margen

    // paisaje detrás de la senda
    props.forEach((q) => {
      if (!visible(q.x, 50)) return
      sombraElipse(ctx, q.x, q.by - 1, q.tipo === 0 ? 14 * q.k : 14, 4.4)
      put(ctx, art.esc, q.tipo, q.x, q.by, q.k)
    })

    // muros de hielo con las puertas, faroles y guardianes
    const muro = art.esc.t[3]
    lv.gateX.forEach((gx, i) => {
      if (!visible(gx, 120)) return
      sombraElipse(ctx, gx, GY + 1, 50, 5, 'rgba(62, 88, 118, 0.3)')
      if (muro) for (let r = 0; r < 9; r++) for (const dx of [-48, 0]) ctx.drawImage(art.esc.img, muro.sx, muro.sy, muro.sw, muro.sh, gx + dx - 0.4, GY - 30 * (r + 1) - 2, 48.8, 36)
      put(ctx, art.esc, 6, gx - 36, GY - 56, 0.9) // farol colgado junto a la puerta
      if (stops[i].exam && (flash.current[i] || 0) > 0) efectoJefe(ctx, gx, flash.current[i], t, sinMovimiento)
      drawDoor(ctx, art, gx - T / 2, GY - T + 1, { st: states[i], label: String(i + 1), boss: i === stops.length - 1 && !!examen, open: open01[i], pulse: (Math.sin(t * 5) + 1) / 2, flash: flash.current[i] || 0 })
      const g = gfx.current[i]
      if (art.vil && g.fade > 0) { // el guardián se para delante de su puerta, mirando al héroe (las láminas lo dibujan mirando a la derecha)
        const cx = gx - 34, v = vidaGuardian(stops[i].ok, stops[i].total)
        const cayendo = stops[i].vence && !sinMovimiento && g.caida < FIN_CAIDA
        const pose = cayendo ? poseCaida(g.caida) : poseGuardian({ vencido: stops[i].vence, golpeado: g.hit > 0, pct: v.pct, amenaza: near === i && states[i] === 'current', t })
        ctx.save()
        if (!sinMovimiento && !stops[i].vence) { const r = respiracion(t, i); ctx.translate(cx, GY); ctx.scale(r.sx, r.sy); ctx.translate(-cx, -GY) } // respira (los vencidos no)
        ctx.translate(cx * 2, 0); ctx.scale(-1, 1)
        const h = drawGuardian(ctx, art, guards[i].fila, pose, cx, GY, { alpha: g.fade, dx: cayendo ? sacudidaCaida(g.caida) : g.hit > 0 ? Math.round(Math.sin(t * 50) * 2 * g.hit) : 0 })
        ctx.restore()
        if (states[i] === 'current') drawHp(ctx, cx, GY - h - 9, v.left, v.max, hd)
        if (g.dmg > 0) drawDamage(ctx, cx, GY - h - 12, g.n, g.dmg, hd)
      }
    })

    // meta y cofres de repaso
    if (visible(lv.metaX)) {
      sombraElipse(ctx, lv.metaX, GY + 1, 18, 4.5)
      drawChest(ctx, art, lv.metaX - T / 2, GY - T + 2, finished)
      if (finished && !sinMovimiento) { ctx.save(); ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 4); sombraElipse(ctx, lv.metaX, GY - 14, 30, 24, 'rgba(255, 224, 120, 0.8)'); ctx.restore() }
    }
    visibles.forEach((c) => { if (visible(c.cx)) drawCofreRepaso(ctx, art, c.x, c.y, abiertos.includes(String(c.n)), t) })

    // héroe: estirón al despegar, aplastón al aterrizar y una leve inclinación según suba o baje (sin esto con «reducir movimiento»)
    const fy = GY - p.jy, aire = p.jy > 0.5
    sombraElipse(ctx, p.x, GY - 0.5, Math.max(5, 9.5 - p.jy * 0.08), 3, 'rgba(32, 52, 82, 0.30)')
    let ex = 1, ey = 1, rot = 0
    if (!sinMovimiento) {
      if (p.sq > 0) { const k = p.sq / SQ; ey = 1 - 0.2 * k; ex = 1 + 0.16 * k }
      else if (aire) { const v = p.vy / V0, e = Math.min(1, Math.abs(v)); ey = 1 + 0.14 * e; ex = 1 - 0.08 * e; rot = (p.dir === 'right' ? 1 : -1) * v * 0.1 }
    }
    polvo.forEach((q) => { const k = 1 - q.vida / q.max; ctx.fillStyle = `rgba(206, 224, 242, ${(0.9 * k).toFixed(3)})`; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1.3 - 0.5 * k), 0, Math.PI * 2); ctx.fill() })
    ctx.save(); ctx.translate(p.x, fy); ctx.rotate(rot); ctx.scale(ex, ey); ctx.translate(-p.x, -fy)
    drawHero(ctx, art, p.x, fy, p.dir, aire ? 3 : Math.floor(t * 12), moving || aire, obj.puestos, false, { t, quieto: sinMovimiento })
    ctx.restore()

    // arbustos y rocas en primer plano (más cerca que el héroe)
    for (let k = 0; k * 190 < lv.ancho; k++) {
      const x = 110 + k * 190 + hash(k, 77) * 60
      if (visible(x, 60)) put(ctx, art.esc, hash(k, 78) < 0.7 ? 1 : 2, x, VH + 3, 1.5)
    }
    // luz de los faroles
    lv.gateX.forEach((gx, i) => {
      if (!visible(gx, 60)) return
      const lx = gx - 36, ly = GY - 70, pulso = sinMovimiento ? 0.85 : 0.78 + 0.22 * Math.sin(t * 6.8 + i * 1.9) * Math.cos(t * 3.7 + i * 0.7), rad = 26 + pulso * 6
      const gl = ctx.createRadialGradient(lx, ly, 1.5, lx, ly, rad)
      gl.addColorStop(0, `rgba(255, 232, 148, ${(0.4 * pulso).toFixed(3)})`); gl.addColorStop(0.45, `rgba(255, 186, 76, ${(0.18 * pulso).toFixed(3)})`); gl.addColorStop(1, 'rgba(255, 166, 56, 0)')
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(lx, ly, rad, 0, Math.PI * 2); ctx.fill()
    })
    if (near >= 0) drawBubble(ctx, p.x, GY + 4, stops[near].exam ? `¡Jefe!${tecla}` : `¡Duelo!${tecla}`, hd)
    else if (nc >= 0) drawBubble(ctx, p.x, GY + 4, `¡Cofre!${tecla}`, hd)
    ctx.restore()

    const fj = Math.max(0, ...stops.map((st, i) => (st.exam ? flash.current[i] || 0 : 0)))
    if (fj > 0.88) { ctx.fillStyle = `rgba(255, 244, 200, ${(((fj - 0.88) / 0.12) * 0.5).toFixed(3)})`; ctx.fillRect(0, 0, VW, VH) } // fogonazo de pantalla al abrirse
    // brisa y nieve que cae (en pantalla, con un poco de paralaje)
    if (!sinMovimiento) {
      ctx.lineCap = 'round'
      for (let w = 0; w < 3; w++) {
        const x0 = ((t * (30 + w * 8) + w * 190) % (VW + 180)) - 90, y0 = ((w * 61 + 70) % (SUELO - 20)) + 10, amp = 4.5 + w * 1.5, len = 62 + w * 16
        const gw = ctx.createLinearGradient(x0, y0, x0 + len, y0); gw.addColorStop(0, 'rgba(235, 248, 255, 0)'); gw.addColorStop(0.5, 'rgba(255, 255, 255, 0.4)'); gw.addColorStop(1, 'rgba(235, 248, 255, 0)')
        ctx.strokeStyle = gw; ctx.lineWidth = 2 - w * 0.3
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0 + len * 0.33, y0 - amp, x0 + len * 0.66, y0 + amp, x0 + len, y0 - 1.5); ctx.stroke()
      }
      const dv = (cam * 10) % 1e5
      for (let i = 0; i < 44; i++) {
        const h1 = hash(i, 101), h2 = hash(i, 211), cerca = i % 3 === 0, vy = (cerca ? 30 : 18) + h1 * 12, vx = 8 + h2 * 8
        const px = ((((h1 * (VW + 16) + t * vx + Math.sin(t * (1.4 + h2) + i) * (cerca ? 7 : 4) - dv * (cerca ? 0.06 : 0.03)) % (VW + 16)) + VW + 16) % (VW + 16)) - 8
        const py = ((((h2 * (VH + 16) + t * vy) % (VH + 16)) + VH + 16) % (VH + 16)) - 8
        ctx.fillStyle = `rgba(255, 255, 255, ${cerca ? 0.9 : 0.65})`
        ctx.beginPath(); ctx.arc(px, py, cerca ? 1.5 + h1 * 0.9 : 0.9 + h2 * 0.6, 0, Math.PI * 2); ctx.fill()
      }
    }
  }

  const norm = (ev) => (ev.key.length === 1 ? ev.key.toLowerCase() : ev.key)
  const onDown = (ev) => {
    const k = norm(ev)
    if (k in TECLAS || SALTOS.includes(k) || k === 's' || k === 'ArrowDown') {
      if (SALTOS.includes(k) && !held.has(k)) pulsoSalto = true
      held.add(k); ev.preventDefault()
    }
    else if (k === 'Enter' || k === ' ' || k === 'e') {
      const tg = ev.target, tag = tg?.tagName
      const escribiendo = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tg?.isContentEditable
      const nativo = k !== 'e' && (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY')
      if (!escribiendo && !nativo) { act.current = true; ev.preventDefault() }
    }
  }
  const onUp = (ev) => held.delete(norm(ev))
  window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp)

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt
    let dx = Math.sign(pad.current[0]), salto = pad.current[1] < 0
    held.forEach((k) => { if (k in TECLAS) dx += TECLAS[k]; if (SALTOS.includes(k)) salto = true })
    dx = Math.sign(dx)
    const padAhora = pad.current[1] < 0
    if (padAhora && !padSalto) pulsoSalto = true
    padSalto = padAhora
    const x0 = p.x
    const suceso = avanzar(p, { dx, salto, pulso: pulsoSalto }, dt, lv, dones)
    pulsoSalto = false
    if (suceso === 'salto') { sonar('salto'); soplar(p.x, 7, 1) }
    else if (suceso === 'aterrizaje') { sonar('aterriza'); soplar(p.x, 10, 1.3); p.sq = SQ }
    p.sq = Math.max(0, (p.sq || 0) - dt)
    for (let i = polvo.length - 1; i >= 0; i--) { const q = polvo[i]; q.vida += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 40 * dt; if (q.vida >= q.max) polvo.splice(i, 1) }
    if (p.jy === 0 && Math.abs(p.x - x0) > 0.01) { pasoT -= dt; if (pasoT <= 0) { sonar(Math.floor(t / PASO) % 2 ? 'paso' : 'paso2'); pasoT = PASO } } else pasoT = Math.min(pasoT, PASO / 2)
    if (obj.puestos.includes('espadafuego')) { crepT -= dt; if (crepT <= 0) { sonar('chasquido'); crepT = 0.25 + Math.random() * 0.7 } }
    vientoT -= dt; if (vientoT <= 0) { sincronizarViento(); vientoT = 1 } // el audio puede habilitarse recién con el primer toque
    const near = puertaCerca(lv, dones, p.x)
    const nc = near >= 0 ? -1 : visibles.findIndex((c) => Math.abs(p.x - c.cx) < 34 && p.jy < 10)
    if (act.current) {
      act.current = false
      if (near >= 0) { setMsg(''); setOpen(stops[near]); return }
      if (nc >= 0) { setMsg(''); setCofre(visibles[nc]); return }
    }
    open01.forEach((v, i) => { open01[i] = Math.max(0, Math.min(1, v + ((dones[i] ? 1 : -1) * dt) / 0.6)) })
    gfx.current.forEach((g, i) => {
      g.hit = Math.max(0, g.hit - dt / 0.8); g.dmg = Math.max(0, g.dmg - dt / 1.1); g.caida = stops[i].vence ? g.caida + dt * 1000 : 0
      g.fade = stops[i].vence ? (sinMovimiento || g.caida > FIN_CAIDA + 700 ? Math.max(0, g.fade - dt / 1.6) : g.fade) : 1 // se desvanece cuando ya estuvo un momento en el piso
    })
    Object.keys(flash.current).forEach((i) => { flash.current[i] = Math.max(0, flash.current[i] - dt / (stops[i]?.exam ? DURACION_DESTELLO.jefe : DURACION_DESTELLO.puerta)) })
    cam += (objetivo() - cam) * Math.min(1, dt * 5)
    if (finished && p.x > lv.metaX - 70) setMsg('¡Recorriste toda la torre!')
    draw(near, dx !== 0, nc)
    ctx.setTransform(s, 0, 0, s, 0, 0); drawOrientacion(ctx, lv, stops, dones, p.x, t, hd, sinMovimiento)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); viento(false) }
}
