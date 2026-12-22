// Imagen para compartir de «Tu año en nuestra escuela». Se dibuja en el dispositivo del alumno (canvas): no se sube ni
// se manda a ningún servidor, y lleva solo las líneas que el alumno tildó.
const W = 1080
const H = 1350

import { TITULO_ANIO } from './nombre'
// Parte un texto en renglones que entren en «max» píxeles.
export function partirTexto(ctx, texto, max) {
  const out = []
  let linea = ''
  for (const palabra of String(texto).split(/\s+/).filter(Boolean)) {
    const prueba = linea ? `${linea} ${palabra}` : palabra
    if (linea && ctx.measureText(prueba).width > max) { out.push(linea); linea = palabra } else linea = prueba
  }
  if (linea) out.push(linea)
  return out
}

export function dibujarTarjeta({ anio, nombre = '', lineas = [] }) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, '#14504a')
  g.addColorStop(1, '#1f7a60')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#c4f7e3'
  ctx.fillRect(80, 150, 160, 12)
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'alphabetic'
  ctx.font = '700 84px "Bricolage Grotesque", "Figtree", system-ui, sans-serif'
  let y = 270
  for (const l of partirTexto(ctx, TITULO_ANIO, W - 160)) { ctx.fillText(l, 80, y); y += 96 }
  ctx.font = '600 52px "Figtree", system-ui, sans-serif'
  ctx.fillStyle = '#c4f7e3'
  ctx.fillText(String(anio), 80, y + 10)
  y += 90
  if (nombre) { ctx.fillStyle = '#ffffff'; ctx.font = '500 44px "Figtree", system-ui, sans-serif'; ctx.fillText(nombre, 80, y); y += 70 }
  y += 30
  ctx.fillStyle = '#ffffff'
  ctx.font = '600 56px "Figtree", system-ui, sans-serif'
  for (const texto of lineas.slice(0, 6)) {
    ctx.fillStyle = '#c4f7e3'
    ctx.fillText('★', 80, y)
    ctx.fillStyle = '#ffffff'
    for (const l of partirTexto(ctx, texto, W - 260)) { ctx.fillText(l, 150, y); y += 68 }
    y += 28
  }
  ctx.fillStyle = 'rgba(255,255,255,.75)'
  ctx.font = '500 34px "Figtree", system-ui, sans-serif'
  ctx.fillText('Matemática · Intensificación', 80, H - 80)
  return canvas
}

const aBlob = (canvas) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('sin imagen'))), 'image/png'))

// Comparte con el menú del celular si se puede; si no, descarga la imagen. Devuelve 'compartido' | 'descargado' | 'cancelado'.
export async function compartirImagen(datos) {
  const blob = await aBlob(dibujarTarjeta(datos))
  const file = new File([blob], `tu-anio-${datos.anio}.png`, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: TITULO_ANIO }); return 'compartido' } catch (e) { if (e?.name === 'AbortError') return 'cancelado' }
  }
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name })
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'descargado'
}
