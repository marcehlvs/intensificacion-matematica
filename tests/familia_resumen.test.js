import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { faltasNuevas, sumaValor } from '../src/account/resumenHijoLogic'
import ResumenHijo from '../src/account/ResumenHijo'

const reg = (fecha, ms) => ({ fecha, at: { toMillis: () => ms } })

describe('faltas nuevas de un hijo', () => {
  const registros = [reg('2026-04-01', 1000), reg('2026-04-02', 2000), reg('2026-04-03', 3000)]
  it('cuenta solo lo registrado después de la última visita', () => {
    const r = faltasNuevas(registros, 1500)
    expect(r.nuevas.map((x) => x.fecha)).toEqual(['2026-04-02', '2026-04-03'])
    expect(r.ultima).toBe(3000)
  })
  it('la primera visita no marca nada como nuevo, pero devuelve la marca para guardar', () => {
    expect(faltasNuevas(registros, null)).toMatchObject({ nuevas: [], ultima: 3000 })
  })
  it('sin cambios desde la última visita no hay nuevas', () => {
    expect(faltasNuevas(registros, 3000).nuevas).toEqual([])
  })
  it('tolera registros sin fecha de carga y listas vacías', () => {
    expect(faltasNuevas([{ fecha: '2026-04-01' }], 0)).toMatchObject({ nuevas: [], ultima: 0 })
    expect(faltasNuevas([], 5)).toEqual({ nuevas: [], ultima: 0 })
  })
  it('suma el valor de los días', () => {
    expect(sumaValor([{ valor: 1 }, { valor: 0.25 }])).toBe(1.25)
  })
})

describe('ResumenHijo', () => {
  it('no dibuja nada hasta tener datos', () => {
    expect(renderToStaticMarkup(createElement(ResumenHijo, { nombre: 'Ana', faltas: null, notas: null }))).toBe('')
  })
  it('muestra faltas, nuevas y materias, y explica lo nuevo', () => {
    const h = renderToStaticMarkup(createElement(ResumenHijo, { nombre: 'Ana', faltas: { total: 3, dias: 3, nuevas: 2, valorNuevas: 2 }, notas: { status: 'ok', materias: 4 } }))
    expect(h).toContain('faltas en el año')
    expect(h).toContain('días con faltas nuevos')
    expect(h).toContain('4</strong><span>materias con notas visibles')
    expect(h).toContain('Desde tu última visita')
  })
  it('sin novedades no dice «nuevo» y sin notas aclara que decide cada docente', () => {
    const h = renderToStaticMarkup(createElement(ResumenHijo, { nombre: 'Ana', faltas: { total: 0, dias: 0, nuevas: 0, valorNuevas: 0 }, notas: { status: 'empty', materias: 0 } }))
    expect(h).not.toContain('Desde tu última visita')
    expect(h).toContain('Cada docente decide')
  })
  it('con el mini boletín cerrado, con error o sin curso no informa materias', () => {
    for (const status of ['closed', 'error', 'nocurso']) {
      const h = renderToStaticMarkup(createElement(ResumenHijo, { nombre: 'Ana', faltas: null, notas: { status, materias: 0 } }))
      expect(h, status).toBe('')
    }
  })
})
