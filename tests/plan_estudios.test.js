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
    expect(plan.map((c) => c.materias.length)).toEqual([8, 8, 10, 10, 10, 10, 12, 11, 12, 11, 9, 10])
  })
  it('Educación Física está en los 12 cursos', () => {
    for (const c of plan) expect(c.materias.some((m) => m.nombre === 'Educación Física')).toBe(true)
  })
  it('no repite materias dentro de un curso y los nombres son válidos', () => {
    for (const c of plan) {
      expect(new Set(c.materias.map((m) => m.id)).size).toBe(c.materias.length)
      for (const m of c.materias) expect(checkSubject(m.nombre, 'secundaria')).toBe('')
    }
  })
  it('un solo nombre por materia en todo el plan', () => {
    const ids = new Set(plan.flatMap((c) => c.materias.map((m) => m.id)))
    expect(ids.size).toBe(33)
  })
})

describe('qué se crea', () => {
  it('sin nada cargado crea todo', () => {
    const o = planOps({ anio: '2026' })
    expect(o.cursos).toHaveLength(12)
    expect(o.asignaturas).toHaveLength(33)
    expect(o.vinculos).toHaveLength(8 + 8 + 10 * 4 + 12 + 11 + 12 + 11 + 9 + 10)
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
    expect(o.dias).toHaveLength(12) // los cursos recién creados todavía no tienen los días cargados
    const o2 = planOps({ courses: courses.map((c) => ({ ...c, diasEF: first.dias.find((d) => d.id === c.id).diasEF })), subjects, links, anio: '2026' })
    expect(o2.dias).toEqual([])
  })
  it('no suma materias a un curso de baja ni usa una materia de baja', () => {
    const courses = [{ id: 'secundaria-1-A-manana', activo: false }]
    const subjects = [{ id: 'ingles-sec', nombre: 'Inglés', nivel: 'secundaria', activo: false }]
    const o = planOps({ courses, subjects, anio: '2026' })
    expect(o.vinculos.some((v) => v.cursoId === 'secundaria-1-A-manana')).toBe(false)
    expect(o.vinculos.some((v) => v.asignaturaId === 'ingles-sec')).toBe(false)
  })
})

describe('días de Educación Física', () => {
  it('los 12 cursos traen días válidos (1 a 6, sin repetir)', () => {
    const o = planOps({ anio: '2026' })
    expect(o.dias).toHaveLength(12)
    for (const d of o.dias) { expect(d.diasEF.length).toBeGreaterThan(0); expect(new Set(d.diasEF).size).toBe(d.diasEF.length); expect(d.diasEF.every((n) => n >= 1 && n <= 6)).toBe(true) }
  })
  it('según la grilla: 1.º A lunes y viernes; 3.º A martes y jueves; 3.º B miércoles y viernes', () => {
    const d = Object.fromEntries(planOps({ anio: '2026' }).dias.map((x) => [x.id, x.diasEF]))
    expect(d['secundaria-1-A-manana']).toEqual([1, 5])
    expect(d['secundaria-3-A-manana']).toEqual([2, 4])
    expect(d['secundaria-3-B-tarde']).toEqual([3, 5])
  })
  it('no pisa los días ya cargados, ni toca cursos de baja; sí completa un curso sin días', () => {
    const courses = [
      { id: 'secundaria-1-A-manana', activo: true, diasEF: [2] },
      { id: 'secundaria-2-A-manana', activo: true, diasEF: [] },
      { id: 'secundaria-3-A-manana', activo: false },
    ]
    const ids = planOps({ courses, anio: '2026' }).dias.map((x) => x.id)
    expect(ids).not.toContain('secundaria-1-A-manana')
    expect(ids).toContain('secundaria-2-A-manana')
    expect(ids).not.toContain('secundaria-3-A-manana')
  })
})
