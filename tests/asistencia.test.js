import { describe, it, expect } from 'vitest'
import { isDay, todayStr, fmtDay } from '../src/cursos/asistenciaLogic'
import { HERRAMIENTAS } from '../src/cursos/data'

describe('fechas compartidas de Mis cursos', () => {
  it('valida las fechas y las muestra día/mes/año', () => {
    expect(isDay('2026-12-04')).toBe(true)
    expect(isDay('2026-02-30')).toBe(false)
    expect(isDay('04/12/2026')).toBe(false)
    expect(isDay('')).toBe(false)
    expect(todayStr(new Date(2026, 11, 4))).toBe('2026-12-04')
    expect(fmtDay('2026-12-04')).toBe('04/12/2026')
    expect(fmtDay('')).toBe('—')
  })
  it('las pantallas viejas de asistencia, notas y boletín ya no figuran en Mis cursos', () => {
    const ids = HERRAMIENTAS.map((h) => h.id)
    for (const old of ['asistencia', 'notas', 'boletin']) expect(ids).not.toContain(old)
  })
})
