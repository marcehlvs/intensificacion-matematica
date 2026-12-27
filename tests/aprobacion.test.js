// Aprobación de alumnos: quien se registra queda pendiente y solo el docente lo aprueba.
import { fuenteBackend } from './fuentes'
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { isPending, waitsApproval, pendingStudents } from '../src/account/aprobacion'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

describe('aprobación de alumnos', () => {
  it('sin el campo «estado» (cuentas anteriores) cuenta como aprobado', () => {
    expect(isPending({ name: 'A' })).toBe(false)
    expect(isPending({ estado: 'aprobado' })).toBe(false)
    expect(isPending({ estado: 'pendiente' })).toBe(true)
    expect(isPending(null)).toBe(false)
  })
  it('espera aprobación quien tiene perfil pendiente y no es docente', () => {
    expect(waitsApproval({ profile: { estado: 'pendiente' } })).toBe(true)
    expect(waitsApproval({ profile: { estado: 'pendiente' }, teacher: true })).toBe(false)
    expect(waitsApproval({ profile: { estado: 'aprobado' } })).toBe(false)
    expect(waitsApproval({ profile: null })).toBe(false)
  })
  it('la lista del docente incluye a la cuenta de prueba pendiente y deja afuera a las ya aprobadas', () => {
    const list = [{ uid: '1', estado: 'pendiente' }, { uid: '2' }, { uid: '3', estado: 'pendiente', prueba: true }]
    expect(pendingStudents(list).map((s) => s.uid)).toEqual(['1', '3'])
  })
  it('el registro guarda el estado pendiente y las reglas lo exigen', () => {
    expect(fuenteBackend()).toContain("estado: 'pendiente'")
    const rules = read('../firestore.rules')
    expect(rules).toContain("request.resource.data.estado == 'pendiente'")
    expect(rules).toContain("function approved()")
    // el Examen 2 pide estar aprobado
    const privado = rules.slice(rules.indexOf('match /privado/{id}'), rules.indexOf('match /users/{uid}'))
    expect(privado).toContain('approved()')
    // el alumno no puede cambiar el estado (solo el docente lo lista en affectedKeys) y solo suma visitas si está aprobado
    const users = rules.slice(rules.indexOf('match /users/{uid}'), rules.indexOf('match /events/{eventId}'))
    const studentUpdate = users.slice(users.indexOf('allow update: if isStudent(uid)'), users.indexOf('allow update: if isTeacher()'))
    expect(studentUpdate).toContain("affectedKeys().hasOnly(['visits', 'pdfClicks', 'lastVisitAt'])")
    expect(studentUpdate).toContain("resource.data.get('estado', 'aprobado') == 'aprobado'")
    expect(users.slice(users.indexOf('allow update: if isTeacher()'))).toContain("'estado'")
  })
})
