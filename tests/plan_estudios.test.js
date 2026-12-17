// Carga del plan de estudios: 12 cursos con sus materias, sin pisar lo que ya existe.
import { describe, it, expect } from 'vitest'
import { planCursos, planOps } from '../src/account/planEstudios'
import { checkCourse, checkSubject, courseSubjectId } from '../src/account/estructuraLogic'

describe('plan', () => {
  const plan = planCursos()
  it('son 12 cursos: 1.º a 6.º, A mañana y B tarde, con ids válidos para las reglas', () => {
    expect(plan.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6].flatMap((a) => [`secundaria-${a}-A-manana`, `secundaria-${a}-B-tarde`]))
    for (const c of plan) expect(checkCourse(c)).toBe('')
  })
  it('cantidad de materias por curso según las fotos', () => {
    expect(plan.map((c) => c.materias.length)).toEqual([7, 7, 9, 9, 9, 9, 11, 10, 11, 10, 8, 9])
  })
  it('no repite materias dentro de un curso y los nombres son válidos', () => {
    for (const c of plan) {
      expect(new Set(c.materias.map((m) => m.id)).size).toBe(c.materias.length)
      for (const m of c.materias) expect(checkSubject(m.nombre, 'secundaria')).toBe('')
    }
  })
  it('un solo nombre por materia en todo el plan', () => {
    const ids = new Set(plan.flatMap((c) => c.materias.map((m) => m.id)))
    expect(ids.size).toBe(32)
  })
})

describe('qué se crea', () => {
  it('sin nada cargado crea todo', () => {
    const o = planOps({ anio: '2026' })
    expect(o.cursos).toHaveLength(12)
    expect(o.asignaturas).toHaveLength(32)
    expect(o.vinculos).toHaveLength(7 + 7 + 9 * 4 + 11 + 10 + 11 + 10 + 8 + 9)
    expect(o.vinculos.every((v) => v.docenteUid === null && v.anio === '2026')).toBe(true)
  })
  it('no toca lo que ya existe, ni siquiera el docente de una materia', () => {
    const c1 = 'secundaria-1-A-manana'
    const courses = [{ id: c1, nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'p' }]
    const subjects = [{ id: 'matematica-sec', nombre: 'Matemática', nivel: 'secundaria', activo: true }]
    const links = [{ id: courseSubjectId(c1, 'matematica-sec'), cursoId: c1, asignaturaId: 'matematica-sec', docenteUid: 'ana', activo: true }]
    const o = planOps({ courses, subjects, links, anio: '2026' })
    expect(o.cursos).toHaveLength(11)
    expect(o.asignaturas.some((a) => a.id === 'matematica-sec')).toBe(false)
    expect(o.vinculos.some((v) => v.id === links[0].id)).toBe(false)
    expect(o.yaEstaban).toBe(1)
  })
  it('es repetible: con todo cargado no queda nada por crear', () => {
    const first = planOps({ anio: '2026' })
    const courses = first.cursos.map((c) => ({ ...c, activo: true }))
    const subjects = first.asignaturas.map((a) => ({ ...a, activo: true }))
    const links = first.vinculos.map((v) => ({ ...v, activo: true }))
    const o = planOps({ courses, subjects, links, anio: '2026' })
    expect([o.cursos.length, o.asignaturas.length, o.vinculos.length]).toEqual([0, 0, 0])
  })
  it('no suma materias a un curso de baja ni usa una materia de baja', () => {
    const courses = [{ id: 'secundaria-1-A-manana', activo: false }]
    const subjects = [{ id: 'ingles-sec', nombre: 'Inglés', nivel: 'secundaria', activo: false }]
    const o = planOps({ courses, subjects, anio: '2026' })
    expect(o.vinculos.some((v) => v.cursoId === 'secundaria-1-A-manana')).toBe(false)
    expect(o.vinculos.some((v) => v.asignaturaId === 'ingles-sec')).toBe(false)
  })
})
