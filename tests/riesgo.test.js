import { describe, it, expect } from 'vitest'
import { riesgoPorAlumno, resumenRiesgo, materiasDesaprobadas, pendientesDeAlumno, LIMITE_FALTAS, LIMITE_MATERIAS } from '../src/account/riesgoLogic'

const anio = '2026'
const periods = [
  { id: 'c1', nombre: '1.er cuatrimestre', tipo: 'cuatrimestre', anio, activo: true, fechaInicio: '2026-03-01' },
  { id: 'c2', nombre: '2.º cuatrimestre', tipo: 'cuatrimestre', anio, activo: true, fechaInicio: '2026-07-20' },
  { id: 'an', nombre: 'Anual', tipo: 'anual', anio, activo: true },
]
const fin = (uid, asignaturaId, periodoId, nota, extra = {}) => ({ uid, asignaturaId, periodoId, nota, anio, ...extra })
// Una falta = un ausente en un día sin Educación Física.
const ausentes = (uid, n) => Array.from({ length: n }, (_, i) => ({ uid, fecha: `2026-04-${String(1 + (i % 28)).padStart(2, '0')}`, clase: 'A', ef: null }))
const alumno = (uid, extra = {}) => ({ uid, nombre: uid, ...extra })

describe('criterio de riesgo', () => {
  it('los límites son los de la escuela: más de 20 faltas o más de 4 materias', () => {
    expect(LIMITE_FALTAS).toBe(20)
    expect(LIMITE_MATERIAS).toBe(4)
  })
  it('materias desaprobadas: cursada sin aprobar (menos de 7) y sin recuperar; lo aprobado o sin nota no cuenta', () => {
    const finals = [
      fin('a', 'mat', 'c1', 5), // debe
      fin('a', 'len', 'c1', 8), fin('a', 'len', 'c2', 9), // aprobada
      fin('a', 'his', 'c1', 4, { int1: 7 }), // recuperó en intensificación
      fin('a', 'fis', 'c2', 3), // debe el 2.º
      fin('a', 'geo', 'c1', 3), fin('a', 'geo', 'an', 6), // el año ya está aprobado
      fin('a', 'qui', 'c1', null), // sin nota todavía
    ]
    expect(materiasDesaprobadas(finals, periods, anio).sort()).toEqual(['fis', 'mat'])
  })
  it('ignora notas de otro ciclo lectivo', () => {
    expect(materiasDesaprobadas([{ ...fin('a', 'mat', 'c1', 2), anio: '2025' }], periods, anio)).toEqual([])
  })
  it('las pendientes son las materias recursadas del plantel', () => {
    expect(pendientesDeAlumno(alumno('a'))).toBe(0)
    expect(pendientesDeAlumno(alumno('a', { recursadas: [{ materias: ['x', 'y'] }, { materias: ['z'] }] }))).toBe(3)
  })
})

describe('riesgoPorAlumno', () => {
  const base = { periods, anio, diasEF: [] }
  it('20 faltas justas no es riesgo; 21 sí', () => {
    const alumnos = [alumno('a'), alumno('b')]
    const rows = riesgoPorAlumno({ ...base, alumnos, registros: [...ausentes('a', 20), ...ausentes('b', 21)], finals: [] })
    expect(rows.find((r) => r.uid === 'a')).toMatchObject({ faltas: 20, enRiesgo: false, motivos: [] })
    expect(rows.find((r) => r.uid === 'b')).toMatchObject({ faltas: 21, enRiesgo: true, motivos: ['faltas'] })
  })
  it('suma materias del ciclo y pendientes: 4 no es riesgo, 5 sí', () => {
    const debe = (n) => Array.from({ length: n }, (_, i) => fin('a', `m${i}`, 'c1', 3))
    const cuatro = riesgoPorAlumno({ ...base, alumnos: [alumno('a', { recursadas: [{ materias: ['p1'] }] })], registros: [], finals: debe(3) })[0]
    expect(cuatro).toMatchObject({ desaprobadas: 3, pendientes: 1, materias: 4, enRiesgo: false })
    const cinco = riesgoPorAlumno({ ...base, alumnos: [alumno('a', { recursadas: [{ materias: ['p1', 'p2'] }] })], registros: [], finals: debe(3) })[0]
    expect(cinco).toMatchObject({ materias: 5, enRiesgo: true, motivos: ['materias'] })
  })
  it('un alumno con los dos motivos va primero y el resumen cuenta cada uno', () => {
    const alumnos = [alumno('a'), alumno('b', { nombre: 'Beto' }), alumno('c')]
    const finals = Array.from({ length: 5 }, (_, i) => fin('b', `m${i}`, 'c1', 2))
    const rows = riesgoPorAlumno({ ...base, alumnos, registros: [...ausentes('b', 25), ...ausentes('c', 22)], finals })
    expect(rows.map((r) => r.uid)).toEqual(['b', 'c', 'a'])
    expect(rows[0].motivos).toEqual(['faltas', 'materias'])
    expect(resumenRiesgo(rows)).toEqual({ alumnos: 3, enRiesgo: 2, porFaltas: 2, porMaterias: 1 })
  })
  it('los recursantes de materias sueltas no figuran (su asistencia es la de su curso principal)', () => {
    const rows = riesgoPorAlumno({ ...base, alumnos: [alumno('a'), alumno('r', { materias: ['mat'] })], registros: [], finals: [] })
    expect(rows.map((r) => r.uid)).toEqual(['a'])
  })
})
