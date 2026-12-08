// Patch 0005: abrir un QR con una cuenta que ya tiene perfil, rol o es docente avisa en vez de descartar el código en silencio.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { YA_TIENE_CUENTA } from '../src/account/codigosLogic'

const cloud = vi.hoisted(() => ({ teacher: false, profile: null, rol: null, claims: [] }))
vi.mock('../src/firebase/backend', () => ({
  isTeacher: async () => cloud.teacher,
  isTester: async () => false,
  getProfile: async () => cloud.profile,
  getMyRole: async () => cloud.rol,
  claimInvitation: async () => null,
  claimCode: async (uid, email, code) => { cloud.claims.push(code); cloud.profile = { name: 'Ana', course: '1', section: 'A', visits: 0, pdfClicks: 0 }; return { tipo: 'alumno', nombre: 'Ana' } },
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
const CODE = 'A'.repeat(32)
const user = { uid: 'u1', email: 'u@x.com', verified: true }
const profileOk = { name: 'Luis', course: '2', section: 'A', visits: 1, pdfClicks: 0, estado: 'aprobado' }

beforeEach(() => { globalThis.localStorage = device(); Object.assign(cloud, { teacher: false, profile: null, rol: null, claims: [] }) })

describe('abrir un QR con una cuenta que ya existe', () => {
  it('con perfil: avisa, no reclama el código y lo borra del dispositivo', async () => {
    cloud.profile = profileOk
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    expect(captureIngresoCode(`#/ingreso/${CODE}`)).toBe(true)
    await loadAccount(user)
    expect(getAccount().ingreso).toEqual({ ok: false, message: YA_TIENE_CUENTA })
    expect(cloud.claims).toEqual([])
    expect(localStorage.getItem('ingreso:codigo')).toBeNull()
    expect(getAccount().codigoPendiente).toBe(false)
  })
  it('con rol de la escuela: también avisa', async () => {
    cloud.rol = 'preceptor'
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    captureIngresoCode(`#/ingreso/${CODE}`)
    await loadAccount(user)
    expect(getAccount().ingreso).toEqual({ ok: false, message: YA_TIENE_CUENTA })
    expect(cloud.claims).toEqual([])
  })
  it('cuenta docente: avisa y no reclama', async () => {
    cloud.teacher = true
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    captureIngresoCode(`#/ingreso/${CODE}`)
    await loadAccount(user)
    expect(getAccount().ingreso).toEqual({ ok: false, message: YA_TIENE_CUENTA })
    expect(cloud.claims).toEqual([])
  })
  it('el aviso se da una sola vez: al volver a cargar la cuenta ya no hay código ni aviso', async () => {
    cloud.profile = profileOk
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    captureIngresoCode(`#/ingreso/${CODE}`)
    await loadAccount(user)
    await loadAccount(user)
    expect(getAccount().ingreso).toBeNull()
  })
  it('sin cambios: una cuenta nueva sigue reclamando el código', async () => {
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    captureIngresoCode(`#/ingreso/${CODE}`)
    await loadAccount(user)
    expect(cloud.claims).toEqual([CODE])
    expect(getAccount().ingreso).toMatchObject({ ok: true, tipo: 'alumno', nombre: 'Ana' })
  })
  it('sin código no hay aviso', async () => {
    cloud.profile = profileOk
    const { loadAccount, getAccount } = await import('../src/account/store')
    await loadAccount(user)
    expect(getAccount().ingreso).toBeNull()
  })
  it('con la sesión ya abierta, abrir el enlace vuelve a cargar la cuenta y avisa enseguida', async () => {
    cloud.profile = profileOk
    const { loadAccount, getAccount, captureIngresoCode } = await import('../src/account/store')
    await loadAccount(user)
    expect(getAccount().ingreso).toBeNull()
    captureIngresoCode(`#/ingreso/${CODE}`)
    await vi.waitFor(() => expect(getAccount().ingreso).toEqual({ ok: false, message: YA_TIENE_CUENTA }))
    expect(cloud.claims).toEqual([])
  })
})
