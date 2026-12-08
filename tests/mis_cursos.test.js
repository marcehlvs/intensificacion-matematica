import { describe, it, expect } from 'vitest'
import { CURSOS, misCursos, toolsFor } from '../src/cursos/data'

const ids = (who) => misCursos(who).map((c) => c.id)

describe('mis cursos', () => {
  it('son los seis del docente', () => {
    expect(CURSOS.map((c) => c.id)).toEqual(['1-A', '2-A', '3-A', '5-A', '5-B', '6-B'])
    expect(ids({ teacher: true })).toHaveLength(6)
  })
  it('el alumno ve solo su curso, aunque intensifique otro', () => {
    expect(ids({ profile: { course: '5', section: 'B', intensifica: ['3-A'] } })).toEqual(['5-B'])
    expect(ids({ profile: { course: '6', section: 'A' } })).toEqual(['6-B'])
    expect(ids({ profile: null })).toEqual([])
  })
})

describe('herramientas de cada curso', () => {
  const ids = (teacher) => toolsFor(teacher).map((h) => h.id)
  it('el docente ve las herramientas activas y ya no las pantallas viejas de notas, asistencia ni boletín', () => {
    expect(ids(true)).toEqual(expect.arrayContaining(['alumnos', 'consultas', 'trabajos', 'avisos', 'calendario', 'material', 'actividades', 'pendientes']))
    for (const old of ['asistencia', 'notas', 'boletin']) expect(ids(true)).not.toContain(old)
  })
  it('el alumno no ve las listas que todavía no se abrieron ni las del docente', () => {
    const alumno = ids(false)
    for (const id of ['alumnos', 'consultas', 'trabajos', 'avisos', 'calendario', 'material', 'actividades', 'pendientes']) expect(alumno).not.toContain(id)
  })
})
