import { describe, it, expect } from 'vitest'
import { validPending, pendingRows, owed } from '../src/cursos/pendientesLogic'

const p = (year, approvedOn = '', note = '') => ({ year, approvedOn, note })

describe('materias pendientes', () => {
  it('revisa año, fecha y observación', () => {
    expect(validPending(p('2'))).toBe(true)
    expect(validPending(p('2', '2026-12-10'))).toBe(true)
    for (const bad of [p('7'), p('2', '10/12/2026'), p('2', '', 'x'.repeat(201))]) expect(validPending(bad)).toBe(false)
  })
  it('en el boletín van primero las que debe', () => {
    const list = [p('3', '2026-12-10'), p('1'), p('2')]
    expect(owed(list)).toBe(2)
    expect(pendingRows(list).map((r) => `${r.subject} ${r.state} ${r.date}`.trim()))
      .toEqual(['Matemática 2° Pendiente', 'Matemática 1° Pendiente', 'Matemática 3° Aprobada 10/12/2026'])
  })
})
