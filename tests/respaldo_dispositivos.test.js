// El ingreso completo con un Firebase de mentira: celular primero y después la computadora.
import { describe, it, expect, vi } from 'vitest'

const cloud = vi.hoisted(() => ({ backups: {}, avatar: null }))
vi.mock('../src/firebase/backend', async () => {
  const { toDoc, fromDoc } = await import('../src/account/backup')
  return {
    isTeacher: async () => true,
    getProfile: async () => null,
    getHidden: async () => null,
    getAvatarPref: async () => cloud.avatar,
    saveAvatarPref: async (_, pref) => { cloud.avatar = pref },
    listBackups: async () => Object.fromEntries(Object.entries(cloud.backups).map(([id, d]) => [id, fromDoc(d)])),
    transactBackup: async (_, id, decide) => { const next = decide(fromDoc(cloud.backups[id])); if (next) cloud.backups[id] = toDoc(next) },
  }
})

const device = () => {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null, get length() { return m.size },
  }
}

describe('ingreso en dos dispositivos (cuenta docente)', () => {
  it('lo del celular (respuestas, avatar ganado y personaje) llega a la computadora; el reinicio lo borra', async () => {
    const { loadAccount, wipeBackups } = await import('../src/account/store')
    const user = { uid: 'yo', email: 'a@b.com', verified: true }
    const phone = device(), pc = device()
    phone.setItem('intensificacion:v1:6A-c1-practica@yo', JSON.stringify({ values: { x: '(1;5)' }, checked: { '1a': true } }))
    phone.setItem('avatar:6A-c1-practica@yo', JSON.stringify({ by: { rulos: { won: ['1a'], best: 0 } } }))
    phone.setItem('avatar:pref@yo', JSON.stringify({ character: 'rulos', look: 'gorra' }))

    globalThis.localStorage = phone
    await loadAccount(user)
    expect(Object.keys(cloud.backups)).toEqual(['6A-c1-practica'])
    expect(cloud.avatar).toEqual({ character: 'rulos', look: 'gorra' })

    globalThis.localStorage = pc
    await loadAccount(user)
    expect(JSON.parse(pc.getItem('intensificacion:v1:6A-c1-practica@yo')).values.x).toBe('(1;5)')
    expect(JSON.parse(pc.getItem('avatar:6A-c1-practica@yo')).by.rulos.won).toEqual(['1a'])
    expect(JSON.parse(pc.getItem('avatar:pref@yo'))).toEqual({ character: 'rulos', look: 'gorra' })

    await wipeBackups()
    globalThis.localStorage = phone
    await loadAccount(user)
    expect(JSON.parse(phone.getItem('intensificacion:v1:6A-c1-practica@yo')).values).toEqual({})
    expect(JSON.parse(phone.getItem('avatar:6A-c1-practica@yo')).by).toEqual({})
  })
})
