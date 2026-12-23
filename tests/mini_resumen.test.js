import { describe, it, expect } from 'vitest'
import { resumenFila } from '../src/account/miniBoletinLogic'

const term = (x = {}) => ({ valoracion: '', nota: '', detalle: [], ...x })
const fila = (x) => ({ verValoracion: true, verFinal: false, verParciales: true, verAsistencia: true, faltas: null, cuatrimestres: [term(), term()], ...x })

describe('resumen de una materia sin desplegar', () => {
  it('muestra la valoración y las inasistencias, y «—» sin dato', () => {
    const r = resumenFila(fila({ cuatrimestres: [term(), term({ valoracion: 'TEP' })], faltas: { total: '3¼' } }))
    expect(r.map((d) => d.valor)).toEqual(['—', 'TEP', '3¼'])
    expect(r[1].tono).toBe('tep')
  })
  it('con solo parciales cuenta las notas y no inventa inasistencias', () => {
    const r = resumenFila(fila({ verValoracion: false, verAsistencia: false, cuatrimestres: [term({ detalle: [{}, {}] }), term()] }))
    expect(r.map((d) => d.valor)).toEqual(['2 notas', '—'])
  })
})
