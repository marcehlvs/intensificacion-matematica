import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { indicadoresAsistencia, indicadoresFaltas, indicadoresValoracion } from '../src/account/indicadoresLogic'
import Indicadores from '../src/shared/Indicadores'

describe('indicadores de los paneles', () => {
  it('asistencia del día: cuenta cada estado y pone el rótulo en singular o plural', () => {
    const k = indicadoresAsistencia(['P', 'P', 'A', 'T', 'J', 'A'])
    expect(k.map((x) => x.valor)).toEqual([2, 2, 1, 1])
    expect(k.map((x) => x.rotulo)).toEqual(['presentes', 'ausentes', 'tarde', 'justificado'])
    expect(indicadoresAsistencia(['P', 'A']).map((x) => x.rotulo)).toEqual(['presente', 'ausente', 'tarde', 'justificados'])
  })
  it('sin ausentes ni tardes no marca alerta; con ellos sí', () => {
    expect(indicadoresAsistencia(['P']).map((x) => x.tono)).toEqual(['ok', '', '', ''])
    expect(indicadoresAsistencia(['A', 'T']).map((x) => x.tono)).toEqual(['ok', 'no', 'warn', ''])
    expect(indicadoresAsistencia([]).map((x) => x.valor)).toEqual([0, 0, 0, 0])
  })
  it('faltas del curso: redondea a cuartos y usa coma decimal', () => {
    const k = indicadoresFaltas({ alumnos: 30, conDatos: 28, total: 41.5, promedio: 1.2 })
    expect(k[0].valor).toBe('28/30')
    expect(k[1].valor).toBe('41,5')
    expect(k[2].valor).toBe('1,25')
    expect(indicadoresFaltas()[0].valor).toBe('0/0')
  })
  it('valoraciones: TEP y TED marcan alerta solo si hay', () => {
    expect(indicadoresValoracion({ TEA: 10, TEP: 2, TED: 0 }).map((x) => x.tono)).toEqual(['ok', 'warn', ''])
    expect(indicadoresValoracion({ TEA: 1, TEP: 0, TED: 3 }).map((x) => x.tono)).toEqual(['ok', '', 'no'])
  })
  it('el componente dibuja valor y texto, y no dibuja nada sin datos', () => {
    const h = renderToStaticMarkup(createElement(Indicadores, { titulo: 'Resumen', items: indicadoresAsistencia(['A']) }))
    expect(h).toContain('aria-label="Resumen"')
    expect(h).toContain('<strong>1</strong><span>ausente</span>')
    expect(renderToStaticMarkup(createElement(Indicadores, { items: [] }))).toBe('')
  })
})
