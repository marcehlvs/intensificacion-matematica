import { describe, it, expect, vi, beforeEach } from 'vitest'
import { exprEqual, toTex } from '../src/intensificacion/engine/expr'

describe('corrector de expresiones', () => {
  it('x y |x| ya no pasan por iguales (se prueba también con x negativa)', () => {
    expect(exprEqual('x', 'abs(x)')).toBe(false)
    expect(exprEqual('|x|', 'abs(x)')).toBe(true)
    expect(exprEqual('sqrt(x^2)', 'x')).toBe(false)
    expect(exprEqual('x^2', '|x|^2')).toBe(true)
  })
  it('donde la función no existe para x negativa, sigue valiendo', () => {
    expect(exprEqual('1/x', '1/x')).toBe(true)
    expect(exprEqual('ln(x)', 'ln(x)')).toBe(true)
    expect(exprEqual('sqrt(x)+1', '1+sqrt(x)')).toBe(true)
    expect(exprEqual('x^3-2x', '2x(3x^2-1)/2 - 0*x')).toBe(false)
  })
  it('e^2x se lee e^(2x), no (e²)·x', () => {
    expect(exprEqual('e^2x', 'exp(2*x)')).toBe(true)
    expect(exprEqual('e^2x', 'e^2*x')).toBe(false)
    expect(exprEqual('3e^2x', '3*exp(2*x)')).toBe(true)
    expect(exprEqual('e^-x', 'exp(-x)')).toBe(true)
    expect(exprEqual('e^3x^2', 'exp(3*x^2)')).toBe(true)
    expect(exprEqual('e^(2x)+1', 'exp(2*x)+1')).toBe(true)
    expect(toTex('e^2x')).toBe('{e}^{2\\,x}')
  })
  it('sen2x se lee sen(2x); con paréntesis sigue igual', () => {
    expect(exprEqual('sen2x', 'sin(2*x)')).toBe(true)
    expect(exprEqual('cos3x', 'cos(3*x)')).toBe(true)
    expect(exprEqual('ln2x', 'ln(2*x)')).toBe(true)
    expect(exprEqual('sen(x)cos(x)', 'sin(x)*cos(x)')).toBe(true)
    expect(exprEqual('sqrt(x+1)', 'sqrt(x+1)')).toBe(true)
  })
  it('acepta la respuesta como se muestra: eˣ, e⁻ˣ, x²', () => {
    expect(exprEqual('eˣ', 'exp(x)')).toBe(true)
    expect(exprEqual('e⁻ˣ', 'exp(-x)')).toBe(true)
    expect(exprEqual('x²', 'x^2')).toBe(true)
    expect(exprEqual('eˣ − 1', 'exp(x)-1')).toBe(true)
  })
})

// Firebase de mentira: el primer envío falla (sin conexión) y después anda.
const cloud = vi.hoisted(() => ({ online: false, scores: [], results: [], visits: [], slowTeacher: null }))
vi.mock('../src/firebase/backend', () => ({
  isTeacher: async () => (cloud.slowTeacher ? cloud.slowTeacher : false),
  getProfile: async () => ({ name: 'Ana', course: '3', section: 'A' }),
  getHidden: async () => null,
  getAvatarPref: async () => null,
  saveAvatarPref: async () => {},
  listBackups: async () => ({}),
  transactBackup: async () => {},
  recordVisit: async (uid) => { cloud.visits.push(uid) },
  saveScore: async (uid, id, data) => { if (!cloud.online) throw new Error('offline'); cloud.scores.push([uid, id, data]) },
  recordResults: async (uid, id, items, options) => { if (!cloud.online) throw new Error('offline'); cloud.results.push([uid, id, items, options]) },
  watchScores: () => () => {},
}))

const device = () => {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } }
}
const user = { uid: 'ana', email: 'a@b.com', verified: true }
const exercises = [{ n: 1, title: 'Uno', items: [{ id: '1a', fields: [] }, { id: '1b', fields: [] }] }]

beforeEach(() => { cloud.online = false; cloud.scores = []; cloud.results = []; cloud.visits = []; cloud.slowTeacher = null })

describe('envíos sin conexión', () => {
  it('un resultado que no llegó queda guardado y se reenvía al volver la conexión', async () => {
    globalThis.localStorage = device()
    const store = await import('../src/account/store')
    await store.loadAccount(user)
    store.trackResults('3A-c1-examen-1', { '1a': true, '1b': false }, { firstOnly: true })
    store.trackScore('3A-c1-examen-1', '3.º · 1.er cuatrimestre · Examen 1', exercises, { '1a': true, '1b': false }, false)
    await new Promise((r) => setTimeout(r, 20))
    expect(store.getAccount().saveError).toBe(true)
    expect(JSON.parse(localStorage.getItem('cuenta:pendiente:ana'))['score:3A-c1-examen-1'].exercises[0].items).toEqual([{ id: '1a' }, { id: '1b' }])

    // «Se cierra la página»: al abrirla de nuevo, con conexión, se reenvía lo guardado.
    cloud.online = true
    await store.loadAccount(user)
    await new Promise((r) => setTimeout(r, 20))
    expect(cloud.scores.map((s) => s[1])).toEqual(['3A-c1-examen-1'])
    expect(cloud.results.map((r) => r[1])).toEqual(['3A-c1-examen-1'])
    expect(localStorage.getItem('cuenta:pendiente:ana')).toBeNull()
    expect(store.getAccount().saveError).toBe(false)
  })
})

describe('cambio de cuenta durante la carga', () => {
  it('si se cierra sesión mientras carga, la carga vieja no pisa el estado', async () => {
    globalThis.localStorage = device()
    const store = await import('../src/account/store')
    let release
    cloud.slowTeacher = new Promise((r) => { release = r })
    const slow = store.loadAccount(user)
    await store.loadAccount(null) // cierra sesión
    release(false)
    await slow
    expect(store.getAccount().user).toBeNull()
    expect(store.getAccount().status).toBe('ready')
    expect(cloud.visits).toEqual([])
  })
})
