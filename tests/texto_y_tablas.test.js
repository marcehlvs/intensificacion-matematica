import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { siguienteTamano, aplicarTamano, TAMANOS } from '../src/shared/TextSizeToggle'

describe('tamaño de letra', () => {
  it('cicla normal → grande → muy grande → normal y tolera valores raros', () => {
    expect(siguienteTamano('normal')).toBe('grande')
    expect(siguienteTamano('grande')).toBe('muygrande')
    expect(siguienteTamano('muygrande')).toBe('normal')
    expect(siguienteTamano('basura')).toBe('grande')
    expect(siguienteTamano(undefined)).toBe('grande')
  })
  it('aplica y quita el atributo del documento', () => {
    const attrs = {}
    const root = { setAttribute: (k, v) => { attrs[k] = v }, removeAttribute: (k) => { delete attrs[k] } }
    aplicarTamano('grande', root); expect(attrs['data-texto']).toBe('grande')
    aplicarTamano('normal', root); expect(attrs['data-texto']).toBeUndefined()
  })
  it('cada tamaño no normal tiene su regla en el CSS y el script inicial del HTML lo conoce', () => {
    const css = readFileSync('src/index.css', 'utf8')
    const html = readFileSync('index.html', 'utf8')
    for (const t of TAMANOS.filter((x) => x.id !== 'normal')) {
      expect(css).toContain(`html[data-texto='${t.id}']`)
      expect(html).toContain(t.id)
    }
    expect(html).toContain("'texto-matematica'")
  })
})

describe('encabezado fijo de las tablas de panel', () => {
  it('el contenedor limita el alto y el encabezado queda pegado arriba, sin romper la impresión', () => {
    const css = readFileSync('src/index.css', 'utf8')
    expect(css).toMatch(/\.ptable-wrap \{ overflow: auto; max-height: 72vh;/)
    expect(css).toMatch(/\.ptable thead th \{ position: sticky; top: 0;/)
    expect(css).toContain('html.print-panel .ptable-wrap { overflow: visible; max-height: none; }')
  })
})
