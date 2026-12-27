// Docente de una materia: periodos estándar, nota final y valoración, y faltas de su materia (no van al boletín).
import { fuenteBackend } from './fuentes'
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { standardPeriods, missingPeriods, cuatrimestres, parseNota, parseSueltas, noteDocs, noteDocId, faltaMateria, totalFaltasMateria, subjectAbsenceId , parseCeldas, casilleros } from '../src/account/docenteLogic'
import { docentesDelCurso } from '../src/account/estructuraLogic'
import { checkPeriod } from '../src/account/periodosLogic'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

describe('periodos estándar', () => {
  const list = standardPeriods('2026')
  it('el año y sus dos cuatrimestres, el padre primero y todos válidos', () => {
    expect(list.map((p) => p.id)).toEqual(['2026_anual', '2026_1-cuatrimestre', '2026_2-cuatrimestre'])
    expect(list[0].padreId).toBeNull(); expect(list[1].padreId).toBe('2026_anual')
    list.forEach((p, i) => expect(checkPeriod({ ...p, editing: true }, list.slice(0, i))).toBe(''))
  })
  it('solo propone los que faltan', () => {
    expect(missingPeriods('2026', []).length).toBe(3)
    expect(missingPeriods('2026', [{ id: '2026_anual' }]).map((p) => p.nombre)).toEqual(['1.º Cuatrimestre', '2.º Cuatrimestre'])
    expect(missingPeriods('2026', list)).toEqual([])
  })
  it('los cuatrimestres del año, sin el anual ni los de otro año o de baja', () => {
    const ps = [...list, { id: '2025_c', nombre: 'x', tipo: 'cuatrimestre', anio: '2025', activo: true }, { id: '2026_baja', nombre: 'Baja', tipo: 'cuatrimestre', anio: '2026', activo: false }]
    expect(cuatrimestres(ps, '2026').map((p) => p.id)).toEqual(['2026_1-cuatrimestre', '2026_2-cuatrimestre'])
  })
})

describe('nota final y valoración', () => {
  it('acepta coma o punto, vacío y rechaza fuera de 0 a 10', () => {
    expect(parseNota('7,5').value).toBe(7.5); expect(parseNota('8.25').value).toBe(8.25); expect(parseNota('').value).toBeNull()
    expect(parseNota('11').error).not.toBe(''); expect(parseNota('-1').error).not.toBe(''); expect(parseNota('abc').error).not.toBe('')
  })
  const periods = standardPeriods('2026')
  const c1 = periods[1]
  const base = { periodo: c1, periods, cursoId: 'secundaria-1-A-manana', asignaturaId: 'matematica-sec', uid: 'ua' }
  it('arma notasMateria y notasFinales con la nota a mano y la valoración', () => {
    const { note, final, error } = noteDocs({ ...base, nota: 8, valoracion: 'TEA' })
    expect(error).toBe('')
    expect(note).toMatchObject({ manual: 8, valoracion: 'TEA', periodoId: '2026_1-cuatrimestre', uid: 'ua', g: [] })
    expect(final).toMatchObject({ nota: 8, valoracion: 'TEA', periodoId: '2026_1-cuatrimestre', uid: 'ua', dic: null, feb: null })
  })
  it('sin nota ni valoración guarda vacíos; conserva notas sueltas y observación de antes', () => {
    const out = noteDocs({ ...base, nota: null, valoracion: '', prev: { g: [7, 8], obs: 'ok', manual: 6 } })
    expect(out.note).toMatchObject({ manual: null, valoracion: null, g: [7, 8], obs: 'ok' })
    expect(out.final.nota).toBeNull() // sin «Final» no hay nota: el promedio es orientativo
  })
  it('la valoración solo va en un cuatrimestre', () => {
    expect(noteDocs({ ...base, periodo: periods[0], nota: 7, valoracion: 'TEA' }).error).not.toBe('')
  })
  it('el id de los documentos es el que exigen las reglas', () => {
    expect(noteDocId(c1, 'secundaria-1-A-manana', 'matematica-sec', 'ua')).toBe('2026_1-cuatrimestre_secundaria-1-A-manana_matematica-sec_ua')
  })
})

describe('notas parciales', () => {
  it('separadas por espacios, con coma decimal; vacío es ninguna', () => {
    expect(parseSueltas(' 7  8,5 6 ').value).toEqual([7, 8.5, 6])
    expect(parseSueltas('').value).toEqual([])
    expect(parseSueltas('7 11').error).not.toBe('')
    expect(parseSueltas('siete').error).not.toBe('')
    expect(parseSueltas(Array(21).fill('7').join(' ')).error).not.toBe('')
  })
  it('reemplazan a las anteriores y la copia para el alumno no lleva la observación', () => {
    const periods = standardPeriods('2026')
    const out = noteDocs({ periodo: periods[1], periods, cursoId: 'c', asignaturaId: 'm', uid: 'u', nota: null, valoracion: '', g: [9], prev: { g: [4], obs: 'privada' } })
    expect(out.note.g).toEqual([9])
    expect(out.final.nota).toBeNull()
    expect(out.partial).toEqual({ anio: '2026', cursoId: 'c', asignaturaId: 'm', periodoId: periods[1].id, uid: 'u', g: [9] })
  })
})

describe('faltas de la materia', () => {
  it('ausente y justificado 1, tarde 1/4, presente 0', () => {
    expect([faltaMateria('A'), faltaMateria('T'), faltaMateria('P'), faltaMateria('J')]).toEqual([1, 0.25, 0, 1])
    expect(totalFaltasMateria([{ estado: 'A' }, { estado: 'T' }, { estado: 'T' }, { estado: 'J' }])).toBe(2.5)
  })
  it('el id es «curso_materia_fecha_alumno»', () => { expect(subjectAbsenceId('c', 'm', '2026-12-07', 'u')).toBe('c_m_2026-12-07_u') })
})

describe('docentes del curso para el plantel', () => {
  const links = [{ id: 'c_m1', cursoId: 'c', docenteUid: 'b' }, { id: 'c_m2', cursoId: 'c', docenteUid: 'a' }, { id: 'c_m3', cursoId: 'c', docenteUid: 'a' },
    { id: 'c_m4', cursoId: 'c', docenteUid: null }, { id: 'x_m1', cursoId: 'x', docenteUid: 'z' }, { id: 'c_m5', cursoId: 'c', docenteUid: 'q', activo: false }]
  it('sin repetidos, ordenados, solo del curso y activos', () => { expect(docentesDelCurso('c', links)).toEqual(['a', 'b']) })
  it('aplica un cambio todavía no guardado', () => {
    expect(docentesDelCurso('c', links, { id: 'c_m1', docenteUid: 'n' })).toEqual(['a', 'n'])
    expect(docentesDelCurso('c', links, { id: 'c_m2', docenteUid: null })).toEqual(['a', 'b'])
  })
})

describe('reglas (texto)', () => {
  const rules = read('../firestore.rules')
  it('las faltas de materia las escribe el docente de esa materia; el alumno y la familia las ven solo en el mini boletín', () => {
    const b = rules.slice(rules.indexOf('match /asistenciaMateria/{id}'), rules.indexOf('// ---- Faltas del boletín'))
    expect(b).toContain('allow create, update: if (isTeacher() || teachesSubject(')
    // el alumno y la familia las leen solo con el mini boletín autorizado por el docente y el candado «miniBoletin» abierto
    expect(b).toContain("abierto('miniBoletin') && miniShows(")
    expect(b).not.toMatch(/allow (create|update|delete)[^;]*(isDirective|isPreceptorOf|isStaff)/)
  })
  it('el docente de una materia lee el plantel solo si figura en «docentes»', () => {
    const b = rules.slice(rules.indexOf('match /planteles/{id}'), rules.indexOf('// ---- Faltas del boletín'))
    expect(b).toContain("hasRole('docente') && request.auth.uid in resource.data.get('docentes', [])")
  })
  it('la pantalla del docente escribe notas de a un alumno por lote', () => {
    expect(fuenteBackend()).toContain("batch.set(doc(db, 'notasFinales', id)")
  })
})

describe('parciales por casillero', () => {
  it('ignora los vacíos, acepta coma y rechaza dos notas en un casillero', () => {
    expect(parseCeldas(['7', '', '8,5']).value).toEqual([7, 8.5])
    expect(parseCeldas(['7 8']).error).not.toBe('')
    expect(parseCeldas(['11']).error).not.toBe('')
  })
  it('muestra al menos cinco casilleros y no pasa del máximo', () => {
    expect(casilleros([])).toBe(5)
    expect(casilleros([2, 7])).toBe(7)
    expect(casilleros([], 30)).toBe(20)
  })
})
