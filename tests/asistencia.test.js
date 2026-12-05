import { describe, it, expect } from 'vitest'
import { STATES, isDay, todayStr, fmtDay, validEntry, takesReason, term, absences, summarize, fmtAbs, byDateDesc } from '../src/cursos/asistenciaLogic'
import { HERRAMIENTAS } from '../src/cursos/data'

describe('asistencia', () => {
  it('tiene presente, ausente, tarde y justificado', () => {
    expect(STATES.map((s) => s.id)).toEqual(['P', 'A', 'T', 'J'])
    expect(STATES.map((s) => s.label)).toEqual(['Presente', 'Ausente', 'Tarde', 'Justificado'])
  })
  it('ausente y justificado valen 1 falta; tarde, un cuarto; presente, nada', () => {
    const day = (status) => [{ date: '2026-08-10', status }]
    expect(absences(day('A'))).toBe(1)
    expect(absences(day('J'))).toBe(1)
    expect(absences(day('T'))).toBe(0.25)
    expect(absences(day('P'))).toBe(0)
    expect(absences([...day('T'), ...day('T'), ...day('T'), ...day('T')])).toBe(1)
  })
  it('separa los cuatrimestres: marzo a junio y julio a diciembre', () => {
    expect(term('2026-03-02')).toBe(1)
    expect(term('2026-06-30')).toBe(1)
    expect(term('2026-07-01')).toBe(2)
    expect(term('2026-12-04')).toBe(2)
    const s = summarize([
      { date: '2026-04-10', status: 'A' }, { date: '2026-05-11', status: 'T' }, { date: '2026-05-12', status: 'P' },
      { date: '2026-08-03', status: 'J' }, { date: '2026-11-20', status: 'T' },
    ])
    expect(s).toEqual({ counts: { P: 1, A: 1, T: 2, J: 1 }, t1: 1.25, t2: 1.25, total: 2.5 })
  })
  it('el justificado necesita motivo y solo ausente o justificado lo admiten', () => {
    expect(validEntry({ status: 'J', reason: '' })).toBe(false)
    expect(validEntry({ status: 'J', reason: '  ' })).toBe(false)
    expect(validEntry({ status: 'J', reason: 'Turno médico' })).toBe(true)
    expect(validEntry({ status: 'A', reason: '' })).toBe(true)
    expect(validEntry({ status: 'A', reason: 'No avisó' })).toBe(true)
    expect(validEntry({ status: 'T', reason: 'Llegó tarde' })).toBe(false)
    expect(validEntry({ status: 'P', reason: '' })).toBe(true)
    expect(validEntry({ status: 'X', reason: '' })).toBe(false)
    expect(validEntry({ status: 'A', reason: 'x'.repeat(201) })).toBe(false)
    expect(takesReason('J') && takesReason('A') && !takesReason('T') && !takesReason('P')).toBe(true)
  })
  it('valida las fechas y las muestra día/mes/año', () => {
    expect(isDay('2026-12-04')).toBe(true)
    expect(isDay('2026-02-30')).toBe(false)
    expect(isDay('04/12/2026')).toBe(false)
    expect(isDay('')).toBe(false)
    expect(todayStr(new Date(2026, 11, 4))).toBe('2026-12-04')
    expect(fmtDay('2026-12-04')).toBe('04/12/2026')
  })
  it('muestra las fracciones con coma y ordena lo más nuevo arriba', () => {
    expect(fmtAbs(1.25)).toBe('1,25')
    expect(fmtAbs(3)).toBe('3')
    expect(['2026-05-01', '2026-06-01'].map((date) => ({ date })).sort(byDateDesc).map((r) => r.date)).toEqual(['2026-06-01', '2026-05-01'])
  })
  it('la herramienta está habilitada en Mis cursos', () => {
    expect(HERRAMIENTAS.find((h) => h.id === 'asistencia').ready).toBe(true)
  })
})
