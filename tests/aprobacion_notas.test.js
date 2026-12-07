import { describe, it, expect } from 'vitest'
import { estadoNota, estadoLabel, aprobable, pendientesDeAprobar, checkAviso, MAX_AVISO } from '../src/account/aprobacionNotas'

describe('estado de las notas finales', () => {
  it('sin documento es «sin»; sin campo estado cuenta como cargada', () => {
    expect(estadoNota(undefined)).toBe('sin')
    expect(estadoNota({ nota: 8 })).toBe('cargada')
    expect(estadoNota({ nota: 8, estado: 'aprobada' })).toBe('aprobada')
  })
  it('etiquetas en castellano', () => {
    expect(estadoLabel('cargada')).toBe('Cargada')
    expect(estadoLabel('revisar')).toBe('A revisar')
    expect(estadoLabel('aprobada')).toBe('Aprobada')
    expect(estadoLabel('sin')).toBe('Sin cargar')
  })
  it('solo se aprueba lo cargado (o a revisar) que tiene nota o valoración', () => {
    expect(aprobable(undefined)).toBe(false)
    expect(aprobable({ nota: null, valoracion: null })).toBe(false)
    expect(aprobable({ nota: 0 })).toBe(true)
    expect(aprobable({ nota: null, valoracion: 'TEA' })).toBe(true)
    expect(aprobable({ nota: 7, estado: 'revisar' })).toBe(true)
    expect(aprobable({ nota: 7, estado: 'aprobada' })).toBe(false)
    expect(pendientesDeAprobar([{ nota: 7 }, { nota: 8, estado: 'aprobada' }, undefined].filter(Boolean))).toHaveLength(1)
  })
  it('el aviso es obligatorio y admite hasta 200 caracteres', () => {
    expect(checkAviso('')).not.toBe('')
    expect(checkAviso('   ')).not.toBe('')
    expect(checkAviso('Revisá la nota')).toBe('')
    expect(checkAviso('x'.repeat(MAX_AVISO))).toBe('')
    expect(checkAviso('x'.repeat(MAX_AVISO + 1))).not.toBe('')
  })
})
