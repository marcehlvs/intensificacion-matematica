// Solapa «Profesores» de Estructura: asignar a un docente sus materias y cursos (administrador y directivo).
import { describe, it, expect } from 'vitest'
import { teacherCourseRows, teacherChanges, linksAfter, teacherSummary, courseSubjectId } from '../src/account/estructuraLogic'

const c1 = { id: 'secundaria-1-A-manana', nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana' }
const c2 = { id: 'secundaria-2-A-manana', nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana' }
const subjects = [
  { id: 'matematica-sec', nombre: 'Matemática', nivel: 'secundaria' },
  { id: 'ingles-sec', nombre: 'Inglés', nivel: 'secundaria' },
  { id: 'artistica-sec', nombre: 'Artística', nivel: 'secundaria' },
  { id: 'matematica-prim', nombre: 'Matemática', nivel: 'primaria' },
]
const links = [
  { id: courseSubjectId(c1.id, 'matematica-sec'), cursoId: c1.id, asignaturaId: 'matematica-sec', docenteUid: 'ana' },
  { id: courseSubjectId(c1.id, 'ingles-sec'), cursoId: c1.id, asignaturaId: 'ingles-sec', docenteUid: 'luis' },
  { id: courseSubjectId(c2.id, 'matematica-sec'), cursoId: c2.id, asignaturaId: 'matematica-sec', docenteUid: 'ana' },
]

describe('filas del curso para un docente', () => {
  it('distingue las suyas, las de otro y las que el curso todavía no tiene (solo de su nivel)', () => {
    const rows = teacherCourseRows('ana', c1, subjects, links, (u) => u)
    expect(rows.map((r) => [r.nombre, r.estado])).toEqual([['Artística', 'nueva'], ['Inglés', 'otro'], ['Matemática', 'mia']])
  })
  it('una materia del curso sin docente figura como libre', () => {
    const rows = teacherCourseRows('ana', c1, subjects, [{ ...links[0], docenteUid: null }], (u) => u)
    expect(rows.find((r) => r.asignaturaId === 'matematica-sec').estado).toBe('libre')
  })
})

describe('cambios al guardar', () => {
  const rows = teacherCourseRows('ana', c1, subjects, links, (u) => u)
  it('asigna las tildadas nuevas y suelta las destildadas, sin tocar las de otro docente', () => {
    const ch = teacherChanges('ana', rows, ['artistica-sec', 'ingles-sec'])
    expect(ch).toEqual([
      { id: courseSubjectId(c1.id, 'artistica-sec'), asignaturaId: 'artistica-sec', docenteUid: 'ana' },
      { id: courseSubjectId(c1.id, 'matematica-sec'), asignaturaId: 'matematica-sec', docenteUid: null },
    ])
  })
  it('sin diferencias no hay cambios', () => {
    expect(teacherChanges('ana', rows, ['matematica-sec'])).toEqual([])
  })
  it('linksAfter aplica los cambios y suma los vínculos nuevos', () => {
    const ch = teacherChanges('ana', rows, ['artistica-sec', 'matematica-sec'])
    const after = linksAfter(links, c1.id, '2026', ch)
    expect(after.find((l) => l.id === courseSubjectId(c1.id, 'artistica-sec')).docenteUid).toBe('ana')
    expect(after.filter((l) => l.cursoId === c1.id)).toHaveLength(3)
  })
})

describe('resumen del docente', () => {
  it('lista sus cursos y materias ordenados', () => {
    expect(teacherSummary('ana', [c2, c1], subjects, links)).toEqual([
      { cursoId: c1.id, cursoNombre: 'Secundaria 1.º «A» · Mañana', materias: ['Matemática'] },
      { cursoId: c2.id, cursoNombre: 'Secundaria 2.º «A» · Mañana', materias: ['Matemática'] },
    ])
  })
})
