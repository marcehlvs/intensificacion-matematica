import { describe, it, expect } from 'vitest'
import { schoolDays, schoolDayList, termRange, termDays, dayKind, weekdayName, isWeekend, validCalendar, emptyCalendar } from '../src/cursos/calendarioLogic'

const cal = (patch = {}) => ({ ...emptyCalendar('2026'), ...patch })
const holiday = { date: '2026-04-09', name: 'Feriado de prueba' }

describe('calendario escolar', () => {
  it('conoce los días de la semana y los fines de semana', () => {
    expect(weekdayName('2026-04-06')).toBe('lunes')
    expect(weekdayName('2026-12-05')).toBe('sábado')
    expect(isWeekend('2026-12-05')).toBe(true)
    expect(isWeekend('2026-12-04')).toBe(false)
  })
  it('cuenta de lunes a viernes, sin feriados, con los dos extremos incluidos', () => {
    expect(schoolDays('2026-04-06', '2026-04-12')).toBe(5)
    expect(schoolDays('2026-04-06', '2026-04-12', [holiday])).toBe(4)
    expect(schoolDays('2026-04-06', '2026-04-06')).toBe(1)
    expect(schoolDays('2026-04-04', '2026-04-05')).toBe(0)
    expect(schoolDays('2026-04-10', '2026-04-06')).toBe(0)
    expect(schoolDayList('2026-04-08', '2026-04-13', [holiday])).toEqual(['2026-04-08', '2026-04-10', '2026-04-13'])
  })
  it('un feriado que cae en fin de semana no descuenta nada', () => {
    expect(schoolDays('2026-04-06', '2026-04-12', [{ date: '2026-04-11', name: 'Sábado' }])).toBe(5)
  })
  it('un cuatrimestre sin las dos fechas (o al revés) no tiene calendario', () => {
    expect(termRange(cal(), 1)).toBe(null)
    expect(termDays(cal(), 1)).toBe(null)
    expect(termRange(cal({ t1: { from: '2026-04-10', to: '2026-04-06' } }), 1)).toBe(null)
    expect(termDays(cal({ t1: { from: '2026-04-06', to: '2026-04-10' }, holidays: [holiday] }), 1)).toBe(4)
  })
  it('avisa si el día es fin de semana o feriado', () => {
    expect(dayKind('2026-12-05', cal()).text).toBe('Es sábado.')
    expect(dayKind('2026-04-09', cal({ holidays: [holiday] }))).toEqual({ kind: 'holiday', text: 'Es feriado: Feriado de prueba.' })
    expect(dayKind('2026-04-08', cal({ holidays: [holiday] })).kind).toBe('ok')
    expect(dayKind('', cal()).kind).toBe('none')
  })
  it('revisa el calendario antes de guardarlo', () => {
    expect(validCalendar(cal())).toBe(null)
    expect(validCalendar(cal({ t1: { from: '2026-03-02', to: '2026-06-30' }, t2: { from: '2026-07-20', to: '2026-12-18' }, holidays: [holiday] }))).toBe(null)
    expect(validCalendar(cal({ t1: { from: '2026-03-02', to: '' } }))).toMatch(/1\.º cuatrimestre.*inicio y el fin/)
    expect(validCalendar(cal({ t2: { from: '2026-09-01', to: '2026-08-01' } }))).toMatch(/2\.º cuatrimestre.*anterior/)
    expect(validCalendar(cal({ t1: { from: '2025-03-02', to: '2025-06-30' } }))).toMatch(/de 2026/)
    expect(validCalendar(cal({ t1: { from: '2026-03-02', to: '2026-08-01' }, t2: { from: '2026-07-20', to: '2026-12-18' } }))).toMatch(/terminar antes/)
    expect(validCalendar(cal({ holidays: [holiday, holiday] }))).toMatch(/repetido/)
    expect(validCalendar(cal({ holidays: [{ date: '2025-04-09', name: 'Otro año' }] }))).toMatch(/de 2026/)
    expect(validCalendar(cal({ holidays: [{ date: '2026-04-09', name: '  ' }] }))).toMatch(/nombre/)
  })
})
