import { describe as suite, it, expect } from 'vitest'
import { describe, topicStats, byDifficulty, groupMeasures, studentLevels, histogram, errorShares } from '../src/account/stats'
import { summarize } from '../src/account/progressData'

const report = (...pairs) => {
  const topics = pairs.map(([ok, done]) => summarize(ok, done))
  return { topics, total: summarize(pairs.reduce((s, p) => s + p[0], 0), pairs.reduce((s, p) => s + p[1], 0)) }
}
const TOPICS = [{ n: 1, title: 'A' }, { n: 2, title: 'B' }, { n: 3, title: 'C' }]

suite('posición y dispersión', () => {
  it('calcula con datos conocidos', () => {
    const m = describe([2, 4, 4, 4, 5, 5, 7, 9])
    expect([m.n, m.mean, m.median, m.sd, m.cv, m.min, m.max]).toEqual([8, 5, 4.5, 2, 40, 2, 9])
  })
  it('no inventa medidas cuando no alcanzan los datos', () => {
    expect(describe([]).mean).toBeNull()
    expect(describe([80])).toMatchObject({ mean: 80, median: 80, sd: null, cv: null })
    expect(describe([0, 0])).toMatchObject({ sd: 0, cv: null })
  })
})

suite('resumen por curso', () => {
  // Alumnos: uno bien, uno a reforzar, uno con un solo ítem y uno sin resolver.
  const reports = [report([4, 4], [1, 2], [0, 0]), report([1, 2], [0, 2], [0, 0]), report([1, 1], [0, 0], [0, 0]), report([0, 0], [0, 0], [0, 0])]
  const stats = topicStats(TOPICS, reports)
  it('suma por tema y ordena por dificultad', () => {
    expect(stats[0]).toMatchObject({ ok: 6, done: 7, pct: 86, errors: 1, students: 3, toReinforce: 1 })
    expect(stats[0].measures).toMatchObject({ n: 2, mean: 75, median: 75, sd: 25 })
    expect(stats[1]).toMatchObject({ ok: 1, done: 4, pct: 25, level: 'reforzar' })
    expect(byDifficulty(stats).map((t) => t.title)).toEqual(['B', 'A', 'C'])
  })
  it('clasifica a cada alumno una sola vez', () => {
    expect(studentLevels(reports).map((l) => l.value)).toEqual([1, 1, 1, 1])
    expect(groupMeasures(reports).n).toBe(2)
  })
  it('arma intervalos que incluyen el 100 y respetan los bordes', () => {
    const bins = histogram([report([0, 2]), report([1, 5]), report([3, 5]), report([4, 4]), report([1, 1])])
    expect(bins.map((b) => b.value)).toEqual([1, 1, 0, 1, 1])
  })
})

suite('reparto de errores', () => {
  const make = (...errors) => errors.map((e, i) => ({ n: i + 1, title: `T${i + 1}`, errors: e }))
  it('junta el resto sin perder errores', () => {
    const shares = errorShares(make(9, 8, 7, 6, 5, 4, 3, 2, 1))
    expect(shares).toHaveLength(6)
    expect(shares[5]).toEqual({ id: 'otros', label: 'Otros (4 temas)', value: 10 })
    expect(shares.reduce((s, x) => s + x.value, 0)).toBe(45)
  })
  it('con seis temas o menos nombra todos', () => {
    expect(errorShares(make(1, 2, 3, 4, 5, 6)).map((s) => s.id)).toEqual(['s1', 's2', 's3', 's4', 's5', 'otros'])
    expect(errorShares(make(0, 2)).map((s) => s.label)).toEqual(['T2'])
  })
})
