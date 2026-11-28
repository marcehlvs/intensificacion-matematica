import { describe, it, expect } from 'vitest'
import { isNewVisit, toCsv, readPrivateFile } from '../src/account/logic'
import { pack, unpack } from '../src/firebase/privateMaterial'
import { COURSES } from '../src/intensificacion/data/courses'

describe('Registro', () => {
  it('cuenta un ingreso nuevo solo tras 30 minutos sin actividad', () => {
    const t = 1e12
    expect(isNewVisit(0, t)).toBe(true)
    expect(isNewVisit(t, t + 29 * 60000)).toBe(false)
    expect(isNewVisit(t, t + 30 * 60000)).toBe(true)
  })
  it('la planilla no permite fórmulas y escapa comillas', () => {
    expect(toCsv([['=1+1', 'Ana "A"']])).toBe('"\'=1+1";"Ana ""A"""')
  })
  it('rechaza un archivo de material que no corresponde', () => {
    expect(() => readPrivateFile('{"exams":[]}')).toThrow()
  })
})

describe('Material privado', () => {
  it('el Examen 2 no está en el código publicado', () => {
    const slugs = COURSES.flatMap((c) => Object.values(c.sections)).flatMap((s) => s.terms.flatMap((t) => t.activities.map((a) => a.slug)))
    expect(new Set(slugs)).toEqual(new Set(['practica', 'examen-1']))
  })
  it('conserva las curvas de los gráficos al exportar e importar', () => {
    const f = (x) => (x > 0 ? 1 / x : NaN)
    const back = unpack(pack({ graph: { window: [-4, 4, -4, 4], curves: [{ f, color: 'red' }] } }))
    const curve = back.graph.curves[0]
    expect(curve.color).toBe('red')
    expect(curve.f(2)).toBeCloseTo(0.5, 4)
    expect(curve.f(-2)).toBeNaN()
  })
})
