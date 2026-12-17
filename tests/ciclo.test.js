// Cambio de ciclo lectivo (tanda 1): lógica pura, revisión de reglas y flujo de renovación de QR en store.js.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  MAX_CERRADOS, normalizeCiclo, checkCiclo, cicloDoc, isYearClosed, isYearOpen,
  cerrarAnio, reabrirAnio, cambiarAnioActual, canRenewWithCode,
} from '../src/account/cicloLogic'
import { YA_TIENE_CUENTA } from '../src/account/codigosLogic'

const cloud = vi.hoisted(() => ({
  teacher: false,
  profile: null,
  rol: null,
  ciclo: { actual: '2027', cerrados: ['2026'] },
  renewResult: null,
  renewError: null,
  renewCalls: [],
}))

vi.mock('../src/firebase/backend', () => ({
  isTeacher: async () => cloud.teacher,
  isTester: async () => false,
  getProfile: async () => cloud.profile,
  getMyRole: async () => cloud.rol,
  claimInvitation: async () => null,
  claimCode: async () => ({ tipo: 'alumno', nombre: 'Nueva' }),
  reclamarCicloNuevo: async (uid, profile, code) => {
    cloud.renewCalls.push({ uid, name: profile?.name, code })
    if (cloud.renewError) throw cloud.renewError
    if (cloud.renewResult) cloud.profile = { ...profile, course: cloud.renewResult.course, section: cloud.renewResult.section, codigo: code }
    return cloud.renewResult
  },
  getCiclo: async () => cloud.ciclo,
  saveCiclo: async (c) => { cloud.ciclo = c },
  getAventura: async () => false,
  getHidden: async () => null,
  getAvatarPref: async () => null,
  saveAvatarPref: async () => {},
  listBackups: async () => ({}),
  transactBackup: async () => {},
  recordVisit: async () => {},
  getProgress: async () => ({}),
}))

const device = () => {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } }
}

beforeEach(() => {
  globalThis.localStorage = device()
  Object.assign(cloud, {
    teacher: false,
    profile: null,
    rol: null,
    ciclo: { actual: '2027', cerrados: ['2026'] },
    renewResult: null,
    renewError: null,
    renewCalls: [],
  })
})

describe('cicloLogic: normalización y validación', () => {
  it('normaliza valores faltantes, quita duplicados y nunca deja cerrado al año activo', () => {
    expect(normalizeCiclo(null, '2026')).toEqual({ actual: '2026', cerrados: [] })
    expect(normalizeCiclo({ actual: '2027', cerrados: ['2026', '2027', '2025', '2026', 'malo'] })).toEqual({
      actual: '2027',
      cerrados: ['2025', '2026'],
    })
    expect(cicloDoc({ actual: 2027, cerrados: ['2026', '2025'] })).toEqual({ actual: '2027', cerrados: ['2025', '2026'] })
  })

  it('checkCiclo coincide con las reglas de config/ciclo', () => {
    expect(checkCiclo({ actual: '2027', cerrados: ['2026'] })).toBe('')
    expect(checkCiclo({ actual: '27', cerrados: [] })).toMatch(/cuatro cifras/)
    expect(checkCiclo({ actual: '2027', cerrados: ['2027'] })).toMatch(/mismo tiempo/)
    expect(checkCiclo({ actual: '2027', cerrados: ['2026', '2026'] })).toMatch(/repetidos/)
    expect(checkCiclo({ actual: '2027', cerrados: ['1999'] })).toMatch(/cuatro cifras/)
    const muchos = Array.from({ length: MAX_CERRADOS + 1 }, (_, i) => String(2000 + i))
    expect(checkCiclo({ actual: '2099', cerrados: muchos })).toMatch(/máximo/)
  })

  it('permite cerrar, reabrir y pasar al nuevo año archivando el anterior en un paso', () => {
    const c26 = { actual: '2026', cerrados: [] }
    expect(cerrarAnio(c26, '2026').ok).toBe(false) // no se cierra el año que sigue activo
    const paso = cambiarAnioActual(c26, '2027', { cerrarAnterior: true })
    expect(paso).toEqual({ ok: true, error: '', ciclo: { actual: '2027', cerrados: ['2026'] } })
    expect(isYearClosed('2026', paso.ciclo)).toBe(true)
    expect(isYearOpen('2026', paso.ciclo)).toBe(false)
    expect(isYearOpen('2027', paso.ciclo)).toBe(true)

    const reabierto = reabrirAnio(paso.ciclo, '2026')
    expect(reabierto.ciclo).toEqual({ actual: '2027', cerrados: [] })
    expect(cerrarAnio(reabierto.ciclo, '2026').ciclo).toEqual({ actual: '2027', cerrados: ['2026'] })
  })
})

describe('canRenewWithCode: protección de cuentas existentes y hermanos', () => {
  const ana = { name: 'Ana Pérez', course: '1', section: 'A', estado: 'aprobado' }
  const qrAna27 = { tipo: 'alumno', nombre: 'Ana Pérez', anio: '2027', cursoId: 'secundaria-2-A-manana', course: '2', section: 'A', usado: false }
  const ciclo = { actual: '2027', cerrados: ['2026'] }

  it('acepta el QR nuevo de la misma alumna en un ciclo abierto donde todavía no está inscripta', () => {
    expect(canRenewWithCode(ana, qrAna27, { enrolledInCourse: false, ciclo })).toEqual({ ok: true })
  })

  it('rechaza otro nombre, código usado, código de familia, ciclo cerrado, ya inscripta o cuenta no aprobada', () => {
    expect(canRenewWithCode(ana, { ...qrAna27, nombre: 'Luis Pérez' }, { ciclo })).toEqual({ ok: false, reason: 'otro-alumno' })
    expect(canRenewWithCode(ana, { ...qrAna27, usado: true }, { ciclo })).toEqual({ ok: false, reason: 'usado' })
    expect(canRenewWithCode(ana, { ...qrAna27, tipo: 'familia' }, { ciclo })).toEqual({ ok: false, reason: 'tipo' })
    expect(canRenewWithCode(ana, { ...qrAna27, anio: '2026' }, { ciclo })).toEqual({ ok: false, reason: 'ciclo-cerrado' })
    expect(canRenewWithCode(ana, qrAna27, { enrolledInCourse: true, ciclo })).toEqual({ ok: false, reason: 'ya-inscripto' })
    expect(canRenewWithCode({ ...ana, estado: 'baja' }, qrAna27, { ciclo })).toEqual({ ok: false, reason: 'perfil' })
  })
})

describe('store.js: renovación de ciclo con QR en una cuenta ya aprobada', () => {
  const CODE = 'R'.repeat(32)
  const user = { uid: 'ana', email: 'ana@x.com', verified: true }

  it('actualiza el curso de la alumna cuando el QR es suyo y del nuevo ciclo', async () => {
    cloud.profile = { name: 'Ana Pérez', course: '1', section: 'A', visits: 12, pdfClicks: 3, estado: 'aprobado' }
    cloud.renewResult = { tipo: 'alumno', nombre: 'Ana Pérez', anio: '2027', renovado: true, course: '2', section: 'A' }
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    captureIngresoCode(`#/ingreso/${CODE}`)
    await loadAccount(user)
    expect(cloud.renewCalls).toHaveLength(1)
    expect(getAccount().profile).toMatchObject({ name: 'Ana Pérez', course: '2', section: 'A', visits: 12 })
    expect(getAccount().ingreso).toEqual({ ok: true, tipo: 'alumno', nombre: 'Ana Pérez', renovado: true, anio: '2027' })
    expect(getAccount().ciclo).toEqual({ actual: '2027', cerrados: ['2026'] })
  })

  it('si el QR es de un hermano o de familia (reclamarCicloNuevo devuelve null), avisa que ya hay una cuenta abierta', async () => {
    cloud.profile = { name: 'Ana Pérez', course: '1', section: 'A', visits: 12, pdfClicks: 3, estado: 'aprobado' }
    cloud.renewResult = null
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    captureIngresoCode(`#/ingreso/${CODE}`)
    await loadAccount(user)
    expect(getAccount().ingreso).toEqual({ ok: false, message: YA_TIENE_CUENTA })
    expect(getAccount().profile.course).toBe('1')
  })

  it('si el QR propio pertenece a un ciclo ya cerrado, muestra el motivo claro', async () => {
    cloud.profile = { name: 'Ana Pérez', course: '1', section: 'A', visits: 12, pdfClicks: 3, estado: 'aprobado' }
    cloud.renewError = Object.assign(new Error('ciclo-cerrado'), { reason: 'ciclo-cerrado' })
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    captureIngresoCode(`#/ingreso/${CODE}`)
    await loadAccount(user)
    expect(getAccount().ingreso).toEqual({ ok: false, message: 'Este código corresponde a un ciclo lectivo ya cerrado.' })
  })
})

describe('reglas de Firestore: candado yearOpen en todas las colecciones por ciclo', () => {
  const rules = readFileSync('firestore.rules', 'utf8').replace(/\r\n/g, '\n')
  const block = (name) => {
    const start = rules.indexOf(`match /${name}/`)
    expect(start).toBeGreaterThan(-1)
    const next = rules.indexOf('\n    match /', start + 10)
    return rules.slice(start, next === -1 ? rules.length : next)
  }

  it('define yearOpen(anio) y config/ciclo solo para el administrador', () => {
    expect(rules).toContain('function yearOpen(anio)')
    expect(block('config')).toContain("isTeacher() && id == 'ciclo'")
    expect(block('config')).toContain('!(request.resource.data.actual in request.resource.data.cerrados)')
  })

  it('todas las colecciones escolares por año o fecha exigen yearOpen al escribir o borrar', () => {
    for (const col of [
      'codigos', 'asistencia', 'calificaciones', 'calendario', 'cursoAsignaturas', 'inscripciones',
      'fechasCarga', 'pedidosCarga', 'periodos', 'notasMateria', 'miniBoletines', 'notasParciales',
      'notasFinales', 'solicitudesNotas', 'boletinPublicaciones', 'boletinesPublicados',
      'planteles', 'asistenciaMateria', 'resumenFaltasMateria', 'asistenciaBoletin',
    ]) {
      expect(block(col)).toContain('yearOpen(')
    }
  })

  it('la renovación por QR en users/{uid} exige el mismo nombre, ciclo abierto e inscripción en el mismo lote', () => {
    const u = block('users')
    expect(u).toContain("affectedKeys().hasOnly(['course', 'section', 'codigo', 'lastVisitAt'])")
    expect(u).toContain('resource.data.name == codeDoc(request.resource.data.codigo).nombre')
    expect(u).toContain('existsAfter(/databases/$(database)/documents/inscripciones/$(codeDoc(request.resource.data.codigo).anio')
    expect(block('directorio')).toContain('allow create, update: if isOwner(uid) && validDirectory(request.resource.data) && studentClaim(uid)')
  })
})
