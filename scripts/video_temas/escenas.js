// Videos de síntesis por tema. Las escenas de juego las dibuja el propio juego (iniciarLateral) con un reloj virtual;
// encima van el cartel de madera, el panel de cuaderno y la barra de temas. No modifica nada de src/juego: solo lo usa.
// Los datos del video salen de ./datos/<id>.mjs (el id viene de ?video=<id>); sumar un video = cargar un archivo de datos.
import { loadArt } from '../../src/juego/sprites'
import { iniciarLateral } from '../../src/juego/lateral'
import { estados, guardianDe, FIN_CAIDA } from '../../src/juego/mapa'
import { juegoDelCurso } from '../../src/juego/cursos'
import { FPS, GANCHO, CIERRE, VEL, PARADA, paradaX, pasosDe, pasosTabla, tPasos, tResultado, T_RESALTE, duracion, inicios, finBloques as finDe, temaEn, bloqueDe, ojoDe, tPuertaDe, tCaminaDe } from './linea.mjs'
import { crearMatematica } from './matematica.js'

const W = 1920, H = 1080
const TINTA = '#141a2b', AZUL = '#1b3fa0', RESALTA = '#ffe566', OK = '#17703f', NO = '#b3261e', SUAVE = '#525c72'
const salida = document.getElementById('salida'), c = salida.getContext('2d')
const modulos = import.meta.glob('./datos/*.mjs')
const idVideo = new URLSearchParams(location.search).get('video') || '1ro-cuatrimestre-2'
const video = (await modulos[`./datos/${idVideo}.mjs`]()).default
const n = video.temas.length

// ---------- reloj virtual y azar repetible ----------
let reloj = 0, pendiente = null, semilla = 1
window.requestAnimationFrame = (f) => { pendiente = f; return 1 }
window.cancelAnimationFrame = () => { pendiente = null }
performance.now = () => reloj
Math.random = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 }

// ---------- lienzo del juego (480×288 lógicos a 4×) ----------
const G = document.createElement('canvas'); G.width = 1920; G.height = 1152
const g = G.getContext('2d')
let art = null, factor = 1, llamada = 0
// El juego dibuja un cofre en la meta del nivel (con su sombra). En estos videos no explica nada: se omite su dibujo sin tocar src/juego.
// Se reconoce por quién lo pinta (drawChest, o la sombra que le pone lateral.js en la línea de la meta).
for (const m of ['fill', 'stroke', 'fillRect', 'strokeRect', 'drawImage']) {
  const orig = g[m].bind(g)
  g[m] = (...a) => { if (!/drawChest|lateral\.js:899/.test(new Error().stack)) orig(...a) }
}
const setT = g.setTransform.bind(g)
// El juego llama a setTransform al empezar el cuadro y otra vez antes de la barrita de puertas: así se la oculta.
g.setTransform = (a, b, cc, d, e, f) => { llamada++; g.globalAlpha = llamada >= 2 ? 0 : 1; setT(a * factor, b * factor, cc * factor, d * factor, e * factor, f * factor) }

let detener = null
function juego(x) {
  detener?.()
  const cfg = juegoDelCurso(video.curso)
  factor = 4 / art.s
  const stops = Array.from({ length: n }, () => ({ ok: 0, total: 3, vence: false, exam: false }))
  // Todas las puertas figuran como «hechas» para el juego: así no hay globo de duelo ni choque con las puertas.
  // La apertura la comandamos nosotros (anim) y los guardianes se ocultan (art sin `vil`).
  const dones = stops.map(() => true)
  const states = estados(dones).states.slice()
  const guards = stops.map((_, i) => guardianDe(i, n, false, cfg))
  const refs = {
    pos: { current: { x, jy: 0, vy: 0, dir: 'right' } }, anim: { current: dones.map(() => 0) },
    gfx: { current: stops.map(() => ({ fade: 0, caida: FIN_CAIDA + 5000, hit: 0, dmg: 0, n: 0 })) },
    flash: { current: {} }, pad: { current: [0, 0] }, act: { current: false },
  }
  detener = iniciarLateral({ ctx: g, art: { ...art, vil: null }, stops, states, dones, guards, finished: false, examen: false, cofres: [], abiertos: [], obj: { puestos: [], ganados: [] },
    nuevoGfx: () => [], setMsg: () => {}, setOpen: () => {}, setCofre: () => {}, sinMovimiento: false, tecla: '', ...refs })
  return { stops, states, ...refs, abierta: dones.map(() => false) }
}
const paso = () => { llamada = 0; reloj += 1000 / FPS; const f = pendiente; pendiente = null; f?.(reloj) }

// ---------- guion del héroe y de las puertas, en tiempo global ----------
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const suave = (v) => { const k = lim(v); return k * k * (3 - 2 * k) }
const rebote = (v) => { const k = lim(v); return 1 - (1 + 9 * k) * Math.exp(-9 * k) }
const FINAL_X = paradaX(n - 1) + PARADA + 100 // un poco pasada la última puerta, antes del cofre
const destinoDe = (i) => (i >= n ? FINAL_X : paradaX(i))
const DUR = duracion(video), INI = inicios(video), ini = (i) => INI[i], finBloques = finDe(video)
function heroeX(t) {
  if (t < 0.6) return 100
  if (t < finBloques) {
    if (t < GANCHO) return Math.min(paradaX(0), 100 + (t - 0.6) * VEL)
    const i = temaEn(video, t), tl = t - ini(i), tc = tCaminaDe(video.temas[i])
    return tl < tc ? paradaX(i) : paradaX(i) + (destinoDe(i + 1) - paradaX(i)) * lim((tl - tc) / (bloqueDe(video.temas[i]) - tc))
  }
  return FINAL_X
}
const puertaAbierta = (i, t) => suave((t - (ini(i) + tPuertaDe(video.temas[i]))) / 0.6)
const SALTOS = [finBloques + 0.5, finBloques + 2.3]

function antes(j, t) {
  const p = j.pos.current, destino = heroeX(t), tPrev = heroeX(t - 1 / FPS)
  if (destino - tPrev > 0.2) { j.pad.current = [1, 0]; p.x = destino - VEL / FPS } else { j.pad.current[0] = 0; p.x = destino }
  j.pad.current[1] = SALTOS.some((s) => t >= s && t < s + 0.1) ? -1 : 0
  const actual = temaEn(video, t)
  for (let i = 0; i < n; i++) {
    const ab = puertaAbierta(i, t), paso0 = 1 / FPS / 0.6
    j.anim.current[i] = ab - paso0 // el juego suma un paso: queda exactamente en `ab`
    const abierta = ab > 0
    if (abierta && !j.abierta[i]) j.flash.current[i] = 1
    j.abierta[i] = abierta
    j.states[i] = abierta || t >= finBloques ? 'done' : i === actual ? 'current' : 'locked'
  }
}

// ---------- ayudas de dibujo ----------
const fuente = (px, titulo = false, peso = titulo ? 800 : 600) => `${peso} ${px}px '${titulo ? 'Bricolage Grotesque' : 'Figtree'}'`
const texto = (s, x, y, px, { color = TINTA, titulo = false, centro = true, peso } = {}) => {
  c.font = fuente(px, titulo, peso); c.fillStyle = color; c.textAlign = centro ? 'center' : 'left'; c.textBaseline = 'middle'; c.fillText(s, x, y)
}
const caja = (x, y, w, h, r = 32, fondo = '#ffffff', borde = TINTA, grosor = 6) => {
  c.save(); c.shadowColor = 'rgba(10,16,32,0.35)'; c.shadowBlur = 30; c.shadowOffsetY = 12
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fondo; c.fill(); c.restore()
  if (grosor) { c.beginPath(); c.roundRect(x, y, w, h, r); c.lineWidth = grosor; c.strokeStyle = borde; c.stroke() }
}
const { medir } = crearMatematica(c, { fuente, TINTA, RESALTA })
// Parte un texto en líneas que no pasen de `max` px.
function envolver(s, px, max, titulo = false, peso) {
  c.font = fuente(px, titulo, peso)
  const lineas = []; let linea = ''
  s.split(' ').forEach((pal) => {
    const prueba = linea ? `${linea} ${pal}` : pal
    if (c.measureText(prueba).width > max && linea) { lineas.push(linea); linea = pal } else linea = prueba
  })
  if (linea) lineas.push(linea)
  return lineas
}
// Cartel de madera: título (≥ 84 px) y, debajo, la regla (≥ 52 px) en una o dos líneas. Devuelve su borde inferior.
const TITULO = 84, REGLA = 52, MAXCARTEL = 1560
function cartel({ titulo, lineasTitulo, regla, reglaAlt, rojo, y = 26, k = 1 }) {
  const tl = lineasTitulo || [titulo]
  const a = regla ? envolver(regla, REGLA, MAXCARTEL - 120) : [], b = reglaAlt ? envolver(reglaAlt, REGLA, MAXCARTEL - 120) : []
  const nLineas = Math.max(a.length, b.length), mostradas = rojo && reglaAlt ? b : a
  let ancho = 0
  tl.forEach((l) => { c.font = fuente(TITULO, true); ancho = Math.max(ancho, c.measureText(l).width) })
  ;[...a, ...b].forEach((l) => { c.font = fuente(REGLA, false, 700); ancho = Math.max(ancho, c.measureText(l).width) })
  const w = Math.min(MAXCARTEL, ancho + 130), h = 30 + tl.length * 100 + (nLineas ? 10 + nLineas * 64 : 0) + 22
  const x = W / 2 - w / 2 + 40
  c.save(); c.translate(0, (1 - k) * -80); c.globalAlpha *= lim(k * 1.4)
  c.save(); c.shadowColor = 'rgba(10,16,32,0.4)'; c.shadowBlur = 28; c.shadowOffsetY = 12
  c.beginPath(); c.roundRect(x, y, w, h, 28); c.fillStyle = '#e6bf86'; c.fill(); c.restore()
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, 28); c.clip()
  for (let yy = y + 14; yy < y + h; yy += 26) { c.fillStyle = yy % 52 < 26 ? 'rgba(150,100,50,0.16)' : 'rgba(255,235,200,0.22)'; c.fillRect(x, yy, w, 3) }
  c.restore()
  c.beginPath(); c.roundRect(x, y, w, h, 28); c.lineWidth = 9; c.strokeStyle = '#5a3a1f'; c.stroke()
  ;[[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx, y + dy, 8, 0, Math.PI * 2); c.fillStyle = '#7a4c27'; c.fill() })
  tl.forEach((l, i) => texto(l, x + w / 2, y + 30 + 50 + i * 100, TITULO, { titulo: true }))
  mostradas.forEach((l, i) => texto(l, x + w / 2, y + 30 + tl.length * 100 + 10 + 32 + i * 64, REGLA, { color: rojo ? NO : TINTA, peso: 700 }))
  c.restore()
  return y + h
}
// Barra de temas: un círculo numerado por tema (hecho = verde, actual = amarillo).
function barra(actual, todo = false, k = 1) {
  c.save(); c.globalAlpha *= k
  for (let i = 0; i < n; i++) {
    const y = 320 + i * 104, hecho = todo || i < actual, ahora = i === actual
    c.beginPath(); c.arc(96, y, 44, 0, Math.PI * 2)
    c.fillStyle = hecho ? OK : ahora ? RESALTA : '#f6f8fc'; c.shadowColor = 'rgba(10,16,32,0.35)'; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fill()
    c.shadowColor = 'transparent'; c.lineWidth = 6; c.strokeStyle = TINTA; c.stroke()
    texto(hecho ? '✓' : String(i + 1), 96, y + 3, 52, { titulo: true, color: hecho ? '#fff' : TINTA })
  }
  c.restore()
}
// Panel de cuaderno: filas fijas (el panel no cambia de tamaño); cada fila aparece en su paso.
const PX0 = 218, PW = 1500
function panel(tema, tl, bordeCartel, alfa, opc = {}) {
  const y0 = bordeCartel + 20, tope = 742
  const tiempos = opc.tiempos || tPasos(tema), tRes = opc.tRes ?? tResultado(tema), hl = suave((tl - tRes) / 0.3)
  // Tabla seguida de respuestas (tema.despues): la tabla se desvanece y, en su lugar, entran las respuestas fila por fila.
  if (tema.tabla && tema.despues) {
    const nT = pasosTabla(tema) + 1, tC = tiempos[nT] - 0.3 // el paso nT - 1 es la pausa con la tabla completa
    if (tl >= tC) return panel({ ...tema, tabla: undefined, despues: undefined, contexto: undefined, filas: tema.despues, resaltarTodas: true }, tl, bordeCartel, alfa * suave((tl - tC) / 0.3), { tiempos: tiempos.slice(nT), tRes })
    alfa *= 1 - suave((tl - (tC - 0.3)) / 0.3)
  }
  const filas = tema.tabla ? tema.tabla.filas.length + 2 : tema.filas.length + (tema.contexto ? 1 : 0)
  const alto = tope - y0, interior = tema.grafico ? 800 : PW - 56 - 70, cx = PX0 + 56 + 35 + interior / 2
  // Letra y alto de fila: la letra se achica solo si no entra de ancho o de alto (las fracciones son más altas que el texto).
  const filasNodos = tema.tabla ? [] : [...(tema.contexto ? [[{ ctx: tema.contexto }]] : []), ...tema.filas]
  let px = 76
  const medidas = (p) => filasNodos.map((f) => (f[0]?.ctx ? null : medir(f, p, 1)))
  const anchoMax = (p) => Math.max(0, ...medidas(p).map((m) => (m ? m.w : 0)))
  const altoNecesario = (p) => Math.max(0, ...medidas(p).map((m) => (m ? m.a + m.d + 36 : 0)))
  while (px > 56 && (anchoMax(px) > interior || altoNecesario(px) > alto / filas)) px -= 2
  const filaH = Math.min(alto / filas, Math.max(150, altoNecesario(px))), h = filaH * filas + 24
  c.save(); c.globalAlpha *= alfa
  caja(PX0, y0, PW, h, 34, '#fffdf4')
  c.save(); c.beginPath(); c.roundRect(PX0, y0, PW, h, 34); c.clip()
  c.strokeStyle = '#c9dcf2'; c.lineWidth = 3
  for (let i = 1; i <= filas; i++) { c.beginPath(); c.moveTo(PX0, y0 + 12 + i * filaH); c.lineTo(PX0 + PW, y0 + 12 + i * filaH); c.stroke() }
  c.strokeStyle = '#e9a8b0'; c.lineWidth = 3; c.beginPath(); c.moveTo(PX0 + 56, y0); c.lineTo(PX0 + 56, y0 + h); c.stroke()
  c.restore()
  if (tema.tabla) tabla(tema, tl, y0 + 12, filaH, cx, tiempos, hl)
  else {
    filasNodos.forEach((f, i) => {
      const k = suave((tl - tiempos[i]) / 0.3), fy = y0 + 12 + i * filaH + filaH / 2
      if (k <= 0) return
      c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * 16)
      if (f[0]?.ctx) {
        c.font = `700 56px 'Figtree'`
        const pxc = Math.max(44, Math.min(56, Math.floor((56 * interior) / c.measureText(f[0].ctx).width))) // se achica solo si no entra
        texto(f[0].ctx, cx, fy, pxc, { color: SUAVE, peso: 700 })
      }
      else {
        const esUltima = i === filasNodos.length - 1, m = medir(f, px, esUltima || tema.resaltarTodas ? hl : 0)
        m.dibujar(cx - m.w / 2, fy + (m.a - m.d) / 2) // centrada en la fila (con fracciones también)
      }
      c.restore()
    })
  }
  if (tema.grafico) grafico(tema.grafico, tl, tiempos, PX0 + 56 + 35 + interior + 24, y0 + 22, PW - (56 + 35 + interior + 24) - 30, h - 44)
  c.restore()
}
// Gráfico de una función dentro del panel (a la derecha de las filas): ejes, curva que se dibuja sola, asíntota y puntos.
// tema.grafico = { fn, x: [mín, máx], y: [mín, máx], curva?: paso, asintota?: { v: 'x' | 'y', valor, etiqueta, paso? }, puntos?: [{ x, y, etiqueta, paso?, dx?, dy? }] }
// Lo que lleva `paso` aparece con la fila de ese número; lo demás, enseguida. Texto de 44 px o más.
function grafico(g, tl, tiempos, x, y, w, h) {
  const sx = (v) => x + ((v - g.x[0]) / (g.x[1] - g.x[0])) * w, sy = (v) => y + h - ((v - g.y[0]) / (g.y[1] - g.y[0])) * h
  const cuando = (paso) => (paso == null ? 0.3 : tiempos[paso])
  c.save()
  c.beginPath(); c.roundRect(x, y, w, h, 22); c.fillStyle = '#ffffff'; c.fill(); c.clip()
  c.strokeStyle = '#dbe6f5'; c.lineWidth = 2
  for (let v = Math.ceil(g.x[0]); v <= g.x[1]; v++) { c.beginPath(); c.moveTo(sx(v), y); c.lineTo(sx(v), y + h); c.stroke() }
  for (let v = Math.ceil(g.y[0]); v <= g.y[1]; v++) { c.beginPath(); c.moveTo(x, sy(v)); c.lineTo(x + w, sy(v)); c.stroke() }
  c.strokeStyle = TINTA; c.lineWidth = 5
  if (g.y[0] <= 0 && g.y[1] >= 0) { c.beginPath(); c.moveTo(x, sy(0)); c.lineTo(x + w, sy(0)); c.stroke() }
  if (g.x[0] <= 0 && g.x[1] >= 0) { c.beginPath(); c.moveTo(sx(0), y); c.lineTo(sx(0), y + h); c.stroke() }
  const a = g.asintota
  if (a) {
    const k = suave((tl - cuando(a.paso)) / 0.4)
    if (k > 0) {
      c.save(); c.globalAlpha *= k; c.strokeStyle = NO; c.lineWidth = 5; c.setLineDash([16, 12]); c.beginPath()
      if (a.v === 'y') { c.moveTo(x, sy(a.valor)); c.lineTo(x + w, sy(a.valor)) } else { c.moveTo(sx(a.valor), y); c.lineTo(sx(a.valor), y + h) }
      c.stroke(); c.setLineDash([])
      // Etiqueta de la asíntota horizontal: debajo de la línea si hay lugar (así no pisa los puntos de arriba); la vertical, arriba a la derecha.
      const lx = a.v === 'y' ? x + w - 150 : sx(a.valor) + 14, ly = a.v === 'y' ? (sy(a.valor) + 32 < y + h - 14 ? sy(a.valor) + 32 : sy(a.valor) - 30) : y + 34
      texto(a.etiqueta, lx, ly, 44, { color: NO, centro: false, peso: 800 })
      c.restore()
    }
  }
  const pc = g.curvaYa ? 1 : suave((tl - cuando(g.curva)) / 0.9)
  if (pc > 0) {
    const x0 = g.x[0], x1 = x0 + (g.x[1] - x0) * pc
    c.strokeStyle = AZUL; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath()
    let abierto = false
    for (let i = 0; i <= 260; i++) {
      const v = x0 + ((g.x[1] - x0) * i) / 260
      if (v > x1) break
      const fv = g.fn(v)
      if (!Number.isFinite(fv) || fv > g.y[1] + 0.5 || fv < g.y[0] - 0.5) { abierto = false; continue }
      if (abierto) c.lineTo(sx(v), sy(fv)); else { c.moveTo(sx(v), sy(fv)); abierto = true }
    }
    c.stroke()
  }
  ;(g.puntos || []).forEach((p) => {
    const k = rebote((tl - cuando(p.paso)) / 0.5)
    if (k <= 0) return
    c.save(); c.globalAlpha *= lim(k * 1.5)
    c.beginPath(); c.arc(sx(p.x), sy(p.y), 14 * k, 0, Math.PI * 2); c.fillStyle = RESALTA; c.fill(); c.lineWidth = 5; c.strokeStyle = TINTA; c.stroke()
    texto(p.etiqueta, sx(p.x) + (p.dx ?? 0), sy(p.y) + (p.dy ?? -40), 44, { peso: 800, centro: p.centro !== false })
    c.restore()
  })
  c.restore()
}
function tabla(tema, tl, y0, filaH, cx, tiempos, hl) {
  const { cabeza, filas, total } = tema.tabla, PXT = 56
  const todas = [cabeza, ...filas, total]
  c.font = fuente(PXT, false, 800)
  const anchos = cabeza.map((_, j) => Math.max(...todas.map((f) => { c.font = fuente(PXT, false, f === cabeza || f === total ? 800 : 600); return c.measureText(f[j]).width })) + 110)
  const W0 = anchos.reduce((a, b) => a + b, 0), x0 = cx - W0 / 2
  const pasoTotal = tema.tabla.pasos ? Math.max(...tema.tabla.pasos) + 1 : 2
  const kc = (paso) => suave((tl - tiempos[paso]) / 0.3)
  const visible = (f, j) => (f === 0 ? true : false)
  let xs = x0
  const xsCol = anchos.map((w) => { const r = xs; xs += w; return r })
  todas.forEach((fila, fi) => {
    const fy = y0 + fi * filaH + filaH / 2
    fila.forEach((celda, j) => {
      const esTotal = fi === todas.length - 1, esCab = fi === 0
      const paso = esTotal ? pasoTotal : (tema.tabla.pasos ? tema.tabla.pasos[j] : j === 2 ? 1 : 0)
      const k = kc(paso)
      if (k <= 0) return
      c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * 14)
      const x = xsCol[j] + anchos[j] / 2
      if (esTotal && j > 0 && hl > 0) { c.fillStyle = RESALTA; c.beginPath(); c.roundRect(x - 70, fy - 40, 140 * hl, 80, 14); c.fill() }
      texto(celda, x, fy + 3, PXT, { peso: esCab || esTotal ? 800 : 600, color: esCab ? AZUL : TINTA })
      c.restore()
    })
  })
  c.save(); c.globalAlpha *= kc(0); c.fillStyle = TINTA; c.fillRect(x0, y0 + filaH - 2, W0, 5); c.restore()
}

// ---------- cuadros ----------
const alfaBloque = (tl, dur) => lim(tl / 0.3) * lim((dur - tl) / 0.3)
function overlay(t) {
  c.clearRect(0, 0, W, H)
  c.drawImage(G, 0, 0)
  if (t < GANCHO) {
    barra(-1, false, suave((t - 0.3) / 0.4))
    cartel({ lineasTitulo: video.gancho, y: 200, k: rebote((t - 0.15) / 0.5) * lim((GANCHO - t) / 0.3 + 0.01, 0, 1) })
  } else if (t < finBloques) {
    const i = temaEn(video, t), tl = t - ini(i), tema = video.temas[i], al = alfaBloque(tl, bloqueDe(tema))
    barra(i)
    c.save(); c.globalAlpha = al
    const ojo = ojoDe(tema), rojo = !!tema.ojo && tl >= ojo[0] && tl < ojo[1]
    const borde = cartel({ titulo: tema.nombre, regla: tema.regla, reglaAlt: tema.ojo, rojo, k: rebote((tl - 0.2) / 0.5) })
    c.restore()
    panel(tema, tl, borde, al)
  } else {
    const tl = t - finBloques
    barra(n, true)
    const borde = cartel({ lineasTitulo: video.cierre.frase, k: rebote((tl - 0.1) / 0.5), y: 120 })
    const k = rebote((tl - 1.2) / 0.5)
    c.save(); c.translate(0, (1 - k) * 60); c.globalAlpha *= lim(k * 1.4)
    caja(W / 2 - 560 + 40, borde + 40, 1120, 130, 40, RESALTA)
    texto(video.cierre.invitacion, W / 2 + 40, borde + 40 + 68, 72, { titulo: true })
    c.restore()
  }
  if (t < 0.25) { c.fillStyle = `rgba(14,20,38,${1 - t / 0.25})`; c.fillRect(0, 0, W, H) }
  if (t > DUR - 0.4) { c.fillStyle = `rgba(14,20,38,${lim((t - (DUR - 0.4)) / 0.4)})`; c.fillRect(0, 0, W, H) }
}

// Cada segmento (gancho, un bloque por tema, cierre) se simula desde 2 s antes, para que la cámara llegue continua.
const SEGMENTOS = [[0, GANCHO], ...video.temas.map((tema, i) => [ini(i), ini(i) + bloqueDe(tema)]), [finBloques, DUR]]
const PRE = 2
let seg = -1, estado = null, cuadroSim = -1
window.cuadro = (nCuadro, dibujar = true) => {
  const t = nCuadro / FPS
  const k = SEGMENTOS.findIndex(([a, b]) => t >= a && t < b)
  const desde = Math.max(0, Math.round((SEGMENTOS[k][0] - PRE) * FPS))
  if (seg !== k || nCuadro < cuadroSim) {
    seg = k; semilla = 1000 + k * 77; reloj = 10000 * (k + 1); cuadroSim = desde - 1
    estado = juego(heroeX(desde / FPS))
  }
  while (cuadroSim < nCuadro) { cuadroSim++; antes(estado, cuadroSim / FPS); paso() }
  if (!dibujar) return null
  overlay(t)
  return salida.toDataURL('image/jpeg', 0.95).split(',')[1]
}
window.info = { fps: FPS, cuadros: Math.round(DUR * FPS), video: idVideo }

art = await loadArt(video.curso)
await Promise.all([document.fonts.load(`800 60px 'Bricolage Grotesque'`), document.fonts.load(`600 60px 'Figtree'`), document.fonts.load(`700 60px 'Figtree'`), document.fonts.load(`800 60px 'Figtree'`)])
window.listo = true
