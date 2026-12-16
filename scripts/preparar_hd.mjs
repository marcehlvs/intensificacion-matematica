#!/usr/bin/env node
// Prepara hojas de sprites en alta definición (3×, color completo de 24 bits y bordes suaves sin halo magenta)
// usando ffmpeg para decodificar/codificar imágenes sin depender de paquetes externos.
//
// Uso:
//   node scripts/preparar_hd.mjs --heroe <lamina_3x3> <lamina_caminata_4x2> [--escala 3] [--salida public/juego/heroe-hd.png]
//   node scripts/preparar_hd.mjs --curso 6 --esc <esc> --villanos <g1,g2,...,jefe> [--escala 3] [--dir public/juego]

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

function jpgDimensions(buf) {
  let i = 2
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue }
    const m = buf[i + 1]
    if (m >= 0xc0 && m <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]
    i += 2 + buf.readUInt16BE(i + 2)
  }
  throw new Error('No se pudo leer el tamaño del JPG')
}

function pngDimensions(buf) {
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)]
}

function decodeRgb(file) {
  const buf = fs.readFileSync(file)
  const [w, h] = file.toLowerCase().endsWith('.png') ? pngDimensions(buf) : jpgDimensions(buf)
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], {
    maxBuffer: w * h * 4 + 1024 * 1024,
  })
  if (raw.length !== w * h * 3) throw new Error(`Tamaño inesperado al decodificar ${file}: ${raw.length} != ${w * h * 3}`)
  return { w, h, rgb: raw }
}

// Codifica un buffer RGBA (w × h × 4) en un PNG optimizado usando zlib nativo de Node.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([len, body, crc])
}

function encodePng(w, h, rgba) {
  const stride = w * 4
  // Filtro Paeth / Sub por fila para comprimir mejor gradientes suaves.
  const raw = Buffer.alloc((stride + 1) * h)
  for (let y = 0; y < h; y++) {
    const rowOff = y * (stride + 1)
    raw[rowOff] = 1 // filtro Sub
    const srcOff = y * stride
    for (let x = 0; x < stride; x++) {
      const left = x >= 4 ? rgba[srcOff + x - 4] : 0
      raw[rowOff + 1 + x] = (rgba[srcOff + x] - left) & 0xff
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8  // bit depth
  ihdr[9] = 6  // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0
  const compressed = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

// ¿Es magenta de fondo (#FF00FF o sombra púrpura pintada sobre el fondo magenta)?
function isMagenta(r, g, b) {
  return r > 135 && b > 135 && g < 95 && Math.abs(r - b) < 90 && Math.min(r, b) - g > 68
}

// Extrae cada celda (fila, col) eliminando márgenes blancos, marcos redondeados, líneas divisorias
// y quitando el halo magenta de los bordes suaves sin cuantizar colores.
export function extractCells(file, cols, rows) {
  const { w: W, h: H, rgb } = decodeRgb(file)
  const out = new Map()

  // Detecta líneas divisorias y marcos finos (<= 22 px de grosor) a nivel de TODA la lámina (> 62 % de ocupación),
  // así nunca confunde un objeto ancho de una celda (como el muro de ladrillos) con una línea divisoria.
  const globalMag = new Uint8Array(W * H)
  for (let i = 0, p = 0; i < W * H; i++, p += 3) {
    if (isMagenta(rgb[p], rgb[p + 1], rgb[p + 2])) globalMag[i] = 1
  }
  const killRow = new Uint8Array(H)
  const killCol = new Uint8Array(W)
  for (let i = 0; i <= rows; i++) {
    const center = Math.round((H * i) / rows)
    const lo = Math.max(0, center - 38), hi = Math.min(H - 1, center + 38)
    for (let y = lo; y <= hi; y++) {
      let nonMag = 0
      for (let x = 0; x < W; x++) if (!globalMag[y * W + x]) nonMag++
      if (nonMag > W * 0.62) {
        // Solo si es una línea fina (<= 22 px), no una franja gruesa de dibujos.
        let y0 = y, y1 = y
        while (y0 > lo && (() => { let c = 0; for (let x = 0; x < W; x++) if (!globalMag[(y0 - 1) * W + x]) c++; return c > W * 0.35 })()) y0--
        while (y1 < hi && (() => { let c = 0; for (let x = 0; x < W; x++) if (!globalMag[(y1 + 1) * W + x]) c++; return c > W * 0.35 })()) y1++
        if (y1 - y0 <= 22) {
          for (let k = Math.max(0, y0 - 4); k <= Math.min(H - 1, y1 + 4); k++) killRow[k] = 1
        }
        y = y1
      }
    }
  }
  for (let i = 0; i <= cols; i++) {
    const center = Math.round((W * i) / cols)
    const lo = Math.max(0, center - 38), hi = Math.min(W - 1, center + 38)
    for (let x = lo; x <= hi; x++) {
      let nonMag = 0
      for (let y = 0; y < H; y++) if (!globalMag[y * W + x]) nonMag++
      if (nonMag > H * 0.62) {
        let x0 = x, x1 = x
        while (x0 > lo && (() => { let c = 0; for (let y = 0; y < H; y++) if (!globalMag[y * W + (x0 - 1)]) c++; return c > H * 0.35 })()) x0--
        while (x1 < hi && (() => { let c = 0; for (let y = 0; y < H; y++) if (!globalMag[y * W + (x1 + 1)]) c++; return c > H * 0.35 })()) x1++
        if (x1 - x0 <= 22) {
          for (let k = Math.max(0, x0 - 4); k <= Math.min(W - 1, x1 + 4); k++) killCol[k] = 1
        }
        x = x1
      }
    }
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = Math.round((c * W) / cols), x1 = Math.round(((c + 1) * W) / cols)
      const y0 = Math.round((r * H) / rows), y1 = Math.round(((r + 1) * H) / rows)
      const cw = x1 - x0, ch = y1 - y0
      const n = cw * ch

      const mag = new Uint8Array(n)
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const si = ((y0 + y) * W + (x0 + x)) * 3
          if (isMagenta(rgb[si], rgb[si + 1], rgb[si + 2])) mag[y * cw + x] = 1
        }
      }

      // 1) Inundación desde los bordes de la celda a través de NO-magenta (margen blanco + marco negro + esquinas redondeadas)
      //    limitada a una franja periférica para no comerse nunca al personaje aunque rozara un borde.
      const frameBandX = Math.max(24, Math.round(cw * 0.13))
      const frameBandY = Math.max(24, Math.round(ch * 0.15))
      const ext = new Uint8Array(n) // 1 = fondo magenta exterior, 2 = marco/divisor
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          if (killRow[y0 + y] || killCol[x0 + x]) ext[y * cw + x] = 2
        }
      }
      const q = new Int32Array(n)
      let qh = 0, qt = 0

      // Semillas: todos los bordes de la celda que están dentro del marco exterior.
      for (let x = 0; x < cw; x++) {
        for (const y of [0, ch - 1]) {
          const idx = y * cw + x
          if (!ext[idx] && !mag[idx]) { ext[idx] = 2; q[qt++] = idx }
        }
      }
      for (let y = 0; y < ch; y++) {
        for (const x of [0, cw - 1]) {
          const idx = y * cw + x
          if (!ext[idx] && !mag[idx]) { ext[idx] = 2; q[qt++] = idx }
        }
      }
      while (qh < qt) {
        const cur = q[qh++]
        const cx = cur % cw, cy = (cur - cx) / cw
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy
          if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue
          const inBand = nx < frameBandX || nx >= cw - frameBandX || ny < frameBandY || ny >= ch - frameBandY
          if (!inBand) continue
          const ni = ny * cw + nx
          if (!ext[ni] && !mag[ni]) { ext[ni] = 2; q[qt++] = ni }
        }
      }

      // 2) Ahora inundamos el mar magenta principal conectado al borde o al marco recién detectado.
      qh = 0; qt = 0
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const idx = y * cw + x
          if (!mag[idx]) continue
          const onEdge = x === 0 || x === cw - 1 || y === 0 || y === ch - 1
          const touchesFrame =
            (x > 0 && ext[idx - 1] === 2) ||
            (x < cw - 1 && ext[idx + 1] === 2) ||
            (y > 0 && ext[idx - cw] === 2) ||
            (y < ch - 1 && ext[idx + cw] === 2)
          if (onEdge || touchesFrame) { ext[idx] = 1; q[qt++] = idx }
        }
      }
      while (qh < qt) {
        const cur = q[qh++]
        const cx = cur % cw, cy = (cur - cx) / cw
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy
          if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue
          const ni = ny * cw + nx
          if (!ext[ni] && mag[ni]) { ext[ni] = 1; q[qt++] = ni }
        }
      }
      // Huecos cerrados de magenta puro (#FF00FF, por ejemplo entre las piernas o entre el brazo y el hacha),
      // sin tocar detalles rosados claros dentro de un contorno (que tienen G > 50).
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const i = y * cw + x
          if (ext[i]) continue
          const si = ((y0 + y) * W + (x0 + x)) * 3
          if (rgb[si] > 165 && rgb[si + 2] > 165 && rgb[si + 1] < 68 && Math.abs(rgb[si] - rgb[si + 2]) <= 30 && Math.min(rgb[si], rgb[si + 2]) - rgb[si + 1] >= 112) {
            ext[i] = 1
            // Y expandimos ese hueco cerrado por píxeles magenta puros contiguos.
            qh = 0; qt = 0; q[qt++] = i
            while (qh < qt) {
              const cur = q[qh++]
              const cx = cur % cw, cy = (cur - cx) / cw
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const nx = cx + dx, ny = cy + dy
                if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue
                const ni = ny * cw + nx
                const nsi = ((y0 + ny) * W + (x0 + nx)) * 3
                if (!ext[ni] && rgb[nsi] > 150 && rgb[nsi + 2] > 150 && rgb[nsi + 1] < 75 && Math.abs(rgb[nsi] - rgb[nsi + 2]) <= 34 && Math.min(rgb[nsi], rgb[nsi + 2]) - rgb[nsi + 1] >= 95) { ext[ni] = 1; q[qt++] = ni }
              }
            }
          }
        }
      }
      // Limpiamos piquitos aislados de 1 px de ruido JPG junto al marco exterior.
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 1; y < ch - 1; y++) {
          for (let x = 1; x < cw - 1; x++) {
            const i = y * cw + x
            if (ext[i]) continue
            const neighborsExt = (ext[i - 1] > 0) + (ext[i + 1] > 0) + (ext[i - cw] > 0) + (ext[i + cw] > 0)
            const touchingFrame = ext[i - 1] === 2 || ext[i + 1] === 2 || ext[i - cw] === 2 || ext[i + cw] === 2
            if (neighborsExt >= 3 || touchingFrame) ext[i] = touchingFrame ? 2 : 1
          }
        }
      }

      // 3) Componentes conexas de píxeles del personaje (!ext): descartamos motas minúsculas (< 0.12 % del componente mayor).
      const comp = new Int32Array(n)
      const areas = [0]
      let cid = 0
      for (let i = 0; i < n; i++) {
        if (ext[i] || comp[i]) continue
        cid++
        let area = 0
        qh = 0; qt = 0
        comp[i] = cid; q[qt++] = i
        while (qh < qt) {
          const cur = q[qh++]; area++
          const cx = cur % cw, cy = (cur - cx) / cw
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            const nx = cx + dx, ny = cy + dy
            if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue
            const ni = ny * cw + nx
            if (!ext[ni] && !comp[ni]) { comp[ni] = cid; q[qt++] = ni }
          }
        }
        areas.push(area)
      }
      const maxArea = Math.max(0, ...areas)
      if (maxArea < 40) continue
      const keepComp = new Uint8Array(cid + 1)
      for (let k = 1; k <= cid; k++) if (areas[k] >= Math.max(10, maxArea * 0.0012)) keepComp[k] = 1
      for (let i = 0; i < n; i++) if (comp[i] && !keepComp[comp[i]]) ext[i] = 1

      // 4) Calculamos RGBA con descontaminación de magenta (color-spill removal) en la franja de borde (a 1-2 px del fondo).
      let bx0 = cw, by0 = ch, bx1 = -1, by1 = -1
      const rgba = new Uint8Array(n * 4)
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          const i = y * cw + x
          if (ext[i]) continue
          const si = ((y0 + y) * W + (x0 + x)) * 3
          let pr = rgb[si], pg = rgb[si + 1], pb = rgb[si + 2]

          // ¿Está cerca del fondo magenta? (2 px para bordes comunes; hasta 10 px para halos suaves de fuego/luz fundidos con #FF00FF).
          let distBg = 99
          for (let dy = -2; dy <= 2 && distBg > 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx, ny = y + dy
              if (nx < 0 || nx >= cw || ny < 0 || ny >= ch || ext[ny * cw + nx]) { distBg = Math.max(Math.abs(dx), Math.abs(dy)); break }
            }
          }
          const warmGlowSpill = pr > 175 && pr >= pb - 12 && pg < 110 && pb - pg > 34
          if (distBg > 2 && warmGlowSpill) {
            for (let rDist = 3; rDist <= 12 && distBg > 12; rDist++) {
              for (let dy = -rDist; dy <= rDist; dy++) {
                const ny = y + dy
                if (ny < 0 || ny >= ch) { distBg = rDist; break }
                const step = Math.abs(dy) === rDist ? 1 : rDist * 2
                for (let dx = -rDist; dx <= rDist; dx += step) {
                  const nx = x + dx
                  if (nx < 0 || nx >= cw || ext[ny * cw + nx]) { distBg = rDist; break }
                }
                if (distBg <= 12) break
              }
            }
          }

          let alpha = 255
          if (distBg <= 12 && (warmGlowSpill || (distBg > 2 ? false : Math.min(pr, pb) - pg > 24))) {
            if (warmGlowSpill) {
              // Desmezcla exacta de resplandor cálido (fuego/brasas, donde B_real ≈ 0.18·G_real) pintado sobre #FF00FF.
              const m = Math.min(0.96, Math.max(0, (pb - 0.18 * pg) / 255))
              const a = 1 - m
              pr = Math.max(0, Math.min(255, Math.round((pr - 255 * m) / a)))
              pb = Math.max(0, Math.min(255, Math.round((pb - 255 * m) / a)))
              pg = Math.max(0, Math.min(255, Math.round(pg / a)))
              alpha = Math.round(a * 255)
            } else {
              // Exceso de magenta = cuánto predomina R y B simultáneamente sobre G.
              const excess = Math.min(pr, pb) - pg
              const m = Math.min(0.96, (excess - 24) / 195)
              const a = 1 - m
              pr = Math.max(0, Math.min(255, Math.round((pr - 255 * m) / a)))
              pb = Math.max(0, Math.min(255, Math.round((pb - 255 * m) / a)))
              pg = Math.max(0, Math.min(255, Math.round(pg / a)))
              alpha = Math.round(a * 255)
            }
          } else if (
            (pr > 185 && pr >= pb - 10 && pg < 85 && pb - pg > 62) ||
            (pr > 120 && pb > 105 && pg < 72 && Math.abs(pr - pb) <= 55 && Math.min(pr, pb) - pg > 58)
          ) {
            // Hueco interior teñido por resplandor naranja o sombra oscura sobre #FF00FF (p. ej. entre las volutas del brasero).
            const excess = Math.min(pr, pb) - 0.25 * pg
            const m = Math.min(0.98, Math.max(0, pb > pr ? excess / 220 : (pb - 0.18 * pg) / 255))
            const a = 1 - m
            pr = Math.max(0, Math.min(255, Math.round((pr - 255 * m) / a)))
            pb = Math.max(0, Math.min(255, Math.round((pb - 255 * m) / a)))
            pg = Math.max(0, Math.min(255, Math.round(pg / a)))
            alpha = Math.round(a * 255)
          }
          if (alpha < 14) continue
          rgba[i * 4] = pr
          rgba[i * 4 + 1] = pg
          rgba[i * 4 + 2] = pb
          rgba[i * 4 + 3] = alpha
          if (x < bx0) bx0 = x
          if (x > bx1) bx1 = x
          if (y < by0) by0 = y
          if (y > by1) by1 = y
        }
      }
      if (bx1 < bx0) continue

      const sw = bx1 - bx0 + 1, sh = by1 - by0 + 1
      const crop = new Uint8Array(sw * sh * 4)
      for (let y = 0; y < sh; y++) {
        const srcStart = ((by0 + y) * cw + bx0) * 4
        crop.set(rgba.subarray(srcStart, srcStart + sw * 4), y * sw * 4)
      }
      out.set(`${r},${c}`, { w: sw, h: sh, rgba: crop })
    }
  }
  return out
}

// Redimensionado con promedio de área premultiplicado por alfa (sin sangrado de bordes transparentes y con antialiasing limpio).
export function resizePremultiplied(sprite, scale, flipX = false) {
  const { w: sw, h: sh, rgba } = sprite
  const dw = Math.max(1, Math.round(sw * scale))
  const dh = Math.max(1, Math.round(sh * scale))
  const out = new Uint8Array(dw * dh * 4)
  const rx = sw / dw, ry = sh / dh

  for (let dy = 0; dy < dh; dy++) {
    const sy0 = dy * ry, sy1 = (dy + 1) * ry
    const iy0 = Math.floor(sy0), iy1 = Math.min(sh - 1, Math.ceil(sy1) - 1)
    for (let dx = 0; dx < dw; dx++) {
      const sx0 = dx * rx, sx1 = (dx + 1) * rx
      const ix0 = Math.floor(sx0), ix1 = Math.min(sw - 1, Math.ceil(sx1) - 1)
      let sumR = 0, sumG = 0, sumB = 0, sumA = 0, weightSum = 0

      for (let sy = iy0; sy <= iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0)
        if (wy <= 0) continue
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0)
          if (wx <= 0) continue
          const w = wx * wy
          const si = (sy * sw + sx) * 4
          const a = rgba[si + 3] / 255
          weightSum += w
          sumA += a * w
          sumR += rgba[si] * a * w
          sumG += rgba[si + 1] * a * w
          sumB += rgba[si + 2] * a * w
        }
      }

      const avgA = weightSum > 0 ? sumA / weightSum : 0
      if (avgA <= 0.02) continue
      const tx = flipX ? dw - 1 - dx : dx
      const di = (dy * dw + tx) * 4
      out[di] = Math.min(255, Math.round(sumR / sumA))
      out[di + 1] = Math.min(255, Math.round(sumG / sumA))
      out[di + 2] = Math.min(255, Math.round(sumB / sumA))
      out[di + 3] = Math.min(255, Math.round(avgA * 255))
    }
  }
  return { w: dw, h: dh, rgba: out }
}

function blit(dest, destW, sprite, ox, oy) {
  for (let y = 0; y < sprite.h; y++) {
    const ty = oy + y
    if (ty < 0) continue
    for (let x = 0; x < sprite.w; x++) {
      const tx = ox + x
      if (tx < 0 || tx >= destW) continue
      const si = (y * sprite.w + x) * 4
      const sa = sprite.rgba[si + 3]
      if (!sa) continue
      const di = (ty * destW + tx) * 4
      dest[di] = sprite.rgba[si]
      dest[di + 1] = sprite.rgba[si + 1]
      dest[di + 2] = sprite.rgba[si + 2]
      dest[di + 3] = sa
    }
  }
}

export function buildHeroHd(sheet3x3, sheetWalk4x2, outPath, S = 3) {
  const C = 48 * S, ALTO = 44 * S, COLS = 9
  const base = extractCells(sheet3x3, 3, 3)
  const walk = extractCells(sheetWalk4x2, 4, 2)
  const W = C * COLS, H = C * 3
  const canvas = new Uint8Array(W * H * 4)

  const place = (sp, col, row, targetH, flip = false) => {
    const k = Math.min(targetH / sp.h, (C - 2 * S) / sp.w, (C - 2 * S) / sp.h)
    const rs = resizePremultiplied(sp, k, flip)
    const ox = col * C + Math.floor((C - rs.w) / 2)
    const oy = row * C + C - S - rs.h
    blit(canvas, W, rs, ox, oy)
  }

  for (const row of [0, 1]) {
    const h0 = base.get(`${row},0`).h
    for (let col = 0; col < 3; col++) {
      const cell = base.get(`${row},${col}`)
      place(cell, col, row, ALTO * (cell.h / h0), false)
    }
  }
  place(base.get('2,0'), 0, 2, ALTO, false)

  const walkKeys = ['0,0', '0,1', '0,2', '0,3', '1,0', '1,1', '1,2', '1,3']
  const maxWalkH = Math.max(...walkKeys.map((k) => walk.get(k).h))
  walkKeys.forEach((key, idx) => {
    const cell = walk.get(key)
    place(cell, idx + 1, 2, ALTO * (cell.h / maxWalkH), true) // espejado para mirar a la izquierda como la fila 2
  })

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, encodePng(W, H, canvas))
  console.log(`Héroe HD: ${outPath} (${W}×${H}, ${Math.round(fs.statSync(outPath).size / 1024)} KB)`)
}

export function buildSaltoHd(sheetJump4x1, outPath, S = 3) {
  const C = 48 * S, ALTO = 44 * S, COLS = 4
  const jump = extractCells(sheetJump4x1, 4, 1)
  const keys = ['0,0', '0,1', '0,2', '0,3']
  for (const k of keys) if (!jump.has(k)) throw new Error(`Falta cuadro de salto ${k} en ${sheetJump4x1}`)
  // Usamos una sola escala común basada en la figura estirada para conservar la proporción exacta de cabeza y cuerpo
  // entre los cuadros agachados (0 y 3) y los cuadros en el aire (1 y 2).
  const maxH = Math.max(...keys.map((k) => jump.get(k).h))
  let baseScale = (ALTO * 1.02) / maxH
  for (const k of keys) {
    const sp = jump.get(k)
    baseScale = Math.min(baseScale, (C - 2 * S) / sp.w, (C - 2 * S) / sp.h)
  }
  const W = C * COLS, H = C
  const canvas = new Uint8Array(W * H * 4)
  keys.forEach((key, col) => {
    const rs = resizePremultiplied(jump.get(key), baseScale, true) // espejado para mirar a la izquierda como la fila 2 de heroe-hd.png
    const ox = col * C + Math.floor((C - rs.w) / 2)
    const oy = C - S - rs.h
    blit(canvas, W, rs, ox, oy)
  })
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, encodePng(W, H, canvas))
  console.log(`Salto HD: ${outPath} (${W}×${H}, ${Math.round(fs.statSync(outPath).size / 1024)} KB)`)
}

export function buildEscenarioHd(escFile, outPath, S = 3) {
  const C = 56 * S, ALTO_PUERTA = 45 * S
  const cells = extractCells(escFile, 4, 2)
  const door = cells.get('1,0')
  if (!door) throw new Error('No se encontró la puerta cerrada en (1,0)')
  const baseK = ALTO_PUERTA / door.h
  const W = C * 4, H = C * 2
  const canvas = new Uint8Array(W * H * 4)

  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const sp = cells.get(`${r},${c}`)
      if (!sp) throw new Error(`Falta el objeto (${r},${c}) en ${escFile}`)
      const maxBox = C - 2 * S
      const k = Math.min(baseK, maxBox / sp.w, maxBox / sp.h)
      const rs = resizePremultiplied(sp, k)
      const ox = c * C + Math.floor((C - rs.w) / 2)
      const oy = r * C + C - S - rs.h
      blit(canvas, W, rs, ox, oy)
    }
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, encodePng(W, H, canvas))
  console.log(`Escenario HD: ${outPath} (${W}×${H}, ${Math.round(fs.statSync(outPath).size / 1024)} KB)`)
}

export function buildVillanosHd(files, outPath, S = 3, bossFila = files.length - 1, flipRows = new Set()) {
  const CW = 72 * S, CH = 64 * S, POSES = 6
  const ALTO_COMUN = 47 * S, ALTO_JEFE = 57 * S
  const ORDEN = ['0,0', '0,1', '0,2', '1,0', '1,1', '1,2']
  const W = CW * POSES, H = CH * files.length
  const canvas = new Uint8Array(W * H * 4)

  files.forEach((file, fila) => {
    const isBoss = fila === bossFila
    const flip = flipRows.has(fila)
    const targetH = isBoss ? ALTO_JEFE : ALTO_COMUN
    const cells = extractCells(file, 3, 2)
    for (const k of ORDEN) if (!cells.has(k)) throw new Error(`Falta pose ${k} en ${file}`)
    let scale = targetH / cells.get('0,0').h
    for (const k of ORDEN) {
      const sp = cells.get(k)
      scale = Math.min(scale, (CH - 2 * S) / sp.h, (CW - 2 * S) / sp.w)
    }
    ORDEN.forEach((k, col) => {
      const rs = resizePremultiplied(cells.get(k), scale, flip)
      const ox = col * CW + Math.floor((CW - rs.w) / 2)
      const oy = fila * CH + CH - 2 * S - rs.h
      blit(canvas, W, rs, ox, oy)
    })
    console.log(`  fila ${fila} (${path.basename(file)}): escala ${scale.toFixed(3)}`)
  })

  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, encodePng(W, H, canvas))
  console.log(`Villanos HD: ${outPath} (${W}×${H}, ${Math.round(fs.statSync(outPath).size / 1024)} KB)`)
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const args = process.argv.slice(2)
  const getOpt = (flag, def) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] : def
  }
  const S = Number(getOpt('--escala', '3'))
  if (args.includes('--heroe')) {
    const i = args.indexOf('--heroe')
    buildHeroHd(args[i + 1], args[i + 2], getOpt('--salida', 'public/juego/heroe-hd.png'), S)
  }
  if (args.includes('--salto')) {
    buildSaltoHd(getOpt('--salto'), getOpt('--salida', 'public/juego/heroe-salto.png'), S)
  }
  if (args.includes('--esc')) {
    const curso = getOpt('--curso', '6')
    const dir = getOpt('--dir', 'public/juego')
    buildEscenarioHd(getOpt('--esc'), path.join(dir, `escenario-${curso}.png`), S)
  }
  if (args.includes('--villanos')) {
    const curso = getOpt('--curso', '6')
    const dir = getOpt('--dir', 'public/juego')
    const list = getOpt('--villanos').split(',').map((s) => s.trim()).filter(Boolean)
    const jefeFila = Number(getOpt('--jefe-fila', String(list.length - 1)))
    const flipOpt = getOpt('--espejar-filas', '')
    const flipRows = new Set(flipOpt ? flipOpt.split(',').map((n) => Number(n.trim())) : [])
    buildVillanosHd(list, path.join(dir, `villanos-${curso}.png`), S, jefeFila, flipRows)
  }
}
