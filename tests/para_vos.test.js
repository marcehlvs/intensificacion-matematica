import { describe, it, expect } from 'vitest'
import { paraVos } from '../src/cursos/avisosLogic'
import { sectionsFor } from '../src/sections'

const at = (d) => new Date(d)
const list = [
  { id: 'a', type: 'aviso', date: '', at: at('2026-12-01') },
  { id: 'b', type: 'calendario', date: '2026-12-30', at: at('2026-12-02') },
  { id: 'c', type: 'calendario', date: '2026-12-01', at: at('2026-11-01') },
]

describe('Para vos', () => {
  it('muestra lo sin leer y no repite las fechas', () => {
    const r = paraVos(list, [], '2026-12-23')
    expect(r.total).toBe(3)
    expect(r.nuevos.map((n) => n.id)).toEqual(['b', 'a', 'c'])
    expect(r.fechas).toEqual([])
  })
  it('lo leído sale, pero la fecha que viene sigue', () => {
    const r = paraVos(list, [{ notice: 'a' }, { notice: 'b' }, { notice: 'c' }], '2026-12-23')
    expect(r.total).toBe(0)
    expect(r.fechas.map((n) => n.id)).toEqual(['b'])
  })
  it('sin lecturas no inventa avisos sin leer', () => {
    expect(paraVos(list, null, '2026-12-23').total).toBe(0)
  })
})

describe('Una sola entrada «Mi curso»', () => {
  const cuenta = { tester: true, profile: { course: '3', section: 'A' } }
  const menu = (c) => sectionsFor(c, true).filter((s) => !s.hidden && !s.miniBoletin)
  it('lleva directo al curso y la intensificación sigue teniendo dirección', () => {
    expect(menu(cuenta).map((s) => [s.label, s.href])).toEqual([['Mi curso', 'cursos/3-A']])
    expect(sectionsFor(cuenta, true).map((s) => s.path)).toContain('intensificacion')
  })
  it('si intensifica otro curso, conserva la entrada', () => {
    const c = { ...cuenta, profile: { ...cuenta.profile, intensifica: ['2-A'] } }
    expect(menu(c).map((s) => s.path)).toEqual(['cursos', 'intensificacion'])
  })
  it('el alumno común sigue igual mientras esté cerrado', () => {
    expect(menu({ profile: cuenta.profile }).map((s) => s.path)).toEqual(['intensificacion'])
  })
})
