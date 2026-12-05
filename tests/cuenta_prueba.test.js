// Cuenta de prueba (un alumno que cambia de curso) y «Ver como» (ficha de solo lectura para el docente).
import { describe, it, expect, vi } from 'vitest'
import { toolsFor, misCursos, HERRAMIENTAS } from '../src/cursos/data'
import { toolState } from '../src/cursos/VerComo'
import { readFileSync } from 'node:fs'

const cloud = vi.hoisted(() => ({ tester: true, calls: [] }))
vi.mock('../src/firebase/backend', () => ({
  isTeacher: async () => false,
  isTester: async () => cloud.tester,
  getProfile: async () => ({ name: 'Prueba', email: 'p@x.com', course: '1', section: 'A', visits: 1, pdfClicks: 0 }),
  getHidden: async () => null,
  getAvatarPref: async () => null,
  saveAvatarPref: async () => {},
  listBackups: async () => ({}),
  transactBackup: async () => {},
  recordVisit: async () => {},
  setTestGroup: async (uid, g) => { cloud.calls.push([uid, g]) },
  listMyAttendance: async () => [{ date: '2026-03-10', status: 'A' }, { date: '2026-08-10', status: 'T' }],
  listGradesOf: async () => [],
  listMyPending: async () => [],
  listMyWorks: async () => [],
  listQuestions: async () => [{ group: '1-A', answer: null }],
  getProgress: async () => ({ x: {} }),
}))

const device = () => {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } }
}
const user = { uid: 'prueba1', email: 'p@x.com', verified: true }

describe('herramientas de la cuenta de prueba', () => {
  const ids = (t, p) => toolsFor(t, p).map((h) => h.id)
  it('ve las cerradas, pero nunca las del docente', () => {
    const prueba = ids(false, true)
    for (const id of ['consultas', 'trabajos', 'asistencia', 'notas', 'boletin', 'avisos', 'material', 'actividades', 'pendientes']) expect(prueba).toContain(id)
    expect(prueba).not.toContain('alumnos')
    expect(prueba).not.toContain('calendario')
  })
  it('un alumno común sigue sin ver las cerradas', () => {
    expect(ids(false, false)).not.toContain('notas')
    expect(ids(false)).toEqual(ids(false, false))
  })
  it('«Ver como» separa lo abierto de lo cerrado, sin las del docente', () => {
    const { open, closed } = toolState()
    expect([...open, ...closed].some((h) => h.teacherOnly)).toBe(false)
    expect(closed.map((h) => h.id)).toContain('notas')
    expect(new Set([...open, ...closed].map((h) => h.id)).size).toBe(open.length + closed.length)
    expect(open.length + closed.length).toBe(HERRAMIENTAS.filter((h) => !h.teacherOnly).length)
  })
})

describe('cambiar de curso con la cuenta de prueba', () => {
  it('queda en el perfil y la cuenta pasa a ver solo ese curso', async () => {
    globalThis.localStorage = device()
    const { loadAccount, switchTestGroup, getAccount } = await import('../src/account/store')
    await loadAccount(user)
    expect(getAccount()).toMatchObject({ tester: true, teacher: false, status: 'ready' })
    expect(misCursos(getAccount()).map((c) => c.id)).toEqual(['1-A'])

    expect(await switchTestGroup('5-B')).toBe('#/cursos/5-B')
    expect(cloud.calls).toEqual([['prueba1', { course: '5', section: 'B' }]])
    expect(getAccount().profile).toMatchObject({ course: '5', section: 'B' })
    expect(misCursos(getAccount()).map((c) => c.id)).toEqual(['5-B'])
  })
  it('no acepta un curso que no existe', async () => {
    const { switchTestGroup, getAccount } = await import('../src/account/store')
    cloud.calls.length = 0
    await expect(switchTestGroup('4-A')).rejects.toThrow()
    expect(cloud.calls).toEqual([])
    expect(getAccount().profile).toMatchObject({ course: '5', section: 'B' })
  })
  it('un alumno común no puede usarlo', async () => {
    globalThis.localStorage = device()
    cloud.tester = false
    const { loadAccount, switchTestGroup, getAccount } = await import('../src/account/store')
    await loadAccount(user)
    expect(getAccount().tester).toBe(false)
    cloud.calls.length = 0
    await expect(switchTestGroup('3-A')).rejects.toThrow()
    expect(cloud.calls).toEqual([])
  })
})

describe('ficha «Ver como»', () => {
  it('junta lo de un alumno con las funciones del docente', async () => {
    const { loadSheet } = await import('../src/cursos/VerComo')
    const sheet = await loadSheet('prueba1')
    expect(Object.keys(sheet).sort()).toEqual(['attendance', 'grades', 'pending', 'profile', 'progress', 'questions', 'works'])
    expect(sheet.attendance).toHaveLength(2)
  })
})

describe('reglas de la cuenta de prueba (lectura del texto de las reglas)', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const users = rules.slice(rules.indexOf('match /users/{uid}'), rules.indexOf('match /events/{eventId}'))
  const tester = users.slice(users.indexOf('allow update: if isTester(uid)'))
  it('la cuenta de prueba existe solo si hay pruebas/{UID}, creado a mano', () => {
    expect(rules).toMatch(/function isTester\(uid\) \{ return isStudent\(uid\) && exists\(.*\/pruebas\/\$\(uid\)\); \}/)
    const block = rules.slice(rules.indexOf('match /pruebas/{uid}'), rules.indexOf('match /privado/{id}'))
    expect(block).toContain('allow write: if false')
    expect(block).toContain('allow list: if isTeacher()')
  })
  it('solo cambia su curso y su sección, y con cursos válidos', () => {
    expect(tester.split('allow')[1]).toContain("hasOnly(['course', 'section'])")
    expect(tester.split('allow')[1]).toContain('validProfile')
  })
  it('un alumno común sigue sin poder cambiarlos', () => {
    const student = users.slice(users.indexOf('allow update: if isStudent(uid)'), users.indexOf('allow update: if isTeacher()'))
    expect(student).not.toMatch(/course|section|intensifica/)
  })
})
