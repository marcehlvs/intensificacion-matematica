import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

describe('ingreso de una cuenta con rol', () => {
  it('vuelve a redirigir cuando cambia la dirección', () => {
    expect(app).toContain('window.location.replace(roleRedirect) }, [roleRedirect, path])')
  })
  it('al ingresar desde Mi cuenta no la manda a la portada', () => {
    expect(app).toContain("if (!roleOnly) window.location.hash = '#/'")
  })
})
