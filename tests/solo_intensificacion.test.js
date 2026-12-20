// El alumno ve solo la intensificación: portada con su tarjeta, cuenta y progreso. Nada de lo que está en desarrollo.
import { describe, it, expect } from 'vitest'
import { SOLO_INTENSIFICACION, STUDENT_PATHS, sectionsFor, studentRedirect } from '../src/sections'
import { selfServiceRoles } from '../src/account/roles'

const alumno = { profile: { course: '5', section: 'B' } }

describe('el alumno ve solo la intensificación', () => {
  it('la política está encendida', () => {
    expect(SOLO_INTENSIFICACION).toBe(true)
  })
  it('quien se registra solo puede hacerlo como alumno (no elige rol)', () => {
    expect(selfServiceRoles().map((r) => r.id)).toEqual(['alumno'])
  })
  it('el menú del alumno tiene solo Intensificación, haya o no herramientas abiertas', () => {
    expect(sectionsFor(alumno, false).map((s) => s.path)).toEqual(['intensificacion'])
    expect(sectionsFor(alumno, true).map((s) => s.path)).toEqual(['intensificacion'])
  })
  it('puede estar en la portada, la intensificación, su cuenta, su progreso y el video de inicio', () => {
    expect(STUDENT_PATHS).toEqual(['', 'intensificacion', 'cuenta', 'progreso', 'intro', 'tu-anio'])
    for (const root of STUDENT_PATHS) expect(studentRedirect(alumno, root)).toBeNull()
  })
  it('cualquier otra dirección lo devuelve a la portada (no lo manda directo al curso)', () => {
    for (const root of ['cursos', 'docente', 'cualquier-cosa']) expect(studentRedirect(alumno, root)).toBe('#/')
  })
  it('el docente y la cuenta de prueba no se mueven, y sin perfil tampoco', () => {
    expect(studentRedirect({ teacher: true, profile: null }, 'docente')).toBeNull()
    expect(studentRedirect({ teacher: true, profile: alumno.profile }, 'cursos')).toBeNull()
    expect(studentRedirect({ tester: true, profile: alumno.profile }, 'cursos')).toBeNull()
    expect(studentRedirect({ profile: null }, 'cursos')).toBeNull()
  })
})
