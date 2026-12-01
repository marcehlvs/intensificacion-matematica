import { describe, it, expect } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { isFieldOk, fieldsOf, parseNumber } from '../src/intensificacion/engine/check'

// Quien copia de la calculadora escribe «5.196»; en la escuela se escribe «5,196». Las dos deben valer.
describe('punto decimal en las respuestas', () => {
  it('acepta coma y punto cuando la respuesta es decimal', () => {
    const num = { kind: 'num', answer: 1.718, tol: 0.001 }
    expect(isFieldOk(num, '1,718')).toBe(true)
    expect(isFieldOk(num, '1.718')).toBe(true)
    expect(isFieldOk({ kind: 'num', answer: '3.464', tol: 0.001 }, '3.464')).toBe(true)
    expect(isFieldOk({ kind: 'num', answer: '3.464', tol: 0.001 }, '3,464')).toBe(true)
    expect(isFieldOk({ kind: 'num', answer: '3.464', tol: 0.001 }, '3464')).toBe(false)
  })

  it('complejos, pares, científica y conjuntos', () => {
    const z = { kind: 'complex', answer: ['5.196', '3'], tol: 0.001 }
    for (const t of ['5,196 + 3i', '5.196 + 3i', '5.196+3i']) expect(isFieldOk(z, t)).toBe(true)
    expect(isFieldOk({ kind: 'pair', answer: ['1.732', '2'], tol: 0.001 }, '(1.732 ; 2)')).toBe(true)
    expect(isFieldOk({ kind: 'polar', answer: ['3.464', '30'], tol: 0.001 }, ['3.464', '30'])).toBe(true)
    expect(isFieldOk({ kind: 'numset', answer: ['1.414', '-1.414'], tol: 0.001 }, '-1.414; 1.414')).toBe(true)
    expect(isFieldOk({ kind: 'limit', answer: '2.718', tol: 0.001 }, '2.718')).toBe(true)
    expect(isFieldOk({ kind: 'interval', answer: '(-∞ ; 1.414]' }, '(-∞ ; 1.414]')).toBe(true)
  })

  it('los miles siguen siendo miles cuando la respuesta es entera', () => {
    expect(parseNumber('1.250', 1250)).toBe(1250)
    expect(parseNumber('1.250')).toBe(1250)
    expect(parseNumber('3.902,35')).toBe(3902.35)
    expect(isFieldOk({ kind: 'num', answer: '1250' }, '1.250')).toBe(true)
    expect(isFieldOk({ kind: 'num', answer: '1250' }, '1,250')).toBe(false)
  })

  it('en todo el material, las respuestas decimales valen escritas con coma y con punto', () => {
    const acts = [...new Set(COURSES.flatMap((c) => Object.values(c.sections)))].flatMap((s) => s.terms.flatMap((t) => t.activities))
    const failed = []
    for (const a of acts) for (const e of a.exercises) for (const i of e.items) for (const f of fieldsOf(i)) {
      if (!['num', undefined].includes(f.kind) || f.answer === undefined || Number.isInteger(Number(f.answer)) || Number.isNaN(Number(f.answer))) continue
      for (const t of [String(f.answer), String(f.answer).replace('.', ',')]) if (!isFieldOk(f, t)) failed.push(`${a.id} ${f.key} ${t}`)
    }
    expect(failed).toEqual([])
  })
})

describe('6.º no muestra la respuesta correcta', () => {
  it('las actividades de 6.º tienen el prefijo que usa la pantalla para ocultarla', () => {
    const six = COURSES.find((c) => c.id === '6')
    const ids = Object.values(six.sections).flatMap((s) => s.terms.flatMap((t) => t.activities.map((a) => a.id)))
    expect(ids.length).toBeGreaterThan(0)
    expect(ids.every((id) => id.startsWith('6A-'))).toBe(true)
  })
})
