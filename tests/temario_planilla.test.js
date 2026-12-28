import { describe, it, expect } from 'vitest'
import { usaTemarioDeLaApp } from '../src/account/planillaLogic'

const caso = (anio, seccion, asignaturaId = 'matematica', esAdmin = true) =>
  usaTemarioDeLaApp({ esAdmin, asignaturaId, curso: { anio, seccion } })

describe('temario de la app en la planilla', () => {
  it('lo usa en los seis cursos del docente administrador', () => {
    for (const c of ['1A', '2A', '3A', '5A', '5B', '6B']) expect(caso(Number(c[0]), c[1])).toBe(true)
  })
  it('no lo usa en otro curso, otra materia ni otra cuenta', () => {
    expect(caso(1, 'B')).toBe(false)
    expect(caso(6, 'A')).toBe(false)
    expect(caso(1, 'A', 'historia')).toBe(false)
    expect(caso(1, 'A', 'matematica', false)).toBe(false)
    expect(usaTemarioDeLaApp({ esAdmin: true, asignaturaId: 'matematica' })).toBe(false)
  })
})
