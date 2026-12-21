import { describe, it, expect } from 'vitest'
import { alumnosSinCuenta, idSinCuenta, uniones } from '../src/account/estructuraLogic'

describe('alumnos sin cuenta', () => {
  it('saltea vacíos, repetidos y a quienes ya están', () => {
    expect(alumnosSinCuenta('Wayne Bruce\n\n  Grayson   Dick \ngrayson dick', [{ name: 'wayne bruce' }]))
      .toEqual({ nuevos: ['Grayson Dick'], salteados: ['Wayne Bruce', 'grayson dick'] })
  })
  it('arma un id que no se confunde con el de una cuenta', () => {
    expect(idSinCuenta()).toMatch(/^manual_[a-z0-9]{24}$/)
  })
})

describe('unión con la cuenta', () => {
  const a = (uid, name, manual) => ({ uid, name, manual, course: '1', section: 'A' })
  it('solo ofrece unir nombres idénticos y avisa los demás', () => {
    const r = uniones([a('m1', 'Wayne Bruce', true), a('m2', 'Grayson Dick', true), a('c1', 'Wayne Bruce'), a('c2', 'Grayson Richard')], { course: '1', section: 'A' })
    expect(r.pares.map((p) => p.cuenta.uid)).toEqual(['c1'])
    expect(r.sinCoincidencia.map((c) => c.uid)).toEqual(['c2'])
  })
})
