import { describe, it, expect } from 'vitest'
import { validMaterial, toDocData, byType } from '../src/cursos/materialLogic'

const base = { groups: ['5-B', '5-A'], type: 'apunte', title: 'Límites', text: '', link: 'https://drive.google.com/x', active: true }

describe('material del curso', () => {
  it('pide curso, título y enlace https', () => {
    expect(validMaterial(base)).toBe(true)
    for (const bad of [{ groups: [] }, { title: ' ' }, { link: '' }, { link: 'javascript:alert(1)' }, { link: 'http://x.com' }, { type: 'otro' }]) {
      expect(validMaterial({ ...base, ...bad })).toBe(false)
    }
  })
  it('si está oculto no es visible para ningún curso', () => {
    expect(toDocData(base).visible).toEqual(['5-A', '5-B'])
    expect(toDocData({ ...base, active: false }).visible).toEqual([])
  })
  it('agrupa por tipo y omite los vacíos', () => {
    expect(byType([{ type: 'tp' }, { type: 'programa' }]).map((t) => t.id)).toEqual(['programa', 'tp'])
  })
})
