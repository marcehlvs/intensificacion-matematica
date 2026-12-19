import { describe, it, expect } from 'vitest'
import v2 from '../scripts/video_temas/datos/2do-cuatrimestre-1.mjs'
import v3 from '../scripts/video_temas/datos/3ro-cuatrimestre-1.mjs'
import { EXTRA as X2 } from '../scripts/video_temas/datos/2do-cuatrimestre-1.mjs'
import { EXTRA as X3 } from '../scripts/video_temas/datos/3ro-cuatrimestre-1.mjs'
import { GANCHO, BLOQUE, OJO, T_PUERTA, tPasos, tResultado, cuadros, duracion } from '../scripts/video_temas/linea.mjs'
import { VIDEOS_TEMAS, videosVisibles } from '../src/video/temasData.js'
import { SECTION_2A } from '../src/intensificacion/data/2A.js'
import { SECTION_3A } from '../src/intensificacion/data/3A.js'

const palabras = (s) => s.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p)).length
const casos = [[v2, SECTION_2A, 'Videos de 2.º año'], [v3, SECTION_3A, 'Videos de 3.er año']]

describe.each(casos)('%3$s · 1.er cuatrimestre', (video, seccion) => {
  it('tamaño, cuadros y temas del sitio', () => {
    expect(duracion(video)).toBe(80); expect(cuadros(video)).toBe(2400)
    const temas = seccion.terms.find((t) => t.id === '1').topics.split(' · ')
    expect(video.temas.map((t) => t.nombre)).toEqual(temas.map((t) => (t === 'Recta numérica' || t === 'Perímetro y área' ? t : t)))
  })
  it('palabras por pantalla y tiempos mínimos', () => {
    video.temas.forEach((t) => {
      expect(palabras(t.regla)).toBeLessThanOrEqual(14)
      if (t.ojo) { expect(palabras(t.ojo)).toBeLessThanOrEqual(14); expect(OJO[1] - OJO[0]).toBeGreaterThanOrEqual(3.5) }
      expect(tResultado(t)).toBeLessThan(T_PUERTA)
      const p = tPasos(t); p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
    })
    expect(palabras(video.cierre.frase.join(' '))).toBeLessThanOrEqual(10)
  })
  it('cerrado a los alumnos y capítulos coherentes', () => {
    const v = VIDEOS_TEMAS.find((x) => x.id === video.id)
    expect(v.visible).toBe(false)
    expect(videosVisibles({ curso: video.curso })).toEqual([])
    expect(v.curso).toBe(video.curso); expect(v.duracion).toBe(duracion(video))
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBe(GANCHO + i * BLOQUE))
    expect(v.recordar).toBe(video.cierre.frase.join(' '))
  })
})

describe('cuentas verificadas', () => {
  it('2.º año', () => {
    expect(X2.E.res).toBe(-22); expect(X2.Q.num).toBe(11); expect(X2.Q.den).toBe(12)
    expect(X2.S.res).toBe(13); expect([X2.X.c2, X2.X.c1]).toEqual([7, -6])
    expect(X2.N.coef).toBe('4,53'); expect(X2.N.exp).toBe(7)
  })
  it('3.er año', () => {
    expect(X3.C.res).toBe(10); expect(X3.E.x).toBe(10)
    expect([X3.R.per, X3.R.area]).toEqual([26, 36])
    expect([X3.B.doble, X3.B.cuad]).toEqual([8, 16]); expect([X3.I.lo, X3.I.hi]).toEqual([4, 5])
  })
})
