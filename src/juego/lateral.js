// Modo aventura, estilo lateral (plataforma de costado). Lo usan los cursos con `estilo: 'lateral'` en cursos.js
// (hoy 1.º Bosque encantado, 2.º Cueva de cristales, 3.º Pantano encantado, 5.º Volcán y 6.º Torre helada). El héroe camina de izquierda a derecha; cada puerta cierra el paso hasta superar su
// desafío y su guardián se para delante, mirando al héroe. Las reglas son las de siempre (vida = ítems que faltan, puntaje sobre 100,
// jefe, cofres de repaso, objetos): solo cambian el movimiento, el salto de 4 cuadros y el paisaje en capas de cada curso.
import { T, vidaGuardian, poseGuardian, poseCaida, sacudidaCaida, FIN_CAIDA } from './mapa'
import { sonar, viento, sincronizarViento } from './sonido'
import { drawDoor, drawChest, drawHero, drawBubble, drawGuardian, drawHp, drawDamage, drawCofreRepaso, put, sombraElipse, rrect, hash } from './sprites'

export const VW = 480 // ancho visible, en unidades lógicas (igual que el mapa ancho de arriba; alto: 9 baldosas)
export const VH = 9 * T
export const GY = 236 // altura de los pies del héroe, de los guardianes y de las puertas
export const SUELO = 208 // dónde empieza el terreno (arriba: cielo, colinas/montañas y árboles lejanos)
export const SEGW = 250 // distancia entre puertas
const SPEED = 118 // píxeles por segundo
const G = 900, V0 = 300 // salto: gravedad y velocidad inicial (sube unos 50 px y vuelve en ~0,67 s)
const FRENO = 80 // el héroe se frena a esta distancia de la puerta cerrada (delante de su guardián)
const ALCANCE = 46 // desde cuánto antes del freno se puede abrir el desafío
const BUFER = 0.12 // salto apretado un poco antes de caer: se guarda este tiempo (s) y sale al tocar el piso
const SQ = 0.16 // duración (s) del aplastón/aterrizaje al tocar el piso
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

// Combina todos los dedos apoyados en la cruceta táctil (incluidas las flechas diagonales [-1,-1] y [1,-1]).
export function combinarToques(toques) {
  let x = 0, y = 0
  for (const [dx, dy] of toques.values()) { x += dx; y += dy }
  return [Math.sign(x) + 0, Math.sign(y) + 0]
}

// Cuadro de `heroe-salto.png` (4×1: 0 impulso agachado, 1 subiendo, 2 bajando, 3 aterrizando) o `null` si camina/está parado en el piso.
export function cuadroSalto(p) {
  if (p.jy > 0.5) {
    if (p.vy > V0 * 0.72) return 0
    return p.vy > -45 ? 1 : 2
  }
  return p.sq > 0 ? 3 : null
}

// Paleta y rasgos visuales de cada ambiente lateral (1.º bosque soleado con ruinas musgosas · 6.º torre helada).
const TEMAS = {
  nieve: {
    id: 'nieve',
    cielo: ['#4d7cb6', '#a9cbe8', '#e6f2fb'],
    nubes: 'rgba(255, 255, 255, 0.30)',
    rayos: false,
    ruina: false,
    cueva: false,
    pantano: false,
    sombraMuro: 'rgba(62, 88, 118, 0.30)',
    sombraHeroe: 'rgba(32, 52, 82, 0.30)',
    polvo: ['206, 224, 242', '235, 245, 255'],
    rielFondo: 'rgba(18, 34, 58, 0.55)',
    rielLinea: 'rgba(214, 232, 250, 0.55)',
    rielPendiente: '#9fb6d0',
    rielBorde: '#142238',
    fin: '¡Recorriste toda la torre!',
  },
  bosque: {
    id: 'bosque',
    cielo: ['#3b82c4', '#8fd0df', '#e9f6c9'],
    nubes: 'rgba(255, 252, 236, 0.36)',
    rayos: true,
    ruina: true,
    cueva: false,
    pantano: false,
    sombraMuro: 'rgba(42, 74, 38, 0.30)',
    sombraHeroe: 'rgba(34, 62, 28, 0.30)',
    polvo: ['196, 168, 116', '132, 194, 96'],
    rielFondo: 'rgba(22, 48, 28, 0.58)',
    rielLinea: 'rgba(218, 240, 198, 0.58)',
    rielPendiente: '#a8cca0',
    rielBorde: '#172e1c',
    fin: '¡Recorriste todo el bosque!',
  },
  cueva: {
    id: 'cueva',
    cielo: ['#12182b', '#212d4b', '#334469'],
    nubes: null,
    rayos: false,
    ruina: false,
    cueva: true,
    pantano: false,
    sombraMuro: 'rgba(9, 13, 28, 0.44)',
    sombraHeroe: 'rgba(9, 13, 28, 0.38)',
    polvo: ['138, 184, 232', '186, 148, 246'],
    rielFondo: 'rgba(13, 18, 38, 0.68)',
    rielLinea: 'rgba(182, 206, 255, 0.52)',
    rielPendiente: '#93a8d6',
    rielBorde: '#0e1429',
    fin: '¡Recorriste toda la cueva!',
  },
  pantano: {
    id: 'pantano',
    cielo: ['#1b3028', '#335243', '#6c8d67'],
    nubes: 'rgba(198, 226, 178, 0.22)',
    rayos: false,
    ruina: true,
    cueva: false,
    pantano: true,
    volcan: false,
    sombraMuro: 'rgba(14, 28, 20, 0.42)',
    sombraHeroe: 'rgba(14, 28, 20, 0.36)',
    polvo: ['118, 96, 62', '172, 218, 112'],
    rielFondo: 'rgba(18, 36, 26, 0.65)',
    rielLinea: 'rgba(196, 232, 168, 0.54)',
    rielPendiente: '#94b88d',
    rielBorde: '#112218',
    fin: '¡Recorriste todo el pantano!',
  },
  volcan: {
    id: 'volcan',
    cielo: ['#241118', '#68231f', '#cc5524'],
    nubes: 'rgba(42, 24, 30, 0.36)',
    rayos: false,
    ruina: false,
    cueva: false,
    pantano: false,
    volcan: true,
    sombraMuro: 'rgba(20, 10, 14, 0.44)',
    sombraHeroe: 'rgba(20, 10, 14, 0.38)',
    polvo: ['98, 88, 96', '255, 134, 44'],
    rielFondo: 'rgba(34, 15, 18, 0.68)',
    rielLinea: 'rgba(255, 194, 140, 0.56)',
    rielPendiente: '#c89582',
    rielBorde: '#220d10',
    fin: '¡Recorriste todo el volcán!',
  },
}

export const temaLateral = (ambiente) => TEMAS[ambiente] || TEMAS.nieve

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
  const s = art.s || 1, bosque = art.ambiente === 'bosque', cueva = art.ambiente === 'cueva', pantano = art.ambiente === 'pantano', volcan = art.ambiente === 'volcan'
  // k = resolución del lienzo. Las capas lejanas se guardan a 2× como máximo: ahorran la mitad de la memoria y no se nota a esa distancia.
  const lienzo = (w, h, k = s) => {
    const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; cv._k = k
    const c = cv.getContext('2d'); c.scale(k, k); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'
    return [cv, c]
  }
  const KLEJOS = Math.min(s, 2)
  const TW = 960
  const cresta = (base, a1, k1, p1, a2, k2, p2) => (x) => base - (a1 * (Math.sin((2 * Math.PI * k1 * x) / TW + p1) + 1)) / 2 - (a2 * (Math.sin((2 * Math.PI * k2 * x) / TW + p2) + 1)) / 2
  const pintarRango = (f, fy, top, c0, c1) => {
    const g = f.createLinearGradient(0, top, 0, SUELO + 22); g.addColorStop(0, c0); g.addColorStop(1, c1)
    f.fillStyle = g; f.beginPath(); f.moveTo(0, SUELO + 22)
    for (let x = 0; x <= TW; x += 6) f.lineTo(x, fy(x))
    f.lineTo(TW, SUELO + 22); f.closePath(); f.fill()
  }

  // 1. Capa lejana (0.12×): Bosque (colinas + ruina), Cueva (bóveda subterránea + geoda gigante de cristales y galería minera) o Nieve.
  const [lejos, f] = lienzo(TW, SUELO + 22, KLEJOS)
  let techo = null
  if (bosque) {
    pintarRango(f, cresta(194, 62, 2, 0.7, 22, 5, 1.8), 115, '#c5e5c6', '#72ab82')
    const tx = 620 // torreón antiguo cubierto de musgo entre las colinas
    f.fillStyle = '#8b9888'; f.fillRect(tx - 26, 104, 52, 126)
    f.fillStyle = '#a4b09d'; f.fillRect(tx - 26, 104, 15, 126)
    for (let k = 0; k < 4; k++) if (k !== 2) f.fillRect(tx - 26 + k * 14, 96, 10, 9) // almena partida de ruina antigua
    f.fillStyle = '#629b58' // mantos de musgo y hiedra colgando en las piedras lejanas
    f.beginPath(); f.arc(tx - 18, 105, 9, 0, Math.PI * 2); f.arc(tx + 16, 112, 11, 0, Math.PI * 2); f.fill()
    f.fillStyle = 'rgba(255, 232, 154, 0.85)'
    for (const [wx, wy] of [[-9, 122], [5, 122], [-2, 154]]) { rrect(f, tx + wx, wy, 6, 13, 3); f.fill() }
    pintarRango(f, cresta(212, 42, 3, 1.5, 14, 8, 0.6), 144, '#92cf76', '#4d8c4d')
  } else if (cueva) {
    pintarRango(f, cresta(192, 68, 3, 0.5, 26, 9, 2.1), 104, '#2b395c', '#182138')
    // Resplandor bioluminiscente y agujas gigantes de cristal en la caverna profunda
    const gx = 610
    const gHalo = f.createRadialGradient(gx, 132, 6, gx, 132, 92)
    gHalo.addColorStop(0, 'rgba(122, 224, 255, 0.34)'); gHalo.addColorStop(0.55, 'rgba(176, 118, 255, 0.18)'); gHalo.addColorStop(1, 'rgba(90, 70, 180, 0)')
    f.fillStyle = gHalo; f.beginPath(); f.arc(gx, 132, 92, 0, Math.PI * 2); f.fill()
    for (const [dx, topY, w, colA, colB] of [[-32, 98, 18, '#b983ff', '#6a42b8'], [-10, 62, 24, '#7bf0ff', '#2c8fd6'], [16, 84, 20, '#d29eff', '#7c4fd0'], [34, 116, 15, '#72e4ff', '#2877b8']]) {
      const gc = f.createLinearGradient(gx + dx, topY, gx + dx, 225)
      gc.addColorStop(0, colA); gc.addColorStop(1, colB)
      f.fillStyle = gc
      f.beginPath()
      f.moveTo(gx + dx - w / 2, 225); f.lineTo(gx + dx - w * 0.38, topY + 18); f.lineTo(gx + dx, topY)
      f.lineTo(gx + dx + w * 0.38, topY + 18); f.lineTo(gx + dx + w / 2, 225); f.closePath(); f.fill()
      // Faceta clara del cristal gigante
      f.fillStyle = 'rgba(255, 255, 255, 0.22)'
      f.beginPath(); f.moveTo(gx + dx, topY); f.lineTo(gx + dx - w * 0.38, topY + 18); f.lineTo(gx + dx - 1, 225); f.lineTo(gx + dx, 225); f.closePath(); f.fill()
    }
    // Galería minera de madera a lo lejos con dos farolitos cálidos
    const mx = 230
    f.strokeStyle = '#3e3229'; f.lineWidth = 4
    f.beginPath(); f.moveTo(mx - 34, 158); f.lineTo(mx + 34, 158); f.moveTo(mx - 26, 158); f.lineTo(mx - 30, 220); f.moveTo(mx + 26, 158); f.lineTo(mx + 30, 220); f.stroke()
    for (const lx of [mx - 14, mx + 14]) {
      const gl = f.createRadialGradient(lx, 165, 1, lx, 165, 14)
      gl.addColorStop(0, 'rgba(255, 224, 140, 0.85)'); gl.addColorStop(1, 'rgba(255, 180, 70, 0)')
      f.fillStyle = gl; f.beginPath(); f.arc(lx, 165, 14, 0, Math.PI * 2); f.fill()
    }
    pintarRango(f, cresta(212, 44, 4, 1.1, 16, 11, 0.8), 142, '#34456a', '#1d2740')

    // Techo rocoso de la caverna con estalactitas y puntas de cristal luminosas (paralaje propio arriba)
    const [cvT, ct] = lienzo(TW, 76, KLEJOS)
    techo = cvT
    const gTecho = ct.createLinearGradient(0, 0, 0, 70)
    gTecho.addColorStop(0, '#0d1222'); gTecho.addColorStop(1, '#263453')
    ct.fillStyle = gTecho
    ct.beginPath(); ct.moveTo(0, 0)
    for (let x = 0; x <= TW; x += 12) {
      const h1 = Math.sin((2 * Math.PI * 5 * x) / TW), h2 = Math.cos((2 * Math.PI * 13 * x) / TW + 0.7)
      ct.lineTo(x, 22 + (h1 + 1) * 8 + (h2 + 1) * 5)
    }
    ct.lineTo(TW, 0); ct.closePath(); ct.fill()
    // Estalactitas agudas de roca y vetas de cristal colgantes
    for (let i = 0; i < 24; i++) {
      const h = hash(i, 701), sx = i * (TW / 24) + h * 18, largo = 24 + h * 34, ancho = 8 + (i % 3) * 4
      for (const d of [-TW, 0, TW]) {
        ct.fillStyle = i % 2 ? '#1e2944' : '#283658'
        ct.beginPath(); ct.moveTo(sx + d - ancho, 16); ct.lineTo(sx + d, 16 + largo); ct.lineTo(sx + d + ancho, 16); ct.closePath(); ct.fill()
        if (i % 3 === 0) { // punta de cristal cian o amatista brillando en el techo
          const cCol = i % 6 === 0 ? '#6cebff' : '#c78dff'
          ct.fillStyle = cCol
          ct.beginPath(); ct.moveTo(sx + d - 3.2, 14 + largo * 0.62); ct.lineTo(sx + d, 18 + largo); ct.lineTo(sx + d + 3.2, 14 + largo * 0.62); ct.closePath(); ct.fill()
        }
      }
    }
  } else if (pantano) {
    pintarRango(f, cresta(194, 56, 2, 1.1, 20, 6, 0.4), 118, '#41634e', '#243a2e')
    // Cabaña torcida sobre pilotes de madera en medio de la ciénaga lejana, con ventanas verde-limón encendidas
    const cx = 615
    f.strokeStyle = '#26382b'; f.lineWidth = 3.5
    for (const px of [cx - 20, cx - 6, cx + 8, cx + 22]) { f.beginPath(); f.moveTo(px, 162); f.lineTo(px - 2, 224); f.stroke() }
    f.fillStyle = '#334838'
    f.beginPath(); f.moveTo(cx - 26, 164); f.lineTo(cx - 22, 124); f.lineTo(cx + 24, 128); f.lineTo(cx + 26, 164); f.closePath(); f.fill()
    f.fillStyle = '#243528' // techo inclinado de bruja
    f.beginPath(); f.moveTo(cx - 34, 128); f.lineTo(cx + 2, 92); f.lineTo(cx + 34, 131); f.closePath(); f.fill()
    const gVent = f.createRadialGradient(cx, 144, 2, cx, 144, 34)
    gVent.addColorStop(0, 'rgba(208, 255, 126, 0.38)'); gVent.addColorStop(1, 'rgba(160, 230, 90, 0)')
    f.fillStyle = gVent; f.beginPath(); f.arc(cx, 144, 34, 0, Math.PI * 2); f.fill()
    f.fillStyle = 'rgba(222, 255, 140, 0.9)'
    for (const [wx, wy] of [[-11, 136], [5, 138]]) { rrect(f, cx + wx, wy, 7, 11, 2.5); f.fill() }
    pintarRango(f, cresta(212, 38, 3, 2.2, 14, 9, 1.1), 146, '#4b6e52', '#2b4433')
  } else if (volcan) {
    pintarRango(f, cresta(194, 66, 3, 0.9, 24, 8, 1.7), 108, '#4e2729', '#291519')
    // Cono volcánico activo a lo lejos: cráter incandescente, columna de humo y dos ríos de lava bajando por la ladera
    const vx = 620
    const gCrater = f.createRadialGradient(vx, 68, 4, vx, 68, 86)
    gCrater.addColorStop(0, 'rgba(255, 198, 84, 0.65)'); gCrater.addColorStop(0.45, 'rgba(255, 96, 28, 0.30)'); gCrater.addColorStop(1, 'rgba(180, 38, 16, 0)')
    f.fillStyle = gCrater; f.beginPath(); f.arc(vx, 68, 86, 0, Math.PI * 2); f.fill()
    // Columna de humo oscuro teñida de carmesí desde la boca del volcán
    for (const [ox, oy, rx, ry, al] of [[6, 52, 24, 13, 0.34], [18, 36, 32, 16, 0.28], [34, 20, 42, 18, 0.20]]) {
      sombraElipse(f, vx + ox, oy, rx, ry, `rgba(48, 24, 30, ${al})`)
    }
    const gCono = f.createLinearGradient(vx, 66, vx, 224)
    gCono.addColorStop(0, '#4a2324'); gCono.addColorStop(1, '#241217')
    f.fillStyle = gCono
    f.beginPath()
    f.moveTo(vx - 126, 224); f.lineTo(vx - 58, 126); f.lineTo(vx - 25, 68)
    f.lineTo(vx - 8, 73); f.lineTo(vx + 10, 72); f.lineTo(vx + 26, 67)
    f.lineTo(vx + 64, 132); f.lineTo(vx + 132, 224); f.closePath(); f.fill()
    // Ladera iluminada por el magma
    f.fillStyle = 'rgba(255, 118, 44, 0.14)'
    f.beginPath(); f.moveTo(vx - 25, 68); f.lineTo(vx - 58, 126); f.lineTo(vx - 14, 224); f.lineTo(vx + 4, 73); f.closePath(); f.fill()
    // Ríos de lava serpenteando desde el cráter
    f.lineCap = 'round'
    for (const [w, col] of [[4.2, 'rgba(255, 82, 24, 0.85)'], [1.9, 'rgba(255, 214, 92, 0.95)']]) {
      f.strokeStyle = col; f.lineWidth = w
      f.beginPath(); f.moveTo(vx - 10, 72); f.quadraticCurveTo(vx - 28, 116, vx - 18, 158); f.quadraticCurveTo(vx - 8, 190, vx - 30, 222); f.stroke()
      f.beginPath(); f.moveTo(vx + 11, 71); f.quadraticCurveTo(vx + 24, 112, vx + 38, 156); f.quadraticCurveTo(vx + 48, 188, vx + 36, 220); f.stroke()
    }
    // Bastión lejano de obsidiana con troneras encendidas
    const bx = 228
    f.fillStyle = '#2d181c'; f.fillRect(bx - 22, 124, 44, 98)
    for (let k = 0; k < 4; k++) f.fillRect(bx - 22 + k * 12, 117, 8, 8)
    f.fillStyle = 'rgba(255, 154, 62, 0.88)'
    for (const [wx, wy] of [[-9, 136], [5, 136], [-2, 162]]) { rrect(f, bx + wx, wy, 5, 11, 2.5); f.fill() }
    pintarRango(f, cresta(212, 42, 4, 1.4, 15, 10, 0.6), 144, '#593130', '#2e1a1f')
  } else {
    pintarRango(f, cresta(196, 78, 3, 1, 26, 7, 2), 110, '#f2f8ff', '#a8c2e0')
    const tx = 640
    f.fillStyle = '#93add0'; f.fillRect(tx - 28, 92, 56, 140)
    f.fillStyle = '#a3bbdb'; f.fillRect(tx - 28, 92, 14, 140)
    for (let k = 0; k < 4; k++) f.fillRect(tx - 28 + k * 15, 84, 10, 10) // almenas
    f.fillStyle = '#93add0'; f.beginPath(); f.moveTo(tx - 20, 84); f.lineTo(tx, 36); f.lineTo(tx + 20, 84); f.closePath(); f.fill()
    f.fillStyle = 'rgba(255, 226, 150, 0.85)'
    for (const [wx, wy] of [[-10, 110], [6, 110], [-10, 140], [6, 140], [-2, 170]]) { rrect(f, tx + wx, wy, 6, 12, 3); f.fill() }
    pintarRango(f, cresta(212, 46, 4, 0.4, 14, 9, 1.3), 140, '#d3e2f3', '#8fabd1')
  }

  // 2. Capa media (0.32×): arboleda o drusas de cristal lejanas teñidas por la atmósfera y bruma a ras del suelo.
  const [medio, m] = lienzo(TW, SUELO + 22, KLEJOS)
  const arboles = Array.from({ length: 19 }, (_, k) => ({ x: k * 50.5 + hash(k, 1) * 22, by: 212 + hash(k, 2) * 9, k: 1.05 + hash(k, 3) * 0.75 })).sort((a, b) => a.by - b.by)
  arboles.forEach((p) => { for (const dx of [-TW, 0, TW]) put(m, art.esc, 0, p.x + dx, p.by, p.k) })
  m.globalCompositeOperation = 'source-atop'
  m.fillStyle = bosque ? 'rgba(72, 138, 86, 0.46)' : cueva ? 'rgba(28, 40, 76, 0.50)' : pantano ? 'rgba(38, 68, 48, 0.50)' : volcan ? 'rgba(68, 26, 26, 0.46)' : 'rgba(132, 168, 214, 0.55)'
  m.fillRect(0, 0, TW, SUELO + 22)
  m.globalCompositeOperation = 'source-over'
  const bruma = m.createLinearGradient(0, SUELO - 38, 0, SUELO + 22)
  bruma.addColorStop(0, bosque ? 'rgba(235, 248, 200, 0)' : cueva ? 'rgba(116, 146, 228, 0)' : pantano ? 'rgba(194, 226, 154, 0)' : volcan ? 'rgba(255, 114, 38, 0)' : 'rgba(236, 246, 255, 0)')
  bruma.addColorStop(1, bosque ? 'rgba(235, 248, 200, 0.64)' : cueva ? 'rgba(116, 146, 228, 0.34)' : pantano ? 'rgba(194, 226, 154, 0.56)' : volcan ? 'rgba(255, 114, 38, 0.42)' : 'rgba(236, 246, 255, 0.7)')
  m.fillStyle = bruma; m.fillRect(0, SUELO - 38, TW, 60)

  // 3. Terreno (1.0×, se repite cada 480 px): pradera en Bosque, roca en Cueva, ciénaga en Pantano, ceniza y lava enfriada en Volcán, o nieve en Nieve.
  const TG = 480, HG = VH - SUELO
  const [suelo, g] = lienzo(TG, HG)
  const ola = (x) => 3 + 2 * Math.sin((2 * Math.PI * 3 * x) / TG) + 1.2 * Math.sin((2 * Math.PI * 8 * x) / TG + 1)
  const gAtras = g.createLinearGradient(0, 0, 0, 16)
  gAtras.addColorStop(0, bosque ? '#b4ea82' : cueva ? '#485a7c' : pantano ? '#587b59' : volcan ? '#645d6a' : '#f5faff')
  gAtras.addColorStop(1, bosque ? '#82c858' : cueva ? '#364664' : pantano ? '#3f5e45' : volcan ? '#4c4652' : '#e1ecf7')
  g.fillStyle = gAtras; g.beginPath(); g.moveTo(0, 20)
  for (let x = 0; x <= TG; x += 4) g.lineTo(x, ola(x))
  g.lineTo(TG, 20); g.closePath(); g.fill()

  const gFrente = g.createLinearGradient(0, 14, 0, HG)
  gFrente.addColorStop(0, bosque ? '#7ac354' : cueva ? '#384763' : pantano ? '#3d5c44' : volcan ? '#524c58' : '#dde9f5')
  gFrente.addColorStop(1, bosque ? '#4b8637' : cueva ? '#212b40' : pantano ? '#223829' : volcan ? '#2f2b35' : '#bccfe3')
  g.fillStyle = gFrente; g.fillRect(0, 14, TG, HG - 14)

  const y0 = 14, banda = 30 // la senda ocupa de y=14 a y=44 (relativo al terreno): los pies del héroe quedan en el medio
  g.fillStyle = bosque ? 'rgba(116, 86, 42, 0.44)' : cueva ? 'rgba(16, 22, 38, 0.55)' : pantano ? 'rgba(20, 30, 18, 0.52)' : volcan ? 'rgba(255, 92, 26, 0.34)' : 'rgba(120, 146, 176, 0.45)'
  g.fillRect(0, y0 - 2, TG, banda + 4)
  if (bosque || cueva || pantano || volcan) {
    const gTierra = g.createLinearGradient(0, y0, 0, y0 + banda)
    if (bosque) { gTierra.addColorStop(0, '#c8a163'); gTierra.addColorStop(0.5, '#dfc089'); gTierra.addColorStop(1, '#ba9355') }
    else if (cueva) { gTierra.addColorStop(0, '#5d4a3a'); gTierra.addColorStop(0.5, '#78624d'); gTierra.addColorStop(1, '#534133') }
    else if (pantano) { gTierra.addColorStop(0, '#574630'); gTierra.addColorStop(0.5, '#705b3e'); gTierra.addColorStop(1, '#4d3d29') }
    else { gTierra.addColorStop(0, '#563a2e'); gTierra.addColorStop(0.5, '#764e3c'); gTierra.addColorStop(1, '#4b3228') }
    g.fillStyle = gTierra; g.fillRect(0, y0, TG, banda)
  }
  const ton = bosque
    ? ['#dfbf84', '#ead09c', '#d3af72', '#e4c68e']
    : cueva
      ? ['#7d6752', '#8d755e', '#6d5845', '#967f67']
      : pantano
        ? ['#756042', '#846d4c', '#665238', '#8d7654']
        : volcan
          ? ['#745343', '#85604e', '#634638', '#8f6955']
          : ['#b9c5d3', '#c3cedb', '#aebbc9', '#cad4e0']
  const lw = TG / 14
  for (let r = 0; r < 2; r++) {
    for (let i = -1; i <= 14; i++) {
      const x = i * lw + (r % 2) * (lw / 2), y = y0 + r * (banda / 2) + 0.8, hh = hash(i + 5, r + 11)
      rrect(g, x + 0.8, y + 0.8, lw - 2.4, banda / 2 - 1.4, bosque ? 5.2 : 3.4)
      g.fillStyle = bosque ? 'rgba(112, 82, 38, 0.32)' : volcan ? 'rgba(255, 96, 28, 0.28)' : cueva || pantano ? 'rgba(20, 18, 16, 0.42)' : 'rgba(98, 114, 134, 0.36)'; g.fill()
      rrect(g, x + 0.8, y, lw - 2.4, banda / 2 - 1.8, bosque ? 5.2 : 3.4)
      g.fillStyle = ton[Math.floor(hh * ton.length) % ton.length]; g.fill()
      g.strokeStyle = bosque ? 'rgba(128, 96, 48, 0.45)' : volcan ? 'rgba(34, 18, 16, 0.6)' : cueva || pantano ? 'rgba(38, 30, 22, 0.55)' : 'rgba(104, 121, 142, 0.5)'; g.lineWidth = 0.7; g.stroke()
      g.strokeStyle = bosque ? 'rgba(255, 250, 224, 0.65)' : cueva ? 'rgba(218, 198, 174, 0.38)' : pantano ? 'rgba(206, 224, 158, 0.34)' : volcan ? 'rgba(255, 166, 92, 0.40)' : 'rgba(248, 252, 255, 0.7)'; g.lineWidth = 0.8
      g.beginPath(); g.moveTo(x + 4, y + 1.3); g.lineTo(x + lw - 5, y + 1.3); g.stroke()
    }
  }
  for (let i = 0; i < 24; i++) { // bordes orgánicos de la senda
    const h = hash(i * 3 + 1, 41), x = i * (TG / 24) + h * 8, r = 5 + h * 5
    for (const d of [-TG, 0, TG]) {
      sombraElipse(g, x + d, y0 - 1, r, r * 0.5, bosque ? '#7fc858' : cueva ? '#394966' : pantano ? '#436348' : volcan ? '#554f5c' : '#eaf2fa')
      sombraElipse(g, x + d + 4, y0 + banda + 1, r, r * 0.5, bosque ? '#66ac44' : cueva ? '#2e3c56' : pantano ? '#334e38' : volcan ? '#443f4b' : '#e7f0f9')
    }
  }
  for (let i = 0; i < 18; i++) { // lomadas y detalles del suelo según el bioma
    const h = hash(i * 7 + 2, 17), x = i * (TG / 18) + h * 18
    for (const d of [-TG, 0, TG]) {
      sombraElipse(g, x + d, HG - 6 - h * 14, 22 + h * 18, 6 + h * 4,
        bosque ? 'rgba(164, 230, 114, 0.34)' : cueva ? 'rgba(78, 102, 144, 0.28)' : pantano ? 'rgba(22, 42, 30, 0.44)' : volcan ? 'rgba(26, 20, 28, 0.40)' : 'rgba(255, 255, 255, 0.5)')
    }
    if (h > 0.34) {
      const sx = (x + 36) % TG, sy = y0 + banda + 7 + h * 22
      if (bosque) { // margaritas blancas y botones de oro en el césped
        const blanca = i % 2 === 0
        g.fillStyle = blanca ? '#ffffff' : '#ffe04d'
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2
          g.beginPath(); g.arc(sx + Math.cos(a) * 1.5, sy + Math.sin(a) * 1.3, 1.15, 0, Math.PI * 2); g.fill()
        }
        g.fillStyle = blanca ? '#ffc928' : '#e08600'
        g.beginPath(); g.arc(sx, sy, 0.95, 0, Math.PI * 2); g.fill()
      } else if (cueva) { // pequeños cristales cian y violetas brotando de la roca
        const cian = i % 2 === 0
        g.fillStyle = cian ? '#6feaff' : '#c98fff'
        g.beginPath()
        g.moveTo(sx - 2, sy + 2.5); g.lineTo(sx - 0.5, sy - 3.2); g.lineTo(sx + 1.6, sy + 2.5); g.closePath(); g.fill()
        g.fillStyle = cian ? '#b8f7ff' : '#ebd0ff'
        g.beginPath()
        g.moveTo(sx + 1, sy + 2.5); g.lineTo(sx + 2.6, sy - 1.4); g.lineTo(sx + 3.6, sy + 2.5); g.closePath(); g.fill()
      } else if (pantano) { // hojas de nenúfar flotando en el agua oscura con alguna flor pálida
        g.fillStyle = '#5c8a56'
        g.beginPath(); g.ellipse(sx, sy, 5.2, 2.4, 0, 0.25, Math.PI * 1.9); g.lineTo(sx, sy); g.closePath(); g.fill()
        if (i % 3 === 0) {
          g.fillStyle = '#f3ffb8'
          g.beginPath(); g.arc(sx + 0.6, sy - 0.8, 1.35, 0, Math.PI * 2); g.fill()
        }
      } else if (volcan) { // grietas incandescentes de magma y brasas vivas en la ceniza
        g.lineCap = 'round'
        g.strokeStyle = 'rgba(255, 86, 24, 0.78)'; g.lineWidth = 2.0
        g.beginPath(); g.moveTo(sx - 4.5, sy + 0.8); g.lineTo(sx - 0.8, sy - 0.9); g.lineTo(sx + 4.2, sy + 0.5); g.stroke()
        g.strokeStyle = '#ffd068'; g.lineWidth = 0.9
        g.beginPath(); g.moveTo(sx - 3.2, sy + 0.5); g.lineTo(sx - 0.8, sy - 0.8); g.lineTo(sx + 2.8, sy + 0.3); g.stroke()
      } else {
        g.fillStyle = '#fff'; g.beginPath()
        g.moveTo(sx, sy - 2); g.lineTo(sx + 0.8, sy - 0.8); g.lineTo(sx + 2, sy); g.lineTo(sx + 0.8, sy + 0.8)
        g.lineTo(sx, sy + 2); g.lineTo(sx - 0.8, sy + 0.8); g.lineTo(sx - 2, sy); g.lineTo(sx - 0.8, sy - 0.8); g.closePath(); g.fill()
      }
    }
  }

  const res = { lejos, medio, suelo, techo, TW, TG }
  capasPorArte.set(art, res)
  return res
}

// Pórtico de ruinas musgosas escalonadas para el Bosque, pilar subterráneo con vetas luminosas para la Cueva,
// o muro cerrado hasta el techo para el interior de la Torre helada.
function drawMuroPuerta(ctx, art, muro, gx, tema, t, quieto) {
  if (!muro) return
  if (tema.cueva) {
    for (const [dx, pisos] of [[-74, 3], [26, 3], [-48, 8], [0, 8]]) {
      for (let r = 0; r < pisos; r++) {
        ctx.drawImage(art.esc.img, muro.sx, muro.sy, muro.sw, muro.sh, gx + dx - 0.4, GY - 30 * (r + 1) - 2, 48.8, 36)
      }
    }
    // Pulso bioluminiscente suave sobre los cristales incrustados del pilar
    const pulso = quieto ? 0.8 : 0.65 + 0.35 * Math.sin(t * 2.4 + gx * 0.02)
    for (const [ox, oy, col] of [[-24, GY - 82, '110, 234, 255'], [22, GY - 112, '196, 138, 255'], [-54, GY - 46, '182, 132, 255']]) {
      const g = ctx.createRadialGradient(gx + ox, oy, 1, gx + ox, oy, 18)
      g.addColorStop(0, `rgba(${col}, ${(0.28 * pulso).toFixed(3)})`); g.addColorStop(1, `rgba(${col}, 0)`)
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx + ox, oy, 18, 0, Math.PI * 2); ctx.fill()
    }
    return
  }
  if (tema.volcan) {
    // Baluarte escalonado de basalto y obsidiana a cielo abierto, con pulso cálido en las grietas de magma
    for (const [dx, pisos] of [[-78, 2], [30, 2], [-48, 5], [0, 5]]) {
      for (let r = 0; r < pisos; r++) {
        ctx.drawImage(art.esc.img, muro.sx, muro.sy, muro.sw, muro.sh, gx + dx - 0.4, GY - 30 * (r + 1) - 2, 48.8, 36)
      }
    }
    for (const [mx, my, mw] of [[-74, GY - 74, 18], [-44, GY - 164, 22], [-12, GY - 168, 24], [20, GY - 164, 22], [54, GY - 74, 18]]) {
      ctx.drawImage(art.esc.img, muro.sx, muro.sy, muro.sw, Math.round(muro.sh * 0.55), gx + mx, my, mw, 16)
    }
    const pulso = quieto ? 0.8 : 0.65 + 0.35 * Math.sin(t * 2.8 + gx * 0.02)
    for (const [ox, oy] of [[-26, GY - 86], [24, GY - 118], [-54, GY - 44]]) {
      const g = ctx.createRadialGradient(gx + ox, oy, 1, gx + ox, oy, 20)
      g.addColorStop(0, `rgba(255, 112, 34, ${(0.26 * pulso).toFixed(3)})`); g.addColorStop(1, 'rgba(255, 76, 20, 0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx + ox, oy, 20, 0, Math.PI * 2); ctx.fill()
    }
    return
  }
  if (!tema.ruina) {
    for (let r = 0; r < 9; r++) {
      for (const dx of [-48, 0]) ctx.drawImage(art.esc.img, muro.sx, muro.sy, muro.sw, muro.sh, gx + dx - 0.4, GY - 30 * (r + 1) - 2, 48.8, 36)
    }
    return
  }
  // Alas laterales más bajas + cuerpo central de 4 hiladas + almenas de piedra antigua con musgo arriba
  for (const [dx, pisos] of [[-78, 2], [30, 2], [-48, 4], [0, 4]]) {
    for (let r = 0; r < pisos; r++) {
      ctx.drawImage(art.esc.img, muro.sx, muro.sy, muro.sw, muro.sh, gx + dx - 0.4, GY - 30 * (r + 1) - 2, 48.8, 36)
    }
  }
  // Almenas escalonadas que coronan el pórtico de piedra sin tapar el cielo abierto del bosque
  for (const [mx, my, mw] of [[-74, GY - 74, 18], [-44, GY - 134, 22], [-12, GY - 138, 24], [20, GY - 134, 22], [54, GY - 74, 18]]) {
    ctx.drawImage(art.esc.img, muro.sx, muro.sy, muro.sw, Math.round(muro.sh * 0.55), gx + mx, my, mw, 16)
  }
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
// lleva ★), la meta y una marca con dónde está el héroe. No tapa el juego: queda en el cielo, arriba del todo.
function drawOrientacion(ctx, lv, stops, dones, x, t, hd, quieto, tema) {
  const m = marcasOrientacion(lv, x), x0 = 72, x1 = VW - 72, y = 12, px = (f) => x0 + (x1 - x0) * f
  const actual = dones.findIndex((d) => !d)
  ctx.save()
  ctx.fillStyle = tema.rielFondo; rrect(ctx, x0 - 20, y - 9, x1 - x0 + 40, 18, 9); ctx.fill()
  ctx.strokeStyle = tema.rielLinea; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke()
  ctx.strokeStyle = '#ffd25a'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(px(m.heroe), y); ctx.stroke() // lo ya recorrido
  ctx.font = `bold ${hd ? 6.5 : 7}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  m.puertas.forEach((f, i) => {
    const jefe = !!stops[i]?.exam, hecha = !!dones[i], late = i === actual && !quieto ? 0.6 + 0.4 * Math.sin(t * 5) : 1, cx = px(f)
    ctx.beginPath(); ctx.arc(cx, y, jefe ? 6.2 : 5, 0, Math.PI * 2)
    ctx.fillStyle = hecha ? '#ffd25a' : i === actual ? `rgba(255, 255, 255, ${late.toFixed(3)})` : tema.rielPendiente; ctx.fill()
    ctx.strokeStyle = tema.rielBorde; ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = tema.rielBorde; ctx.fillText(jefe ? '★' : String(i + 1), cx, y + 0.4)
  })
  ctx.fillStyle = dones.every(Boolean) ? '#ffd25a' : tema.rielPendiente; ctx.fillRect(px(m.meta) + 7, y - 3.5, 7, 7) // cofre de la meta
  ctx.strokeStyle = tema.rielBorde; ctx.lineWidth = 1; ctx.strokeRect(px(m.meta) + 7, y - 3.5, 7, 7)
  const hx = px(m.heroe)
  ctx.beginPath(); ctx.moveTo(hx, y - 4.5); ctx.lineTo(hx - 3.2, y - 9); ctx.lineTo(hx + 3.2, y - 9); ctx.closePath()
  ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = tema.rielBorde; ctx.lineWidth = 0.8; ctx.stroke()
  ctx.restore()
}

// Atmósfera en pantalla del Bosque encantado: hojas mecidas por la brisa, polen dorado en los rayos de sol y mariposas.
function drawAireBosque(ctx, cam, t) {
  const dv = (cam * 10) % 1e5
  // 1. Motas doradas de polen flotando suavemente hacia arriba entre la luz
  for (let i = 0; i < 18; i++) {
    const h1 = hash(i, 301), h2 = hash(i, 307)
    const px = ((((h1 * (VW + 20) + Math.sin(t * (0.9 + h2) + i) * 11 - dv * 0.035) % (VW + 20)) + VW + 20) % (VW + 20)) - 10
    const py = ((((h2 * (VH - 30) - t * (5 + h1 * 6)) % (VH - 30)) + (VH - 30)) % (VH - 30)) + 16
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7))
    ctx.fillStyle = `rgba(255, 244, 158, ${a.toFixed(3)})`
    ctx.beginPath(); ctx.arc(px, py, 1.0 + h1 * 0.9, 0, Math.PI * 2); ctx.fill()
  }
  // 2. Hojas verdes y ocres cayendo en vaivén
  const coloresHoja = ['#72c94e', '#9be268', '#e5b94c', '#58ad42']
  for (let i = 0; i < 18; i++) {
    const h1 = hash(i, 401), h2 = hash(i, 419), cerca = i % 3 === 0
    const vx = 10 + h2 * 9, vy = (cerca ? 19 : 12) + h1 * 8
    const px = ((((h1 * (VW + 24) + t * vx + Math.sin(t * (1.5 + h2) + i) * 12 - dv * (cerca ? 0.055 : 0.028)) % (VW + 24)) + VW + 24) % (VW + 24)) - 12
    const py = ((((h2 * (VH + 24) + t * vy) % (VH + 24)) + VH + 24) % (VH + 24)) - 12
    const rot = t * (1.8 + h1 * 1.6) + i
    ctx.save()
    ctx.translate(px, py); ctx.rotate(rot)
    ctx.fillStyle = coloresHoja[i % coloresHoja.length]
    ctx.globalAlpha = cerca ? 0.88 : 0.65
    ctx.beginPath(); ctx.ellipse(0, 0, cerca ? 2.8 : 2.0, cerca ? 1.35 : 0.95, 0, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
  // 3. Tres mariposas chicas revoloteando cerca de la pradera
  for (let b = 0; b < 3; b++) {
    const hb = hash(b, 509)
    const bx = ((((hb * VW + t * (18 + b * 5) - dv * 0.07) % (VW + 40)) + VW + 40) % (VW + 40)) - 20
    const by = SUELO - 18 - b * 14 + Math.sin(t * (2.6 + b * 0.4) + b * 2) * 9
    const ala = 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + b * 1.9))
    ctx.save()
    ctx.translate(bx, by)
    ctx.fillStyle = b === 1 ? '#8be0ff' : '#ffe27a'
    ctx.beginPath(); ctx.ellipse(-1.4 * ala, -0.6, 2.1 * ala, 1.5, -0.35, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(1.4 * ala, -0.4, 1.9 * ala, 1.4, 0.35, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

// Atmósfera subterránea de la Cueva de cristales: destellos bioluminiscentes cian/amatista, gotas de agua desde las estalactitas y murciélagos lejanos.
function drawAireCueva(ctx, cam, t) {
  const dv = (cam * 10) % 1e5
  // 1. Dos siluetas chicas de murciélagos planeando en lo alto de la bóveda
  for (let b = 0; b < 2; b++) {
    const hb = hash(b, 811)
    const bx = ((((hb * VW - t * (22 + b * 7) - dv * 0.03) % (VW + 50)) + VW + 50) % (VW + 50)) - 25
    const by = 54 + b * 22 + Math.sin(t * 2.4 + b * 3) * 6
    const aleteo = Math.sin(t * 11 + b * 2) * 2.2
    ctx.strokeStyle = 'rgba(16, 22, 42, 0.65)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(bx - 4.2, by - aleteo); ctx.quadraticCurveTo(bx - 1.8, by - 2.2, bx, by)
    ctx.quadraticCurveTo(bx + 1.8, by - 2.2, bx + 4.2, by - aleteo); ctx.stroke()
  }
  // 2. Motas y chispas cristalinas cian y violeta flotando lentamente
  for (let i = 0; i < 22; i++) {
    const h1 = hash(i, 601), h2 = hash(i, 613), cian = i % 2 === 0
    const px = ((((h1 * (VW + 20) + Math.sin(t * (0.7 + h2) + i) * 9 - dv * (i % 3 === 0 ? 0.055 : 0.03)) % (VW + 20)) + VW + 20) % (VW + 20)) - 10
    const py = ((((h2 * (VH - 44) - t * (3.5 + h1 * 4.5)) % (VH - 44)) + (VH - 44)) % (VH - 44)) + 30
    const pulso = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.9))
    ctx.save()
    ctx.globalAlpha = 0.85 * pulso
    ctx.fillStyle = cian ? '#7cecff' : '#d59eff'
    if (i % 3 === 0) { // destello romboidal de cuatro puntas
      const r = 1.7 + h1 * 1.1
      ctx.beginPath()
      ctx.moveTo(px, py - r); ctx.lineTo(px + r * 0.35, py - r * 0.35); ctx.lineTo(px + r, py); ctx.lineTo(px + r * 0.35, py + r * 0.35)
      ctx.lineTo(px, py + r); ctx.lineTo(px - r * 0.35, py + r * 0.35); ctx.lineTo(px - r, py); ctx.lineTo(px - r * 0.35, py - r * 0.35); ctx.closePath(); ctx.fill()
    } else {
      ctx.beginPath(); ctx.arc(px, py, 0.9 + h1 * 0.8, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
  }
  // 3. Gotas de agua subterránea que caen desde las estalactitas y hacen una onda suave en el suelo
  for (let d = 0; d < 4; d++) {
    const hd = hash(d, 907), per = 2.4 + hd * 1.4
    const fase = (((t / per + hd * 5) % 1) + 1) % 1
    const dx = ((((hd * VW + d * 117 - dv * 0.042) % VW) + VW) % VW)
    if (fase < 0.78) {
      const k = fase / 0.78, dy = 38 + k * k * (GY - 36)
      ctx.fillStyle = 'rgba(182, 234, 255, 0.72)'
      ctx.beginPath(); ctx.ellipse(dx, dy, 0.9, 2.2, 0, 0, Math.PI * 2); ctx.fill()
    } else {
      const q = (fase - 0.78) / 0.22
      ctx.strokeStyle = `rgba(182, 234, 255, ${(0.55 * (1 - q)).toFixed(3)})`; ctx.lineWidth = 0.9
      ctx.beginPath(); ctx.ellipse(dx, GY + 2, 2 + q * 8, 0.8 + q * 2.2, 0, 0, Math.PI * 2); ctx.stroke()
    }
  }
}

// Atmósfera encantada del Pantano: neblina rastrera, burbujas en el agua fangosa, luciérnagas / fuegos fatuos y libélulas.
function drawAirePantano(ctx, cam, t) {
  const dv = (cam * 10) % 1e5
  // 1. Tres franjas suaves de neblina verdosa deslizándose a ras de la ciénaga
  ctx.lineCap = 'round'
  for (let w = 0; w < 3; w++) {
    const x0 = ((t * (14 + w * 4) + w * 180 - dv * 0.04) % (VW + 220) + (VW + 220)) % (VW + 220) - 110
    const y0 = SUELO - 6 + w * 22, len = 96 + w * 24
    const gw = ctx.createLinearGradient(x0, y0, x0 + len, y0)
    gw.addColorStop(0, 'rgba(204, 234, 168, 0)'); gw.addColorStop(0.5, 'rgba(204, 234, 168, 0.22)'); gw.addColorStop(1, 'rgba(204, 234, 168, 0)')
    ctx.strokeStyle = gw; ctx.lineWidth = 6 - w
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + len * 0.5, y0 - 4 + (w % 2) * 8, x0 + len, y0); ctx.stroke()
  }
  // 2. Burbujas del pantano que emergen en el barro del frente y estallan en un anillito
  for (let b = 0; b < 6; b++) {
    const hb = hash(b, 941), per = 2.0 + hb * 1.5
    const fase = (((t / per + hb * 7) % 1) + 1) % 1
    const bx = ((((hb * VW + b * 83 - dv * 0.085) % VW) + VW) % VW)
    const baseY = VH - 5 - hb * 20
    if (fase < 0.72) {
      const k = fase / 0.72
      ctx.strokeStyle = 'rgba(196, 236, 152, 0.55)'; ctx.fillStyle = 'rgba(150, 200, 122, 0.25)'; ctx.lineWidth = 0.8
      ctx.beginPath(); ctx.arc(bx + Math.sin(t * 5 + b) * 1.5, baseY - k * 14, 1.3 + k * 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    } else {
      const q = (fase - 0.72) / 0.28
      ctx.strokeStyle = `rgba(210, 246, 164, ${(0.55 * (1 - q)).toFixed(3)})`; ctx.lineWidth = 0.8
      ctx.beginPath(); ctx.ellipse(bx, baseY - 14, 2 + q * 6, 0.9 + q * 2.1, 0, 0, Math.PI * 2); ctx.stroke()
    }
  }
  // 3. Luciérnagas y fuegos fatuos verde-amarillos con halo suave
  for (let i = 0; i < 20; i++) {
    const h1 = hash(i, 733), h2 = hash(i, 751)
    const px = ((((h1 * (VW + 24) + Math.sin(t * (0.8 + h2 * 0.8) + i * 1.3) * 16 - dv * (i % 3 === 0 ? 0.065 : 0.032)) % (VW + 24)) + VW + 24) % (VW + 24)) - 12
    const py = 58 + h2 * (VH - 78) + Math.cos(t * (1.1 + h1 * 0.7) + i) * 9
    const pulso = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * (2.8 + h1 * 1.8) + i * 2.3))
    const rad = (i % 4 === 0 ? 6.5 : 4.2) * (0.8 + 0.25 * pulso)
    const gf = ctx.createRadialGradient(px, py, 0.4, px, py, rad)
    gf.addColorStop(0, `rgba(244, 255, 176, ${(0.92 * pulso).toFixed(3)})`)
    gf.addColorStop(0.45, `rgba(176, 246, 98, ${(0.38 * pulso).toFixed(3)})`)
    gf.addColorStop(1, 'rgba(130, 214, 72, 0)')
    ctx.fillStyle = gf
    ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill()
  }
  // 4. Dos libélulas iridiscentes planeando sobre los juncos
  for (let d = 0; d < 2; d++) {
    const hd = hash(d, 877)
    const dx = ((((hd * VW + t * (28 + d * 9) + Math.sin(t * 2.2 + d * 4) * 14 - dv * 0.075) % (VW + 40)) + VW + 40) % (VW + 40)) - 20
    const dy = SUELO - 22 - d * 18 + Math.cos(t * 3.1 + d * 2) * 5
    const aleteo = 0.5 + 0.5 * Math.sin(t * 24 + d)
    ctx.save(); ctx.translate(dx, dy)
    ctx.strokeStyle = '#62d6b4'; ctx.lineWidth = 1.1
    ctx.beginPath(); ctx.moveTo(-3.6, 0.3); ctx.lineTo(2.4, 0); ctx.stroke()
    ctx.fillStyle = 'rgba(214, 255, 226, 0.75)'
    ctx.beginPath(); ctx.ellipse(0.4, -1.2 * aleteo, 2.5, 0.85, -0.25, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(-0.5, 1.1 * aleteo, 2.3, 0.8, 0.25, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

// Atmósfera ardiente del Volcán: chispas y brasas que suben con el calor, copos de ceniza gris y bocanadas de humo cálido.
function drawAireVolcan(ctx, cam, t) {
  const dv = (cam * 10) % 1e5
  // 1. Tres volutas de humo cálido y reverberación a ras de la ceniza
  ctx.lineCap = 'round'
  for (let w = 0; w < 3; w++) {
    const x0 = ((t * (16 + w * 5) + w * 175 - dv * 0.045) % (VW + 220) + (VW + 220)) % (VW + 220) - 110
    const y0 = SUELO - 8 + w * 20, len = 92 + w * 22
    const gw = ctx.createLinearGradient(x0, y0, x0 + len, y0)
    gw.addColorStop(0, 'rgba(255, 132, 58, 0)'); gw.addColorStop(0.5, 'rgba(255, 132, 58, 0.16)'); gw.addColorStop(1, 'rgba(255, 132, 58, 0)')
    ctx.strokeStyle = gw; ctx.lineWidth = 5.5 - w
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + len * 0.5, y0 - 4 + (w % 2) * 8, x0 + len, y0); ctx.stroke()
  }
  // 2. Copos de ceniza volcánica gris cayendo en diagonal suave
  for (let i = 0; i < 18; i++) {
    const h1 = hash(i, 953), h2 = hash(i, 967), cerca = i % 3 === 0
    const vx = 7 + h2 * 7, vy = (cerca ? 15 : 9) + h1 * 6
    const px = ((((h1 * (VW + 20) + t * vx + Math.sin(t * (1.2 + h2) + i) * 7 - dv * (cerca ? 0.055 : 0.028)) % (VW + 20)) + VW + 20) % (VW + 20)) - 10
    const py = ((((h2 * (VH + 20) + t * vy) % (VH + 20)) + VH + 20) % (VH + 20)) - 10
    ctx.fillStyle = cerca ? 'rgba(212, 200, 208, 0.62)' : 'rgba(156, 144, 152, 0.46)'
    ctx.beginPath(); ctx.ellipse(px, py, cerca ? 1.5 : 1.0, cerca ? 0.9 : 0.65, t + i, 0, Math.PI * 2); ctx.fill()
  }
  // 3. Brasas y chispas incandescentes que ascienden serpenteando desde el suelo
  for (let i = 0; i < 24; i++) {
    const h1 = hash(i, 977), h2 = hash(i, 983), cerca = i % 3 === 0
    const vy = (cerca ? 26 : 16) + h1 * 14
    const px = ((((h1 * (VW + 20) + Math.sin(t * (1.7 + h2) + i * 1.4) * (cerca ? 11 : 7) - dv * (cerca ? 0.065 : 0.032)) % (VW + 20)) + VW + 20) % (VW + 20)) - 10
    const py = ((((h2 * (VH + 20) - t * vy) % (VH + 20)) + VH + 20) % (VH + 20)) - 10
    const pulso = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 5.2 + i * 2.1))
    const r = (cerca ? 1.5 : 1.0) + h1 * 0.7
    if (cerca) {
      const ge = ctx.createRadialGradient(px, py, 0.2, px, py, r * 2.6)
      ge.addColorStop(0, `rgba(255, 236, 132, ${(0.95 * pulso).toFixed(3)})`)
      ge.addColorStop(0.5, `rgba(255, 112, 34, ${(0.48 * pulso).toFixed(3)})`)
      ge.addColorStop(1, 'rgba(255, 68, 18, 0)')
      ctx.fillStyle = ge; ctx.beginPath(); ctx.arc(px, py, r * 2.6, 0, Math.PI * 2); ctx.fill()
    } else {
      ctx.fillStyle = i % 2 ? `rgba(255, 214, 102, ${(0.88 * pulso).toFixed(3)})` : `rgba(255, 118, 42, ${(0.84 * pulso).toFixed(3)})`
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill()
    }
  }
}

// ---------- ciclo de dibujo y entrada ----------

const TECLAS = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }
const SALTOS = ['ArrowUp', 'w']

// Arranca el ciclo del mapa lateral. `e` trae el contexto, el arte, los desafíos y las referencias que comparte con Juego.jsx;
// devuelve la función que lo detiene.
export function iniciarLateral(e) {
  const { ctx, art, stops, states, dones, guards, finished, examen, cofres, abiertos, obj, pos, anim, gfx, flash, pad, act, nuevoGfx, setMsg, setOpen, setCofre, sinMovimiento, tecla } = e
  const s = art.s || 1, hd = !!art.hd, tema = temaLateral(art.ambiente)
  const lv = nivelLateral(stops.length), cp = capas(art), props = propsLateral(lv)
  const visibles = cofres.filter((c) => dones[c.i]).map((c) => ({ ...c, ...lugarCofreLateral(lv, c.i) })).filter((c) => c.cx !== undefined)
  if (!pos.current) pos.current = { x: lv.startX, jy: 0, vy: 0, dir: 'right' }
  const p = pos.current
  const open01 = (anim.current ||= dones.map((d) => (d ? 1 : 0)))
  gfx.current ||= nuevoGfx()
  const held = new Set()
  let pulsoSalto = false, padSalto = false, pasoT = PASO / 2, crepT = 0.5, vientoT = 0
  const polvo = [] // partículas al despegar y aterrizar (nieve en 6.º, tierra y briznas en 1.º)
  const soplar = (x, n, fuerza) => {
    if (sinMovimiento) return
    for (let i = 0; i < n; i++) {
      const col = tema.polvo[i % tema.polvo.length]
      polvo.push({ x: x + (Math.random() - 0.5) * 8, y: GY - 1, vx: (Math.random() - 0.5) * 46 * fuerza, vy: -(8 + Math.random() * 22) * fuerza, vida: 0, max: 0.35 + Math.random() * 0.25, r: 1.2 + Math.random() * 1.6, col })
    }
  }
  viento(true, tema.id)
  const objetivo = () => Math.max(0, Math.min(p.x - VW / 2 + (p.dir === 'right' ? 36 : -36), lv.ancho - VW))
  let cam = Math.max(0, Math.min(p.x - VW / 2, lv.ancho - VW)), t = 0, last = performance.now(), raf

  const gCielo = ctx.createLinearGradient(0, 0, 0, SUELO + 22)
  gCielo.addColorStop(0, tema.cielo[0]); gCielo.addColorStop(0.55, tema.cielo[1]); gCielo.addColorStop(1, tema.cielo[2])
  const capa = (cv, ancho, desp, y = 0) => {
    const o = Math.round((-(((desp % ancho) + ancho) % ancho)) * s) / s, w = cv.width / (cv._k || s), h = cv.height / (cv._k || s)
    for (let x = o; x < VW; x += ancho) ctx.drawImage(cv, x, y, w, h)
  }

  const draw = (near, moving, nc) => {
    ctx.setTransform(s, 0, 0, s, 0, 0)
    ctx.fillStyle = gCielo; ctx.fillRect(0, 0, VW, VH)
    if (tema.pantano) { // luna brumosa sobre la ciénaga crepuscular
      const lx = VW - 96 - ((cam * 0.025) % 80), ly = 54
      const gl = ctx.createRadialGradient(lx, ly, 4, lx, ly, 44)
      gl.addColorStop(0, 'rgba(236, 255, 186, 0.36)'); gl.addColorStop(1, 'rgba(190, 230, 146, 0)')
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(lx, ly, 44, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(244, 255, 212, 0.82)'; ctx.beginPath(); ctx.arc(lx, ly, 13.5, 0, Math.PI * 2); ctx.fill()
    }
    if (tema.nubes) {
      ctx.fillStyle = tema.nubes // nubes suaves que pasan despacio (solo a cielo abierto)
      for (let i = 0; i < 5; i++) {
        const x = ((((i * 210 + t * 5 - cam * 0.05) % (VW + 220)) + VW + 220) % (VW + 220)) - 110
        ctx.beginPath(); ctx.ellipse(x, 28 + ((i * 37) % 70), 46 + (i % 3) * 16, 8 + (i % 2) * 3, 0, 0, Math.PI * 2); ctx.fill()
      }
    }
    capa(cp.lejos, cp.TW, cam * 0.12)
    capa(cp.medio, cp.TW, cam * 0.32)

    // Rayos diagonales de sol filtrándose entre las copas (impronta del Bosque encantado)
    if (tema.rayos) {
      ctx.save()
      for (let r = 0; r < 4; r++) {
        const rx = ((((r * 155 + 40 - cam * 0.18) % (VW + 140)) + VW + 140) % (VW + 140)) - 70
        const pulso = sinMovimiento ? 0.85 : 0.72 + 0.28 * Math.sin(t * 1.1 + r * 1.6)
        const gR = ctx.createLinearGradient(rx, 0, rx + 65, SUELO + 18)
        gR.addColorStop(0, `rgba(255, 248, 192, ${(0.20 * pulso).toFixed(3)})`)
        gR.addColorStop(0.65, `rgba(255, 244, 172, ${(0.09 * pulso).toFixed(3)})`)
        gR.addColorStop(1, 'rgba(255, 244, 172, 0)')
        ctx.fillStyle = gR
        ctx.beginPath()
        ctx.moveTo(rx, 0); ctx.lineTo(rx + 34, 0); ctx.lineTo(rx + 108, SUELO + 18); ctx.lineTo(rx + 56, SUELO + 18); ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }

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
      sombraElipse(ctx, q.x, q.by - 1, q.tipo === 0 ? 14 * q.k : 14, 4.4, tema.sombraMuro)
      put(ctx, art.esc, q.tipo, q.x, q.by, q.k)
    })

    // pórticos / muros con las puertas, faroles y guardianes
    const muro = art.esc.t[3]
    lv.gateX.forEach((gx, i) => {
      if (!visible(gx, 120)) return
      sombraElipse(ctx, gx, GY + 1, tema.ruina || tema.cueva || tema.volcan ? 68 : 50, 5, tema.sombraMuro)
      drawMuroPuerta(ctx, art, muro, gx, tema, t, sinMovimiento)
      if (tema.volcan) { // brasero de hierro de pie junto al arco (apoyado en el suelo, no colgado)
        sombraElipse(ctx, gx + 36, GY - 0.5, 9.5, 3, tema.sombraMuro)
        put(ctx, art.esc, 6, gx + 36, GY - 1, 0.92)
      } else {
        put(ctx, art.esc, 6, gx - 36, GY - 56, 0.9) // farol colgado junto a la puerta
      }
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
      sombraElipse(ctx, lv.metaX, GY + 1, 18, 4.5, tema.sombraMuro)
      drawChest(ctx, art, lv.metaX - T / 2, GY - T + 2, finished)
      if (finished && !sinMovimiento) { ctx.save(); ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 4); sombraElipse(ctx, lv.metaX, GY - 14, 30, 24, 'rgba(255, 224, 120, 0.8)'); ctx.restore() }
    }
    visibles.forEach((c) => { if (visible(c.cx)) drawCofreRepaso(ctx, art, c.x, c.y, abiertos.includes(String(c.n)), t) })

    // héroe: usa los 4 cuadros dedicados de `heroe-salto.png` si están cargados (con deformación suave), o el cuadro de caminata si no
    const fy = GY - p.jy, aire = p.jy > 0.5, cs = cuadroSalto(p), tieneHojaSalto = !!art.salto
    sombraElipse(ctx, p.x, GY - 0.5, Math.max(5, 9.5 - p.jy * 0.08), 3, tema.sombraHeroe)
    let ex = 1, ey = 1, rot = 0
    if (!sinMovimiento) {
      const fSq = tieneHojaSalto ? 0.42 : 1, fAir = tieneHojaSalto ? 0.38 : 1
      if (p.sq > 0) { const k = p.sq / SQ; ey = 1 - 0.2 * fSq * k; ex = 1 + 0.16 * fSq * k }
      else if (aire) { const v = p.vy / V0, e = Math.min(1, Math.abs(v)); ey = 1 + 0.14 * fAir * e; ex = 1 - 0.08 * fAir * e; rot = (p.dir === 'right' ? 1 : -1) * v * 0.1 * fAir }
    }
    polvo.forEach((q) => { const k = 1 - q.vida / q.max; ctx.fillStyle = `rgba(${q.col}, ${(0.88 * k).toFixed(3)})`; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (1.3 - 0.5 * k), 0, Math.PI * 2); ctx.fill() })
    ctx.save(); ctx.translate(p.x, fy); ctx.rotate(rot); ctx.scale(ex, ey); ctx.translate(-p.x, -fy)
    drawHero(ctx, art, p.x, fy, p.dir, aire ? 3 : Math.floor(t * 12), moving || aire, obj.puestos, false, { t, quieto: sinMovimiento, salto: cs })
    ctx.restore()

    // arbustos y rocas en primer plano (más cerca que el héroe)
    for (let k = 0; k * 190 < lv.ancho; k++) {
      const x = 110 + k * 190 + hash(k, 77) * 60
      if (visible(x, 60)) put(ctx, art.esc, hash(k, 78) < 0.7 ? 1 : 2, x, VH + 3, 1.5)
    }
    // luz de los faroles o braseros (verde-limón en el Pantano, fuego naranja en el Volcán, ámbar cálido en el resto)
    lv.gateX.forEach((gx, i) => {
      if (!visible(gx, 60)) return
      const lx = tema.volcan ? gx + 36 : gx - 36, ly = tema.volcan ? GY - 36 : GY - 70
      const pulso = sinMovimiento ? 0.85 : 0.78 + 0.22 * Math.sin(t * 6.8 + i * 1.9) * Math.cos(t * 3.7 + i * 0.7), rad = (tema.volcan ? 30 : 26) + pulso * 6
      const gl = ctx.createRadialGradient(lx, ly, 1.5, lx, ly, rad)
      if (tema.pantano) {
        gl.addColorStop(0, `rgba(226, 255, 146, ${(0.42 * pulso).toFixed(3)})`)
        gl.addColorStop(0.45, `rgba(164, 232, 92, ${(0.19 * pulso).toFixed(3)})`)
        gl.addColorStop(1, 'rgba(128, 206, 72, 0)')
      } else if (tema.volcan) {
        gl.addColorStop(0, `rgba(255, 224, 122, ${(0.48 * pulso).toFixed(3)})`)
        gl.addColorStop(0.45, `rgba(255, 114, 34, ${(0.23 * pulso).toFixed(3)})`)
        gl.addColorStop(1, 'rgba(255, 68, 18, 0)')
      } else {
        gl.addColorStop(0, `rgba(255, 232, 148, ${(0.4 * pulso).toFixed(3)})`)
        gl.addColorStop(0.45, `rgba(255, 186, 76, ${(0.18 * pulso).toFixed(3)})`)
        gl.addColorStop(1, 'rgba(255, 166, 56, 0)')
      }
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(lx, ly, rad, 0, Math.PI * 2); ctx.fill()
    })
    if (near >= 0) drawBubble(ctx, p.x, GY + 4, stops[near].exam ? `¡Jefe!${tecla}` : `¡Duelo!${tecla}`, hd)
    else if (nc >= 0) drawBubble(ctx, p.x, GY + 4, `¡Cofre!${tecla}`, hd)
    ctx.restore()

    // bóveda superior de estalactitas y cristales colgantes en la Cueva (cierra el techo sobre los pilares)
    if (cp.techo) capa(cp.techo, cp.TW, cam * 0.42, 0)

    const fj = Math.max(0, ...stops.map((st, i) => (st.exam ? flash.current[i] || 0 : 0)))
    if (fj > 0.88) { ctx.fillStyle = `rgba(255, 244, 200, ${(((fj - 0.88) / 0.12) * 0.5).toFixed(3)})`; ctx.fillRect(0, 0, VW, VH) } // fogonazo de pantalla al abrirse

    // partículas del aire según el ambiente (Bosque, Cueva, Pantano o Nieve)
    if (!sinMovimiento) {
      if (tema.id === 'bosque') {
        drawAireBosque(ctx, cam, t)
      } else if (tema.id === 'cueva') {
        drawAireCueva(ctx, cam, t)
      } else if (tema.id === 'pantano') {
        drawAirePantano(ctx, cam, t)
      } else if (tema.id === 'volcan') {
        drawAireVolcan(ctx, cam, t)
      } else {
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
    if (finished && p.x > lv.metaX - 70) setMsg(tema.fin)
    draw(near, dx !== 0, nc)
    ctx.setTransform(s, 0, 0, s, 0, 0); drawOrientacion(ctx, lv, stops, dones, p.x, t, hd, sinMovimiento, tema)
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); viento(false) }
}
