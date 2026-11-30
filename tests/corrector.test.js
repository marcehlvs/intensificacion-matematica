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

describe('Formas equivalentes de escribir una respuesta', () => {
  const find = (id, itemId) => activities.find((a) => a.id === id).exercises.flatMap((e) => e.items).find((i) => i.id === itemId)

  it('probabilidad: acepta la fracción y el decimal redondeado a tres cifras', () => {
    const f = fieldsOf(find('5A-c2-examen-1', '6g')).at(-1)
    for (const ok of ['5/14', '10/28', '0,357', '0.3571']) expect(isFieldOk(f, ok), ok).toBe(true)
    for (const bad of ['0,36', '0,35', '5/8']) expect(isFieldOk(f, bad), bad).toBe(false)
  })

  it('raíz en una fracción: los sumandos van en cualquier orden', () => {
    const f = { kind: 'surdfrac', answer: [9, 33, 4] }
    for (const ok of ['(9+√33)/4', '(√33+9)/4']) expect(isFieldOk(f, ok), ok).toBe(true)
    for (const bad of ['(9-√33)/4', '(√9+33)/4']) expect(isFieldOk(f, bad), bad).toBe(false)
    expect(isFieldOk({ kind: 'surdfrac', answer: [-9, 33, 4] }, '(√33−9)/4')).toBe(true)
  })

  it('acepta ln|x| con barras', () => {
    const f = { kind: 'expr', antiderivative: true, answer: '3*sin(x)+2*e^x-ln|x|' }
    for (const ok of ['3sen(x)+2e^x-ln|x|', '3 sen x + 2e^x − ln|x| + C', '3sen(x)+2e^x-ln(x)', '3sen(x)+2e^x-ln(|x|)']) expect(isFieldOk(f, ok), ok).toBe(true)
    for (const bad of ['3sen(x)+2e^x+ln|x|', '3sen(x)+2e^x-|x|']) expect(isFieldOk(f, bad), bad).toBe(false)
    expect(isFieldOk({ kind: 'expr', answer: 'abs(x-1)', points: [-2, -1, 0.5, 2, 3, 4] }, '|x−1|')).toBe(true)
    expect(isFieldOk({ kind: 'expr', answer: '2*abs(x)', points: [-2, -1, 0.5, 2, 3, 4] }, '2|x|')).toBe(true)
  })

  it('integral definida: acepta el valor exacto y el redondeado', () => {
    const f = fieldsOf(find('6A-c2-practica', '8f')).at(-1)
    for (const ok of ['e-1', 'e − 1', '-1+e', '1,72']) expect(isFieldOk(f, ok), ok).toBe(true)
    for (const bad of ['e', 'e+1', '1,7', 'x+e-1']) expect(isFieldOk(f, bad), bad).toBe(false)
  })
})
