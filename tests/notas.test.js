import { describe, it, expect } from 'vitest'
import {
  parseGrade, parseGrades, average, termGrade, finalGrade, status, fmtGrade, toForm, fromForm, emptyDoc, docId, csvRow, CSV_HEADER, MAX_GRADES,
} from '../src/cursos/notasLogic'
import { HERRAMIENTAS } from '../src/cursos/data'

const term = (g, manual = null) => ({ g, manual, prelim: null, inten: null })
const doc = (g1, g2, extra = {}) => ({ ...emptyDoc(), t1: term(g1), t2: term(g2), ...extra })

describe('notas: lectura de lo que escribe el docente', () => {
  it('acepta coma o punto y rechaza lo que no es de 0 a 10', () => {
    expect(parseGrade('8,5')).toBe(8.5)
    expect(parseGrade('8.5')).toBe(8.5)
    expect(parseGrade('10')).toBe(10)
    expect(parseGrade('')).toBe(null)
    expect(parseGrade('11')).toBeNaN()
    expect(parseGrade('-1')).toBeNaN()
    expect(parseGrade('abc')).toBeNaN()
    expect(parseGrade('7,555')).toBeNaN()
  })
  it('separa las notas sueltas por espacios o punto y coma, sin un número fijo de parciales', () => {
    expect(parseGrades('7 8,5 6').values).toEqual([7, 8.5, 6])
    expect(parseGrades('7;8;9;10;4;5;6').values).toHaveLength(7)
    expect(parseGrades('7 x 9').bad).toEqual(['x'])
    expect(parseGrades(Array(MAX_GRADES + 1).fill('7').join(' ')).tooMany).toBe(true)
  })
})

describe('notas: calificaciones', () => {
  it('el cuatrimestre es el promedio con dos decimales, salvo que el docente lo cargue a mano', () => {
    expect(average([7, 8, 8])).toBe(7.67)
    expect(average([])).toBe(null)
    expect(termGrade(term([6, 7]))).toBe(6.5)
    expect(termGrade(term([6, 7], 8))).toBe(8)
    expect(termGrade(term([]))).toBe(null)
  })
  it('la final se promedia sola solo si los dos cuatrimestres están entre 7 y 10', () => {
    expect(finalGrade(doc([8], [9]))).toBe(8.5)
    expect(finalGrade(doc([7], [7]))).toBe(7)
    expect(finalGrade(doc([6], [9]))).toBe(null)
    expect(finalGrade(doc([8], []))).toBe(null)
    expect(finalGrade(doc([6], [9], { finalManual: 7 }))).toBe(7)
  })
  it('situación: aprobada, a intensificar o en curso', () => {
    expect(status(doc([8], [9]))).toBe('aprobada')
    expect(status(doc([6], [9]))).toBe('intensifica')
    expect(status(doc([6], [9], { finalManual: 7 }))).toBe('aprobada')
    expect(status(doc([6], [9], { finalManual: 5 }))).toBe('intensifica')
    expect(status(doc([8], []))).toBe('curso')
    expect(status(emptyDoc())).toBe('curso')
  })
  it('muestra las notas con coma', () => {
    expect(fmtGrade(7.33)).toBe('7,33')
    expect(fmtGrade(8)).toBe('8')
    expect(fmtGrade(null)).toBe('—')
  })
})

describe('notas: formulario y planilla', () => {
  it('va y vuelve entre el formulario y el documento', () => {
    const d = { tipo: 'R', t1: { g: [7, 8.5], manual: null, prelim: 'TEA', inten: null }, t2: term([9]), dic: 7, feb: null, finalManual: null, obs1: 'Participa', obs2: '' }
    const f = toForm(d)
    expect(f.t1.g).toBe('7 8,5')
    expect(fromForm(f).doc).toEqual(d)
    expect(fromForm(toForm()).doc).toEqual(emptyDoc())
  })
  it('avisa qué está mal en vez de guardar basura', () => {
    const f = toForm()
    expect(fromForm({ ...f, t1: { ...f.t1, g: '7 12' } }).error).toMatch(/1\.º cuatrimestre.*«12»/)
    expect(fromForm({ ...f, t2: { ...f.t2, manual: '11' } }).error).toMatch(/2\.º cuatrimestre/)
    expect(fromForm({ ...f, dic: 'a' }).error).toMatch(/Diciembre/)
  })
  it('el identificador junta año, curso, materia y alumno', () => {
    expect(docId({ year: '2026', group: '3-A', uid: 'u1' })).toBe('2026_3-A_matematica_u1')
  })
  it('la planilla tiene una fila por alumno con la forma de la hoja de calificaciones', () => {
    const row = csvRow('Díaz Ana', doc([8, 9], [7], { dic: 7 }))
    expect(row).toHaveLength(CSV_HEADER.length)
    expect(row.slice(0, 4)).toEqual(['Díaz Ana', '', '8 9', '8,5'])
    expect(row.at(-1)).toBe('Aprobada')
    expect(csvRow('Sin notas', undefined).slice(1).every((c) => c === '')).toBe(true)
  })
  it('la pantalla vieja de notas ya no está en Mis cursos', () => {
    expect(HERRAMIENTAS.find((h) => h.id === 'notas')).toBeUndefined()
  })
})
