// Pantalla del preceptor: rol en la cuenta, plantel y cableado. La lógica de faltas está en faltas.test.js.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { canEnter } from '../src/account/store'
import { plantelAlumnos } from '../src/account/estructuraLogic'
import { isEnabled } from '../src/account/roles'

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')

describe('cuenta con rol', () => {
  const base = { status: 'ready', user: { verified: true }, teacher: false }
  it('un preceptor sin perfil de alumno puede entrar; sin rol ni perfil, no', () => {
    expect(canEnter({ ...base, profile: null, role: 'preceptor' })).toBe(true)
    expect(canEnter({ ...base, profile: null, role: null })).toBe(false)
    expect(canEnter({ ...base, profile: { name: 'A' }, role: null })).toBe(true)
  })
  it('con el email sin verificar no entra, tenga rol o no', () => {
    expect(canEnter({ ...base, user: { verified: false }, profile: null, role: 'preceptor' })).toBe(false)
  })
  it('preceptor, directivo y docente tienen pantalla y están encendidos; la familia sigue apagada', () => {
    for (const id of ['preceptor', 'directivo', 'docente']) expect(isEnabled(id)).toBe(true)
    expect(isEnabled('familia')).toBe(false)
  })
})

describe('plantel que lee el preceptor', () => {
  it('lleva solo UID y nombre, ordenado por nombre, y completa un nombre vacío', () => {
    const list = plantelAlumnos([{ uid: 'b', name: 'Zoe', email: 'z@x.com' }, { uid: 'a', name: 'Ana', email: 'a@x.com' }, { uid: 'c', name: '' }])
    expect(list).toEqual([{ uid: 'a', nombre: 'Ana' }, { uid: 'c', nombre: 'Sin nombre' }, { uid: 'b', nombre: 'Zoe' }])
    expect(JSON.stringify(list)).not.toContain('@')
  })
  it('corta nombres largos a 80 letras', () => { expect(plantelAlumnos([{ uid: 'a', name: 'x'.repeat(200) }])[0].nombre).toHaveLength(80) })
})

describe('reglas y pantallas (texto)', () => {
  const rules = read('../firestore.rules')
  it('el plantel lo escribe el staff y lo lee el preceptor de ese curso, de a un documento', () => {
    const block = rules.slice(rules.indexOf('match /planteles/{id}'), rules.indexOf('// ---- Faltas del boletín'))
    expect(block).toContain('allow read: if isStaff() || (resource != null && (isPreceptorOf(resource.data.cursoId)')
    expect(block).toContain('allow create, update: if isStaff() && validRoster')
    expect(block).not.toMatch(/allow (create|update|delete)[^;]*isPreceptorOf/)
    expect(block).toContain('d.alumnos.size() <= 80')
  })
  it('el preceptor solo ve su pantalla y la app lo manda ahí', () => {
    const app = read('../src/App.jsx')
    expect(app).toContain("ROLE_PANELS = { preceptor: 'preceptor', directivo: 'directivo', docente: 'materias' }")
    expect(app).toContain('!roleOnly')
    expect(read('../src/account/Preceptor.jsx')).toContain("role !== 'preceptor'")
  })
  it('un preceptor no pasa por la aprobación de alumnos', () => {
    expect(read('../src/App.jsx')).toContain('!account.role && waitsApproval(account)')
  })
  it('el docente asigna preceptor y días de Educación Física, y el listado se actualiza al inscribir y quitar', () => {
    const panel = read('../src/account/EstructuraPanel.jsx')
    expect(panel).toContain('setCursoConfig')
    expect(panel.match(/savePlantel/g).length).toBeGreaterThanOrEqual(3)
  })
})
