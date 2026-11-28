import { describe, it, expect } from 'vitest'
import { EXAMS, withoutExam } from '../src/ingreso/exams'
import { statsFor, weakSections } from '../src/ingreso/statsData'

describe('Examen de ingreso', () => {
  it.each(EXAMS.map((e) => [e.label, e]))('%s suma 100 puntos y sus respuestas existen', (_, e) => {
    expect(e.questions.reduce((t, q) => t + q.pts, 0)).toBe(100)
    for (const q of e.questions) expect(q.options[q.answer]).toBeDefined()
  })

  it('no repite identificadores entre exámenes', () => {
    const ids = EXAMS.flatMap((e) => e.questions.map((q) => String(q.id)))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('al borrar un examen conserva las respuestas de los otros', () => {
    const [one, two] = EXAMS
    const answers = { [one.questions[0].id]: 0, [two.questions[0].id]: 1 }
    expect(withoutExam(answers, one.questions)).toEqual({ [two.questions[0].id]: 1 })
  })

  it('no mezcla las estadísticas de distintos exámenes', () => {
    const log = [
      ...Array(3).fill({ src: 'examen2', sec: 2, ok: false }),
      ...Array(3).fill({ src: 'examen', sec: 2, ok: true }),
      { src: 'practica', sec: 2, ok: true },
    ]
    const second = statsFor(log, 'examen2', EXAMS[1].sections)
    expect(second.per[2]).toEqual({ n: 3, ok: 0 })
    expect(weakSections(second.per)).toEqual([2])
    expect(statsFor(log, 'examen', EXAMS[0].sections).per[2]).toEqual({ n: 4, ok: 4 })
  })
})
