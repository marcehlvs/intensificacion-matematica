import { describe, it, expect } from 'vitest'
import { cellKey, shiftMonth, monthEnd, gridDays, tapCell, openDay, put } from '../src/cursos/asistenciaLogic'

const day = '2026-11-03'
const uids = ['a', 'b']
const k = (u) => cellKey(day, u)

describe('grilla del mes', () => {
  it('cambia de mes y calcula el último día', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(monthEnd('2028-02')).toBe('2028-02-29')
  })
  it('suma a los días hábiles los que ya tienen asistencia', () => {
    expect(gridDays('2026-11', ['2026-11-02'], ['2026-11-07', '2026-11-02', '2026-10-30'])).toEqual(['2026-11-02', '2026-11-07'])
  })
  it('el primer toque en un día vacío pone a todos presentes', () => {
    expect(tapCell({}, {}, day, 'a', uids)).toEqual({ [k('a')]: { status: 'P', reason: '' }, [k('b')]: { status: 'P', reason: '' } })
  })
  it('después recorre P, A, T, J', () => {
    let e = tapCell({}, {}, day, 'a', uids)
    for (const status of ['A', 'T', 'J', 'P']) {
      e = tapCell(e, {}, day, 'a', uids)
      expect(e[k('a')].status).toBe(status)
    }
    expect(e[k('b')].status).toBe('P')
  })
  it('volver a lo guardado no cuenta como cambio', () => {
    const saved = { [k('a')]: { status: 'A', reason: 'gripe' } }
    expect(put({}, saved, k('a'), { status: 'A', reason: 'gripe' })).toEqual({})
    expect(tapCell({}, saved, day, 'a', uids)).toEqual({ [k('a')]: { status: 'T', reason: '' } })
  })
  it('completar un día no pisa lo guardado', () => {
    expect(Object.keys(openDay({}, { [k('a')]: { status: 'A', reason: '' } }, day, uids))).toEqual([k('b')])
  })
})
