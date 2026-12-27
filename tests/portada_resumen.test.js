import { describe, it, expect } from 'vitest'
import { contarRacha } from '../src/shared/racha'
import { proximaActividad } from '../src/account/seguirLogic'

const hoy = new Date(2026, 2, 1)

describe('Racha', () => {
  it('cuenta días seguidos, también al cambiar de mes', () => {
    expect(contarRacha(['2026-02-27', '2026-02-28', '2026-03-01'], hoy)).toEqual({ dias: 3, hoy: true })
  })
  it('sigue en pie si hoy todavía no practicó y se corta con un día vacío', () => {
    expect(contarRacha(['2026-02-28'], hoy)).toEqual({ dias: 1, hoy: false })
    expect(contarRacha(['2026-02-27'], hoy)).toEqual({ dias: 0, hoy: false })
  })
})

describe('Próxima actividad', () => {
  const section = { terms: [{ id: '1', activities: [{ slug: 'a' }, { slug: 'b' }] }, { id: '2', activities: [{ slug: 'c' }] }] }
  const con = (estados) => (a) => ({ status: estados[a.slug] || 'none', total: 1 })
  it('primero la empezada; si no, la primera sin empezar', () => {
    expect(proximaActividad(section, con({ c: 'progress' })).activity.slug).toBe('c')
    expect(proximaActividad(section, con({ a: 'done' })).activity.slug).toBe('b')
  })
  it('no sugiere nada si está todo hecho', () => {
    expect(proximaActividad(section, con({ a: 'done', b: 'done', c: 'done' }))).toBe(null)
  })
})
