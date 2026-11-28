import { describe, it, expect } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { termReport, extraText } from '../src/account/progressData'
import { topicStats, studentLevels } from '../src/account/stats'
import { itemResult } from '../src/intensificacion/engine/check'

const term = COURSES[0].sections.A.terms[0]
const [practice, exam] = term.activities
const item = { id: 'z', fields: [{ key: 'z-0', kind: 'num', answer: '4' }] }

describe('qué se registra de cada ítem', () => {
  it('distingue bien, mal, sin responder y con ayuda', () => {
    expect(itemResult(item, { 'z-0': '4' })).toBe(true)
    expect(itemResult(item, { 'z-0': '5' })).toBe(false)
    expect(itemResult(item, { 'z-0': '  ' })).toBe('blanco')
    expect(itemResult(item, {})).toBe('blanco')
    expect(itemResult(item, { 'z-0': '4' }, true)).toBe('ayuda')
  })
})

describe('cálculo con ayuda y sin responder', () => {
  const progress = {
    [practice.id]: { items: { '1a': 'ayuda', '1b': true, '2a': false } },
    [exam.id]: { items: { '1a': 'blanco', '1b': false, '2a': true } },
  }
  it('no entran en el porcentaje y se cuentan aparte', () => {
    const r = termReport(term, progress)
    expect(r.topics[0]).toMatchObject({ ok: 1, done: 2, pct: 50, helped: 1, blank: 1 })
    expect(r.total).toMatchObject({ ok: 2, done: 4, helped: 1, blank: 1 })
    expect(extraText(r.topics[0])).toBe('1 con ayuda · 1 sin responder')
  })
  it('el filtro separa práctica de exámenes', () => {
    expect(termReport(term, progress, [], 'practica').total).toMatchObject({ ok: 1, done: 2, helped: 1, blank: 0 })
    expect(termReport(term, progress, [], 'examenes').total).toMatchObject({ ok: 1, done: 2, helped: 0, blank: 1 })
  })
  it('un examen en blanco no suma errores ni avance, pero queda visible', () => {
    const r = termReport(term, { [exam.id]: { items: { '1a': 'blanco', '1b': 'blanco' } } })
    expect(r.advance).toBe(0)
    expect(topicStats(r.topics, [r])[0]).toMatchObject({ errors: 0, done: 0, blank: 2 })
    expect(studentLevels([r]).map((l) => l.value)).toEqual([0, 0, 1, 0])
  })
})
