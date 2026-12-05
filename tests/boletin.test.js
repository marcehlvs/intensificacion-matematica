import { describe, it, expect } from 'vitest'
import { boletinOf, fmtFraction } from '../src/cursos/boletinLogic'
import { emptyDoc } from '../src/cursos/notasLogic'

const curso = { course: '3', section: 'A' }
const student = { name: 'Díaz Ana' }
const doc = { ...emptyDoc(), tipo: 'C', t1: { g: [8, 9], manual: null, prelim: 'TEA', inten: null }, t2: { g: [7], manual: null, prelim: 'TEP', inten: null }, dic: null, feb: 7 }
const rec = (date, status) => ({ date, status })

describe('boletín (RITE)', () => {
  it('escribe las faltas como fracción', () => {
    expect(fmtFraction(0)).toBe('0')
    expect(fmtFraction(0.25)).toBe('¼')
    expect(fmtFraction(0.5)).toBe('½')
    expect(fmtFraction(3.25)).toBe('3 ¼')
    expect(fmtFraction(2)).toBe('2')
    expect(fmtFraction(1.1)).toBe('1,1')
  })
  it('arma la fila de la materia con tipo, valoraciones, calificaciones, intensificación y final', () => {
    const b = boletinOf({ year: '2026', student, curso, doc, records: [], school: { school: 'Escuela 1', district: 'Quilmes', shift: 'Mañana' } })
    expect(b).toMatchObject({ name: 'Díaz Ana', school: 'Escuela 1', district: 'Quilmes', shift: 'Mañana', level: '3°', section: 'A', year: '2026' })
    expect(b.row).toEqual({ tipo: 'C', subject: 'Matemática', val1: 'TEA', cal1: '8,5', val2: 'TEP', cal2: '7', dic: '', feb: '7', final: '7,75', obs1: '', obs2: '' })
  })
  const calendar = {
    year: '2026',
    t1: { from: '2026-04-06', to: '2026-04-10' }, t2: { from: '2026-08-03', to: '2026-08-14' },
    holidays: [{ date: '2026-04-09', name: 'Feriado de prueba' }],
  }
  const records = [
    rec('2026-03-10', 'A'), rec('2026-04-06', 'A'), rec('2026-04-07', 'T'), rec('2026-04-08', 'P'),
    rec('2026-08-03', 'J'), rec('2026-08-04', 'T'), rec('2025-09-01', 'A'),
  ]
  it('los días hábiles salen del calendario (lunes a viernes sin feriados), no de los días con asistencia', () => {
    const b = boletinOf({ year: '2026', student, curso, doc, records, calendar })
    expect(b.days).toEqual({ t1: '4', t2: '10', total: '14' })
  })
  it('las inasistencias cuentan solo dentro de las fechas del cuatrimestre', () => {
    const b = boletinOf({ year: '2026', student, curso, doc, records, calendar })
    expect(b.absences).toEqual({ t1: '1 ¼', t2: '1 ¼', total: '2 ½' })
  })
  it('sin calendario deja los días hábiles en blanco y las faltas se cuentan por mes (marzo a junio y julio a diciembre)', () => {
    const b = boletinOf({ year: '2026', student, curso, doc, records })
    expect(b.days).toEqual({ t1: '', t2: '', total: '' })
    expect(b.absences).toEqual({ t1: '2 ¼', t2: '1 ¼', total: '3 ½' })
  })
  it('con calendario pero sin asistencia muestra 0 faltas; sin ninguno, en blanco', () => {
    expect(boletinOf({ year: '2026', student, curso, doc, records: [], calendar }).absences).toEqual({ t1: '0', t2: '0', total: '0' })
    expect(boletinOf({ year: '2026', student, curso, doc, records: [] }).absences).toEqual({ t1: '', t2: '', total: '' })
  })
})
