import { describe, it, expect } from 'vitest'
import { ACTIVIDADES } from '../src/cursos/actividadesData'
import { activitiesFor, toggleActivity } from '../src/cursos/actividadesLogic'
import { CURSOS } from '../src/cursos/data'

describe('actividades', () => {
  it('tienen identificador único, enlace https y cursos que existen', () => {
    expect(new Set(ACTIVIDADES.map((a) => a.id)).size).toBe(ACTIVIDADES.length)
    const cursos = CURSOS.map((c) => c.id)
    for (const a of ACTIVIDADES) {
      expect(a.url).toMatch(/^https:\/\//)
      expect(a.groups.every((g) => cursos.includes(g))).toBe(true)
    }
  })
  it('cada curso arranca con alguna', () => {
    for (const c of CURSOS) expect(activitiesFor({}, c.id).length).toBeGreaterThan(0)
  })
  it('se quitan y se agregan sin tocar el reparto inicial de otros cursos', () => {
    const sin = toggleActivity({}, '6-B', 'derivadas')
    expect(sin).not.toContain('derivadas')
    expect(toggleActivity({ '6-B': sin }, '6-B', 'derivadas')).toContain('derivadas')
    expect(activitiesFor({ '6-B': [] }, '6-B')).toEqual([])
    expect(activitiesFor({ '6-B': [] }, '5-A').length).toBeGreaterThan(0)
  })
})
