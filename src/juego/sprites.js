// Dibujo del modo aventura: pixel art generado por código (baldosas, puertas, personaje).
// Todo se dibuja a 16 px por baldosa y el navegador lo agranda sin suavizar.
import { T, COLS } from './mapa'

const hash = (a, b) => {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
const rect = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }

function tree(ctx, x, y) {
  rect(ctx, '#5b3a1e', x + 7, y + 12, 3, 4)
  rect(ctx, '#245a2a', x + 3, y + 1, 10, 2); rect(ctx, '#2f6b34', x + 1, y + 3, 14, 9); rect(ctx, '#245a2a', x + 3, y + 12, 10, 1)
  rect(ctx, '#245a2a', x + 9, y + 8, 5, 3); rect(ctx, '#4a9a44', x + 4, y + 3, 4, 3); rect(ctx, '#4a9a44', x + 2, y + 6, 2, 2)
}

function wall(ctx, x, y, r, c) {
  rect(ctx, '#9aa0b0', x, y, T, T); rect(ctx, '#b9bfcc', x, y, T, 1)
  for (const dy of [5, 10, 15]) rect(ctx, '#6f7686', x, y + dy, T, 1)
  const o = (r + c) % 2 ? 4 : 10
  rect(ctx, '#6f7686', x + o, y, 1, 5); rect(ctx, '#6f7686', x + ((o + 6) % 16), y + 5, 1, 5); rect(ctx, '#6f7686', x + o, y + 10, 1, 5)
}

// Fondo fijo del nivel, dibujado una sola vez.
export function buildLevel(lv) {
  const cv = document.createElement('canvas')
  cv.width = COLS * T; cv.height = lv.rows * T
  const ctx = cv.getContext('2d')
  const GRASS = ['#86c06c', '#7fb866', '#8ac671']
  for (let r = 0; r < lv.rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * T, y = r * T, h = hash(c, r), ch = lv.grid[r][c]
      if (c >= 4 && c <= 6) { // camino de tierra
        rect(ctx, '#d8b97f', x, y, T, T)
        if (h > 0.6) rect(ctx, '#c19f63', x + Math.floor(h * 97) % 13 + 1, y + Math.floor(h * 53) % 13 + 1, 2, 1)
      } else {
        rect(ctx, GRASS[Math.floor(h * 3) % 3], x, y, T, T)
        if (h > 0.8) rect(ctx, '#6aa355', x + Math.floor(h * 40) % 12 + 2, y + Math.floor(h * 70) % 12 + 2, 2, 1)
        if (h > 0.94) rect(ctx, h > 0.97 ? '#ffffff' : '#ffd84a', x + Math.floor(h * 90) % 13 + 1, y + Math.floor(h * 30) % 13 + 1, 1, 1)
      }
      if (ch === '#') (lv.gateAt[r] !== undefined ? wall(ctx, x, y, r, c) : tree(ctx, x, y))
    }
  }
  return cv
}

export function drawGate(ctx, x, y, { st, label, boss, open, pulse, flash = 0 }) {
  rect(ctx, '#2a2f3d', x + 3, y + 3, T - 6, T - 3)
  if (flash > 0) {
    ctx.globalAlpha = Math.min(1, flash * 0.75)
    rect(ctx, '#ffe566', x + 2, y + 2, T - 4, T - 2)
    ctx.globalAlpha = 1
  }
  const hgt = Math.round((T - 3) * (1 - open))
  const col = st === 'done' ? '#2f9a5a' : st === 'current' ? (boss ? '#c8962c' : '#2f55c9') : '#6b6f7d'
  if (hgt > 0) {
    rect(ctx, col, x + 3, y + 3, T - 6, hgt)
    rect(ctx, 'rgba(0,0,0,.18)', x + 8, y + 3, 1, hgt); rect(ctx, 'rgba(0,0,0,.25)', x + 3, y + 3, T - 6, 1)
    if (st === 'locked') {
      rect(ctx, '#e0b84a', x + 6, y + 8, 4, 4); rect(ctx, '#e0b84a', x + 6, y + 5, 4, 1)
      rect(ctx, '#e0b84a', x + 6, y + 6, 1, 2); rect(ctx, '#e0b84a', x + 9, y + 6, 1, 2)
    } else if (hgt > 8) {
      ctx.fillStyle = '#fff'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
      ctx.fillText(st === 'done' ? '✓' : label, x + 8, y + 11)
    }
  }
  rect(ctx, '#7a8091', x, y, 3, T); rect(ctx, '#7a8091', x + T - 3, y, 3, T); rect(ctx, '#8d93a5', x, y, T, 3)
  if (st === 'current') {
    ctx.globalAlpha = 0.3 + 0.4 * pulse
    rect(ctx, '#ffe566', x + 3, y + 3, T - 6, 1); rect(ctx, '#ffe566', x + 3, y + 3, 1, T - 3); rect(ctx, '#ffe566', x + T - 4, y + 3, 1, T - 3)
    ctx.globalAlpha = 1
  }
  if (flash > 0) {
    const p = 1 - flash, rad = 5 + p * 12
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]
    ctx.globalAlpha = Math.min(1, flash * 1.2)
    dirs.forEach(([dx, dy], k) => {
      const sx = Math.round(x + T / 2 + dx * rad) - 1, sy = Math.round(y + T / 2 + dy * rad) - 1
      rect(ctx, k % 2 ? '#ffffff' : '#ffe566', sx, sy, 2, 2)
    })
    ctx.globalAlpha = 1
  }
}

export function drawChest(ctx, x, y, open) {
  rect(ctx, '#7a4a1e', x + 3, y + 7, 10, 7)
  if (open) { rect(ctx, '#ffd84a', x + 4, y + 6, 8, 2); rect(ctx, '#a86a2c', x + 3, y + 3, 10, 3) } else rect(ctx, '#a86a2c', x + 3, y + 5, 10, 3)
  rect(ctx, '#e0b84a', x + 3, y + 8, 10, 1); rect(ctx, '#e0b84a', x + 7, y + 9, 2, 3)
}

// Personaje provisorio (12×15 px): 4 direcciones, 2 cuadros de caminata. La remera va de gris a color con el avance.
export function drawHero(ctx, fx, fy, dir, frame, moving, shirt) {
  const left = Math.round(fx) - 6, top = Math.round(fy) - 14, flip = dir === 'right'
  const bob = moving && frame ? 1 : 0
  const r = (dx, dy, w, h, c, bobbed = true) => rect(ctx, c, flip ? left + 12 - dx - w : left + dx, top + dy + (bobbed ? bob : 0), w, h)
  const skin = '#f0c294', hair = '#5a3a22', pants = '#3a4a78', shoe = '#2a2a2a'
  rect(ctx, 'rgba(0,0,0,.25)', left + 2, Math.round(fy) - 1, 8, 2)
  const side = dir === 'left' || dir === 'right'
  if (side) { // piernas de perfil
    const a = moving ? (frame ? 3 : 5) : 4, b = moving ? (frame ? 6 : 4) : 5
    r(a, 11, 3, 3, pants, false); r(a, 14, 3, 1, shoe, false); r(b, 11, 3, 3, pants, false); r(b, 14, 3, 1, shoe, false)
  } else {
    const lh = moving && !frame ? 2 : 3, rh = moving && frame ? 2 : 3
    r(3, 11, 3, lh, pants, false); r(3, 11 + lh, 3, 1, shoe, false)
    r(6, 11, 3, rh, pants, false); r(6, 11 + rh, 3, 1, shoe, false)
  }
  r(2, 6, 8, 5, shirt); r(2, 10, 8, 1, 'rgba(0,0,0,.2)')
  if (side) r(moving ? (frame ? 4 : 6) : 5, 7, 2, 4, 'rgba(0,0,0,.28)')
  else { r(0, 7, 2, 4, skin); r(10, 7, 2, 4, skin) }
  r(3, 1, 6, 6, skin)
  if (dir === 'down') { r(2, 0, 8, 3, hair); r(2, 3, 1, 2, hair); r(9, 3, 1, 2, hair); r(4, 4, 1, 1, '#222'); r(7, 4, 1, 1, '#222') }
  else if (dir === 'up') r(2, 0, 8, 7, hair)
  else { r(2, 0, 8, 3, hair); r(6, 3, 3, 3, hair); r(4, 4, 1, 1, '#222'); r(2, 4, 1, 1, skin) }
}

// Globo debajo del personaje (así no tapa la puerta que tiene adelante).
export function drawBubble(ctx, cx, y, text) {
  ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  const w = Math.ceil(ctx.measureText(text).width) + 6, x = Math.round(cx - w / 2)
  rect(ctx, '#141a2b', x - 1, y, w + 2, 11); rect(ctx, '#ffffff', x, y + 1, w, 9); rect(ctx, '#141a2b', Math.round(cx) - 1, y - 1, 3, 1)
  ctx.fillStyle = '#141a2b'; ctx.fillText(text, Math.round(cx), y + 8)
}
