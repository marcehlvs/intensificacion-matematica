// «Mirá el video» en Intensificación: la misma tarjeta flotante de Mis cursos.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ComoFuncionaTarjeta from '../src/video/ComoFuncionaTarjeta'
import { CAPITULOS, DURACION } from '../src/video/comoFuncionaData'

const root = new URL('../', import.meta.url)

describe('video de Intensificación', () => {
  const html = renderToStaticMarkup(createElement(ComoFuncionaTarjeta))
  it('muestra la tarjeta sin cargar ni arrancar el video', () => {
    expect(html).toContain('nov-card')
    expect(html).toContain('el video')
    expect(html).not.toContain('<video')
  })
  it('se monta en la lista de cursos y en la página del curso', () => {
    const src = readFileSync(new URL('src/intensificacion/Intensificacion.jsx', root), 'utf8')
    expect(src.match(/<Video \/>/g)).toHaveLength(2)
  })
  it('los temas están en orden y dentro de la duración', () => {
    CAPITULOS.forEach((c, i) => {
      expect(c.t).toBeLessThan(DURACION)
      if (i) expect(c.t).toBeGreaterThan(CAPITULOS[i - 1].t)
    })
  })
  it('está la miniatura', () => { expect(existsSync(new URL('public/video/como-funciona-thumb.webp', root))).toBe(true) })
})
