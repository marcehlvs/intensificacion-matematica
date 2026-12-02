import { describe, it, expect, vi } from 'vitest'
import { introSeen, markIntroSeen } from '../src/intro/seen'

const fake = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) } }

describe('intro en video', () => {
  it('por defecto se recuerda en el dispositivo (localStorage) y no solo en la sesión', () => {
    const local = fake(), session = fake()
    vi.stubGlobal('localStorage', local)
    vi.stubGlobal('sessionStorage', session)
    try {
      expect(introSeen()).toBe(false)
      markIntroSeen()
      expect(local.getItem('intro:visto')).toBe('1')
      expect(session.getItem('intro:visto')).toBeNull()
      expect(introSeen()).toBe(true)
    } finally { vi.unstubAllGlobals() }
  })
  it('se muestra hasta que el alumno la ve una vez en la sesión', () => {
    const s = fake()
    expect(introSeen(s)).toBe(false)
    markIntroSeen(s)
    expect(introSeen(s)).toBe(true)
  })
  it('sin almacenamiento disponible no falla y vuelve a mostrarse', () => {
    const roto = { getItem() { throw new Error('bloqueado') }, setItem() { throw new Error('bloqueado') } }
    expect(introSeen(roto)).toBe(false)
    expect(() => markIntroSeen(roto)).not.toThrow()
    expect(introSeen(undefined)).toBe(false)
    expect(() => markIntroSeen(null)).not.toThrow()
  })
})
