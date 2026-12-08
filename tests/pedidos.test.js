import { describe, it, expect } from 'vitest'
import { pedidoId, pedidoDoc, checkMensaje, fechaCorta, cargadas, estadoPedido } from '../src/account/pedidosLogic'

describe('pedido de calificaciones', () => {
  it('id «periodo_curso_materia» y documento sin espacios de más', () => {
    expect(pedidoId('2026_1-cuatrimestre', 'c', 'm')).toBe('2026_1-cuatrimestre_c_m')
    expect(pedidoDoc({ periodo: { id: 'p', anio: '2026' }, cursoId: 'c', asignaturaId: 'm', mensaje: '  hola ' }))
      .toEqual({ anio: '2026', cursoId: 'c', asignaturaId: 'm', periodoId: 'p', mensaje: 'hola' })
  })
  it('limita el mensaje y muestra la fecha como día/mes/año', () => {
    expect(checkMensaje('x'.repeat(200))).toBe('')
    expect(checkMensaje('x'.repeat(201))).not.toBe('')
    expect(fechaCorta('2026-12-15')).toBe('15/12/2026')
    expect(fechaCorta('')).toBe('')
  })
  it('cuenta solo los alumnos con calificación y dice si se leyó', () => {
    expect(cargadas({ a: { nota: 0 }, b: { nota: null, valoracion: 'TEA' } }, ['a', 'b', 'c'])).toBe(1)
    expect([estadoPedido(null), estadoPedido({}), estadoPedido({ leidoPor: 'd' })]).toEqual(['Sin pedir', 'Sin leer', 'Leído'])
  })
})
