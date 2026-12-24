import { describe, it, expect } from 'vitest'
import { claveConsulta, respuestasNuevas, porVencer } from '../src/cursos/novedadesLogic'
import { mensajeWhatsApp } from '../src/cursos/avisosLogic'

const d = (s) => new Date(s)
describe('novedades del alumno', () => {
  it('una respuesta vista deja de ser nueva, salvo que llegue otra', () => {
    const c = { id: '1', answer: 'ok', answeredAt: d('2026-12-20') }
    const vistas = new Set([claveConsulta(c)])
    expect(respuestasNuevas([c], vistas)).toEqual([])
    expect(respuestasNuevas([{ ...c, followAnswerAt: d('2026-12-21') }], vistas)).toHaveLength(1)
  })
  it('por vencer: solo sin entregar y dentro de la semana', () => {
    const now = d('2026-12-23').getTime()
    const tasks = [{ id: 'a', due: d('2026-12-25') }, { id: 'b', due: d('2026-12-24') }, { id: 'c', due: d('2027-02-01') }, { id: 'x', due: d('2026-12-01') }]
    expect(porVencer(tasks, [{ task: 'b' }], now).map((t) => t.id)).toEqual(['a'])
  })
  it('WhatsApp lleva título, fecha y enlace', () => {
    const u = decodeURIComponent(mensajeWhatsApp({ title: 'Prueba', text: 'Traer carpeta', type: 'calendario', date: '2026-12-30' }, 'https://x.app'))
    expect(u).toContain('*Prueba*\nFecha: 30/12/2026\nTraer carpeta\n\nhttps://x.app')
  })
})
