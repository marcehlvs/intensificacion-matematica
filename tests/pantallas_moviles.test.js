// Patch 0004: sesión unificada en los paneles, solapas deslizables en el celular y limpieza de clases y variables de CSS.
import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8')
const css = read('index.css')

vi.mock('../src/account/store', () => ({ backend: async () => ({ logout: async () => {} }), useAccount: () => ({}) }))

describe('sesión unificada', () => {
  it('muestra el email y «Cerrar sesión» con el estilo .session', async () => {
    const { default: BarraSesion } = await import('../src/account/BarraSesion')
    const h = renderToStaticMarkup(createElement(BarraSesion, { email: 'a@x.com' }))
    expect(h).toContain('class="session"')
    expect(h).toContain('<span>a@x.com</span>')
    expect(h).toContain('Cerrar sesión')
  })
  it('todos los paneles la usan y ninguno dibuja su propio «Cerrar sesión» ni el email en el encabezado', () => {
    for (const f of ['Teacher', 'Preceptor', 'Directivo', 'Materias', 'Familia', 'Pending']) {
      const src = read(`account/${f}.jsx`)
      expect(src, f).toContain('<BarraSesion')
      expect(src, f).not.toContain('Cerrar sesión')
      expect(src, f).not.toMatch(/<p className="sub">\{user\??\.email\}/)
    }
  })
})

describe('solapas en el celular', () => {
  it('van en una sola fila con desplazamiento lateral por debajo de 768 px', () => {
    const m = /@media \(max-width: 767px\) \{\s*\.tabs \{([^}]*)\}\s*\.tabs button \{([^}]*)\}/.exec(css)
    expect(m).not.toBeNull()
    expect(m[1]).toContain('flex-wrap: nowrap')
    expect(m[1]).toContain('overflow-x: auto')
    expect(m[2]).toContain('flex: none')
    expect(m[2]).toContain('white-space: nowrap')
  })
})

describe('limpieza de CSS', () => {
  it('no quedan variables --space-* (el sistema usa --s-*)', () => {
    expect(css).not.toMatch(/--space-\d/)
  })
  it('.seg es una sola clase (el grupo de botones de radio); el botón de Geometría se llama .seg-btn', () => {
    expect(css.match(/^\.seg \{/gm)).toHaveLength(1)
    expect(css).toMatch(/^\.seg-btn \{/m)
    expect(read('intensificacion/engine/Geometry.jsx')).not.toMatch(/className="seg"/)
    expect(css).not.toContain('.att-row .seg')
  })
  it('no quedan las clases .h2 ni .bol-pend sin estilo', () => {
    for (const f of ['account/Familia.jsx', 'cursos/Boletin.jsx']) expect(read(f), f).not.toMatch(/"h2"|bol-pend/)
    expect(css).not.toMatch(/\.bol-pend|\.h2\b/)
  })
})
