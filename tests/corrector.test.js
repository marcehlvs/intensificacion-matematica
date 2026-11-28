import { describe, it, expect } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { isFieldOk, fieldsOf, parseNumber, factorText } from '../src/intensificacion/engine/check'

const activities = [...new Set(COURSES.flatMap((c) => Object.values(c.sections)))]
  .flatMap((s) => s.terms.flatMap((t) => t.activities))

// Escribe la respuesta correcta de un casillero como la cargaría un alumno.
// Devuelve undefined en los tipos que se responden tocando un gráfico.
function typed(f) {
  const a = f.answer
  switch (f.kind) {
    case 'pair': return `(${a[0]} ; ${a[1]})`
    case 'complex': return `${a[0]} + ${a[1]}i`.replace('+ -', '- ')
    case 'polar': case 'sci': return a.map(String)
    case 'surd': return `${a[0]}√${a[1]}`
    case 'surdfrac': return `(${a[0]}+√${a[1]})/${a[2]}`
    case 'factor': return factorText(a)
    case 'angle': return a.map(String)
    case 'numset': return a === '∅' ? '∅' : a.join(';')
    case 'exprset': return String(a)
    case 'line': case 'lines': case 'ray': case 'point': case 'conj': return undefined
    default: return a === undefined ? undefined : String(a)
  }
}

describe('Intensificación', () => {
  it.each(activities.map((a) => [a.id, a]))('%s: el corrector acepta las respuestas cargadas', (_, activity) => {
    const failed = []
    for (const e of activity.exercises) for (const item of e.items) for (const f of fieldsOf(item)) {
      const value = typed(f)
      if (value !== undefined && !isFieldOk(f, value)) failed.push(`${item.id} ${f.kind} «${value}»`)
      if (isFieldOk(f, '')) failed.push(`${item.id} ${f.kind} acepta una respuesta vacía`)
    }
    expect(failed).toEqual([])
  })

  it('entiende los números escritos en formato argentino', () => {
    expect(parseNumber('3.902,35')).toBeCloseTo(3902.35)
    expect(parseNumber('1.500')).toBe(1500)
    expect(parseNumber('23/12')).toBeCloseTo(23 / 12)
    expect(parseNumber('abc')).toBeNull()
    expect(parseNumber('1/0')).toBeNull()
  })

  it('acepta expresiones equivalentes y rechaza errores', () => {
    const f = { kind: 'expr', answer: '6*x^3-2*x' }
    expect(isFieldOk(f, '2x(3x^2-1)')).toBe(true)
    expect(isFieldOk(f, '6x³ − 2x')).toBe(true)
    expect(isFieldOk(f, '6x^3+2x')).toBe(false)
  })
})

describe('Cursos', () => {
  const sections = Object.fromEntries(COURSES.map((c) => [c.id, Object.keys(c.sections).join('')]))
  it('tiene las secciones que se dictan', () => {
    expect(sections).toEqual({ 1: 'A', 2: 'A', 3: 'A', 5: 'AB', 6: 'B' })
  })
})
