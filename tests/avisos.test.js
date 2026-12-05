import { describe, it, expect } from 'vitest'
import { validNotice, arrange, typeLabel, TYPES, ALL } from '../src/cursos/avisosLogic'
import { HERRAMIENTAS } from '../src/cursos/data'

const n = (patch) => ({ id: 'x', scope: ALL, type: 'aviso', title: 'Título', text: 'Texto', date: '', active: true, at: new Date(2026, 11, 1), ...patch })

describe('avisos', () => {
  it('tiene los tres tipos del proyecto de pagos y boletines', () => {
    expect(TYPES.map((t) => t.label)).toEqual(['Importante', 'Calendario', 'Aviso'])
    expect(typeLabel('calendario')).toBe('Calendario')
  })
  it('pide título y texto, y fecha solo en el tipo Calendario', () => {
    expect(validNotice(n({}))).toBe(true)
    expect(validNotice(n({ title: '  ' }))).toBe(false)
    expect(validNotice(n({ text: '' }))).toBe(false)
    expect(validNotice(n({ title: 'x'.repeat(101) }))).toBe(false)
    expect(validNotice(n({ text: 'x'.repeat(501) }))).toBe(false)
    expect(validNotice(n({ type: 'calendario', date: '' }))).toBe(false)
    expect(validNotice(n({ type: 'calendario', date: '2026-12-10' }))).toBe(true)
    expect(validNotice(n({ type: 'aviso', date: '2026-12-10' }))).toBe(false)
    expect(validNotice(n({ type: 'otro' }))).toBe(false)
  })
  it('ordena: próximas fechas por cercanía y el resto del más nuevo al más viejo', () => {
    const list = [
      n({ id: 'a', type: 'calendario', date: '2026-12-20' }),
      n({ id: 'b', type: 'calendario', date: '2026-12-10' }),
      n({ id: 'c', type: 'calendario', date: '2026-11-01' }),
      n({ id: 'd', at: new Date(2026, 10, 1) }),
      n({ id: 'e', at: new Date(2026, 11, 3) }),
    ]
    const { upcoming, rest } = arrange(list, '2026-12-05')
    expect(upcoming.map((x) => x.id)).toEqual(['b', 'a'])
    expect(rest.map((x) => x.id)).toEqual(['e', 'c', 'd'])
  })
  it('la herramienta está lista y cerrada a los alumnos hasta abrirla', () => {
    const t = HERRAMIENTAS.find((h) => h.id === 'avisos')
    expect(t.ready).toBe(true)
    expect(t.open).toBe(false)
  })
})
