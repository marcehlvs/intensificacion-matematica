// Buscar la cuenta a la que se le asigna un rol: con cientos de cuentas, por nombre, email o curso.
import { describe, it, expect } from 'vitest'
import { findAccounts } from '../src/account/roles'

const accounts = [
  { uid: 'u1', name: 'María Pérez', email: 'maria.perez@gmail.com', course: '1', section: 'A' },
  { uid: 'u2', name: 'Álvaro Gómez', email: 'alvaro@gmail.com', course: '5', section: 'B' },
  { uid: 'u3', name: 'Marta Gómez', email: 'marta.gomez@hotmail.com', course: '5', section: 'B' },
]
const label = (a) => `${a.course}.º ${a.section}`

describe('findAccounts', () => {
  it('sin texto no muestra nada', () => {
    expect(findAccounts(accounts, '')).toEqual({ items: [], total: 0 })
    expect(findAccounts(accounts, '   ')).toEqual({ items: [], total: 0 })
  })
  it('ignora mayúsculas y tildes, y las palabras van en cualquier orden', () => {
    expect(findAccounts(accounts, 'maria').items.map((a) => a.uid)).toEqual(['u1'])
    expect(findAccounts(accounts, 'ALVARO').items.map((a) => a.uid)).toEqual(['u2'])
    expect(findAccounts(accounts, 'gomez alvaro').items.map((a) => a.uid)).toEqual(['u2'])
  })
  it('busca por email y por curso', () => {
    expect(findAccounts(accounts, 'hotmail').items.map((a) => a.uid)).toEqual(['u3'])
    expect(findAccounts(accounts, '5.º b', label).items.map((a) => a.uid)).toEqual(['u2', 'u3'])
  })
  it('limita los resultados y cuenta el total', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ uid: `x${i}`, name: `Alumno ${String(i).padStart(2, '0')}`, email: `a${i}@x.com` }))
    const r = findAccounts(many, 'alumno', () => '', 8)
    expect(r.items).toHaveLength(8)
    expect(r.total).toBe(30)
  })
  it('no falla con cuentas sin nombre o sin email', () => {
    expect(findAccounts([{ uid: 'z' }], 'a').total).toBe(0)
  })
})
