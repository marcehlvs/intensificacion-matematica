import { describe, it, expect } from 'vitest'
import v1, { EXTRA as X1 } from '../scripts/video_temas/datos/5to-cuatrimestre-1.mjs'
import vLog, { EXTRA as XL } from '../scripts/video_temas/datos/5to-cuatrimestre-2-logaritmos.mjs'
import vFun, { EXTRA as XF } from '../scripts/video_temas/datos/5to-cuatrimestre-2-funciones.mjs'
import vCom, { EXTRA as XC } from '../scripts/video_temas/datos/5to-cuatrimestre-2-combinatoria.mjs'
import vEst, { EXTRA as XE } from '../scripts/video_temas/datos/5to-cuatrimestre-2-estadistica.mjs'
import { FPS, GANCHO, CIERRE, OJO, tPasos, pasosDe, tResultado, cuadros, duracion, bloqueDe, ojoDe, tPuertaDe, tCaminaDe, inicios } from '../scripts/video_temas/linea.mjs'
import { VIDEOS_TEMAS, videosVisibles } from '../src/video/temasData.js'
import { SECTION_5A } from '../src/intensificacion/data/5A.js'

const palabras = (s) => s.split(/\s+/).filter((p) => /[\p{L}\d]/u.test(p)).length

describe.each([[v1, '1.er cuatrimestre'], [vLog, 'Logaritmos'], [vFun, 'Funciones'], [vCom, 'Combinatoria'], [vEst, 'Estadística']])('video de 5.º año (%s)', (video) => {
  it('cuadros y temas del sitio', () => {
    expect(duracion(video)).toBeCloseTo(GANCHO + video.temas.reduce((t, x) => t + bloqueDe(x), 0) + CIERRE, 6)
    expect(cuadros(video)).toBe(Math.round(duracion(video) * FPS))
    const topics = SECTION_5A.terms.find((x) => x.id === String(video.cuatrimestre)).topics.split(' · ')
    if (video.cuatrimestre === 1) {
      // El sitio agrupa «Módulo: ecuaciones y funciones»; el video lo muestra en dos bloques.
      expect(video.temas.map((t) => t.nombre)).toEqual(['Ecuaciones con módulo', 'Función módulo', 'Ecuaciones exponenciales'])
      expect(topics).toEqual(['Módulo: ecuaciones y funciones', 'Ecuaciones exponenciales'])
    } else expect(topics).toContain(video.grupo) // cada video del 2.º cuatrimestre desarrolla un tema del sitio
  })
  it('palabras por pantalla y tiempos mínimos', () => {
    video.temas.forEach((t) => {
      expect(palabras(t.regla)).toBeLessThanOrEqual(14)
      if (t.ojo) { expect(palabras(t.ojo)).toBeLessThanOrEqual(14); const o = ojoDe(t); expect(o[1] - o[0]).toBeGreaterThanOrEqual(3.5); expect(o[0]).toBeGreaterThan(tResultado(t)) }
      if (t.contexto) expect(palabras(t.contexto)).toBeLessThanOrEqual(14)
      const p = tPasos(t); expect(p).toHaveLength(pasosDe(t))
      p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
      expect(tResultado(t)).toBeLessThan(tPuertaDe(t)); expect(tCaminaDe(t)).toBeLessThan(bloqueDe(t))
    })
    expect(OJO[1] - OJO[0]).toBeGreaterThanOrEqual(3.5)
    expect(palabras(video.cierre.frase.join(' '))).toBeLessThanOrEqual(10); expect(palabras(video.gancho.join(' '))).toBeLessThanOrEqual(14)
  })
  it('sitio: abierto a los alumnos y coherente con el video', () => {
    const v = VIDEOS_TEMAS.find((x) => x.id === video.id)
    expect(v.visible).toBe(true); expect(videosVisibles({ curso: video.curso }).map((x) => x.id)).toContain(video.id)
    expect(v.curso).toBe('5'); expect(v.duracion).toBeCloseTo(duracion(video), 6)
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBeCloseTo(inicios(video)[i], 6))
    expect(v.recordar).toBe(video.cierre.frase.join(' '))
  })
})

describe('5.º año: cuentas verificadas', () => {
  it('1.er cuatrimestre', () => {
    expect([X1.M.x1, X1.M.x2]).toEqual([5, -11]); expect([5, -11].every((x) => Math.abs(x + 3) === 8)).toBe(true)
    expect(5 >= -3 && -11 < -3).toBe(true) // cada solución cumple la condición de su caso
    expect([X1.F.corte, X1.F.k1, X1.F.t1, X1.F.k2, X1.F.t2]).toEqual([2, 4, -7, -4, 9])
    const f = (x) => 2 * Math.abs(2 * x - 1 - 3) + 1; [-3, 0, 1, 2, 3, 6].forEach((x) => expect(f(x)).toBe(x >= 2 ? 4 * x - 7 : -4 * x + 9))
    expect([X1.E.potencia, X1.E.x]).toEqual([9, 2]); expect(3 ** 3 + 3 ** 2).toBe(36)
    expect(v1.temas.map(bloqueDe)).toEqual([16.4, 16.4, 16.4]); expect(duracion(v1)).toBeCloseTo(59.2, 6)
  })
  it('logaritmos', () => {
    expect(Math.log2(8) + Math.log2(4)).toBe(Math.log2(32)); expect(XL.E.valida).toEqual([4]); expect([XL.E.x1, XL.E.x2]).toEqual([4, -2])
    expect(Math.log2(4) + Math.log2(2)).toBe(3)
    expect(vLog.temas.map(bloqueDe)).toEqual([14, 16.4, 18.8]); expect(duracion(vLog)).toBeCloseTo(59.2, 6)
  })
  it('funciones (con gráfico)', () => {
    expect([XF.X.raiz, XF.X.y0, XF.X.asintota]).toEqual([2, -3, -4]); expect(2 ** 2 - 4).toBe(0)
    expect(XF.L.raiz).toBe(2); expect(Math.log2(2 - 1)).toBe(0)
    expect(vFun.temas.every((t) => t.grafico && typeof t.grafico.fn === 'function')).toBe(true)
    expect(vFun.temas.map(bloqueDe)).toEqual([18.8, 16.4, 18.8, 16.4]); expect(duracion(vFun)).toBeCloseTo(80.4, 6)
    vFun.temas.forEach((t) => (t.grafico.puntos || []).forEach((p) => expect(Math.abs(t.grafico.fn(p.x) - p.y)).toBeLessThan(1e-9)))
  })
  it('combinatoria', () => {
    expect([XC.A.res, XC.V.res, XC.C.posibles, XC.C.favorables, XC.C.p]).toEqual([6, 120, 20, 4, 0.2])
    expect(vCom.temas.map(bloqueDe)).toEqual([18.8, 16.4, 14, 16.4]); expect(duracion(vCom)).toBeCloseTo(75.6, 6)
  })
  it('estadística', () => {
    expect([XE.S.k, XE.S.R, XE.S.a]).toEqual([6, 60, 10]); expect([XE.V.media, XE.V.varianza, XE.V.desvio, XE.V.cv]).toEqual([5, 4, 2, 40])
    expect(vEst.temas.map(bloqueDe)).toEqual([14, 16.4, 16.4, 18.8]); expect(duracion(vEst)).toBeCloseTo(75.6, 6)
  })
  it('sin ejercicios reales del sitio', async () => {
    const { readFileSync } = await import('node:fs')
    const real = readFileSync(new URL('../src/intensificacion/data/5A.js', import.meta.url), 'utf8')
    const propios = ['log', 'funciones', 'combinatoria', 'estadistica'].map((x) => readFileSync(new URL(`../scripts/video_temas/datos/5to-cuatrimestre-2-${x.replace('log', 'logaritmos')}.mjs`, import.meta.url), 'utf8')).join('\n')
    expect(real).not.toMatch(/\|x ?\+ ?3\| ?= ?8|3\^\{x\+1\} \+ 3\^x/)
    ;['CASA', 'BANANA', 'podio', 'Podio'].forEach((w) => expect(propios.includes(w), w).toBe(false))
    expect(propios).not.toMatch(/n: 20|3 de 6 personas.*10/)
  })
})
