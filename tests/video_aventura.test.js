// Video del modo aventura: tarjeta, archivos y que solo aparezca cuando el modo está a la vista.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import AventuraTarjeta from '../src/video/AventuraTarjeta'
import { CAPITULOS, DURACION } from '../src/video/aventuraData'

const root = new URL('../', import.meta.url)

describe('video del modo aventura', () => {
  const html = renderToStaticMarkup(createElement(AventuraTarjeta))
  it('muestra la tarjeta sin cargar ni arrancar el video', () => {
    expect(html).toContain('nov-card')
    expect(html).toContain('modo aventura')
    expect(html).not.toContain('<video')
  })
  it('solo se monta si el curso tiene modo aventura a la vista', () => {
    const src = readFileSync(new URL('src/intensificacion/Intensificacion.jsx', root), 'utf8')
    expect(src).toContain('{juego ? <VideoAventura /> : <Video />}')
    expect(src).toContain('const juego = verAventura && cursoJuegoNuevo(course.id)')
  })
  it('los temas están en orden y dentro de la duración', () => {
    CAPITULOS.forEach((c, i) => {
      expect(c.t).toBeLessThan(DURACION)
      if (i) expect(c.t).toBeGreaterThan(CAPITULOS[i - 1].t)
    })
  })
  it('están los archivos y el mp4 pesa menos de 6 MB', () => {
    for (const f of ['aventura.mp4', 'aventura.webm', 'aventura-1080.mp4', 'aventura-poster.webp', 'aventura-thumb.webp']) {
      expect(existsSync(new URL(`public/video/${f}`, root))).toBe(true)
    }
    expect(statSync(new URL('public/video/aventura.mp4', root)).size).toBeLessThan(6 * 1024 * 1024)
  })
})
