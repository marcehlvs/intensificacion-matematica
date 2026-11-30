import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { scoreOf } from '../src/intensificacion/engine/check'
import { COURSES } from '../src/intensificacion/data/courses'
import { applyHidden } from '../src/intensificacion/data/hidden'

const ex = (n, ids, choose) => ({ n, title: `Ej ${n}`, items: ids.map((id) => ({ id })), choose })
const all = (ids, v = true) => Object.fromEntries(ids.map((id) => [id, v]))

describe('puntaje sobre 100', () => {
  const exam = [ex(1, ['1a', '1b']), ex(2, ['2a', '2b', '2c', '2d'])]
  it('cada ejercicio vale lo mismo, tenga los ítems que tenga', () => {
    expect(scoreOf(exam, all(['1a', '1b'])).score).toBe(50)
    expect(scoreOf(exam, all(['2a'])).score).toBe(13) // 12,5 redondeado
    expect(scoreOf(exam, { '1a': false, '1b': 'blanco' }).score).toBe(0)
  })
  it('en «elegí» pide solo k grupos y no suma de más', () => {
    const choose = [ex(1, ['a', 'b', 'c'], { k: 2, groups: [['a'], ['b'], ['c']] })]
    expect(scoreOf(choose, all(['b', 'c']))).toMatchObject({ score: 100, ok: 2, total: 2 })
    expect(scoreOf(choose, all(['a', 'b', 'c'])).score).toBe(100)
  })
  it('en todos los exámenes de todos los cursos: todo bien da 100 y nada da 0', () => {
    const sections = [...new Set(COURSES.flatMap((c) => Object.values(c.sections)))]
    let seen = 0
    for (const a of sections.flatMap((s) => s.terms.flatMap((t) => t.activities)).filter((x) => x.mode === 'examen').map(applyHidden)) {
      const required = a.exercises.flatMap((e) => (e.choose ? e.choose.groups.slice(0, e.choose.k).flat() : e.items.map((i) => i.id)))
      expect(scoreOf(a.exercises, all(required)).score, a.id).toBe(100)
      expect(scoreOf(a.exercises, {}).score, a.id).toBe(0)
      seen++
    }
    expect(seen).toBeGreaterThanOrEqual(10)
  })
  it('las reglas: el alumno no puede cambiar el puntaje después de creado', () => {
    const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
    const block = rules.slice(rules.indexOf('match /notas/'), rules.indexOf('// Respaldo para seguir'))
    const update = block.slice(block.indexOf('allow update'))
    expect(update).toMatch(/hasOnly\(\['seenAt'\]\)/)
    expect(update).toMatch(/hasOnly\(\['read'\]\)/)
    expect(update).not.toMatch(/'score'/)
  })
})
