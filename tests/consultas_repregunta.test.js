import { describe, it, expect } from 'vitest'
import { waiting, pendingByGroup, temaDesdeRuta } from '../src/cursos/consultasLogic'

describe('repregunta', () => {
  it('vuelve a quedar pendiente hasta que el docente contesta o el alumno cierra', () => {
    const c = { group: '1-A', answer: 'a', followUp: 'b' }
    expect(waiting(c)).toBe(true)
    expect(waiting({ ...c, followAnswer: 'c' })).toBe(false)
    expect(waiting({ ...c, clear: true })).toBe(false)
    expect(pendingByGroup([c])).toEqual({ '1-A': 1 })
  })
  it('el tema de la dirección se decodifica y una dirección rota no rompe', () => {
    expect(temaDesdeRuta(encodeURIComponent('Ej. 1/2 · 50%'))).toBe('Ej. 1/2 · 50%')
    expect(temaDesdeRuta('%E0%A4%A')).toBe('')
  })
})
