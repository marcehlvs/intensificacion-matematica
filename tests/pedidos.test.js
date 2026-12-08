import { describe, it, expect } from 'vitest'
import { finalCalculada, anualDocs, textoIntensificacion } from '../src/account/docenteLogic'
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

describe('intensificación y nota final', () => {
  it('aprobados los dos en la cursada: promedio', () => { expect(finalCalculada(8, 7)).toBe(7.5) })
  it('la 1.ª intensificación aprueba el 1.º solo con 7', () => {
    expect(finalCalculada(5, 7, { int1: 8 })).toBe(7.5)
    expect(finalCalculada(5, 7, { int1: 6 })).toBeNull()
  })
  it('debe los dos y rinde la materia completa: esa nota', () => {
    expect(finalCalculada(3, 5, { dic: 4 })).toBe(4)
    expect(finalCalculada(3, 5, { dic: 2, feb: 5 })).toBe(5)
  })
  it('debe uno y lo aprueba con 4: promedio', () => { expect(finalCalculada(8, 3, { dic2: 4 })).toBe(6) })
  it('uno en diciembre y otro en febrero', () => { expect(finalCalculada(3, 3, { dic1: 4, feb2: 4 })).toBe(4) })
  it('si queda algo sin aprobar no hay final; la nota entera no vale si debía uno solo', () => {
    expect(finalCalculada(8, 3, { dic2: 3 })).toBeNull()
    expect(finalCalculada(8, 3, { dic: 9 })).toBeNull()
  })
  it('no vuelve a guardar lo que no cambió; la final a mano gana', () => {
    const args = { periodo: { id: 'a', anio: '2026' }, cursoId: 'c', asignaturaId: 'm', uid: 'u', c1: 8, c2: 7 }
    const first = anualDocs(args)
    expect(first.changed).toBe(true)
    expect(anualDocs({ ...args, prev: first.note, prevFinal: first.final }).changed).toBe(false)
    expect(anualDocs({ ...args, manual: 9 }).final.nota).toBe(9)
    expect(anualDocs({ ...args, c1: null, c2: null }).changed).toBe(false)
  })
  it('texto del boletín', () => {
    expect(textoIntensificacion({ dic: 4 }, 'dic')).toBe('4')
    expect(textoIntensificacion({ int1: 8, dic2: 4 }, 'dic')).toBe('1.º: 8 · 2.º: 4')
    expect(textoIntensificacion({ feb2: 4.5 }, 'feb')).toBe('2.º: 4,5')
  })
})
