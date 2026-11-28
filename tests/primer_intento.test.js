import { describe, it, expect, vi, beforeEach } from 'vitest'

let stored
const writes = []
vi.mock('firebase/app', () => ({ initializeApp: () => ({}) }))
vi.mock('firebase/auth', () => ({ getAuth: () => ({}) }))
vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}), doc: (...p) => p.slice(1).join('/'), serverTimestamp: () => 'ahora',
  getDoc: async () => ({ data: () => stored }),
  setDoc: async (ref, data) => { writes.push(data.items) },
}))
const { recordResults } = await import('../src/firebase/backend')

describe('guardado de resultados', () => {
  beforeEach(() => { stored = undefined; writes.length = 0 })
  it('guarda el primer examen', async () => {
    await recordResults('u', 'a', { x: false }, { firstOnly: true })
    stored = { pdfs: 1 } // haber pedido el PDF antes no cuenta como intento
    await recordResults('u', 'a', { x: true }, { firstOnly: true })
    expect(writes).toEqual([{ x: false }, { x: true }])
  })
  it('no cambia un examen ya guardado, tampoco con otros ítems', async () => {
    stored = { items: { x: 'blanco' } }
    await recordResults('u', 'a', { x: true, y: true }, { firstOnly: true })
    expect(writes).toEqual([])
  })
  it('la práctica sigue actualizando', async () => {
    stored = { items: { x: false } }
    await recordResults('u', 'a', { x: true })
    expect(writes).toEqual([{ x: true }])
  })
})
