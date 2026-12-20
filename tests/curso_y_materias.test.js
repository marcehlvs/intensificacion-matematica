import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { allowedGroups, cleanIntensifica, intensifies, GROUP_IDS } from '../src/account/access'

const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
const code = (t) => t.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n') // sin los comentarios
const block = (from, to) => rules.slice(rules.indexOf(from), rules.indexOf(to, rules.indexOf(from)))

describe('qué material ve cada alumno', () => {
  it('sin materias habilitadas, solo su curso y sección', () => {
    expect([...allowedGroups({ course: '3', section: 'A' })]).toEqual(['3-A'])
    expect([...allowedGroups({ course: '5', section: 'B' })]).toEqual(['5-B'])
  })
  it('con materias que habilitó el docente, ve también esas', () => {
    expect([...allowedGroups({ course: '3', section: 'A', intensifica: ['2-A', '1-A'] })].sort()).toEqual(['1-A', '2-A', '3-A'])
  })
  it('ignora cursos que no existen o datos mal formados', () => {
    expect([...allowedGroups({ course: '3', section: 'A', intensifica: ['9-Z', '2-A'] })].sort()).toEqual(['2-A', '3-A'])
    expect([...allowedGroups({ course: '3', section: 'A', intensifica: 'todos' })]).toEqual(['3-A'])
  })
  it('un perfil viejo con una sección sin material (6.º A) ve las del curso', () => {
    expect([...allowedGroups({ course: '6', section: 'A' })]).toEqual(['6-B'])
  })
  it('sin perfil no ve nada', () => {
    expect(allowedGroups(null).size).toBe(0)
  })
  it('la lista que guarda el docente no repite, no incluye el curso actual y solo trae cursos válidos', () => {
    expect(cleanIntensifica(['2-A', '2-A', '3-A', 'x', '1-A'], '3-A')).toEqual(['1-A', '2-A'])
    expect(intensifies({ intensifica: ['2-A'] }, '2-A')).toBe(true)
    expect(intensifies({}, '2-A')).toBe(false)
  })
})

describe('reglas de Firestore (lectura del texto de las reglas)', () => {
  const users = block('match /users/{uid} {', 'match /events/')
  const studentUpdate = users.slice(users.indexOf('allow update: if isStudent(uid)'), users.indexOf('allow update: if isTeacher()'))
  const teacherUpdate = users.slice(users.indexOf('allow update: if isTeacher()'), users.indexOf('allow delete'))

  it('el alumno ya no puede cambiar su curso ni sus materias', () => {
    expect(studentUpdate).toContain("hasOnly(['visits', 'pdfClicks', 'lastVisitAt'])")
    expect(studentUpdate).not.toMatch(/course|section|intensifica/)
  })
  it('el alumno no puede crear su perfil con materias ya habilitadas', () => {
    const create = code(users.slice(users.indexOf('allow create'), users.indexOf('allow update')))
    expect(create).toContain("hasOnly(['name', 'email', 'course', 'section', 'estado', 'visits', 'pdfClicks', 'createdAt', 'lastVisitAt'])")
    expect(create).not.toContain('intensifica')
  })
  it('solo el docente cambia nombre, curso, sección y materias, con cursos válidos', () => {
    expect(teacherUpdate).toContain("hasOnly(['name', 'course', 'section', 'intensifica', 'estado'])")
    expect(teacherUpdate).toContain('validIntensifica')
    for (const id of GROUP_IDS) expect(rules).toContain(`'${id}'`)
    expect(rules.match(/d\.intensifica\.hasOnly\(\[([^\]]*)\]/)[1].replace(/['\s]/g, '').split(',').sort()).toEqual([...GROUP_IDS].sort())
  })
  it('el Examen 2 se abre con el curso actual o con una materia habilitada, y solo si el docente lo habilitó', () => {
    const priv = block('match /privado/{id} {', 'match /users/{uid} {')
    expect(priv).toContain("resource.data.get('released', false) == true")
    expect(priv).toContain("profile().get('intensifica', []).hasAny(resource.data.get('audience', []))")
  })
})

describe('rutaMiCurso: entrar directo al curso', () => {
  it('con un solo grupo va directo al curso', async () => {
    const { rutaMiCurso } = await import('../src/account/access.js')
    expect(rutaMiCurso(['1-A'])).toBe('#/intensificacion/1/A')
    expect(rutaMiCurso(['6-B'], '#/x')).toBe('#/x/6/B')
  })
  it('con ninguno o varios (materias que intensifica) muestra la lista', async () => {
    const { rutaMiCurso } = await import('../src/account/access.js')
    expect(rutaMiCurso([])).toBe(null)
    expect(rutaMiCurso(['1-A', '2-A'])).toBe(null)
    expect(rutaMiCurso()).toBe(null)
  })
})
