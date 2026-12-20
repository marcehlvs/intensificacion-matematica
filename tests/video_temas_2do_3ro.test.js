import { describe, it, expect } from 'vitest'
import v3 from '../scripts/video_temas/datos/3ro-cuatrimestre-1.mjs'
import { EXTRA as X3 } from '../scripts/video_temas/datos/3ro-cuatrimestre-1.mjs'
import { OJO, tPuertaDe, tPasos, tResultado, cuadros, duracion, inicios } from '../scripts/video_temas/linea.mjs'
import { VIDEOS_TEMAS, videosVisibles } from '../src/video/temasData.js'
import { SECTION_3A } from '../src/intensificacion/data/3A.js'

const palabras = (s) => s.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p)).length
// El 2.º año (1.er y 2.º cuatrimestre) se prueba en tests/video_temas.test.js.
const casos = [[v3, SECTION_3A, 'Videos de 3.er año']]

describe.each(casos)('%3$s · 1.er cuatrimestre', (video, seccion) => {
  it('tamaño, cuadros y temas del sitio', () => {
    expect(duracion(video)).toBeCloseTo(82.4, 6); expect(cuadros(video)).toBe(2472)
    const temas = seccion.terms.find((t) => t.id === '1').topics.split(' · ')
    expect(video.temas.map((t) => t.nombre)).toEqual(temas.map((t) => (t === 'Recta numérica' || t === 'Perímetro y área' ? t : t)))
  })
  it('palabras por pantalla y tiempos mínimos', () => {
    video.temas.forEach((t) => {
      expect(palabras(t.regla)).toBeLessThanOrEqual(14)
      if (t.ojo) { expect(palabras(t.ojo)).toBeLessThanOrEqual(14); expect(OJO[1] - OJO[0]).toBeGreaterThanOrEqual(3.5) }
      expect(tResultado(t)).toBeLessThan(tPuertaDe(t))
      const p = tPasos(t); p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
    })
    expect(palabras(video.cierre.frase.join(' '))).toBeLessThanOrEqual(10)
  })
  it('activado y capítulos coherentes', () => {
    const v = VIDEOS_TEMAS.find((x) => x.id === video.id)
    expect(v.visible).toBe(true)
    expect(videosVisibles({ curso: video.curso }).map((x) => x.id)).toContain(video.id)
    expect(v.curso).toBe(video.curso); expect(v.duracion).toBeCloseTo(duracion(video), 6)
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBeCloseTo(inicios(video)[i], 6))
    expect(v.recordar).toBe(video.cierre.frase.join(' '))
  })
})

describe('cuentas verificadas', () => {
  it('3.er año', () => {
    expect(X3.C.res).toBe(10); expect(X3.E.x).toBe(10)
    expect([X3.R.per, X3.R.area]).toEqual([42, 102]) // trapecio rectángulo: 11 + 6 + 12 + 13 y (11 + 6) · 12 : 2
    expect(X3.R.dif ** 2 + X3.R.h ** 2).toBe(X3.R.lado ** 2)
    expect([X3.B.doble, X3.B.cuad]).toEqual([8, 16]); expect([X3.I.lo, X3.I.hi]).toEqual([4, 5])
  })
})
