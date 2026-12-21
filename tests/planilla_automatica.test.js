import { describe, it, expect, vi } from 'vitest'
import { completarFilas, filaDeAlumno, sincronizarPlanilla } from '../src/account/planillaLogic'

const temas = { 1: ['Racionales', 'Problemas'], 2: ['Decimales'] }
const bruce = { uid: 'b', nombre: 'Bruce Wayne' }
const link = { cursoId: '1A', asignaturaId: 'mat', docenteUid: 'd' }
const fake = (planilla = null, dic = true) => ({
  getConfigPlanillas: async () => ({ anio: '2026', dic }), getPlanilla: async () => planilla,
  crearPlanilla: vi.fn(), guardarPlanilla: vi.fn(),
})
const correr = (b) => sincronizarPlanilla(b, { anio: '2026', link, preceptorUid: 'p', userUid: 'd', temas, deudores: [{ alumno: bruce, debe1: true, debe2: true }] })

describe('planilla automática', () => {
  it('suma los temas del segundo cuatrimestre sin reponer el que el docente quitó', () => {
    const previa = { ...filaDeAlumno(bruce, { debe1: true }, temas), pendientes: ['Racionales'] }
    const [f] = completarFilas([previa], [{ alumno: bruce, debe1: true, debe2: true }], temas)
    expect(f.pendientes).toEqual(['Racionales', 'Decimales'])
  })
  it('crea el borrador con el alumno y sus contenidos', async () => {
    const b = fake()
    expect(await correr(b)).toBe('actualizada')
    expect(b.crearPlanilla.mock.calls[0][1].filas[0].pendientes).toEqual(['Racionales', 'Problemas', 'Decimales'])
  })
  it('no escribe si diciembre está cerrado o la planilla ya se envió o fue devuelta', async () => {
    for (const b of [fake(null, false), fake({ estado: 'completa', filas: [] }), fake({ estado: 'borrador', motivoDevolucion: 'x', filas: [] })]) {
      await correr(b)
      expect(b.crearPlanilla).not.toHaveBeenCalled()
      expect(b.guardarPlanilla).not.toHaveBeenCalled()
    }
  })
})
