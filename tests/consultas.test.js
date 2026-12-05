import { describe, it, expect } from 'vitest'
import { validQuestion, validAnswer, ofGroup, pendingByGroup, MAX } from '../src/cursos/consultasLogic'

const c = (id, group, answer, day) => ({ id, group, answer, at: new Date(2026, 11, day) })
const list = [c('a', '5-A', 'ok', 3), c('b', '5-A', null, 1), c('c', '5-B', null, 2), c('d', '5-A', null, 2)]

describe('consultas', () => {
  it('no acepta vacías ni demasiado largas', () => {
    expect(validQuestion({ subject: 'Límites', text: '¿Cómo sigo?' })).toBe(true)
    expect(validQuestion({ subject: '  ', text: 'x' })).toBe(false)
    expect(validQuestion({ subject: 'x', text: 'a'.repeat(MAX.text + 1) })).toBe(false)
    expect(validAnswer('   ')).toBe(false)
  })
  it('ordena las pendientes primero y separa por curso', () => {
    expect(ofGroup(list, '5-A').map((x) => x.id)).toEqual(['d', 'b', 'a'])
    expect(pendingByGroup(list)).toEqual({ '5-A': 2, '5-B': 1 })
  })
})
