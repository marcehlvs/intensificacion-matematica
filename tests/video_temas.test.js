import { describe, it, expect } from 'vitest'
import video from '../scripts/video_temas/datos/1ro-cuatrimestre-2.mjs'
import { EXTRA } from '../scripts/video_temas/datos/1ro-cuatrimestre-2.mjs'
import video1, { EXTRA as EXTRA1 } from '../scripts/video_temas/datos/1ro-cuatrimestre-1.mjs'
import video2do, { EXTRA as EXTRA2 } from '../scripts/video_temas/datos/2do-cuatrimestre-2.mjs'
import video2do1, { EXTRA as EXTRA21 } from '../scripts/video_temas/datos/2do-cuatrimestre-1.mjs'
import video3ro2, { EXTRA as EXTRA32 } from '../scripts/video_temas/datos/3ro-cuatrimestre-2.mjs'
import { inicios, bloqueDe, ojoDe, tPuertaDe, tCaminaDe, finBloques, pasosTabla } from '../scripts/video_temas/linea.mjs'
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
    expect(v.visible).toBe(true) // sus archivos ya están en public/video/temas/1ro-cuatrimestre-2/
    expect(videosVisibles({ curso: '1' }).map((x) => x.id)).toEqual(['1ro-cuatrimestre-1', '1ro-cuatrimestre-2'])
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
    expect(v.visible).toBe(true)
    expect(videosVisibles({ curso: '1', cuatrimestre: 1 }, [{ ...v, visible: true }])).toHaveLength(1)
    expect(videosVisibles({ curso: '1', cuatrimestre: 2 }, [{ ...v, visible: true }])).toHaveLength(0)
    expect(v.duracion).toBe(duracion(video1))
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video1.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBe(GANCHO + i * BLOQUE))
    expect(v.recordar).toBe(video1.cierre.frase.join(' '))
  })
})

describe('línea de tiempo con temas de distinto largo', () => {
  it('un tema de hasta 3 pasos dura BLOQUE; cada paso de más suma 2,4 s', () => {
    ;[...video1.temas, ...video.temas].forEach((t) => expect(bloqueDe(t)).toBe(BLOQUE)) // los videos de 1.º no cambian
    const t5 = { nombre: 'x', regla: 'x', filas: [['a'], ['b'], ['c'], ['d'], ['e']] }
    expect(pasosDe(t5)).toBe(5)
    expect(bloqueDe(t5)).toBeCloseTo(BLOQUE + 4.8, 9)
    expect(tPasos(t5)).toHaveLength(5)
    expect(tResultado(t5)).toBeLessThan(tPuertaDe(t5))
  })
})

describe('video · 2.º año · 2.º cuatrimestre', () => {
  it('tamaño y cantidad de cuadros', () => {
    const bloques = video2do.temas.map(bloqueDe)
    expect(bloques).toEqual([18.8, 16.4, 16.4, 18.8, 16.4])
    expect(duracion(video2do)).toBeCloseTo(GANCHO + bloques.reduce((a, b) => a + b, 0) + CIERRE, 6)
    expect(duracion(video2do)).toBeCloseTo(96.8, 6)
    expect(cuadros(video2do)).toBe(2904)
    expect(cuadros(video2do)).toBe(Math.round(duracion(video2do) * FPS))
    expect(finBloques(video2do)).toBeCloseTo(duracion(video2do) - CIERRE, 6)
  })
  it('temas del 2.º cuatrimestre del sitio', async () => {
    const { SECTION_2A } = await import('../src/intensificacion/data/2A.js')
    const topics = SECTION_2A.terms.find((t) => t.id === '2').topics.split(' · ')
    expect(video2do.temas.map((t) => t.nombre)).toEqual(topics)
  })
  it('cuentas verificadas', () => {
    const { E, I, F, S } = EXTRA2
    expect(E.x).toBe(8); expect(E.ladoIzq).toBe(17); expect(E.x + E.d).toBe(17) // 2 · 11 − 5 = 8 + 9
    expect(2 * (8 + 3) - 5).toBe(8 + 9)
    expect(I.r).toEqual({ x: -3, signo: '<' }) // dividir por −2 invierte el signo
    expect(5 - 2 * -4 > 11).toBe(true); expect(5 - 2 * -3 > 11).toBe(false); expect(5 - 2 * -2 > 11).toBe(false) // −3 no entra
    expect(F.r.ordenada).toBe(-8); expect(F.r.raiz).toBe(2); expect(F.r.en(2)).toBe(0); expect(F.r.en(0)).toBe(-8)
    expect(S.t.total).toBe(10)
    expect(S.t.filas.map((x) => x.F)).toEqual([2, 7, 10]) // la última F es el total
    expect(S.t.filas.map((x) => x.fr)).toEqual([0.2, 0.5, 0.3]); expect(S.t.filas.map((x) => x.pct)).toEqual([20, 50, 30])
    expect(textoPlano(video2do.temas[0].filas[3])).toBe('Verifico: 2 · 11 − 5 = 17 = 8 + 9')
    expect(textoPlano(video2do.temas[0].filas[0])).toBe('2(x + 3) − 5 = x + 9')
    expect(video2do.temas[3].tabla.filas).toEqual([['0', '2', '2', '0,2', '20'], ['1', '5', '7', '0,5', '50'], ['2', '3', '10', '0,3', '30']])
    expect(video2do.temas[3].tabla.total).toEqual(['Total', '10', '—', '1', '100'])
  })
  it('límite de palabras por pantalla (reglas y advertencias)', () => {
    video2do.temas.forEach((t) => { expect(palabras(t.regla)).toBeLessThanOrEqual(14); if (t.ojo) expect(palabras(t.ojo)).toBeLessThanOrEqual(14) })
    expect(palabras(video2do.cierre.frase.join(' '))).toBeLessThanOrEqual(10)
    expect(palabras(video2do.gancho.join(' '))).toBeLessThanOrEqual(14)
  })
  it('tiempo mínimo en pantalla: pasos separados, resultado antes de la puerta y «Ojo» de 3,5 s o más', () => {
    video2do.temas.forEach((t) => {
      const p = tPasos(t); expect(p).toHaveLength(pasosDe(t))
      p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
      if (t.ojo) { const o = ojoDe(t); expect(o[1] - o[0]).toBeGreaterThanOrEqual(3.5); expect(o[0]).toBeGreaterThan(tResultado(t)) }
      expect(tResultado(t)).toBeLessThan(tPuertaDe(t))
      expect(tCaminaDe(t)).toBeLessThan(bloqueDe(t))
      expect(bloqueDe(t) - 0.2).toBeGreaterThanOrEqual(3.5) // la regla está todo el bloque
    })
  })
  it('sin ejercicios reales del sitio (Modelo 2026, Examen 1)', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../scripts/video_temas/datos/2do-cuatrimestre-2.mjs', import.meta.url), 'utf8')
    expect(src).not.toMatch(/Modelo 2026|Examen 1/)
    ;['12x + 21', '5x + 6', '3x + 1', '2x + 1)', 'x - 2) - 1', 'x - 1) - 3', 'y = -3x', 'y = -2x', '-2 + 2x', '[1, 1]', 'Libros', 'Horas'].forEach((x) => expect(src.includes(x), x).toBe(false))
  })
  it('sitio: cerrado a los alumnos y coherente con el video', async () => {
    const { VIDEOS_TEMAS, videosVisibles } = await import('../src/video/temasData.js')
    const v = VIDEOS_TEMAS.find((x) => x.id === video2do.id)
    expect(v.visible).toBe(true)
    expect(videosVisibles({ curso: '2', cuatrimestre: 2 }, [{ ...v, visible: true }])).toHaveLength(1)
    expect(videosVisibles({ curso: '2', cuatrimestre: 1 }, [{ ...v, visible: true }])).toHaveLength(0)
    expect(videosVisibles({ curso: '1', cuatrimestre: 2 }, [{ ...v, visible: true }])).toHaveLength(0)
    expect(v.duracion).toBeCloseTo(duracion(video2do), 6)
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video2do.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBeCloseTo(inicios(video2do)[i], 6))
    expect(v.recordar).toBe(video2do.cierre.frase.join(' '))
  })
  it('los archivos del video existen y el de 720p pesa menos de 6 MB', async () => {
    const { existsSync, statSync } = await import('node:fs')
    const dir = 'public/video/temas/2do-cuatrimestre-2'
    ;['video.mp4', 'video.webm', 'video-1080.mp4', 'poster.webp', 'thumb.webp'].forEach((f) => expect(existsSync(`${dir}/${f}`), f).toBe(true))
    expect(statSync(`${dir}/video.mp4`).size).toBeLessThan(6 * 1024 * 1024)
  })
})

describe('video · 2.º año · 1.er cuatrimestre', () => {
  it('tamaño y cantidad de cuadros', () => {
    const bloques = video2do1.temas.map(bloqueDe)
    expect(bloques).toEqual([14, 14, 16.4, 14, 14])
    expect(duracion(video2do1)).toBeCloseTo(GANCHO + bloques.reduce((a, b) => a + b, 0) + CIERRE, 6)
    expect(duracion(video2do1)).toBeCloseTo(82.4, 6)
    expect(cuadros(video2do1)).toBe(2472)
    expect(cuadros(video2do1)).toBe(Math.round(duracion(video2do1) * FPS))
  })
  it('temas del 1.er cuatrimestre del sitio', async () => {
    const { SECTION_2A } = await import('../src/intensificacion/data/2A.js')
    const topics = SECTION_2A.terms.find((t) => t.id === '1').topics.split(' · ')
    expect(video2do1.temas.map((t) => t.nombre)).toEqual(topics)
  })
  it('cuentas verificadas', () => {
    const { A, Q, S, P, N } = EXTRA21
    expect(A.p1).toBe(9); expect(A.p2).toBe(8); expect(A.q).toBe(-3); expect(A.total).toBe(-10)
    expect((-3) ** 2 - 2 ** 3 * 2 + 12 / -4).toBe(-10)
    expect(-(3 ** 2)).toBe(-9) // −3² ≠ (−3)²
    expect(Q.pot).toEqual([1, 4]); expect(Q.dec).toEqual([1, 2]); expect(Q.cociente).toEqual([1, 6]) // 2⁻² = 1/4; 0,5 : 3 = 1/6
    expect(Q.a).toEqual([3, 12]); expect(Q.b).toEqual([2, 12]); expect(Q.total).toEqual([5, 12])
    expect(2 ** -2 + 0.5 / 3).toBeCloseTo(5 / 12, 12)
    expect(S.k).toBe(15); expect(S.m).toBe(6)
    expect(15 - (6 + 4) - (6 - 10)).toBe(9) // reemplazando m = 6
    expect(P.terminos).toEqual([[2, 3], [8, 2], [-1, 2], [-4, 1]])
    expect(P.reducido).toEqual([[2, 3], [7, 2], [-4, 1]])
    ;[-3, -1, 0, 2, 4].forEach((x) => expect((2 * x * x - x) * (x + 4)).toBe(2 * x ** 3 + 7 * x ** 2 - 4 * x))
    expect(N.n).toBe(3200000); expect(N.sci).toEqual({ coef: '3,2', exp: 6 })
    expect(3.2 * 10 ** 6).toBe(3200000)
    expect(textoPlano(video2do1.temas[0].filas.at(-1))).toBe('9 − 16 − 3 = −10')
    expect(textoPlano(video2do1.temas[2].filas[1])).toBe('15 − m − 4 − 6 + 10 = 9')
    expect(textoPlano(video2do1.temas[2].filas.at(-1))).toBe('m = 6')
    expect(textoPlano(video2do1.temas[4].filas[0])).toBe('3.200.000 = 3,2 · 1.000.000')
  })
  it('límite de palabras por pantalla (reglas, advertencias y enunciados)', () => {
    video2do1.temas.forEach((t) => {
      expect(palabras(t.regla)).toBeLessThanOrEqual(14)
      if (t.ojo) expect(palabras(t.ojo)).toBeLessThanOrEqual(14)
      if (t.contexto) expect(palabras(t.contexto)).toBeLessThanOrEqual(14)
    })
    expect(palabras(video2do1.cierre.frase.join(' '))).toBeLessThanOrEqual(10)
    expect(palabras(video2do1.gancho.join(' '))).toBeLessThanOrEqual(14)
  })
  it('tiempo mínimo en pantalla: pasos separados, resultado antes de la puerta y «Ojo» de 3,5 s o más', () => {
    video2do1.temas.forEach((t) => {
      const p = tPasos(t); expect(p).toHaveLength(pasosDe(t))
      p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
      if (t.ojo) { const o = ojoDe(t); expect(o[1] - o[0]).toBeGreaterThanOrEqual(3.5); expect(o[0]).toBeGreaterThan(tResultado(t)) }
      expect(tResultado(t)).toBeLessThan(tPuertaDe(t))
      expect(tCaminaDe(t)).toBeLessThan(bloqueDe(t))
    })
  })
  it('sin ejercicios reales del sitio (Modelo 2026, Examen 1)', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../scripts/video_temas/datos/2do-cuatrimestre-1.mjs', import.meta.url), 'utf8')
    expect(src).not.toMatch(/Modelo 2026|Examen 1/)
    ;['4,6', '4,5', '3,84', '150', '(8 + 3)', '(4 + 9)', '(x² − 3x)', '(x² − 4x)', '(4x² + 3x − 5)', '(3x² + 2x − 4)', '8⁰', '5⁻¹', '4⁻¹', '√8', '√2'].forEach((x) => expect(src.includes(x), x).toBe(false))
  })
  it('sitio: cerrado a los alumnos y coherente con el video', async () => {
    const { VIDEOS_TEMAS, videosVisibles } = await import('../src/video/temasData.js')
    const v = VIDEOS_TEMAS.find((x) => x.id === video2do1.id)
    expect(v.visible).toBe(true)
    expect(videosVisibles({ curso: '2', cuatrimestre: 1 }, [{ ...v, visible: true }])).toHaveLength(1)
    expect(videosVisibles({ curso: '2', cuatrimestre: 2 }, [{ ...v, visible: true }])).toHaveLength(0)
    expect(v.duracion).toBeCloseTo(duracion(video2do1), 6)
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video2do1.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBeCloseTo(inicios(video2do1)[i], 6))
    expect(v.recordar).toBe(video2do1.cierre.frase.join(' '))
  })
  it('los archivos del video existen y el de 720p pesa menos de 6 MB', async () => {
    const { existsSync, statSync } = await import('node:fs')
    const dir = 'public/video/temas/2do-cuatrimestre-1'
    ;['video.mp4', 'video.webm', 'video-1080.mp4', 'poster.webp', 'thumb.webp'].forEach((f) => expect(existsSync(`${dir}/${f}`), f).toBe(true))
    expect(statSync(`${dir}/video.mp4`).size).toBeLessThan(6 * 1024 * 1024)
  })
})

describe('video · 3.er año · 2.º cuatrimestre', () => {
  it('tamaño y cantidad de cuadros', () => {
    const bloques = video3ro2.temas.map(bloqueDe)
    expect(bloques).toEqual([16.4, 14, 16.4, 16.4, 28.4])
    expect(duracion(video3ro2)).toBeCloseTo(GANCHO + bloques.reduce((a, b) => a + b, 0) + CIERRE, 6)
    expect(duracion(video3ro2)).toBeCloseTo(101.6, 6)
    expect(cuadros(video3ro2)).toBe(3048)
    expect(cuadros(video3ro2)).toBe(Math.round(duracion(video3ro2) * FPS))
  })
  it('temas del 2.º cuatrimestre del sitio', async () => {
    const { SECTION_3A } = await import('../src/intensificacion/data/3A.js')
    const topics = SECTION_3A.terms.find((t) => t.id === '2').topics.split(' · ')
    expect(video3ro2.temas.map((t) => t.nombre)).toEqual(topics)
  })
  it('cuentas verificadas', () => {
    const { I, R, S, L, E } = EXTRA32
    expect(I.r).toEqual({ A: -8, B: -16, x: 2, signo: '>' }) // dividir por −8 invierte el signo
    const cumple = (x) => 2 - 3 * (x - 1) < 5 * x - 11
    expect([cumple(3), cumple(10), cumple(2), cumple(0)]).toEqual([true, true, false, false]) // el extremo 2 no entra
    expect([R.sa, R.sb, R.sc]).toEqual([{ k: 2, r: 7 }, { k: 3, r: 7 }, { k: 5, r: 7 }]) // √28 = 2√7, √63 = 3√7, √175 = 5√7
    expect(R.coef).toBe(6); expect(R.t1 + R.t2 - R.t3).toBe(6)
    expect(Math.sqrt(28) + 3 * Math.sqrt(63) - Math.sqrt(175)).toBeCloseTo(6 * Math.sqrt(7), 9)
    expect(S.sol).toEqual({ x: 2, y: 1 }); expect(3 * 2 + 1).toBe(7); expect(2 - 1).toBe(1)
    expect(L.r).toEqual({ m: 3, b: -7 }); expect(3 * 2 - 7).toBe(-1); expect(3 * 4 - 7).toBe(5)
    expect(E.g.n).toBe(20); expect(E.g.F).toEqual([4, 12, 20]); expect(E.g.marcas).toEqual([10, 30, 50])
    expect(E.g.suma).toBe(10 * 4 + 30 * 8 + 50 * 8); expect(E.g.media).toBe(34)
    expect(E.g.mediana).toBe(20 + ((10 - 4) / 8) * 20); expect(E.g.mediana).toBe(35) // intervalo [20 ; 40)
    expect(E.g.media).toBeLessThan(E.g.mediana)
    expect(E.menosDe40).toBe(12); expect(E.pct40omas).toBe(40) // 8 de 20
    expect(video3ro2.temas[4].tabla.filas).toEqual([['[0 ; 20)', '4', '4', '10'], ['[20 ; 40)', '8', '12', '30'], ['[40 ; 60)', '8', '20', '50']])
    expect(video3ro2.temas[4].tabla.total).toEqual(['Total', '20', '—', '—'])
  })
  it('límite de palabras por pantalla (reglas, advertencias y enunciados)', () => {
    video3ro2.temas.forEach((t) => {
      expect(palabras(t.regla)).toBeLessThanOrEqual(14)
      if (t.ojo) expect(palabras(t.ojo)).toBeLessThanOrEqual(14)
      if (t.contexto) expect(palabras(t.contexto)).toBeLessThanOrEqual(14)
    })
    expect(palabras(video3ro2.cierre.frase.join(' '))).toBeLessThanOrEqual(10)
    expect(palabras(video3ro2.gancho.join(' '))).toBeLessThanOrEqual(14)
  })
  it('tiempo mínimo en pantalla: pasos separados, tabla completa a la vista y «Ojo» de 3,5 s o más', () => {
    video3ro2.temas.forEach((t) => {
      const p = tPasos(t); expect(p).toHaveLength(pasosDe(t))
      p.slice(1).forEach((x, i) => expect(x - p[i]).toBeGreaterThanOrEqual(2.4 - 1e-9))
      if (t.ojo) { const o = ojoDe(t); expect(o[1] - o[0]).toBeGreaterThanOrEqual(3.5); expect(o[0]).toBeGreaterThan(tResultado(t)) }
      expect(tResultado(t)).toBeLessThan(tPuertaDe(t))
      expect(tCaminaDe(t)).toBeLessThan(bloqueDe(t))
    })
    const est = video3ro2.temas[4], p = tPasos(est), nT = pasosTabla(est)
    expect(p[nT + 1] - 0.3 - p[nT - 1]).toBeGreaterThanOrEqual(3.5) // la tabla completa se ve al menos 3,5 s antes de las respuestas
  })
  it('sin ejercicios reales del sitio (Modelo 2026, Examen 1)', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../scripts/video_temas/datos/3ro-cuatrimestre-2.mjs', import.meta.url), 'utf8')
    expect(src).not.toMatch(/Modelo 2026|Examen 1/)
    const { R, L, E } = EXTRA32
    ;[R.a, R.b, R.c].forEach((n) => expect([2, 3, 8, 12, 18, 20, 27, 32, 45, 48, 50, 75, 80]).not.toContain(n)) // radicandos del sitio
    expect([[4, -5], [2, 5], [1, 5], [3, 1]]).not.toContainEqual(L.p1); expect([[4, -5], [2, 5], [1, 5], [3, 1]]).not.toContainEqual(L.p2)
    expect(E.f.reduce((a, b) => a + b, 0)).toBe(20) // mismo n que el sitio, otros datos y otros intervalos
    expect(E.limites).toEqual([0, 20, 40, 60])
  })
  it('sitio: activado y coherente con el video', async () => {
    const { VIDEOS_TEMAS, videosVisibles } = await import('../src/video/temasData.js')
    const v = VIDEOS_TEMAS.find((x) => x.id === video3ro2.id)
    expect(v.visible).toBe(true)
    expect(videosVisibles({ curso: '3', cuatrimestre: 2 }).map((x) => x.id)).toEqual([video3ro2.id])
    expect(v.duracion).toBeCloseTo(duracion(video3ro2), 6)
    expect(v.capitulos.map((c) => c.nombre)).toEqual(video3ro2.temas.map((t) => t.nombre))
    v.capitulos.forEach((c, i) => expect(c.t).toBeCloseTo(inicios(video3ro2)[i], 6))
    expect(v.recordar).toBe(video3ro2.cierre.frase.join(' '))
  })
})

describe('activación de videos', () => {
  it('ningún video visible sin sus archivos; cada dato de video tiene su entrada', async () => {
    const { existsSync, readdirSync } = await import('node:fs')
    const { VIDEOS_TEMAS, videosVisibles } = await import('../src/video/temasData.js')
    videosVisibles().forEach((v) => ['video.mp4', 'video.webm', 'video-1080.mp4', 'poster.webp', 'thumb.webp'].forEach((f) => expect(existsSync(`public/video/temas/${v.id}/${f}`), `${v.id}/${f}`).toBe(true)))
    const datos = readdirSync('scripts/video_temas/datos').map((f) => f.replace('.mjs', '')).sort()
    // Los de 6.º se subieron ya renderizados: no tienen archivo de datos en scripts/video_temas/datos/.
    expect(VIDEOS_TEMAS.filter((v) => v.curso !== '6').map((v) => v.id).sort()).toEqual(datos)
  })
  it('6.º: abierto a los alumnos, con sus archivos y con capítulos dentro de la duración', async () => {
    const { VIDEOS_TEMAS } = await import('../src/video/temasData.js')
    const sexto = VIDEOS_TEMAS.filter((v) => v.curso === '6')
    expect(sexto).toHaveLength(12)
    sexto.forEach((v) => {
      expect(v.visible, v.id).toBe(true)
      v.capitulos.forEach((c, i) => expect(c.t).toBeGreaterThan(v.capitulos[i - 1]?.t ?? 0))
      expect(v.capitulos.at(-1).t).toBeLessThan(v.duracion)
    })
  })
  it('cada curso muestra solo sus videos', async () => {
    const { videosVisibles } = await import('../src/video/temasData.js')
    expect(videosVisibles({ curso: '1' }).every((v) => v.curso === '1')).toBe(true)
    expect(videosVisibles({ curso: '2' }).map((v) => v.id)).toEqual(['2do-cuatrimestre-1', '2do-cuatrimestre-2'])
    expect(videosVisibles({ curso: '3' }).map((v) => v.id)).toEqual(['3ro-cuatrimestre-1', '3ro-cuatrimestre-2'])
    expect(videosVisibles({ curso: '5' }).map((v) => v.id)).toEqual(['5to-cuatrimestre-1', '5to-cuatrimestre-2-logaritmos', '5to-cuatrimestre-2-funciones', '5to-cuatrimestre-2-combinatoria', '5to-cuatrimestre-2-estadistica'])
    expect(videosVisibles({ curso: '6', cuatrimestre: 1 }).map((v) => v.id)).toEqual(['6to-cuatrimestre-1-vectores', '6to-cuatrimestre-1-recta', '6to-cuatrimestre-1-complejos', '6to-cuatrimestre-1-limites-propiedades', '6to-cuatrimestre-1-limites-laterales'])
    expect(videosVisibles({ curso: '6', cuatrimestre: 2 }).map((v) => v.id)).toEqual(['6to-cuatrimestre-2-limites-infinitos', '6to-cuatrimestre-2-indeterminaciones', '6to-cuatrimestre-2-continuidad', '6to-cuatrimestre-2-asintotas', '6to-cuatrimestre-2-derivadas', '6to-cuatrimestre-2-analisis-funciones', '6to-cuatrimestre-2-optimizacion'])
  })
})

describe('sitio: marca de «visto» de los videos de síntesis', () => {
  it('se considera visto al llegar al 90 % y no antes', async () => {
    const { llegoAlFinal } = await import('../src/video/visto.js')
    expect(llegoAlFinal(59, 66)).toBe(false)
    expect(llegoAlFinal(60, 66)).toBe(true)
    expect(llegoAlFinal(10, NaN)).toBe(false)
    expect(llegoAlFinal(0, 0)).toBe(false)
  })
  it('guarda y lee la marca por cuenta, sin romper si el almacenamiento falla', async () => {
    const mem = new Map()
    globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }
    const { estaVisto, marcarVisto } = await import('../src/video/visto.js')
    const { setStorageScope } = await import('../src/shared/storage.js')
    setStorageScope('ana')
    expect(estaVisto('1ro-cuatrimestre-1')).toBe(false)
    marcarVisto('1ro-cuatrimestre-1')
    expect(estaVisto('1ro-cuatrimestre-1')).toBe(true)
    setStorageScope('beto')
    expect(estaVisto('1ro-cuatrimestre-1')).toBe(false)
    setStorageScope('')
    globalThis.localStorage = { getItem: () => { throw new Error('bloqueado') }, setItem: () => { throw new Error('bloqueado') } }
    expect(estaVisto('x')).toBe(false)
    expect(() => marcarVisto('x')).not.toThrow()
    delete globalThis.localStorage
  })
})
