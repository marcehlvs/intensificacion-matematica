// Mientras no se habiliten, nadie puede ingresar con un rol que no sea el de alumno, y el alumno ve solo la intensificación.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { ROLES, enabledRoles, isEnabled, selfServiceRoles } from '../src/account/roles'
import { SECTIONS, sectionsFor } from '../src/sections'
import { toolsFor } from '../src/cursos/data'

describe('roles apagados', () => {
  it('solo el alumno está habilitado', () => {
    expect(enabledRoles().map((r) => r.id)).toEqual(['alumno'])
    for (const id of ['familia', 'directivo', 'preceptor', 'docente']) expect(isEnabled(id)).toBe(false)
    expect(ROLES.map((r) => r.id)).toEqual(['alumno', 'familia', 'directivo', 'preceptor', 'docente'])
  })
  it('quien se registra solo puede hacerlo como alumno', () => {
    expect(selfServiceRoles().map((r) => r.id)).toEqual(['alumno'])
  })
  it('las reglas no dejan escribir roles desde la app', () => {
    const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
    const block = rules.slice(rules.indexOf('match /roles/{uid}'), rules.indexOf('match /pruebas/{uid}'))
    expect(block).toContain('allow write: if false')
    expect(block).toContain('allow list: if isTeacher()')
  })
  it('el perfil del alumno no admite un campo de rol', () => {
    const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
    expect(rules).toContain("hasOnly(['name', 'email', 'course', 'section', 'visits', 'pdfClicks', 'createdAt', 'lastVisitAt'])")
  })
})

describe('qué secciones ve cada uno', () => {
  const openTools = toolsFor(false).some((h) => h.ready)
  it('hoy no hay herramientas abiertas para los alumnos', () => {
    expect(openTools).toBe(false)
  })
  it('el alumno ve solo la intensificación', () => {
    expect(sectionsFor({}, openTools).map((s) => s.path)).toEqual(['intensificacion'])
  })
  it('el docente y la cuenta de prueba ven también Mis cursos', () => {
    expect(sectionsFor({ teacher: true }, openTools).map((s) => s.path)).toEqual(SECTIONS.map((s) => s.path))
    expect(sectionsFor({ tester: true }, openTools).map((s) => s.path)).toContain('cursos')
  })
  it('cuando se abre una herramienta, Mis cursos aparece para los alumnos', () => {
    expect(sectionsFor({}, true).map((s) => s.path)).toContain('cursos')
  })
})
