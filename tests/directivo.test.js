// Vistas del directivo: faltas del boletín y notas finales (solo lectura).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { termOf, faltasPorAlumno, resumenFaltas, notasMatriz, conteoValoraciones } from '../src/account/directivoLogic'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
const EF = [1, 5] // lunes y viernes
const alumnos = [{ uid: 'b', nombre: 'Zoe' }, { uid: 'a', nombre: 'Ana' }, { uid: 'c', nombre: 'Cami' }]
const regs = [
  { uid: 'a', fecha: '2026-03-09', clase: 'P', ef: 'A' }, // lunes con EF: 1/2 (1.º)
  { uid: 'a', fecha: '2026-03-10', clase: 'T', ef: null }, // martes: 1/4 (1.º)
  { uid: 'a', fecha: '2026-08-07', clase: 'T', ef: 'A' }, // viernes con EF: 3/4 (2.º)
  { uid: 'b', fecha: '2026-03-11', clase: 'A', ef: null }, // miércoles: 1 (1.º)
  { uid: 'b', fecha: '2025-03-11', clase: 'A', ef: null }, // otro año: no cuenta
]

describe('cuatrimestre de una fecha', () => {
  it('marzo a junio es el 1.º; julio a diciembre, el 2.º; enero y febrero, ninguno', () => {
    expect(termOf('2026-03-01')).toBe(1); expect(termOf('2026-06-30')).toBe(1)
    expect(termOf('2026-07-01')).toBe(2); expect(termOf('2026-12-15')).toBe(2)
    expect(termOf('2026-02-10')).toBe(0); expect(termOf('mal')).toBe(0)
  })
})

describe('faltas por alumno', () => {
  const rows = faltasPorAlumno(alumnos, regs, EF, '2026')
  it('una fila por alumno del plantel, ordenada por nombre, aunque no tenga faltas', () => {
    expect(rows.map((r) => r.nombre)).toEqual(['Ana', 'Cami', 'Zoe'])
    expect(rows.find((r) => r.uid === 'c')).toMatchObject({ t1: 0, t2: 0, total: 0, dias: 0, presentismo: 100 })
  })
  it('suma por cuatrimestre con la regla de Educación Física', () => {
    expect(rows.find((r) => r.uid === 'a')).toMatchObject({ t1: 0.75, t2: 0.75, total: 1.5, dias: 3 })
  })
  it('solo cuenta el año pedido', () => {
    expect(rows.find((r) => r.uid === 'b')).toMatchObject({ t1: 1, total: 1, dias: 1 })
    expect(faltasPorAlumno(alumnos, regs, EF, '2025').find((r) => r.uid === 'b').total).toBe(1)
  })
  it('el resumen del curso suma y promedia', () => {
    expect(resumenFaltas(rows)).toEqual({ alumnos: 3, conDatos: 2, total: 2.5, promedio: 2.5 / 3 })
    expect(resumenFaltas([])).toEqual({ alumnos: 0, conDatos: 0, total: 0, promedio: 0 })
  })
})

describe('notas finales', () => {
  const periods = [
    { id: '2026_anual', nombre: 'Anual', tipo: 'anual', anio: '2026', activo: true },
    { id: '2026_c2', nombre: '2.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', fechaInicio: '2026-07-20', activo: true },
    { id: '2026_c1', nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', fechaInicio: '2026-03-02', activo: true },
    { id: '2026_t1', nombre: '1.º Trimestre', tipo: 'trimestre', anio: '2026', activo: true },
    { id: '2026_viejo', nombre: 'Viejo', tipo: 'cuatrimestre', anio: '2026', activo: false },
  ]
  const subjects = [{ id: 'mat', nombre: 'Matemática' }, { id: 'len', nombre: 'Lengua' }]
  const finals = [
    { anio: '2026', uid: 'a', asignaturaId: 'mat', periodoId: '2026_c1', nota: 8, valoracion: 'TEA', dic: null, feb: null },
    { anio: '2026', uid: 'a', asignaturaId: 'mat', periodoId: '2026_c2', nota: 6, valoracion: 'TEP', dic: null, feb: null },
    { anio: '2026', uid: 'a', asignaturaId: 'mat', periodoId: '2026_anual', nota: null, valoracion: null, dic: 7, feb: null },
    { anio: '2026', uid: 'a', asignaturaId: 'len', periodoId: '2026_c1', nota: 9, valoracion: 'TEA', dic: null, feb: null },
    { anio: '2026', uid: 'b', asignaturaId: 'mat', periodoId: '2026_viejo', nota: 4, valoracion: null, dic: null, feb: null },
    { anio: '2025', uid: 'b', asignaturaId: 'mat', periodoId: '2026_c1', nota: 4, valoracion: null, dic: null, feb: null },
  ]
  const m = notasMatriz(finals, periods, subjects, alumnos, '2026')
  it('columnas: cuatrimestres por fecha y el año al final; sin trimestres ni periodos de baja', () => {
    expect(m.columns.map((c) => c.id)).toEqual(['2026_c1', '2026_c2', '2026_anual'])
  })
  it('una fila por alumno y materia con algo cargado, con su nombre y la materia', () => {
    expect(m.rows.map((r) => `${r.nombre}|${r.asignatura}`)).toEqual(['Ana|Lengua', 'Ana|Matemática'])
    expect(m.rows[1].cells['2026_c1']).toEqual({ nota: 8, valoracion: 'TEA', dic: null, feb: null })
    expect(m.rows[1].cells['2026_anual'].dic).toBe(7)
  })
  it('cuenta las valoraciones de un periodo', () => {
    expect(conteoValoraciones(finals, '2026_c1')).toEqual({ TEA: 2, TEP: 0, TED: 0 })
  })
})

describe('la pantalla del directivo no escribe nada', () => {
  it('solo lee y las reglas no le dan escritura en faltas ni notas', () => {
    const screen = read('../src/account/Directivo.jsx')
    expect(screen).not.toMatch(/\.(save|set|delete|remove|assign)[A-Z]/)
    const rules = read('../firestore.rules')
    const faltas = rules.slice(rules.indexOf('match /asistenciaBoletin/{id}'), rules.indexOf('// Lista de alumnos esperados.'))
    expect(faltas).not.toMatch(/allow (create|update|delete)[^;]*isDirective|allow (create|update|delete)[^;]*isStaff/)
    const finals = rules.slice(rules.indexOf('match /notasFinales/{id}'), rules.indexOf('match /solicitudesNotas'))
    expect(finals).not.toMatch(/allow (create|update|delete)[^;]*isDirective/)
  })
  it('el rol directivo sigue apagado y la app lo manda a su pantalla', () => {
    expect(read('../src/App.jsx')).toContain("directivo: 'directivo'")
    expect(read('../src/account/roles.js')).toMatch(/id: 'directivo', label: 'Directivo', enabled: false/)
  })
})
