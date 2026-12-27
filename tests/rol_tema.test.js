import { describe, it, expect, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('../src/account/store', () => ({
  backend: async () => ({ logout: async () => {} }),
  useAccount: () => ({ user: { uid: 'u1', name: 'Luis Gómez' }, profile: null }),
}))
import { rolTema, aplicarRolTema, saludoHora, primerNombre, LEMA, THEME_COLOR, THEME_COLOR_BASE } from '../src/account/rolTema'
import { ROLES } from '../src/account/roles'

describe('rolTema', () => {
  const user = { uid: 'u1' }
  it('sin sesión no hay tema de rol', () => {
    expect(rolTema({ user: null, teacher: true, role: 'directivo' })).toBe(null)
    expect(rolTema()).toBe(null)
  })
  it('el docente titular usa el tema docente', () => {
    expect(rolTema({ user, teacher: true, role: null })).toBe('docente')
  })
  it('cada rol de la escuela tiene su tema', () => {
    for (const r of ['docente', 'preceptor', 'directivo', 'familia']) expect(rolTema({ user, teacher: false, role: r })).toBe(r)
  })
  it('el alumno, las bajas y los roles desconocidos conservan el azul', () => {
    expect(rolTema({ user, teacher: false, role: null })).toBe(null)
    expect(rolTema({ user, teacher: false, role: 'baja' })).toBe(null)
    expect(rolTema({ user, teacher: false, role: 'otro' })).toBe(null)
  })
  it('todo rol asignable tiene color de barra', () => {
    for (const r of ROLES.filter((x) => x.id !== 'alumno')) expect(THEME_COLOR[r.id]).toBeTruthy()
  })
})

describe('saludo de los paneles', () => {
  it('saluda según la hora', () => {
    expect(saludoHora(7)).toBe('Buenos días')
    expect(saludoHora(15)).toBe('Buenas tardes')
    expect(saludoHora(23)).toBe('Buenas noches')
    expect(saludoHora(3)).toBe('Buenas noches')
  })
  it('toma solo el primer nombre y tolera vacíos', () => {
    expect(primerNombre('  Ana María Pérez ')).toBe('Ana')
    expect(primerNombre('')).toBe('')
    expect(primerNombre(null)).toBe('')
  })
  it('BarraSesion suma el saludo solo con un rol que tiene frase', async () => {
    const { default: BarraSesion } = await import('../src/account/BarraSesion')
    for (const rol of Object.keys(LEMA)) expect(renderToStaticMarkup(createElement(BarraSesion, { email: 'p@x.com', rol }))).toContain('class="saludo"')
    for (const rol of ['', 'Pendiente', 'Baja']) {
      const h = renderToStaticMarkup(createElement(BarraSesion, { email: 'p@x.com', rol }))
      expect(h).not.toContain('class="saludo"')
      expect(h).toContain('Cerrar sesión')
    }
  })
})

describe('aplicarRolTema', () => {
  const fakeDoc = () => {
    const attrs = {}
    const meta = { content: '', setAttribute(k, v) { if (k === 'content') this.content = v } }
    return {
      attrs, meta,
      documentElement: { setAttribute: (k, v) => { attrs[k] = v }, removeAttribute: (k) => { delete attrs[k] } },
      querySelector: () => meta,
    }
  }
  it('pone y saca el atributo y el color de la barra', () => {
    const d = fakeDoc()
    aplicarRolTema('familia', d)
    expect(d.attrs['data-rol']).toBe('familia')
    expect(d.meta.content).toBe(THEME_COLOR.familia)
    aplicarRolTema(null, d)
    expect(d.attrs['data-rol']).toBeUndefined()
    expect(d.meta.content).toBe(THEME_COLOR_BASE)
  })
})
