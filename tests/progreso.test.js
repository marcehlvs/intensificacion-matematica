import { describe, it, expect, afterEach } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { topicsOf, termReport, parseRoster, missingFrom } from '../src/account/progressData'
import { activityKey, activityProgress, resetAllProgress } from '../src/shared/progress'
import { setStorageScope } from '../src/shared/storage'
import { applyHidden, setHiddenKeys, hiddenKey, termIdOf, DEFAULT_HIDDEN } from '../src/intensificacion/data/hidden'
import { pack, unpack } from '../src/firebase/privateMaterial'

const terms = COURSES.flatMap((c) => Object.values(c.sections).flatMap((s) => s.terms))
const first = COURSES[0].sections.A.terms[0]

describe('Progreso por tema', () => {
  it('los exámenes tienen sus ejercicios dentro de los temas de la práctica', () => {
    for (const t of terms) {
      const numbers = new Set(topicsOf(t).map((x) => x.n))
      for (const a of t.activities.map(applyHidden)) for (const e of a.exercises) expect(numbers.has(e.n), `${a.id} ${e.n}`).toBe(true)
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
  it('borra el avance y el avatar de prueba, solo de la cuenta actual', () => {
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
    store.set('avatar:5A-c2-practica@ana', '{"won":["1b"]}')
    store.set('avatar:5A-c2-practica@beto', '{"won":["1b"]}')
    store.set('avatar-pos@ana', '{"right":20,"bottom":120}')

    expect(activityProgress(practice).status).not.toBe('none')
    expect(resetAllProgress()).toBe(3)
    expect(activityProgress(practice).status).toBe('none')
    expect([...store.keys()].sort()).toEqual(['avatar-pos@ana', 'avatar:5A-c2-practica@beto', 'ingreso:estado@ana', 'intensificacion:v1:x@beto', 'theme'])
    setStorageScope('')
  })
})

describe('Ejercicios ocultos', () => {
  const five = COURSES.find((c) => c.id === '5')
  const term = five.sections.A.terms[1]
  const ids = (a) => a.exercises.map((e) => e.n)
  const exam2 = (id) => ({ id, slug: 'examen-2', mode: 'examen', title: 'Examen 2', exercises: [1, 2, 3, 4, 5, 6].map((n) => ({ n, title: `Ej ${n}`, items: [{ id: `${n}a`, fields: [] }] })) })
  const restore = () => setHiddenKeys(DEFAULT_HIDDEN)
  afterEach(restore)

  it('al comienzo rige la lista inicial: el ejercicio 4 de 5.º, 2.º cuatrimestre, oculto en práctica, Examen 1 y PDF', () => {
    const [practice, ex1] = term.activities.map(applyHidden)
    expect(ids(practice)).toEqual([1, 2, 3, 5, 6])
    expect(ids(ex1)).toEqual([1, 2, 3, 5, 6])
    expect(practice.sheet.map((e) => e.n)).toEqual([1, 2, 3, 5, 6])
    expect(topicsOf(term).map((t) => t.n)).toEqual([1, 2, 3, 5, 6])
  })

  it('5.º A y B comparten el material: se oculta en las dos', () => {
    expect(five.sections.A).toBe(five.sections.B)
  })

  it('también se saca del Examen 2 que viene de Firestore, y solo del cuatrimestre elegido', () => {
    expect(ids(applyHidden(unpack(pack(exam2('5A-c2-examen-2')))))).toEqual([1, 2, 3, 5, 6])
    expect(ids(applyHidden(exam2('5A-c1-examen-2')))).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('se puede ocultar cualquier ejercicio de cualquier curso y volver a mostrarlo', () => {
    setHiddenKeys([hiddenKey('6A-c2', 8), hiddenKey('1A-c1', 2)])
    const six = COURSES.find((c) => c.id === '6').sections.B.terms[1]
    expect(ids(applyHidden(six.activities[0]))).not.toContain(8)
    expect(ids(applyHidden(COURSES[0].sections.A.terms[0].activities[1]))).not.toContain(2)
    expect(ids(applyHidden(term.activities[0]))).toContain(4) // la lista nueva reemplaza a la inicial
    setHiddenKeys([])
    expect(ids(applyHidden(six.activities[0]))).toContain(8)
  })

  it('nunca deja un cuatrimestre sin ejercicios', () => {
    const all = term.activities[0].exercises.map((e) => hiddenKey('5A-c2', e.n))
    setHiddenKeys(all)
    expect(ids(applyHidden(term.activities[0]))).toEqual(ids(term.activities[0]))
  })

  it('las métricas ignoran el ejercicio oculto aunque haya resultados guardados', () => {
    const [practice, exam1] = term.activities
    const solved = (a) => Object.fromEntries(a.exercises.flatMap((e) => (e.choose ? e.choose.groups.slice(0, e.choose.k).flat() : e.items.map((i) => i.id))).map((id) => [id, true]))
    const saved = {
      [practice.id]: { items: { ...solved(practice), '4a': false, '4b': false } },
      [exam1.id]: { items: { ...solved(exam1), '4a': false } },
    }
    const hiddenReport = termReport(term, saved)
    expect(hiddenReport.topics.map((t) => t.n)).toEqual([1, 2, 3, 5, 6])
    expect(hiddenReport.total.pct).toBe(100)
    setHiddenKeys([])
    const shown = termReport(term, saved)
    expect(shown.topics.map((t) => t.n)).toEqual([1, 2, 3, 4, 5, 6])
    expect(shown.total.pct).toBeLessThan(100) // con el 4 visible vuelven a contar sus errores
  })

  it('en TODOS los cursos y cuatrimestres: ocultar cualquier ejercicio no rompe el avance ni las métricas', () => {
    const sections = [...new Set(COURSES.flatMap((c) => Object.values(c.sections)))]
    let checked = 0
    for (const sec of sections) for (const t of sec.terms) {
      const key = (n) => hiddenKey(termIdOf(t.activities[0].id), n)
      const solved = Object.fromEntries(t.activities.map((a) => [a.id, { items: Object.fromEntries(a.exercises.flatMap((e) => (e.choose ? e.choose.groups.slice(0, e.choose.k).flat() : e.items.map((i) => i.id))).map((id) => [id, true])) }]))
      for (const ex of t.activities[0].exercises) {
        setHiddenKeys([key(ex.n)])
        const report = termReport(t, solved)
        const where = `${t.activities[0].id} sin ej. ${ex.n}`
        expect(report.topics.map((x) => x.n), where).not.toContain(ex.n)
        expect(report.advance, where).toBe(100)
        expect(report.total.pct, where).toBe(100)
        for (const a of t.activities) {
          const p = activityProgress(a)
          expect(Number.isFinite(p.pct) && Number.isFinite(p.total), `${a.id} ${where}`).toBe(true)
          expect(applyHidden(a).exercises.some((e) => e.n === ex.n), `${a.id} ${where}`).toBe(false)
        }
        checked++
      }
    }
    expect(checked).toBeGreaterThan(40)
  })
})

describe('6.º año: los resultados de vectores se escriben entre paréntesis', () => {
  const six = COURSES.find((c) => c.id === '6').sections.B.terms[0]
  it.each(six.activities.map((a) => [a.id, a]))('%s: sin casilleros «componente x / componente y»', (_, a) => {
    const labels = a.exercises.flatMap((e) => e.items.flatMap((i) => (i.fields || []).map((f) => f.label || '')))
    expect(labels.filter((l) => /componente/i.test(l))).toEqual([])
  })
  it('la práctica pide (x ; y) en las operaciones con vectores y en el vector director', () => {
    const practice = six.activities[0]
    const get = (id) => practice.exercises.flatMap((e) => e.items).find((i) => i.id === id)
    expect(get('1a').fields.map((f) => f.kind)).toEqual(['pair', 'pair'])
    expect(get('1a').fields[0].answer).toEqual(['1', '5'])
    expect(get('2c').fields.map((f) => f.kind)).toEqual(['pair', 'select'])
    expect(get('2c').fields[0].answer).toEqual(['3', '-4'])
  })
  it('los exámenes conservan sus casilleros', () => {
    const ex = six.activities[1]
    const get = (id) => ex.exercises.flatMap((e) => e.items).find((i) => i.id === id)
    expect(get('1a').fields.map((f) => f.key)).toEqual(['1a-x0', '1a-x1'])
    expect(get('2c').fields.map((f) => f.kind)).toEqual(['select'])
  })
})

describe('Ecuaciones logarítmicas de 5.º (ejercicio 1b): resultado entero', () => {
  it.each([0, 1])('actividad %i: un único casillero «x =» con respuesta entera que verifica', (i) => {
    const activity = COURSES.find((c) => c.id === '5').sections.A.terms[1].activities[i]
    const it1b = activity.exercises[0].items.find((x) => x.id === '1b')
    expect(it1b.fields).toHaveLength(1)
    const [, base, p, q] = it1b.prompt.match(/\\log_(\d+) x - \\log_\d+\(x - (\d+)\) = \\log_\d+\(x - (\d+)\)/).map(Number)
    const x = Number(it1b.fields[0].answer)
    expect(Number.isInteger(x)).toBe(true)
    expect(x).toBeGreaterThan(Math.max(p, q))
    const log = (v) => Math.log(v) / Math.log(base)
    expect(log(x) - log(x - p)).toBeCloseTo(log(x - q) + 0.5)
  })
})
