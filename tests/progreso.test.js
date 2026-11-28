import { describe, it, expect } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { topicsOf, termReport, parseRoster, missingFrom } from '../src/account/progressData'
import { activityKey, activityProgress, resetAllProgress } from '../src/shared/progress'
import { setStorageScope } from '../src/shared/storage'

const terms = COURSES.flatMap((c) => Object.values(c.sections).flatMap((s) => s.terms))
const first = COURSES[0].sections.A.terms[0]

describe('Progreso por tema', () => {
  it('los exámenes tienen sus ejercicios dentro de los temas de la práctica', () => {
    for (const t of terms) {
      const numbers = new Set(topicsOf(t).map((x) => x.n))
      for (const a of t.activities) for (const e of a.exercises) expect(numbers.has(e.n), `${a.id} ${e.n}`).toBe(true)
    }
  })

  it('suma práctica y examen y marca el tema flojo', () => {
    const [practice, exam] = first.activities
    const report = termReport(first, {
      [practice.id]: { items: { '1a': false, '1b': false, '2a': true }, pdfs: 2 },
      [exam.id]: { items: { '1a': true, '2a': true } },
    })
    expect(report.topics[0]).toMatchObject({ ok: 1, done: 3, pct: 33, level: 'reforzar' })
    expect(report.topics[1]).toMatchObject({ pct: 100, level: 'bien' })
    expect(report.topics[2].level).toBe('pocos')
    expect(report.total).toMatchObject({ ok: 3, done: 5, pct: 60 })
    expect(report.pdfs.map((p) => p.count)).toEqual([2, 0])
  })

  it('con todo resuelto el avance es 100% en todos los cuatrimestres', () => {
    for (const t of terms) {
      const all = Object.fromEntries(t.activities.map((a) => [a.id, { items: Object.fromEntries(a.exercises.flatMap((e) =>
        (e.choose ? e.choose.groups.slice(0, e.choose.k).flat() : e.items.map((i) => i.id))).map((id) => [id, true])) }]))
      expect(termReport(t, all).advance).toBe(100)
    }
  })
})

describe('Lista de alumnos', () => {
  it('lee nombre y email en cualquier orden y detecta quién no ingresó', () => {
    const { entries, skipped } = parseRoster('Pérez Ana, ANA@x.com\nluis@x.com\tGómez Luis\nsin correo', '1', 'A')
    expect(entries).toEqual([
      { email: 'ana@x.com', name: 'Pérez Ana', course: '1', section: 'A' },
      { email: 'luis@x.com', name: 'Gómez Luis', course: '1', section: 'A' },
    ])
    expect(skipped).toEqual(['sin correo'])
    expect(missingFrom(entries, [{ email: 'Ana@x.com' }]).map((r) => r.email)).toEqual(['luis@x.com'])
  })
})

describe('Dispositivo compartido', () => {
  it('cada cuenta usa sus propias claves', () => {
    setStorageScope('uno'); const a = activityKey(first.activities[0])
    setStorageScope('dos'); const b = activityKey(first.activities[0])
    setStorageScope('')
    expect(a).not.toBe(b)
  })
})

describe('Reiniciar el progreso (prueba)', () => {
  it('borra solo el avance de Intensificación de la cuenta actual', () => {
    const store = new Map()
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      key: (i) => [...store.keys()][i] ?? null,
      get length() { return store.size },
    }

    const [practice] = first.activities
    setStorageScope('ana')
    store.set(activityKey(practice), JSON.stringify({ values: { x: '1' }, checked: { '1a': true } }))
    store.set('intensificacion:v1:otra@ana', '{}')
    store.set('intensificacion:v1:x@beto', '{}')
    store.set('ingreso:estado@ana', '{}')
    store.set('theme', 'dark')

    expect(activityProgress(practice).status).not.toBe('none')
    expect(resetAllProgress()).toBe(2)
    expect(activityProgress(practice).status).toBe('none')
    expect([...store.keys()].sort()).toEqual(['ingreso:estado@ana', 'intensificacion:v1:x@beto', 'theme'])
    setStorageScope('')
  })
})
