import { describe, it, expect } from 'vitest'
import { limPasos } from '../src/intensificacion/data/builders6'
import { isOpen, isItemOk } from '../src/intensificacion/engine/check'

const steps = [
  { from: 'A', to: 'B', prop: 'Límite de una raíz' },
  { from: 'B', to: 'C', prop: 'Límite de una suma' },
]
const item = limPasos('5c', 'L', steps, '3')
const [s1, s2, fin] = item.fields

describe('Propiedades paso a paso', () => {
  it('al comienzo solo se ve el paso 1 y no avisa el resultado', () => {
    expect(isOpen(item, s1, {})).toBe(true)
    expect(isOpen(item, s2, {})).toBe(false)
    expect(isOpen(item, fin, {})).toBe(false)
    expect(s1.lead).toBeUndefined()
  })
  it('en la práctica se abre el siguiente solo al acertar', () => {
    expect(isOpen(item, s2, { [s1.key]: 'Límite de una suma' })).toBe(false)
    expect(isOpen(item, s2, { [s1.key]: 'Límite de una raíz' })).toBe(true)
    expect(isOpen(item, fin, { [s1.key]: 'Límite de una raíz' })).toBe(false)
    expect(isOpen(item, fin, { [s1.key]: 'Límite de una raíz', [s2.key]: 'Límite de una suma' })).toBe(true)
  })
  it('en el examen se abre al responder, acierte o no, y al corregir se ve todo', () => {
    expect(isOpen(item, s2, { [s1.key]: 'Límite de un producto' }, { exam: true })).toBe(true)
    expect(isOpen(item, s2, {}, { exam: true })).toBe(false)
    expect(isOpen(item, fin, {}, { exam: true, submitted: true })).toBe(true)
  })
  it('el resultado de cada paso se muestra en el campo siguiente', () => {
    expect(s2.lead).toContain('B')
    expect(fin.lead).toContain('C')
    expect(isItemOk(item, { [s1.key]: steps[0].prop, [s2.key]: steps[1].prop, [fin.key]: '3' })).toBe(true)
  })
})
