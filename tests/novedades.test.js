// Video «Novedades en el sitio» de Mis cursos: tarjeta flotante que aparece al entrar a la sección, con estilo propio.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Novedades from '../src/video/Novedades'
import { CAPITULOS, DURACION, capituloActivo, mmss, TRANSCRIPCION } from '../src/video/novedadesData'

const root = new URL('../', import.meta.url)
const read = (p) => readFileSync(new URL(p, root), 'utf8')

describe('tarjeta de novedades', () => {
  const html = renderToStaticMarkup(createElement(Novedades))
  it('aparece al entrar: botón que abre el video (con foco y rol de diálogo) y botón para ocultarla', () => {
    expect(html).toContain('Novedades')
    expect(html).toContain('en el sitio')
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html).toContain('aria-label="Ocultar las novedades por ahora"')
    expect(html).toContain('alt=""')
  })
  it('el video no se carga ni arranca solo: no hay <video> hasta que se abre', () => {
    expect(html).not.toContain('<video')
    expect(read('src/video/TarjetaVideo.jsx')).toMatch(/useState\(false\)/)
  })
  it('tiene estilo propio: no usa las clases del botón flotante ni de la ventana de la portada', () => {
    const src = read('src/video/TarjetaVideo.jsx')
    expect(src).not.toMatch(/className="[^"]*\b(fab|vdialog)/)
    const css = read('src/index.css')
    for (const c of ['.nov-card', '.nov-mini', '.nov-dialog', '.nov-cap', '.nov-video']) expect(css).toContain(c)
    expect(css).toMatch(/\.nov-card\s*\{[^}]*right:\s*var\(--s-4\)/)
    expect(css).toMatch(/\.nov-mini\s*\{[^}]*right:\s*var\(--s-4\)/)
    expect(read('src/Home.jsx')).not.toContain('ComoFunciona')
  })
})

describe('Mis cursos', () => {
  it('monta la tarjeta en toda la sección (lista, curso y herramienta)', () => {
    const src = read('src/cursos/Cursos.jsx')
    expect(src).toContain("import Novedades from '../video/Novedades'")
    expect(src).toMatch(/export default function Cursos\(props\)[\s\S]*<CursosContenido \{\.\.\.props\} \/>[\s\S]*<Novedades \/>/)
  })
})

describe('capítulos del video', () => {
  it('son los seis temas, en orden y dentro de la duración', () => {
    expect(CAPITULOS.map((c) => c.id)).toEqual(['roles', 'qr', 'asistencia', 'boletin', 'celular', 'detalles'])
    CAPITULOS.forEach((c, i) => {
      expect(c.t).toBeGreaterThan(0)
      expect(c.t).toBeLessThan(DURACION)
      if (i) expect(c.t).toBeGreaterThan(CAPITULOS[i - 1].t)
    })
  })
  it('capituloActivo sigue el tiempo del video', () => {
    expect(capituloActivo(0)).toBe(-1)
    expect(capituloActivo(3.2)).toBe(0)
    expect(capituloActivo(10)).toBe(1)
    expect(capituloActivo(23.2)).toBe(4)
    expect(capituloActivo(41)).toBe(5)
  })
  it('mmss', () => { expect(mmss(3.2)).toBe('0:03'); expect(mmss(41)).toBe('0:41'); expect(mmss(75)).toBe('1:15') })
  it('hay una alternativa en texto con todos los temas', () => {
    for (const t of ['roles', 'QR', 'asistencia', 'boletín', 'celular', 'detalles']) expect(TRANSCRIPCION.toLowerCase()).toContain(t.toLowerCase())
  })
})

describe('archivos', () => {
  it('están el video de 720 px, el de 1080 px, el poster y la miniatura (la miniatura es liviana)', () => {
    for (const f of ['novedades-720.mp4', 'novedades-1080.mp4', 'novedades-poster.webp', 'novedades-thumb.webp']) expect(existsSync(new URL(`public/novedades/${f}`, root)), f).toBe(true)
    expect(statSync(new URL('public/novedades/novedades-thumb.webp', root)).size).toBeLessThan(30000)
  })
  it('Firebase Hosting guarda en caché la carpeta de novedades', () => {
    expect(read('firebase.json')).toContain('/novedades/**')
  })
})
