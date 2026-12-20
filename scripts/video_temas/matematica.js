// Dibujo de expresiones matemáticas sobre canvas 2D: texto, raíz (con índice opcional), fracción, potencia y resaltado.
// Nodo: string | { r: nodos, i?: índice } | { f: [nodos, nodos] } | { p: [nodos, nodos] } | { h: nodos } | { inf: true } (∞)
// Cada medida devuelve { w, a, d, dibujar(x, base) } con a/d = alto sobre y bajo la línea base.
export function crearMatematica(c, { fuente, TINTA, RESALTA }) {
  const lista = (n) => (Array.isArray(n) ? n : [n])
  function medir(nodos, px, hl = 0) {
    const partes = lista(nodos).map((n) => medirNodo(n, px, hl))
    const w = partes.reduce((t, p) => t + p.w, 0)
    return {
      w, a: Math.max(0, ...partes.map((p) => p.a)), d: Math.max(0, ...partes.map((p) => p.d)),
      dibujar(x, base) { let cx = x; partes.forEach((p) => { p.dibujar(cx, base); cx += p.w }) },
    }
  }
  function medirNodo(n, px, hl) {
    if (typeof n === 'string') {
      c.font = fuente(px)
      const w = c.measureText(n).width
      return { w, a: px * 0.76, d: px * 0.24, dibujar: (x, base) => { c.font = fuente(px); c.fillStyle = TINTA; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(n, x, base) } }
    }
    if (n.h) {
      const m = medir(n.h, px, hl), pad = px * 0.16
      return {
        w: m.w + pad * 2, a: m.a, d: m.d,
        dibujar: (x, base) => {
          if (hl > 0) { c.fillStyle = RESALTA; c.beginPath(); c.roundRect(x, base - m.a - pad * 0.7, (m.w + pad * 2) * Math.min(1, hl), m.a + m.d + pad * 1.4, 14); c.fill() }
          m.dibujar(x + pad, base)
        },
      }
    }
    if (n.inf) { // ∞ como lemniscata: Figtree (subconjunto latino) no trae el símbolo
      const A = px * 0.4, w = A * 2 + px * 0.16
      return {
        w, a: px * 0.5, d: 0,
        dibujar: (x, base) => {
          const cx = x + w / 2, cy = base - px * 0.27
          c.save(); c.strokeStyle = TINTA; c.lineWidth = px * 0.085; c.lineJoin = 'round'; c.beginPath()
          for (let k = 0; k <= 80; k++) { const t = (k / 80) * Math.PI * 2, q = 1 + Math.sin(t) ** 2, X = cx + (A * Math.cos(t)) / q, Y = cy + (A * Math.sin(t) * Math.cos(t)) / q; k ? c.lineTo(X, Y) : c.moveTo(X, Y) }
          c.closePath(); c.stroke(); c.restore()
        },
      }
    }
    if (n.p) {
      const b = medir(n.p[0], px), e = medir(n.p[1], Math.max(44, px * 0.62)), sube = px * 0.42
      return { w: b.w + e.w + 2, a: Math.max(b.a, e.a + sube), d: b.d, dibujar: (x, base) => { b.dibujar(x, base); e.dibujar(x + b.w + 2, base - sube) } }
    }
    if (n.b) { // subíndice: { b: [base, subíndice] }, p. ej. log₂
      const b = medir(n.b[0], px), e = medir(n.b[1], Math.max(44, px * 0.62)), baja = px * 0.16
      return { w: b.w + e.w + 2, a: b.a, d: Math.max(b.d, e.d + baja), dibujar: (x, base) => { b.dibujar(x, base); e.dibujar(x + b.w + 2, base + baja) } }
    }
    if (n.f) {
      const num = medir(n.f[0], px), den = medir(n.f[1], px), w = Math.max(num.w, den.w) + px * 0.3, eje = px * 0.3, hueco = px * 0.1
      return {
        w, a: eje + hueco + num.a + num.d, d: Math.max(0, den.a + den.d + hueco - eje),
        dibujar: (x, base) => {
          num.dibujar(x + (w - num.w) / 2, base - eje - hueco - num.d)
          c.fillStyle = TINTA; c.fillRect(x + px * 0.05, base - eje - px * 0.035, w - px * 0.1, px * 0.07)
          den.dibujar(x + (w - den.w) / 2, base - eje + hueco + den.a)
        },
      }
    }
    if (n.r) {
      const dentro = medir(n.r, px), idx = n.i ? medir(n.i, Math.max(44, px * 0.55)) : null
      const pie = px * 0.5, barra = px * 0.07, aire = px * 0.1, arriba = dentro.a + aire + barra, gancho = idx ? Math.max(pie, idx.w + px * 0.08) : pie
      return {
        w: gancho + dentro.w + px * 0.18, a: arriba, d: Math.max(dentro.d, px * 0.12),
        dibujar: (x, base) => {
          const x0 = x + (idx ? gancho - pie : 0), yTop = base - arriba, yFondo = base + px * 0.12
          c.save(); c.strokeStyle = TINTA; c.lineJoin = 'miter'; c.lineCap = 'butt'
          c.lineWidth = px * 0.05
          c.beginPath(); c.moveTo(x0, base - px * 0.26); c.lineTo(x0 + pie * 0.28, base - px * 0.34); c.stroke() // patita
          c.lineWidth = px * 0.085
          c.beginPath(); c.moveTo(x0 + pie * 0.28, base - px * 0.34); c.lineTo(x0 + pie * 0.52, yFondo); c.stroke() // bajada gruesa
          c.lineWidth = px * 0.05
          c.beginPath(); c.moveTo(x0 + pie * 0.52, yFondo); c.lineTo(x0 + pie, yTop + barra / 2); c.lineTo(x + gancho + dentro.w + px * 0.18, yTop + barra / 2); c.stroke() // subida y barra
          c.restore()
          if (idx) idx.dibujar(x + 0.02 * px, yTop + idx.a + px * 0.05)
          dentro.dibujar(x + gancho + px * 0.06, base)
        },
      }
    }
    throw new Error('nodo desconocido: ' + JSON.stringify(n))
  }
  return { medir }
}
