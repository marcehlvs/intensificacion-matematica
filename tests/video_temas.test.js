import { describe, it, expect } from 'vitest'
import video from '../scripts/video_temas/datos/1ro-cuatrimestre-2.mjs'
import { EXTRA } from '../scripts/video_temas/datos/1ro-cuatrimestre-2.mjs'
import video1, { EXTRA as EXTRA1 } from '../scripts/video_temas/datos/1ro-cuatrimestre-1.mjs'
import { FPS, GANCHO, BLOQUE, CIERRE, OJO, T_PUERTA, T_CAMINA, tPasos, tResultado, cuadros, duracion, pasosDe } from '../scripts/video_temas/linea.mjs'

const palabras = (s) => s.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p)).length
const textoPlano = (nodos) => [nodos].flat().map((n) => (typeof n === 'string' ? n : n.h ? textoPlano(n.h) : n.p ? textoPlano(n.p[0]) : '')).join('')

describe('video 2 · 1.º año · 2.º cuatrimestre', () => {
  it('tamaño y cantidad de cuadros', () => {
    expect(duracion(video)).toBe(GANCHO + 5 * BLOQUE + CIERRE)
    expect(duracion(video)).toBe(80)
    expect(cuadros(video)).toBe(2400)
    expect(FPS).toBe(30)
  })
  it('temas del 2.º cuatrimestre del sitio', async () => {
    const { SECTION_1A } = await import('../src/intensificacion/data/1A.js')
    const topics = SECTION_1A.terms.find((t) => t.id === '2').topics.split(' · ')
    expect(video.temas.map((t) => t.nombre)).toEqual(topics.map((t) => t.replace('Ángulos', 'Ángulos')))
  })
  it('cuentas verificadas', () => {
    expect(EXTRA.dRes).toBe(440) // 8 − (3,2 − 1,7) · 2,4 = 4,4
    expect(8 - (3.2 - 1.7) * 2.4).toBeCloseTo(4.4, 10)
    expect(EXTRA.pDesc).toBe(2100); expect(EXTRA.pPaga).toBe(6300)
    expect(EXTRA.qK).toBe(30); expect(EXTRA.qDias).toBe(5)
    expect(EXTRA.A.crudo).toEqual([35, 75, 70]); expect(EXTRA.A.final).toEqual([36, 16, 10])
    const seg = (a) => a[0] * 3600 + a[1] * 60 + a[2]
    expect(seg(EXTRA.A.final)).toBe(seg([15, 40, 20]) + seg([20, 35, 50]))
    expect(EXTRA.E.filas.map((f) => f.f)).toEqual([5, 3, 2]); expect(EXTRA.E.total).toBe(10); expect(EXTRA.E.sumaRel).toBe('1')
    expect(textoPlano(video.temas[0].filas.at(-1))).toBe('= 8 − 3,6 = 4,4')
  })
  it('límite de palabras por pantalla (reglas y advertencias)', () => {
    video.temas.forEach((t) => { expect(palabras(t.regla)).toBeLessThanOrEqual(14); if (t.ojo) expect(palabras(t.ojo)).toBeLessThanOrEqual(14) })
    expect(palabras(video.cierre.frase.join(' '))).toBeLessThanOrEqual(10)
    expect(palabras(video.gancho.join(' '))).toBeLessThanOrEqual(14)
  })
  it('tiempo mínimo en pantalla (3,5 s)', () => {
    expect(GANCHO).toBeGreaterThanOrEqual(3.5); expect(CIERRE).toBeGreaterThanOrEqual(3.5)
    video.temas.forEach((t) => {
      if (t.ojo) expect(OJO[1] - OJO[0]).toBeGreaterThanOrEqual(3.5)
      expect(BLOQUE - 0.2).toBeGreaterThanOrEqual(3.5) // la regla está todo el bloque
      expect(tResultado(t)).toBeLessThan(T_PUERTA) // el resultado se ve antes de abrir la puerta
      const p = tPasos(t); p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
      expect(T_CAMINA).toBeLessThan(BLOQUE)
    })
  })
  it('texto sin tamaños menores a 44 px', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../scripts/video_temas/escenas.js', import.meta.url), 'utf8') + readFileSync(new URL('../scripts/video_temas/matematica.js', import.meta.url), 'utf8')
    const mins = [...src.matchAll(/(?:const|let) (?:TITULO|REGLA|PXT) = (\d+)/g)].map((m) => +m[1])
    mins.forEach((v) => expect(v).toBeGreaterThanOrEqual(44))
    expect(src).toMatch(/Math\.max\(44,/) // exponentes e índices
    expect(src).toMatch(/px > 56/) // filas del cuaderno: nunca bajan de 56 px
  })
  it('sitio: temasData cerrado a los alumnos y coherente con el video', async () => {
    const { VIDEOS_TEMAS, videosVisibles } = await import('../src/video/temasData.js')
    const v = VIDEOS_TEMAS.find((x) => x.id === video.id)
    expect(v.visible).toBe(false)
    expect(videosVisibles({ curso: '1' })).toEqual([])
    expect(videosVisibles({ curso: '1' }, [{ ...v, visible: true }])).toHaveLength(1)
    expect(videosVisibles({ curso: '2' }, [{ ...v, visible: true }])).toHaveLength(0)
    expect(v.duracion).toBe(duracion(video))
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBe(GANCHO + i * BLOQUE))
    expect(v.recordar).toBe(video.cierre.frase.join(' '))
  })
})

describe('video 1 · 1.º año · 1.er cuatrimestre', () => {
  it('tamaño y cantidad de cuadros', () => {
    expect(duracion(video1)).toBe(GANCHO + 4 * BLOQUE + CIERRE)
    expect(duracion(video1)).toBe(66)
    expect(cuadros(video1)).toBe(1980)
  })
  it('temas del 1.er cuatrimestre del sitio', async () => {
    const { SECTION_1A } = await import('../src/intensificacion/data/1A.js')
    const topics = SECTION_1A.terms.find((t) => t.id === '1').topics.split(' · ')
    expect(video1.temas.map((t) => t.nombre)).toEqual(topics)
  })
  it('cuentas verificadas', () => {
    const { R, M, Q, P } = EXTRA1
    expect(R.prod).toBe(100); expect(R.raiz).toBe(10)
    expect(Math.sqrt(5) * Math.sqrt(20)).toBeCloseTo(10, 9)
    expect(M.fa).toEqual([[2, 2], [5, 1]]); expect(M.fb).toEqual([[2, 1], [3, 1], [5, 1]])
    expect(M.fMcm).toEqual([[2, 2], [3, 1], [5, 1]]); expect(M.fDcm).toEqual([[2, 1], [5, 1]]) // M.C.M.: comunes y no comunes; D.C.M.: solo comunes
    expect(M.mcm).toBe(60); expect(M.dcm).toBe(10)
    expect(60 % 20).toBe(0); expect(60 % 30).toBe(0); expect(20 % 10).toBe(0); expect(30 % 10).toBe(0)
    expect(Q.r.num).toBe(18); expect(Q.r.den).toBe(12); expect(Q.r.final).toEqual([3, 2]) // se simplifica
    expect(2 / 3 / (4 / 9)).toBeCloseTo(3 / 2, 12)
    expect(P.dcm).toBe(8); expect(P.xFig).toBe(5); expect(P.xCar).toBe(7) // 40 : 8 y 56 : 8
    expect(P.xFig * P.dcm).toBe(40); expect(P.xCar * P.dcm).toBe(56)
    expect(textoPlano(video1.temas[1].filas.at(-1))).toBe('D.C.M. = 2 · 5 = 10')
    expect(textoPlano(video1.temas[3].filas.at(-1))).toBe('40 : 8 = 5 figuritas   56 : 8 = 7 caramelos')
  })
  it('límite de palabras por pantalla (reglas y advertencias)', () => {
    video1.temas.forEach((t) => { expect(palabras(t.regla)).toBeLessThanOrEqual(14); if (t.ojo) expect(palabras(t.ojo)).toBeLessThanOrEqual(14) })
    expect(palabras(video1.cierre.frase.join(' '))).toBeLessThanOrEqual(10)
    expect(palabras(video1.gancho.join(' '))).toBeLessThanOrEqual(14)
  })
  it('tiempo mínimo en pantalla y como máximo 3 pasos por tema', () => {
    video1.temas.forEach((t) => {
      expect(pasosDe(t)).toBeLessThanOrEqual(3)
      if (t.ojo) expect(OJO[1] - OJO[0]).toBeGreaterThanOrEqual(3.5)
      expect(tResultado(t)).toBeLessThan(T_PUERTA)
      const p = tPasos(t); p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
    })
  })
  it('sin ejercicios reales del sitio (Modelo 2026, Examen 1)', async () => {
    const { readFileSync } = await import('node:fs')
    expect(readFileSync(new URL('../scripts/video_temas/datos/1ro-cuatrimestre-1.mjs', import.meta.url), 'utf8')).not.toMatch(/Modelo 2026|Examen 1/)
  })
  it('sitio: cerrado a los alumnos y coherente con el video', async () => {
    const { VIDEOS_TEMAS, videosVisibles } = await import('../src/video/temasData.js')
    const v = VIDEOS_TEMAS.find((x) => x.id === video1.id)
    expect(v.visible).toBe(false)
    expect(videosVisibles({ curso: '1', cuatrimestre: 1 }, [{ ...v, visible: true }])).toHaveLength(1)
    expect(videosVisibles({ curso: '1', cuatrimestre: 2 }, [{ ...v, visible: true }])).toHaveLength(0)
    expect(v.duracion).toBe(duracion(video1))
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video1.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBe(GANCHO + i * BLOQUE))
    expect(v.recordar).toBe(video1.cierre.frase.join(' '))
  })
})
