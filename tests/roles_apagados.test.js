// Mientras no se habiliten, nadie puede ingresar con un rol que no sea el de alumno, y el alumno ve solo la intensificación.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { ROLES, ASSIGNABLE, validUid, enabledRoles, isEnabled, selfServiceRoles, roleRows } from '../src/account/roles'
import { SECTIONS, sectionsFor } from '../src/sections'
import { toolsFor } from '../src/cursos/data'

describe('roles apagados', () => {
  it('solo el alumno está habilitado', () => {
    // Encendidos: el alumno y los roles que ya tienen pantalla (también la familia). Encender un rol no le da acceso a
    // nadie: el rol de cada cuenta lo da la escuela (invitación por email o docente).
    expect(enabledRoles().map((r) => r.id)).toEqual(['alumno', 'familia', 'directivo', 'preceptor', 'docente'])
    expect(isEnabled('familia')).toBe(true)
    expect(ROLES.map((r) => r.id)).toEqual(['alumno', 'familia', 'directivo', 'preceptor', 'docente'])
  })
  it('quien se registra solo puede hacerlo como alumno', () => {
    expect(selfServiceRoles().map((r) => r.id)).toEqual(['alumno'])
  })
  it('solo el docente escribe roles, y solo los de la lista', () => {
    const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
    const block = rules.slice(rules.indexOf('match /roles/{uid}'), rules.indexOf('// ---- Invitaciones y familias'))
    // Crear: el docente, o la propia persona reclamando una invitación suya (paso 3). Cambiar y borrar: solo el docente.
    expect(block).toContain('allow create: if (isTeacher()')
    expect(block).toContain("invitedAs(request.resource.data.get('rol', ''))")
    expect(block).toContain('allow update: if isTeacher()')
    expect(block).toContain('allow delete: if isTeacher()')
    expect(block).toContain('allow list: if isTeacher()')
    expect(block).not.toMatch(/allow write/)
    expect(block).toContain("d.rol in ['familia', 'directivo', 'preceptor', 'docente']")
    expect(block).not.toMatch(/allow (update|delete):[^;]*isOwner/)
  })
  it('el docente puede asignar los cuatro roles apagados, pero no «alumno»', () => {
    expect(ASSIGNABLE.map((r) => r.id)).toEqual(['familia', 'directivo', 'preceptor', 'docente'])
    expect(validUid('abc123XYZ')).toBe(true)
    for (const bad of ['', '  ', 'a/b', 'a b', 'x'.repeat(129), null]) expect(validUid(bad)).toBe(false)
  })
  it('el perfil del alumno no admite un campo de rol', () => {
    const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
    expect(rules).toContain("hasOnly(['name', 'email', 'course', 'section', 'estado', 'visits', 'pdfClicks', 'createdAt', 'lastVisitAt'])")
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
    // «Mis notas» (mini boletín) es de alumnos: el docente no tiene inscripción y no la ve.
    expect(sectionsFor({ teacher: true }, openTools).map((s) => s.path)).toEqual(SECTIONS.filter((s) => !s.miniBoletin).map((s) => s.path))
    expect(sectionsFor({ tester: true }, openTools).map((s) => s.path)).toContain('cursos')
  })
  it('aunque se abra una herramienta, Mis cursos no aparece para los alumnos (solo intensificación)', () => {
    expect(sectionsFor({}, true).map((s) => s.path)).toEqual(['intensificacion'])
  })
})

describe('panel de roles (solo lectura)', () => {
  const accounts = [{ uid: 'u1', name: 'Ana Pérez', email: 'ana@x.com' }]
  it('muestra a quién se asignó cada rol y si está encendido', () => {
    const rows = roleRows([{ uid: 'u1', rol: 'familia' }, { uid: 'u2', rol: 'docente' }, { uid: 'u3', rol: 'alumno' }], accounts)
    expect(rows.find((r) => r.uid === 'u1')).toMatchObject({ name: 'Ana Pérez', label: 'Familia', known: true, active: true })
    expect(rows.find((r) => r.uid === 'u2')).toMatchObject({ name: '', label: 'Docente', active: true })
    expect(rows.find((r) => r.uid === 'u3')).toMatchObject({ label: 'Alumno', active: true })
  })
  it('marca un rol mal escrito como desconocido', () => {
    expect(roleRows([{ uid: 'u9', rol: 'Familiar' }])[0]).toMatchObject({ known: false, active: false, label: '' })
    expect(roleRows([{ uid: 'u9' }])[0]).toMatchObject({ known: false, rol: '' })
  })
  it('sin documentos no hay filas', () => {
    expect(roleRows([], accounts)).toEqual([])
  })
})
