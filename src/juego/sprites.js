// Dibujo del modo aventura. Los cursos 1, 2, 3 y 5 usan pixel art clásico (escala 1, sin suavizar);
// los cursos con `escala > 1` (como 6.º, Torre helada) se dibujan en alta definición 2D ilustrada (escala 3, bordes suavizados y nieve viva).
import { T, COLS } from './mapa'
import { PIEZAS } from './objetos'
import { juegoDelCurso, SUELO_BOSQUE } from './cursos'

export const VIL_COLS = 6, VIL_W = 72, VIL_H = 64 // tamaño lógico de cada celda de guardián (en HD se multiplica por `escala`)

const BASE = import.meta.env.BASE_URL
export const HERO_W = 48, HERO_H = 48 // tamaño lógico de cada celda del héroe: 9 columnas × 3 filas
const FONT_HD = '700 10.5px Figtree, system-ui, -apple-system, sans-serif'
const rect = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
export const hash = (a, b) => {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

const load = (name) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${BASE}juego/${name}` })
const scratch = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return [c, x] }

// Recorte útil (sin transparencia) de cada celda de una hoja. `s` es la escala respecto del tamaño lógico.
function trims(img, cols, cw, ch, s = 1) {
  const d = scratch(img)[1].getImageData(0, 0, img.width, img.height).data, out = []
  for (let k = 0; k < cols * Math.floor(img.height / ch); k++) {
    const ox = (k % cols) * cw, oy = Math.floor(k / cols) * ch
    let x0 = cw, y0 = ch, x1 = -1, y1 = -1
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      if (d[((oy + y) * img.width + ox + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    }
    out.push(x1 < 0 ? null : { sx: ox + x0, sy: oy + y0, sw: x1 - x0 + 1, sh: y1 - y0 + 1 })
  }
  return { img, t: out, s }
}

// Los objetos y cada variante de héroe/salto (pixel art o HD) se cargan una sola vez; el escenario, el suelo y los guardianes son de cada curso.
let objetosP
const heroesP = new Map()
const saltosP = new Map()
const porCurso = new Map()
export function loadArt(cursoId = '1') {
  const cfg = juegoDelCurso(cursoId)
  if (!cfg) return Promise.resolve(null)
  if (!porCurso.has(cursoId)) {
    const s = cfg.escala || 1, hd = s > 1, hFile = cfg.heroe || 'heroe.png', jFile = cfg.salto || null
    objetosP ||= load('objetos.png')
    if (!heroesP.has(hFile)) heroesP.set(hFile, load(hFile))
    if (jFile && !saltosP.has(jFile)) saltosP.set(jFile, load(jFile))
    // La hoja de guardianes y la de salto son opcionales: si faltan, el juego sigue sin ellas.
    porCurso.set(cursoId, Promise.all([heroesP.get(hFile), objetosP, load(cfg.escenario), cfg.villanos ? load(cfg.villanos) : null, jFile ? saltosP.get(jFile) : null]).then(([heroe, obj, esc, vil, salto]) =>
      heroe && esc && obj ? {
        heroe,
        salto: salto || null,
        esc: trims(esc, 4, 56 * s, 56 * s, s),
        obj: trims(obj, 4, 40, 40, 1),
        vil: vil ? trims(vil, VIL_COLS, VIL_W * s, VIL_H * s, s) : null,
        suelo: cfg.suelo || SUELO_BOSQUE,
        s,
        hd,
        ambiente: cfg.ambiente || null,
      } : null))
  }
  return porCurso.get(cursoId)
}

// escenario: 0 árbol, 1 arbusto, 2 roca, 3 muro, 4 puerta cerrada, 5 puerta abierta, 6 farol, 7 cartel
// objetos: 0 llave, 1 cofre cerrado, 2 cofre abierto, 3 candado, 4 humo, 5 estrella, 6 corazón, 7 escudo
export const put = (ctx, atlas, i, cx, by, k = 1) => {
  const r = atlas.t[i]; if (!r) return
  const as = atlas.s || 1, w = (r.sw / as) * k, h = (r.sh / as) * k
  const snap = (v) => Math.round(v * as) / as
  ctx.drawImage(atlas.img, r.sx, r.sy, r.sw, r.sh, snap(cx - w / 2), snap(by - h), snap(w), snap(h))
}

export const rrect = (ctx, x, y, w, h, r) => {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, rad)
  else {
    ctx.moveTo(x + rad, y)
    ctx.arcTo(x + w, y, x + w, y + h, rad)
    ctx.arcTo(x + w, y + h, x, y + h, rad)
    ctx.arcTo(x, y + h, x, y, rad)
    ctx.arcTo(x, y, x + w, y, rad)
    ctx.closePath()
  }
}

export const sombraElipse = (ctx, cx, cy, rx, ry, color = 'rgba(56, 84, 118, 0.28)') => {
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

// Terreno ilustrado en alta definición para escenarios nevados (sin grilla de cuadrados de 16×16).
function buildLevelHD(lv, a, marg = 0) {
  const s = a.s || 3, S = a.suelo || SUELO_BOSQUE
  const totalCols = COLS + 2 * marg, W = totalCols * T, H = lv.rows * T, x0 = -marg * T
  const cv = document.createElement('canvas')
  cv.width = W * s; cv.height = H * s
  cv.faroles = []
  const ctx = cv.getContext('2d')
  ctx.scale(s, s)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.translate(marg * T, 0)

  // 1. Manto de nieve continuo con degradado frío suave y lomadas orgánicas.
  const gNieve = ctx.createLinearGradient(x0, 0, x0 + W, H)
  gNieve.addColorStop(0, S.pasto[1] || '#e7f0f8')
  gNieve.addColorStop(0.5, S.pasto[0] || '#dce8f2')
  gNieve.addColorStop(1, S.pasto[2] || '#d3e1ee')
  ctx.fillStyle = gNieve
  ctx.fillRect(x0, 0, W, H)

  for (let r = 0; r < lv.rows; r++) {
    for (let c = -marg; c < COLS + marg; c++) {
      if (c >= 4 && c <= 6) continue
      const h = hash(c * 7 + 3, r * 11 + 5), cx = c * T + h * T, cy = r * T + hash(r, c) * T
      if (h > 0.32) {
        sombraElipse(ctx, cx, cy + 3, 14 + (h * 13) % 10, 5 + (h * 7) % 4, 'rgba(175, 199, 223, 0.38)')
        sombraElipse(ctx, cx - 1, cy + 1, 13 + (h * 11) % 9, 4.5 + (h * 5) % 3.5, 'rgba(255, 255, 255, 0.56)')
      }
      if (h > 0.86) { // destello cristalino de escarcha sobre la nieve
        const sx = c * T + 5 + ((h * 97) % 22), sy = r * T + 5 + ((h * 53) % 22), cr = h > 0.94 ? 2.1 : 1.5
        ctx.fillStyle = h > 0.93 ? S.destellos[0] : S.destellos[1]
        ctx.beginPath()
        ctx.moveTo(sx, sy - cr); ctx.lineTo(sx + cr * 0.38, sy - cr * 0.38); ctx.lineTo(sx + cr, sy)
        ctx.lineTo(sx + cr * 0.38, sy + cr * 0.38); ctx.lineTo(sx, sy + cr); ctx.lineTo(sx - cr * 0.38, sy + cr * 0.38)
        ctx.lineTo(sx - cr, sy); ctx.lineTo(sx - cr * 0.38, sy - cr * 0.38); ctx.closePath(); ctx.fill()
      }
    }
  }

  // 2. Senda central ilustrada de lajas de piedra helada (columnas 4..6) con bordes de nieve irregulares.
  const px = 4 * T, pw = 3 * T
  ctx.fillStyle = 'rgba(134, 158, 184, 0.45)'
  ctx.fillRect(px - 3, 0, pw + 6, H)
  const gCamino = ctx.createLinearGradient(px, 0, px + pw, 0)
  gCamino.addColorStop(0, S.caminoOsc || '#9faab8')
  gCamino.addColorStop(0.18, S.camino || '#b8c2ce')
  gCamino.addColorStop(0.5, S.caminoClaro || '#cbd4df')
  gCamino.addColorStop(0.82, S.camino || '#b8c2ce')
  gCamino.addColorStop(1, S.caminoOsc || '#9faab8')
  ctx.fillStyle = gCamino
  ctx.fillRect(px, 0, pw, H)

  const tonLaja = ['#b9c5d3', '#c3cedb', '#aebbc9', '#cad4e0']
  for (let fr = 0; fr < lv.rows * 2; fr++) {
    const fy = fr * 16 + 1.5, fh = 13, shift = (fr % 2) * 14
    let curX = px + 2 - shift
    let idx = 0
    while (curX < px + pw - 3) {
      const h = hash(idx * 13 + fr, fr * 19 + 7)
      const fw = 22 + Math.floor(h * 12)
      const lx = Math.max(px + 2, curX), rx = Math.min(px + pw - 2, curX + fw - 2.5)
      const lw = rx - lx
      if (lw > 7) {
        rrect(ctx, lx, fy + 0.8, lw, fh, 3.5)
        ctx.fillStyle = 'rgba(98, 114, 134, 0.36)'; ctx.fill()
        rrect(ctx, lx, fy, lw, fh - 0.6, 3.5)
        ctx.fillStyle = tonLaja[Math.floor(h * tonLaja.length) % tonLaja.length]; ctx.fill()
        ctx.strokeStyle = 'rgba(104, 121, 142, 0.55)'; ctx.lineWidth = 0.7; ctx.stroke()
        // Brillo escarchado en el borde superior izquierdo de cada laja
        ctx.strokeStyle = 'rgba(248, 252, 255, 0.68)'; ctx.lineWidth = 0.8
        ctx.beginPath(); ctx.moveTo(lx + 3, fy + 1.1); ctx.lineTo(lx + lw - 3.5, fy + 1.1); ctx.stroke()
      }
      curX += fw
      idx++
    }
  }

  // Bordes orgánicos de nieve pisando levemente los costados del camino para fundir la senda con el paisaje.
  for (let i = 0; i < lv.rows * 3; i++) {
    const hL = hash(i * 5 + 1, 41), hR = hash(i * 7 + 3, 83)
    const yL = i * (T / 3) + hL * 6, rL = 4.5 + hL * 4.5
    const yR = i * (T / 3) + hR * 6, rR = 4.5 + hR * 4.5
    sombraElipse(ctx, px + 1.2, yL + 1.2, rL, rL * 0.72, 'rgba(138, 164, 190, 0.38)')
    sombraElipse(ctx, px - 0.5, yL, rL, rL * 0.7, '#e4eef7')
    sombraElipse(ctx, px + pw - 1.2, yR + 1.2, rR, rR * 0.72, 'rgba(138, 164, 190, 0.38)')
    sombraElipse(ctx, px + pw + 0.5, yR, rR, rR * 0.7, '#e4eef7')
  }

  // 3. Obstáculos, bosque lateral, muros de ladrillos de hielo a altura completa, carteles y faroles encendidos.
  const wall = a.esc.t[3]
  const drawDecorCell = (c, r, h) => {
    const x = c * T, by = r * T + T - 1
    if (c === 3 && (r === lv.rows - 2 || (r > 4 && lv.gateAt[r + 1] !== undefined && r % 8 === 1))) {
      sombraElipse(ctx, x + T / 2, by - 1, 10, 3.8)
      put(ctx, a.esc, 7, x + T / 2, by, 0.82) // cartel de madera nevado junto al sendero
    } else if (c === 0 || c === COLS - 1 || r === 0 || c < 0 || c >= COLS || h < 0.52) {
      const cx = x + T / 2 + (h - 0.5) * 5
      sombraElipse(ctx, cx, by - 1, 15, 5.2)
      put(ctx, a.esc, 0, cx, by)
    } else if (h < 0.8) {
      sombraElipse(ctx, x + T / 2, by - 1, 14, 4.8)
      put(ctx, a.esc, 1, x + T / 2, by, 0.92)
    } else {
      sombraElipse(ctx, x + T / 2, by - 1, 15, 5)
      put(ctx, a.esc, 2, x + T / 2, by, 0.95)
    }
  }

  for (let r = 0; r < lv.rows; r++) {
    for (let k = marg; k >= 1; k--) {
      for (const c of [-k, COLS - 1 + k]) {
        const h = hash(c * 3 + 7, r * 5 + 1)
        if (lv.gateAt[r] !== undefined && wall) {
          const x = c * T
          rect(ctx, 'rgba(62, 88, 118, 0.24)', x - 0.8, r * T + T - 1, T + 1.6, 4.5)
          ctx.drawImage(a.esc.img, wall.sx, wall.sy, wall.sw, wall.sh, x - 0.8, r * T - 6, T + 1.6, T + 6)
        } else if (h < 0.86) drawDecorCell(c, r, h * 0.95)
      }
    }
    for (let c = 0; c < COLS; c++) {
      if (lv.grid[r][c] !== '#') continue
      const x = c * T, by = r * T + T - 1, h = hash(c * 3, r * 5)
      if (lv.gateAt[r] !== undefined && wall) {
        rect(ctx, 'rgba(62, 88, 118, 0.26)', x - 0.8, r * T + T - 1, T + 1.6, 5)
        ctx.drawImage(a.esc.img, wall.sx, wall.sy, wall.sw, wall.sh, x - 0.8, r * T - 6, T + 1.6, T + 6)
        if (c === 4 || c === 6) {
          const lx = x + T / 2, ly = by + 2
          const gLuz = ctx.createRadialGradient(lx, ly - 10, 2, lx, ly - 6, 24)
          gLuz.addColorStop(0, 'rgba(255, 210, 108, 0.34)')
          gLuz.addColorStop(1, 'rgba(255, 190, 80, 0)')
          ctx.fillStyle = gLuz
          ctx.beginPath(); ctx.arc(lx, ly - 6, 24, 0, Math.PI * 2); ctx.fill()
          put(ctx, a.esc, 6, lx, ly, 0.78)
          cv.faroles.push({ x: lx, y: ly - 15 })
        }
      } else {
        drawDecorCell(c, r, h)
      }
    }
  }
  return cv
}

// Fondo fijo del nivel, dibujado una sola vez. marg = columnas extra de bosque a cada lado (campo de visión más ancho).
export function buildLevel(lv, a, marg = 0) {
  if (a.hd) return buildLevelHD(lv, a, marg)
  const cv = document.createElement('canvas')
  cv.width = (COLS + 2 * marg) * T; cv.height = lv.rows * T
  const ctx = cv.getContext('2d')
  ctx.translate(marg * T, 0) // el mapa real queda en el centro; todo lo de abajo se dibuja en coordenadas del mapa
  const S = a.suelo || SUELO_BOSQUE
  ctx.save(); ctx.scale(2, 2) // el suelo se dibuja en unidades de 16 y se agranda al doble
  for (let r = 0; r < lv.rows; r++) {
    for (let c = -marg; c < COLS + marg; c++) {
      const x = c * 16, y = r * 16, h = hash(c, r)
      if (c >= 4 && c <= 6) { // camino de tierra
        rect(ctx, S.camino, x, y, 16, 16)
        if (h > 0.5) rect(ctx, S.caminoOsc, x + (Math.floor(h * 97) % 13) + 1, y + (Math.floor(h * 53) % 13) + 1, 2, 0.5)
        if (h > 0.8) rect(ctx, S.caminoClaro, x + (Math.floor(h * 71) % 13) + 1, y + (Math.floor(h * 31) % 13) + 1, 1, 0.5)
      } else {
        rect(ctx, S.pasto[Math.floor(h * 3) % 3], x, y, 16, 16)
        if (h > 0.6) rect(ctx, S.mancha, x + (Math.floor(h * 40) % 12) + 2, y + (Math.floor(h * 70) % 12) + 2, 2, 0.5)
        if (h > 0.94) rect(ctx, h > 0.97 ? S.destellos[0] : S.destellos[1], x + (Math.floor(h * 90) % 13) + 1, y + (Math.floor(h * 30) % 13) + 1, 1, 0.5)
      }
    }
  }
  ctx.restore()
  const wall = a.esc.t[3]
  for (let r = 0; r < lv.rows; r++) {
    for (let c = 0; c < COLS; c++) {
      if (lv.grid[r][c] !== '#') continue
      const x = c * T, by = r * T + T - 1, h = hash(c * 3, r * 5)
      if (lv.gateAt[r] !== undefined) { // muro de piedra con faroles junto a la puerta
        for (const dy of [0, T / 2]) ctx.drawImage(a.esc.img, wall.sx, wall.sy, wall.sw, wall.sh, x, r * T + dy, T, T / 2)
        if (c === 4 || c === 6) put(ctx, a.esc, 6, x + T / 2, by)
      } else if (c === 0 || c === COLS - 1 || r === 0 || h < 0.5) put(ctx, a.esc, 0, x + T / 2 + Math.round((h - 0.5) * 4), by)
      else put(ctx, a.esc, h < 0.8 ? 1 : 2, x + T / 2, by)
    }
  }
  // Bosque a los costados (solo decoración, afuera del mapa).
  for (let r = 0; r < lv.rows; r++) {
    for (let k = 1; k <= marg; k++) {
      for (const c of [-k, COLS - 1 + k]) {
        const x = c * T, by = r * T + T - 1, h = hash(c * 3 + 7, r * 5 + 1)
        if (h < 0.62) put(ctx, a.esc, 0, x + T / 2 + Math.round((h - 0.3) * 6), by)
        else if (h < 0.78) put(ctx, a.esc, 1, x + T / 2, by)
        else if (h < 0.85) put(ctx, a.esc, 2, x + T / 2, by)
      }
    }
  }
  return cv
}

function drawEstrellaHD(ctx, cx, cy, rExt, rInt) {
  ctx.save()
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? rInt : rExt
    const px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
  }
  ctx.closePath()
  const g = ctx.createLinearGradient(cx, cy - rExt, cx, cy + rExt)
  g.addColorStop(0, '#fff29a'); g.addColorStop(0.55, '#ffc928'); g.addColorStop(1, '#d98600')
  ctx.fillStyle = g; ctx.fill()
  ctx.strokeStyle = '#3b2506'; ctx.lineWidth = 1.1; ctx.stroke()
  ctx.restore()
}

// Puerta del nivel: cerrada con candado, abierta, y entre medio un poco de humo.
export function drawDoor(ctx, a, x, y, { st, label, boss, open, pulse, flash = 0 }) {
  const cx = x + T / 2, by = y + T - 1
  if (open > 0) put(ctx, a.esc, 5, cx, by)
  if (open < 1) {
    ctx.save(); ctx.globalAlpha = 1 - open
    if (st === 'current') { ctx.shadowColor = a.hd ? (a.ambiente === 'nieve' ? '#7fd8ff' : a.ambiente === 'cueva' ? '#b794ff' : a.ambiente === 'pantano' ? '#c8ff7a' : a.ambiente === 'volcan' ? '#ff8c3a' : '#ffe566') : '#ffe566'; ctx.shadowBlur = (3 + 7 * pulse) * (a.hd ? a.s : 1) }
    put(ctx, a.esc, 4, cx, by)
    ctx.restore()
    if (st === 'current') { // el número tapa el candado: esta puerta ya se puede abrir
      ctx.save()
      ctx.globalAlpha = 1 - open
      if (a.hd) {
        if (boss) drawEstrellaHD(ctx, cx, by - 18, 8.5, 4)
        else {
          sombraElipse(ctx, cx, by - 16.5, 9.2, 9.2, 'rgba(15, 25, 48, 0.35)')
          const g = ctx.createLinearGradient(cx, by - 27, cx, by - 9)
          g.addColorStop(0, '#4f86f7'); g.addColorStop(1, '#1e46b8')
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, by - 18, 8.8, 0, Math.PI * 2); ctx.fill()
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke()
          ctx.fillStyle = '#ffffff'; ctx.font = FONT_HD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
          ctx.fillText(label, cx, by - 17.5)
        }
      } else if (boss) put(ctx, a.obj, 5, cx, by - 8, 0.6)
      else {
        ctx.fillStyle = '#2f55c9'; ctx.beginPath(); ctx.arc(cx, by - 18, 9, 0, 7); ctx.fill()
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke()
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
        ctx.fillText(label, cx, by - 14)
      }
      ctx.restore()
    }
  }
  if (open > 0 && open < 1) {
    ctx.save(); ctx.globalAlpha = Math.sin(open * Math.PI)
    if (a.hd) {
      const humoCol = a.ambiente === 'cueva' ? 'rgba(198, 182, 255, 0.70)' : a.ambiente === 'pantano' ? 'rgba(208, 246, 168, 0.70)' : a.ambiente === 'volcan' ? 'rgba(255, 188, 128, 0.72)' : a.ambiente === 'bosque' ? 'rgba(255, 245, 206, 0.72)' : 'rgba(225, 244, 255, 0.72)'
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2 + open * 2.5, r = 4 + open * 11
        sombraElipse(ctx, cx + Math.cos(ang) * r, by - 14 + Math.sin(ang) * r * 0.6, 5.5 - open * 2, 4.2 - open * 1.5, humoCol)
      }
    } else put(ctx, a.obj, 4, cx, by - 4, 1.2)
    ctx.restore()
  }
  if (flash > 0) sparks(ctx, cx, by - 16, flash, a.hd)
}

// Destello dorado: un resplandor y ocho chispas que se alejan de la puerta recién abierta.
function sparks(ctx, cx, cy, flash, hd = false) {
  ctx.save()
  ctx.globalAlpha = flash * 0.45
  ctx.fillStyle = '#ffe566'; ctx.beginPath(); ctx.arc(cx, cy, 12 + (1 - flash) * 10, 0, 7); ctx.fill()
  ctx.globalAlpha = Math.min(1, flash * 1.5)
  const rad = 10 + (1 - flash) * 28
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4, px = cx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad
    if (hd) drawEstrellaHD(ctx, px, py, 3.4, 1.4)
    else rect(ctx, k % 2 ? '#ffffff' : '#ffd21f', Math.round(px) - 2, Math.round(py) - 2, 4, 4)
  }
  ctx.restore()
}

// Cofre ilustrado en HD para que armonice con los objetos chibi de 6.º año.
function drawChestHD(ctx, x, y, open) {
  const cx = x + T / 2, by = y + T - 3, w = 22, h = 14, lx = cx - w / 2, ty = by - h
  ctx.save()
  sombraElipse(ctx, cx, by + 0.5, 12.5, 4)
  if (open) {
    // Tapa abierta atrás + resplandor dorado adentro
    rrect(ctx, lx + 0.5, ty - 6.5, w - 1, 7.5, 3)
    ctx.fillStyle = '#6b4220'; ctx.fill(); ctx.strokeStyle = '#26170b'; ctx.lineWidth = 1.2; ctx.stroke()
    const gOro = ctx.createRadialGradient(cx, ty + 2, 1, cx, ty + 2, 10)
    gOro.addColorStop(0, '#fff7b2'); gOro.addColorStop(0.6, '#ffc830'); gOro.addColorStop(1, 'rgba(255, 180, 20, 0)')
    ctx.fillStyle = gOro; ctx.beginPath(); ctx.ellipse(cx, ty + 2.5, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill()
  }
  // Caja de madera con herrajes dorados
  const gMad = ctx.createLinearGradient(lx, ty, lx, by)
  gMad.addColorStop(0, '#a66a38'); gMad.addColorStop(1, '#6f431f')
  rrect(ctx, lx, ty + (open ? 2 : 0), w, h - (open ? 2 : 0), 3)
  ctx.fillStyle = gMad; ctx.fill(); ctx.strokeStyle = '#26170b'; ctx.lineWidth = 1.25; ctx.stroke()
  // Bandas metálicas doradas
  ctx.fillStyle = '#e5ad2b'; ctx.strokeStyle = '#3b2708'; ctx.lineWidth = 0.8
  for (const bx of [lx + 2.5, lx + w - 5.5]) {
    rrect(ctx, bx, ty + (open ? 2 : 0), 3, h - (open ? 2 : 0), 1); ctx.fill(); ctx.stroke()
  }
  if (!open) {
    // Franja horizontal y cerradura dorada + copito de nieve arriba
    ctx.fillStyle = '#3b2410'; ctx.fillRect(lx + 0.8, ty + 5.6, w - 1.6, 1.3)
    rrect(ctx, cx - 2.3, ty + 4.2, 4.6, 4.8, 1.2)
    ctx.fillStyle = '#ffd24c'; ctx.fill(); ctx.strokeStyle = '#3b2708'; ctx.lineWidth = 0.9; ctx.stroke()
    ctx.fillStyle = '#3b2708'; ctx.beginPath(); ctx.arc(cx, ty + 6.5, 0.8, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

export const drawChest = (ctx, a, x, y, open) => (a.hd ? drawChestHD(ctx, x, y, open) : put(ctx, a.obj, open ? 2 : 1, x + T / 2, y + T - 2))

// Cofre de repaso: el mismo dibujo del cofre; cerrado late una chispa dorada para que se note.
export function drawCofreRepaso(ctx, a, x, y, abierto, t) {
  drawChest(ctx, a, x, y, abierto)
  if (abierto) return
  if (a.hd) {
    const dy = Math.sin(t * 4) * 2
    drawEstrellaHD(ctx, x + T / 2, y + 6 + dy, 4.4, 1.9)
    return
  }
  const dy = Math.round(Math.sin(t * 4) * 2)
  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#141a2b'; ctx.fillText('✦', x + T / 2 + 1, y - 2 + dy + 1)
  ctx.fillStyle = '#ffc531'; ctx.fillText('✦', x + T / 2, y - 2 + dy)
}

// Objetos del héroe dibujados en estilo ilustrado 2D con contorno entintado para cursos en alta definición.
function drawPiezaHD(ctx, id, vista, capa, x, y) {
  const INK = '#191d2e'
  ctx.save()
  ctx.translate(x, y)
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'

  if (id === 'capa') {
    if (capa === 'atras' && vista === 'f') {
      ctx.beginPath()
      ctx.moveTo(14, 22); ctx.quadraticCurveTo(9, 32, 8.5, 42.5); ctx.quadraticCurveTo(24, 44.5, 39.5, 42.5); ctx.quadraticCurveTo(39, 32, 34, 22); ctx.closePath()
      ctx.fillStyle = '#b91f3b'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(15.5, 22.5); ctx.quadraticCurveTo(11.5, 32, 11, 41.5); ctx.lineTo(37, 41.5); ctx.quadraticCurveTo(36.5, 32, 32.5, 22.5); ctx.closePath()
      ctx.fillStyle = '#201c2e'; ctx.fill()
    } else if (capa === 'sobre' && vista === 'f') {
      for (const bx of [18.5, 29.5]) {
        ctx.fillStyle = '#ffd046'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9
        ctx.beginPath(); ctx.arc(bx, 22, 1.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      }
    } else if (capa === 'sobre' && vista === 'b') {
      const g = ctx.createLinearGradient(12, 21, 36, 43)
      g.addColorStop(0, '#2c273d'); g.addColorStop(1, '#171321')
      ctx.beginPath()
      ctx.moveTo(16, 21.5); ctx.quadraticCurveTo(12.5, 31, 11.5, 42.5); ctx.quadraticCurveTo(24, 44.5, 36.5, 42.5); ctx.quadraticCurveTo(35.5, 31, 32, 21.5); ctx.closePath()
      ctx.fillStyle = g; ctx.fill()
      ctx.strokeStyle = '#c4263f'; ctx.lineWidth = 1.4; ctx.stroke()
      ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.9
      for (const px of [19.5, 24, 28.5]) { ctx.beginPath(); ctx.moveTo(px, 24); ctx.lineTo(px + (px - 24) * 0.25, 41.5); ctx.stroke() }
    } else if (capa === 'atras' && vista === 's') {
      ctx.beginPath()
      ctx.moveTo(24.5, 22); ctx.quadraticCurveTo(32, 28, 36.5, 42); ctx.quadraticCurveTo(31.5, 43, 26.5, 41.5); ctx.quadraticCurveTo(25.5, 31, 23.5, 23); ctx.closePath()
      ctx.fillStyle = '#221d30'; ctx.fill()
      ctx.strokeStyle = '#c4263f'; ctx.lineWidth = 1.3; ctx.stroke()
      ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke()
    } else if (capa === 'sobre' && vista === 's') {
      ctx.fillStyle = '#ffd046'; ctx.strokeStyle = INK; ctx.lineWidth = 0.9
      ctx.beginPath(); ctx.arc(23, 22, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    }
  } else if (id === 'escudo' && capa === 'sobre') {
    const sx = vista === 'f' ? 35.5 : vista === 'b' ? 12.5 : 24, sy = 27.5, sw = vista === 's' ? 7.6 : 9, sh = vista === 's' ? 11 : 12
    ctx.beginPath()
    ctx.moveTo(sx - sw / 2, sy); ctx.lineTo(sx + sw / 2, sy); ctx.lineTo(sx + sw / 2, sy + sh * 0.58)
    ctx.quadraticCurveTo(sx + sw * 0.35, sy + sh * 0.88, sx, sy + sh)
    ctx.quadraticCurveTo(sx - sw * 0.35, sy + sh * 0.88, sx - sw / 2, sy + sh * 0.58); ctx.closePath()
    if (vista === 'b') {
      ctx.fillStyle = '#7d5027'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke()
    } else {
      const g = ctx.createLinearGradient(sx - sw / 2, sy, sx + sw / 2, sy + sh)
      g.addColorStop(0, '#4f82e8'); g.addColorStop(1, '#1d3c91')
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#ffd24c'; ctx.lineWidth = 1.25; ctx.stroke()
      ctx.strokeStyle = INK; ctx.lineWidth = 0.85; ctx.stroke()
      ctx.strokeStyle = '#ffd24c'; ctx.lineWidth = 1.3
      ctx.beginPath(); ctx.moveTo(sx, sy + 2.2); ctx.lineTo(sx, sy + sh - 2.6); ctx.moveTo(sx - sw * 0.28, sy + sh * 0.44); ctx.lineTo(sx + sw * 0.28, sy + sh * 0.44); ctx.stroke()
    }
  } else if (id === 'hacha' && capa === 'sobre') {
    ctx.save()
    if (vista === 'b') { ctx.translate(48, 0); ctx.scale(-1, 1) }
    if (vista === 's') {
      rrect(ctx, 11.5, 31.5, 11, 2.2, 1); ctx.fillStyle = '#7d4e24'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.95; ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(12.5, 29); ctx.quadraticCurveTo(7.5, 27, 7.2, 32.5); ctx.quadraticCurveTo(7.5, 38, 12.5, 36); ctx.closePath()
      const g = ctx.createLinearGradient(7, 27, 13, 37); g.addColorStop(0, '#f4f8ff'); g.addColorStop(1, '#8c9bb3')
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.05; ctx.stroke()
    } else {
      rrect(ctx, 11.7, 18, 2.2, 23.5, 1); ctx.fillStyle = '#7d4e24'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(12, 18.5); ctx.quadraticCurveTo(4, 16, 3.2, 22); ctx.quadraticCurveTo(4, 28, 12, 25.5); ctx.closePath()
      const g = ctx.createLinearGradient(3, 17, 12, 27); g.addColorStop(0, '#f7fbff'); g.addColorStop(0.6, '#c7d4e6'); g.addColorStop(1, '#7e8da6')
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.05; ctx.stroke()
      ctx.fillStyle = '#ffd046'; ctx.beginPath(); ctx.arc(12.8, 41.2, 1.4, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
  } else if (id === 'espadafuego' && capa === 'sobre') {
    ctx.save()
    if (vista === 'b') { ctx.translate(48, 0); ctx.scale(-1, 1) }
    if (vista === 's') {
      // Halo y hoja llameante horizontal
      const gF = ctx.createLinearGradient(6, 32, 20, 32)
      gF.addColorStop(0, '#fff3a1'); gF.addColorStop(0.5, '#ff8a1f'); gF.addColorStop(1, '#d62828')
      ctx.beginPath()
      ctx.moveTo(5.5, 32.5); ctx.quadraticCurveTo(9, 28.2, 13, 30.2); ctx.quadraticCurveTo(16, 28, 19.8, 30.5)
      ctx.lineTo(19.8, 34.5); ctx.quadraticCurveTo(13, 35.8, 5.5, 32.5); ctx.closePath()
      ctx.fillStyle = gF; ctx.fill(); ctx.strokeStyle = '#7a1212'; ctx.lineWidth = 0.9; ctx.stroke()
      rrect(ctx, 19.5, 29.2, 1.8, 6.8, 0.8); ctx.fillStyle = '#ffd046'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.85; ctx.stroke()
      rrect(ctx, 21.2, 31.5, 3, 2.1, 0.8); ctx.fillStyle = '#7d4e24'; ctx.fill(); ctx.stroke()
    } else {
      // Halo cálido + hoja con llamas vivas
      const gHalo = ctx.createRadialGradient(13, 21, 1, 13, 21, 11)
      gHalo.addColorStop(0, 'rgba(255, 190, 50, 0.42)'); gHalo.addColorStop(1, 'rgba(255, 90, 20, 0)')
      ctx.fillStyle = gHalo; ctx.beginPath(); ctx.arc(13, 21, 11, 0, Math.PI * 2); ctx.fill()
      const gHoja = ctx.createLinearGradient(13, 9, 13, 33)
      gHoja.addColorStop(0, '#fff6b0'); gHoja.addColorStop(0.45, '#ff9424'); gHoja.addColorStop(1, '#d62828')
      ctx.beginPath()
      ctx.moveTo(13, 8.5); ctx.quadraticCurveTo(17.2, 14, 15.4, 19.5); ctx.quadraticCurveTo(17.5, 24, 15.2, 33)
      ctx.lineTo(10.8, 33); ctx.quadraticCurveTo(8.8, 24, 10.7, 19); ctx.quadraticCurveTo(9, 14, 13, 8.5); ctx.closePath()
      ctx.fillStyle = gHoja; ctx.fill(); ctx.strokeStyle = '#6e1111'; ctx.lineWidth = 0.95; ctx.stroke()
      // Núcleo incandescente
      ctx.beginPath(); ctx.moveTo(13, 11.5); ctx.lineTo(14.1, 32); ctx.lineTo(11.9, 32); ctx.closePath()
      ctx.fillStyle = '#fff5b8'; ctx.fill()
      // Cruz y empuñadura dorada
      rrect(ctx, 8.6, 32.6, 8.8, 2.3, 1); ctx.fillStyle = '#ffd046'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.95; ctx.stroke()
      rrect(ctx, 11.9, 34.9, 2.2, 4.4, 0.8); ctx.fillStyle = '#7d4e24'; ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#ffd046'; ctx.beginPath(); ctx.arc(13, 39.8, 1.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
}


// ---------- Efectos del héroe: aura y fuego de la espada ----------
// Se dibujan en la celda de 48×48 del héroe (x, y = esquina de la celda). `anim` = { t, quieto }: t es el reloj en segundos y `quieto`
// (reducir movimiento, o sin reloj) deja un brillo fijo, sin movimiento.
const CHISPA = (ctx, x, y, r, color) => { // destello de cuatro puntas
  ctx.fillStyle = color; ctx.beginPath()
  ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.3, y - r * 0.3); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.3, y + r * 0.3)
  ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.3); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.3, y - r * 0.3); ctx.closePath(); ctx.fill()
}
const suave = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k) }
const AURA_N = 7 // destellos que giran alrededor

// Aura: halo suave detrás del cuerpo (capa 'atras': nada toca el pelo, el antifaz ni el traje) y, adelante, solo unas pocas
// chispas chicas que pasan por los costados (capa 'sobre').
export function drawAura(ctx, capa, x, y, anim, hd) {
  const t = anim?.t || 0, quieto = !anim || anim.quieto
  const cx = x + 24, cy = y + 25
  const pulso = quieto ? 0.85 : 0.8 + 0.2 * Math.sin(t * 2.4)
  if (capa === 'atras') {
    if (hd) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(0.86, 1)
      const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 25)
      g.addColorStop(0, `rgba(255, 240, 170, ${(0.62 * pulso).toFixed(3)})`); g.addColorStop(0.55, `rgba(255, 196, 70, ${(0.38 * pulso).toFixed(3)})`); g.addColorStop(1, 'rgba(255, 170, 60, 0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill(); ctx.restore()
    } else { // pixel art: tres elipses planas (por filas de píxeles), sin degradado
      for (const [k, a] of [[1, 0.14], [0.78, 0.18], [0.56, 0.22]]) {
        ctx.fillStyle = `rgba(255, 224, 120, ${a})`
        for (let yy = Math.ceil(cy - 23 * k); yy <= cy + 23 * k; yy++) {
          const hw = Math.round(19 * k * Math.sqrt(Math.max(0, 1 - ((yy - cy) / (23 * k)) ** 2)))
          if (hw > 0) ctx.fillRect(cx - hw, yy, hw * 2, 1)
        }
      }
    }
  }
  for (let i = 0; i < AURA_N; i++) {
    const ang = quieto ? (i / AURA_N) * Math.PI * 2 + 0.6 : t * 1.1 + (i / AURA_N) * Math.PI * 2
    const c = Math.cos(ang), d = Math.sin(ang) // d < 0: pasa por detrás; d >= 0: por delante
    const px = cx + c * 21, py = cy - 2 + Math.sin(ang * 0.8 + i * 1.7) * 15
    const tw = quieto ? 1 : 0.7 + 0.3 * Math.sin(t * 5 + i * 2.1)
    if (capa === 'atras' && d < 0) {
      ctx.globalAlpha = 0.95 * tw
      if (hd) CHISPA(ctx, px, py, 2.6 + (i % 3) * 0.5, i % 2 ? '#fff3b0' : '#ffd25a'); else { ctx.fillStyle = i % 2 ? '#fff3b0' : '#ffd25a'; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3) }
      ctx.globalAlpha = 1
    } else if (capa === 'sobre' && d >= 0 && i % 2 === 0) {
      const k = suave(0.72, 0.92, Math.abs(c)) // adelante solo por los costados: se apaga cuando cruza el cuerpo
      if (k <= 0) continue
      ctx.globalAlpha = 0.9 * tw * k
      if (hd) CHISPA(ctx, px, py, 1.6, '#fff8d0'); else { ctx.fillStyle = '#fff8d0'; ctx.fillRect(Math.round(px), Math.round(py), 2, 2) }
      ctx.globalAlpha = 1
    }
  }
}

// Fuego de la espada: pulso de luz, brasas que suben y destellos dorados y naranjas alrededor de la hoja.
// Va después de la espada, con la misma vista (de espaldas ya viene espejada por el grupo).
const HOJA = { f: [13, 9, 13, 33], b: [13, 9, 13, 33], s: [6, 32.5, 20, 32.5] } // [x0, y0, x1, y1] de la hoja en la celda
export function drawFuego(ctx, vista, x, y, anim, hd) {
  const t = anim?.t || 0, quieto = !anim || anim.quieto
  const [x0, y0, x1, y1] = HOJA[vista] || HOJA.f
  const mx = x + (x0 + x1) / 2, my = y + (y0 + y1) / 2, largo = Math.hypot(x1 - x0, y1 - y0)
  const pulso = quieto ? 0.9 : 0.75 + 0.25 * Math.sin(t * 7.5) * Math.cos(t * 3.1)
  if (hd) {
    const r = largo * 0.62 * (0.92 + 0.12 * pulso)
    const g = ctx.createRadialGradient(mx, my, 1, mx, my, r)
    g.addColorStop(0, `rgba(255, 214, 90, ${(0.38 * pulso).toFixed(3)})`); g.addColorStop(0.5, `rgba(255, 120, 30, ${(0.2 * pulso).toFixed(3)})`); g.addColorStop(1, 'rgba(255, 80, 20, 0)')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill()
  } else { ctx.fillStyle = `rgba(255, 150, 40, ${(0.18 * pulso).toFixed(3)})`; ctx.fillRect(Math.round(mx - 6), Math.round(my - largo / 2 - 2), 12, Math.round(largo + 4)) }
  const NB = 8
  for (let i = 0; i < NB; i++) { // brasas que suben
    const h = hash(i, 31), per = 1 + h * 0.9
    const ph = quieto ? (i + 0.5) / NB : (((t / per + h * 7) % 1) + 1) % 1
    const along = hash(i, 32), bx = x0 + (x1 - x0) * along, by = y0 + (y1 - y0) * along
    const px = x + bx + (quieto ? (h - 0.5) * 4 : Math.sin(t * 3 + i * 1.9) * 2.2 + (h - 0.5) * 4), py = y + by - ph * 15
    ctx.globalAlpha = quieto ? 0.8 : (1 - ph) * 0.95
    ctx.fillStyle = ph < 0.4 ? '#ffd23f' : '#ff7a1f'
    if (hd) { ctx.beginPath(); ctx.arc(px, py, 0.95 * (1 - ph * 0.5), 0, Math.PI * 2); ctx.fill() } else ctx.fillRect(Math.round(px), Math.round(py), 1, 1)
    ctx.globalAlpha = 1
  }
  for (let i = 0; i < 3; i++) { // destellos dorados y naranjas alrededor de la hoja
    const along = quieto ? [0.2, 0.55, 0.85][i] : 0.15 + 0.7 * hash(i, 41 + Math.floor(t * 1.7 + i))
    const lado = i % 2 ? 1 : -1, off = 4.2 + hash(i, 5) * 2
    const px = x + x0 + (x1 - x0) * along + (vista === 's' ? 0 : lado * off), py = y + y0 + (y1 - y0) * along + (vista === 's' ? lado * off : 0)
    const k = quieto ? 0.8 : Math.max(0, Math.sin(Math.PI * (((t * 1.7 + i * 0.37) % 1 + 1) % 1)))
    if (k <= 0.05) continue
    ctx.globalAlpha = k
    if (hd) CHISPA(ctx, px, py, 2.4 * k + 0.6, i % 2 ? '#ffb02e' : '#fff0a0'); else { ctx.fillStyle = i % 2 ? '#ffb02e' : '#fff0a0'; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 2, 2) }
    ctx.globalAlpha = 1
  }
}

// Héroe: 4 direcciones (la derecha es el espejo de la izquierda) y pasos. Siempre a todo color.
export function drawHero(ctx, a, fx, fy, dir, step, moving, puestos = [], sombra = true, anim = null) {
  const aura = puestos.includes('aura'), fuego = puestos.includes('espadafuego')
  const row = dir === 'down' ? 0 : dir === 'up' ? 1 : 2, col = !moving ? 0 : row === 2 ? 1 + (step % 8) : [1, 0, 2, 0][Math.floor(step / 2) % 4] // de costado: ciclo de 8 cuadros
  const vista = dir === 'down' ? 'f' : dir === 'up' ? 'b' : 's'
  if (a.hd) {
    const s = a.s || 3, snap = (v) => Math.round(v * s) / s
    const cuadroS = anim?.salto, usaSalto = cuadroS !== null && cuadroS !== undefined && !!a.salto && row === 2
    const sx = (usaSalto ? cuadroS : col) * HERO_W * s, sy = (usaSalto ? 0 : row) * HERO_H * s
    const px = snap(fx), py = snap(fy)
    const x = px - HERO_W / 2, y = py - (HERO_H - 1)
    const dyEq = usaSalto ? (cuadroS === 0 || cuadroS === 3 ? 3.5 : -1.5) : 0
    if (sombra) sombraElipse(ctx, px, py - 0.5, 9.5, 3, 'rgba(32, 52, 82, 0.30)')
    ctx.save()
    if (dir === 'right') { ctx.translate(px * 2, 0); ctx.scale(-1, 1) }
    if (aura) drawAura(ctx, 'atras', x, y + dyEq, anim, true)
    puestos.forEach((id) => drawPiezaHD(ctx, id, vista, 'atras', x, y + dyEq))
    ctx.drawImage(usaSalto ? a.salto : a.heroe, sx, sy, HERO_W * s, HERO_H * s, x, y, HERO_W, HERO_H)
    puestos.forEach((id) => drawPiezaHD(ctx, id, vista, 'sobre', x, y + dyEq))
    if (fuego) drawFuego(ctx, vista, x, y + dyEq, anim, true)
    if (aura) drawAura(ctx, 'sobre', x, y + dyEq, anim, true)
    ctx.restore()
    return
  }
  const sx = col * HERO_W, sy = row * HERO_H, px = Math.round(fx), x = px - HERO_W / 2, y = Math.round(fy) - (HERO_H - 1)
  if (sombra) rect(ctx, 'rgba(0,0,0,.25)', px - 8, Math.round(fy) - 1, 16, 3)
  ctx.save()
  if (dir === 'right') { ctx.translate(px * 2, 0); ctx.scale(-1, 1) }
  const piezas = (capa) => puestos.forEach((id) => {
    const o = PIEZAS[id]; if (!o) return
    ;(o[vista]?.[capa] || []).forEach(([rx, ry, rw, rh, c]) => rect(ctx, c, x + rx, y + ry, rw, rh))
  })
  if (aura) drawAura(ctx, 'atras', x, y, anim, false)
  piezas('atras')
  ctx.drawImage(a.heroe, sx, sy, HERO_W, HERO_H, x, y, HERO_W, HERO_H)
  piezas('sobre')
  if (fuego) drawFuego(ctx, vista, x, y, anim, false)
  if (aura) drawAura(ctx, 'sobre', x, y, anim, false)
  ctx.restore()
}

// Globo debajo del personaje (así no tapa la puerta que tiene adelante).
export function drawBubble(ctx, cx, y, text, hd = false) {
  if (hd) {
    ctx.save()
    ctx.font = FONT_HD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const w = Math.ceil(ctx.measureText(text).width) + 14, h = 16.5, x = cx - w / 2
    sombraElipse(ctx, cx, y + h, w * 0.45, 2.5, 'rgba(15, 25, 48, 0.22)')
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b2540'; ctx.lineWidth = 1.35
    rrect(ctx, x, y + 1, w, h, 8)
    ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(cx - 3.2, y + 1.4); ctx.lineTo(cx, y - 2.4); ctx.lineTo(cx + 3.2, y + 1.4); ctx.closePath()
    ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.strokeStyle = '#1b2540'; ctx.lineWidth = 1.2
    ctx.beginPath(); ctx.moveTo(cx - 3.1, y + 1.2); ctx.lineTo(cx, y - 2.4); ctx.lineTo(cx + 3.1, y + 1.2); ctx.stroke()
    ctx.fillStyle = '#141a2b'; ctx.fillText(text, cx, y + 1 + h / 2 + 0.4)
    ctx.restore()
    return
  }
  ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  const w = Math.ceil(ctx.measureText(text).width) + 8, x = Math.round(cx - w / 2)
  rect(ctx, '#141a2b', x - 1, y, w + 2, 15); rect(ctx, '#ffffff', x, y + 1, w, 13); rect(ctx, '#141a2b', Math.round(cx) - 1, y - 1, 3, 1)
  ctx.fillStyle = '#141a2b'; ctx.fillText(text, Math.round(cx), y + 11)
}

// Guardián: fila = personaje, col = pose. Devuelve el alto lógico dibujado (para ubicar la barra de vida), 0 si no hay dibujo.
export function drawGuardian(ctx, a, fila, col, cx, by, { alpha = 1, dx = 0 } = {}) {
  const r = a.vil?.t[fila * VIL_COLS + col]
  if (!r) return 0
  const as = a.vil.s || 1, sw = r.sw / as, sh = r.sh / as
  ctx.save()
  if (a.hd) {
    ctx.globalAlpha = alpha
    sombraElipse(ctx, cx + dx * 0.4, by - 1, Math.min(sw * 0.42, 22), 3.6, 'rgba(36, 58, 90, 0.30)')
  } else {
    ctx.globalAlpha = alpha * 0.25
    rect(ctx, '#000', Math.round(cx - Math.min(sw, 44) / 2), Math.round(by - 2), Math.min(sw, 44), 3)
  }
  ctx.globalAlpha = alpha
  put(ctx, a.vil, fila * VIL_COLS + col, cx + dx, by)
  ctx.restore()
  return sh
}

// Barra de vida sobre el guardián, con el número que falta.
export function drawHp(ctx, cx, y, left, max, hd = false) {
  if (hd) {
    ctx.save()
    const w = 32, h = 6.5, x = cx - w / 2, pct = max ? Math.max(0, Math.min(1, left / max)) : 0
    rrect(ctx, x - 1, y - 0.5, w + 2, h + 2, 4)
    ctx.fillStyle = '#172038'; ctx.fill()
    rrect(ctx, x, y + 0.5, w, h, 3.2)
    ctx.fillStyle = '#eef3fb'; ctx.fill()
    if (pct > 0) {
      const g = ctx.createLinearGradient(x, y, x, y + h)
      g.addColorStop(0, '#ff647c'); g.addColorStop(1, '#d62442')
      rrect(ctx, x + 0.6, y + 1.1, Math.max(3, (w - 1.2) * pct), h - 1.2, 2.6)
      ctx.fillStyle = g; ctx.fill()
    }
    ctx.font = '800 8.5px Figtree, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'; ctx.lineWidth = 2.4
    ctx.strokeText(`${left}/${max}`, x + w + 3.5, y + h / 2 + 0.8)
    ctx.fillStyle = '#141a2b'; ctx.fillText(`${left}/${max}`, x + w + 3.5, y + h / 2 + 0.8)
    ctx.restore()
    return
  }
  const w = 30, x = Math.round(cx - w / 2), fill = max ? Math.round(((w - 2) * left) / max) : 0
  rect(ctx, '#141a2b', x - 1, y - 1, w + 2, 7)
  rect(ctx, '#ffffff', x, y, w, 5)
  rect(ctx, '#e0364f', x + 1, y + 1, fill, 3)
  ctx.font = 'bold 8px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#141a2b'; ctx.fillText(`${left}/${max}`, x + w + 3, y + 6)
}

// Daño que sube y se desvanece sobre el guardián golpeado.
export function drawDamage(ctx, cx, y, n, k, hd = false) {
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6)
  const py = y - (1 - k) * 14
  if (hd) {
    ctx.font = '800 12px Figtree, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    ctx.strokeStyle = '#141a2b'; ctx.lineWidth = 3; ctx.lineJoin = 'round'
    ctx.strokeText(`-${n}`, cx, py)
    ctx.fillStyle = '#ff5870'; ctx.fillText(`-${n}`, cx, py)
    ctx.restore()
    return
  }
  ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#141a2b'; ctx.fillText(`-${n}`, cx + 1, py + 1)
  ctx.fillStyle = '#ff5468'; ctx.fillText(`-${n}`, cx, py)
  ctx.restore()
}

// Ambiente vivo en alta definición (6.º año, inspirado en animacion-esc.mp4):
// titileo cálido en los faroles visibles, ráfagas suaves de brisa helada y copos de nieve cayendo con paralaje.
export function drawAmbiente(ctx, a, bg, viewW, viewH, cam, marg, t, sinMovimiento) {
  if (!a.hd || a.ambiente !== 'nieve') return
  ctx.save()

  // 1. Resplandor cálido titilante sobre los faroles que están en pantalla.
  const faroles = bg?.faroles || []
  for (let i = 0; i < faroles.length; i++) {
    const fx = faroles[i].x + marg * T, fy = faroles[i].y - cam
    if (fy < -28 || fy > viewH + 28) continue
    const pulso = sinMovimiento ? 0.85 : 0.78 + 0.22 * Math.sin(t * 6.8 + i * 1.9) * Math.cos(t * 3.7 + i * 0.7)
    const rad = 18 + pulso * 5
    const g = ctx.createRadialGradient(fx, fy, 1.5, fx, fy, rad)
    g.addColorStop(0, `rgba(255, 232, 148, ${(0.32 * pulso).toFixed(3)})`)
    g.addColorStop(0.45, `rgba(255, 186, 76, ${(0.16 * pulso).toFixed(3)})`)
    g.addColorStop(1, 'rgba(255, 166, 56, 0)')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(fx, fy, rad, 0, Math.PI * 2); ctx.fill()
  }

  if (sinMovimiento) { ctx.restore(); return }

  // 2. Ráfagas traslúcidas de brisa helada que cruzan suavemente el mapa.
  ctx.lineCap = 'round'
  for (let w = 0; w < 3; w++) {
    const ciclo = (t * (26 + w * 7) + w * 190) % (viewW + 180) - 90
    const baseY = ((w * 97 + 52 - cam * 0.35) % viewH + viewH) % viewH
    const amp = 4.5 + w * 1.5, len = 62 + w * 16
    const gW = ctx.createLinearGradient(ciclo, baseY, ciclo + len, baseY)
    gW.addColorStop(0, 'rgba(235, 248, 255, 0)')
    gW.addColorStop(0.5, 'rgba(240, 250, 255, 0.22)')
    gW.addColorStop(1, 'rgba(235, 248, 255, 0)')
    ctx.strokeStyle = gW; ctx.lineWidth = 2.2 - w * 0.35
    ctx.beginPath()
    ctx.moveTo(ciclo, baseY)
    ctx.bezierCurveTo(ciclo + len * 0.33, baseY - amp, ciclo + len * 0.66, baseY + amp, ciclo + len, baseY - 1.5)
    ctx.stroke()
  }

  // 3. Copos de nieve en dos planos de profundidad.
  for (let i = 0; i < 36; i++) {
    const h1 = hash(i, 101), h2 = hash(i, 211), cerca = i % 3 === 0
    const velY = (cerca ? 26 : 16) + h1 * 12
    const velX = 6 + h2 * 7
    const px = ((h1 * viewW + t * velX + Math.sin(t * (1.4 + h2) + i) * (cerca ? 7 : 4)) % (viewW + 16) + (viewW + 16)) % (viewW + 16) - 8
    const py = ((h2 * viewH + t * velY - cam * (cerca ? 0.55 : 0.3)) % (viewH + 16) + (viewH + 16)) % (viewH + 16) - 8
    const r = cerca ? 1.55 + h1 * 0.85 : 0.95 + h2 * 0.55
    ctx.fillStyle = `rgba(255, 255, 255, ${(cerca ? 0.82 : 0.56).toFixed(2)})`
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill()
  }

  ctx.restore()
}
