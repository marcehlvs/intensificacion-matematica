import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { studentRedirect } from '../src/sections'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')

describe('ingreso de una cuenta con rol', () => {
  it('vuelve a redirigir cuando cambia la dirección', () => {
    expect(app).toContain('window.location.replace(roleRedirect) }, [roleRedirect, path])')
  })
  it('al ingresar desde Mi cuenta no la manda a la portada', () => {
    expect(app).toContain("if (!roleOnly) window.location.hash = '#/'")
  })
})

describe('cuenta con rol que además tiene perfil de alumno', () => {
  const profile = { name: 'F', course: '1', section: 'A' }
  it('no la mueve la redirección de alumno', () => {
    for (const role of ['familia', 'preceptor', 'directivo', 'docente', 'baja']) {
      expect(studentRedirect({ role, profile }, role)).toBeNull()
    }
  })
  it('un alumno sin rol sigue volviendo a la portada', () => {
    expect(studentRedirect({ profile }, 'familia')).toBe('#/')
  })
})
