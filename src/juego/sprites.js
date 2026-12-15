// Dibujo del modo aventura. Los personajes y objetos son pixel art propio (public/juego/*.png);
// el suelo se dibuja por código. Todo se muestra sin suavizar.
import { T, COLS } from './mapa'
import { PIEZAS } from './objetos'
import { juegoDelCurso, SUELO_BOSQUE } from './cursos'

export const VIL_COLS = 6, VIL_W = 72, VIL_H = 64 // hoja de guardianes: 6 poses × 4 personajes

const BASE = import.meta.env.BASE_URL
export const HERO_W = 48, HERO_H = 48 // celda de la hoja del héroe: 9 columnas (parado + pasos) × 3 filas (frente, espalda, costado)
const rect = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
const hash = (a, b) => {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

const load = (name) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${BASE}juego/${name}` })
const scratch = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return [c, x] }

// Recorte útil (sin transparencia) de cada celda de una hoja.
function trims(img, cols, cw, ch) {
  const d = scratch(img)[1].getImageData(0, 0, img.width, img.height).data, out = []
  for (let k = 0; k < cols * Math.floor(img.height / ch); k++) {
    const ox = (k % cols) * cw, oy = Math.floor(k / cols) * ch
    let x0 = cw, y0 = ch, x1 = -1, y1 = -1
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      if (d[((oy + y) * img.width + ox + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    }
    out.push(x1 < 0 ? null : { sx: ox + x0, sy: oy + y0, sw: x1 - x0 + 1, sh: y1 - y0 + 1 })
  }
  return { img, t: out }
}

function grayOf(img) { // el héroe empieza en gris y gana color con el avance
  const [c, x] = scratch(img), im = x.getImageData(0, 0, c.width, c.height), d = im.data
  for (let i = 0; i < d.length; i += 4) { const g = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = d[i + 1] = d[i + 2] = g }
  x.putImageData(im, 0, 0)
  return c
}

// El héroe y los objetos son iguales en todos los cursos (se cargan una sola vez); el escenario, el suelo y los guardianes son de cada curso.
let compartido
const porCurso = new Map()
export function loadArt(cursoId = '1') {
  const cfg = juegoDelCurso(cursoId)
  if (!cfg) return Promise.resolve(null)
  if (!porCurso.has(cursoId)) {
    compartido ||= Promise.all([load('heroe.png'), load('objetos.png')])
    // La hoja de guardianes es opcional: si falta, el juego sigue sin ellos.
    porCurso.set(cursoId, Promise.all([compartido, load(cfg.escenario), cfg.villanos ? load(cfg.villanos) : null]).then(([[heroe, obj], esc, vil]) =>
      heroe && esc && obj ? { heroe, gris: grayOf(heroe), esc: trims(esc, 4, 56, 56), obj: trims(obj, 4, 40, 40), vil: vil ? trims(vil, VIL_COLS, VIL_W, VIL_H) : null, suelo: cfg.suelo || SUELO_BOSQUE } : null))
  }
  return porCurso.get(cursoId)
}

// escenario: 0 árbol, 1 arbusto, 2 roca, 3 muro, 4 puerta cerrada, 5 puerta abierta, 6 farol, 7 cartel
// objetos: 0 llave, 1 cofre cerrado, 2 cofre abierto, 3 candado, 4 humo, 5 estrella, 6 corazón, 7 escudo
const put = (ctx, atlas, i, cx, by, k = 1) => {
  const r = atlas.t[i]; if (!r) return
  ctx.drawImage(atlas.img, r.sx, r.sy, r.sw, r.sh, Math.round(cx - (r.sw * k) / 2), Math.round(by - r.sh * k), Math.round(r.sw * k), Math.round(r.sh * k))
}

// Fondo fijo del nivel, dibujado una sola vez. marg = columnas extra de bosque a cada lado (campo de visión más ancho).
export function buildLevel(lv, a, marg = 0) {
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

// Puerta del nivel: cerrada con candado, abierta, y entre medio un poco de humo.
export function drawDoor(ctx, a, x, y, { st, label, boss, open, pulse, flash = 0 }) {
  const cx = x + T / 2, by = y + T - 1
  if (open > 0) put(ctx, a.esc, 5, cx, by)
  if (open < 1) {
    ctx.save(); ctx.globalAlpha = 1 - open
    if (st === 'current') { ctx.shadowColor = '#ffe566'; ctx.shadowBlur = 3 + 7 * pulse }
    put(ctx, a.esc, 4, cx, by)
    ctx.restore()
    if (st === 'current') { // el número tapa el candado: esta puerta ya se puede abrir
      ctx.globalAlpha = 1 - open
      if (boss) put(ctx, a.obj, 5, cx, by - 8, 0.6)
      else {
        ctx.fillStyle = '#2f55c9'; ctx.beginPath(); ctx.arc(cx, by - 18, 9, 0, 7); ctx.fill()
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke()
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
        ctx.fillText(label, cx, by - 14)
      }
      ctx.globalAlpha = 1
    }
  }
  if (open > 0 && open < 1) { ctx.globalAlpha = Math.sin(open * Math.PI); put(ctx, a.obj, 4, cx, by - 4, 1.2); ctx.globalAlpha = 1 }
  if (flash > 0) sparks(ctx, cx, by - 16, flash)
}

// Destello dorado: un resplandor y ocho chispas que se alejan de la puerta recién abierta.
function sparks(ctx, cx, cy, flash) {
  ctx.save()
  ctx.globalAlpha = flash * 0.45
  ctx.fillStyle = '#ffe566'; ctx.beginPath(); ctx.arc(cx, cy, 12 + (1 - flash) * 10, 0, 7); ctx.fill()
  ctx.globalAlpha = Math.min(1, flash * 1.5)
  const rad = 10 + (1 - flash) * 28
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4
    rect(ctx, k % 2 ? '#ffffff' : '#ffd21f', Math.round(cx + Math.cos(ang) * rad) - 2, Math.round(cy + Math.sin(ang) * rad) - 2, 4, 4)
  }
  ctx.restore()
}

export const drawChest = (ctx, a, x, y, open) => put(ctx, a.obj, open ? 2 : 1, x + T / 2, y + T - 2)

// Cofre de repaso: el mismo dibujo del cofre; cerrado late una chispa dorada para que se note.
export function drawCofreRepaso(ctx, a, x, y, abierto, t) {
  drawChest(ctx, a, x, y, abierto)
  if (abierto) return
  const dy = Math.round(Math.sin(t * 4) * 2)
  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#141a2b'; ctx.fillText('✦', x + T / 2 + 1, y - 2 + dy + 1)
  ctx.fillStyle = '#ffc531'; ctx.fillText('✦', x + T / 2, y - 2 + dy)
}

// Héroe: 4 direcciones (la derecha es el espejo de la izquierda) y pasos. Gris al empezar, a todo color al terminar.
export function drawHero(ctx, a, fx, fy, dir, step, moving, color, puestos = []) {
  const row = dir === 'down' ? 0 : dir === 'up' ? 1 : 2, col = !moving ? 0 : row === 2 ? 1 + (step % 8) : [1, 0, 2, 0][Math.floor(step / 2) % 4] // de costado: ciclo de 8 cuadros
  const sx = col * HERO_W, sy = row * HERO_H, px = Math.round(fx), x = px - HERO_W / 2, y = Math.round(fy) - (HERO_H - 1)
  rect(ctx, 'rgba(0,0,0,.25)', px - 8, Math.round(fy) - 1, 16, 3)
  ctx.save()
  if (dir === 'right') { ctx.translate(px * 2, 0); ctx.scale(-1, 1) }
  const vista = dir === 'down' ? 'f' : dir === 'up' ? 'b' : 's'
  const piezas = (capa) => puestos.forEach((id) => {
    const o = PIEZAS[id]; if (!o) return
    ;(o[vista]?.[capa] || []).forEach(([rx, ry, rw, rh, c]) => rect(ctx, c, x + rx, y + ry, rw, rh))
  })
  piezas('atras')
  ctx.drawImage(a.gris, sx, sy, HERO_W, HERO_H, x, y, HERO_W, HERO_H)
  ctx.globalAlpha = color
  ctx.drawImage(a.heroe, sx, sy, HERO_W, HERO_H, x, y, HERO_W, HERO_H)
  ctx.globalAlpha = 1 // los objetos se ven siempre a todo color
  piezas('sobre')
  ctx.restore()
}

// Globo debajo del personaje (así no tapa la puerta que tiene adelante).
export function drawBubble(ctx, cx, y, text) {
  ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  const w = Math.ceil(ctx.measureText(text).width) + 8, x = Math.round(cx - w / 2)
  rect(ctx, '#141a2b', x - 1, y, w + 2, 15); rect(ctx, '#ffffff', x, y + 1, w, 13); rect(ctx, '#141a2b', Math.round(cx) - 1, y - 1, 3, 1)
  ctx.fillStyle = '#141a2b'; ctx.fillText(text, Math.round(cx), y + 11)
}

// Guardián: fila = personaje, col = pose. Devuelve el alto dibujado (para ubicar la barra de vida), 0 si no hay dibujo.
export function drawGuardian(ctx, a, fila, col, cx, by, { alpha = 1, dx = 0 } = {}) {
  const r = a.vil?.t[fila * VIL_COLS + col]
  if (!r) return 0
  ctx.save()
  ctx.globalAlpha = alpha * 0.25
  rect(ctx, '#000', Math.round(cx - Math.min(r.sw, 44) / 2), Math.round(by - 2), Math.min(r.sw, 44), 3)
  ctx.globalAlpha = alpha
  put(ctx, a.vil, fila * VIL_COLS + col, cx + dx, by)
  ctx.restore()
  return r.sh
}

// Barra de vida sobre el guardián, con el número que falta.
export function drawHp(ctx, cx, y, left, max) {
  const w = 30, x = Math.round(cx - w / 2), fill = max ? Math.round(((w - 2) * left) / max) : 0
  rect(ctx, '#141a2b', x - 1, y - 1, w + 2, 7)
  rect(ctx, '#ffffff', x, y, w, 5)
  rect(ctx, '#e0364f', x + 1, y + 1, fill, 3)
  ctx.font = 'bold 8px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#141a2b'; ctx.fillText(`${left}/${max}`, x + w + 3, y + 6)
}

// Daño que sube y se desvanece sobre el guardián golpeado.
export function drawDamage(ctx, cx, y, n, k) {
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6)
  ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#141a2b'; ctx.fillText(`-${n}`, cx + 1, y - (1 - k) * 14 + 1)
  ctx.fillStyle = '#ff5468'; ctx.fillText(`-${n}`, cx, y - (1 - k) * 14)
  ctx.restore()
}
