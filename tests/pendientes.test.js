import { describe, it, expect } from 'vitest'
import { validPending, pendingRows, owed } from '../src/cursos/pendientesLogic'
import { boletinOf } from '../src/cursos/boletinLogic'
import { emptyDoc, toForm, fromForm, MAX_OBS } from '../src/cursos/notasLogic'

const p = (year, approvedOn = '', note = '') => ({ year, approvedOn, note })

describe('materias pendientes', () => {
  it('revisa año, fecha y observación', () => {
    expect(validPending(p('2'))).toBe(true)
    expect(validPending(p('2', '2026-12-10'))).toBe(true)
    for (const bad of [p('7'), p('2', '10/12/2026'), p('2', '', 'x'.repeat(201))]) expect(validPending(bad)).toBe(false)
  })
  it('en el boletín van primero las que debe', () => {
    const list = [p('3', '2026-12-10'), p('1'), p('2')]
    expect(owed(list)).toBe(2)
    expect(pendingRows(list).map((r) => `${r.subject} ${r.state} ${r.date}`.trim()))
      .toEqual(['Matemática 2° Pendiente', 'Matemática 1° Pendiente', 'Matemática 3° Aprobada 10/12/2026'])
  })
})

describe('observaciones', () => {
  it('pasan del formulario al boletín', () => {
    const { doc } = fromForm({ ...toForm(emptyDoc()), obs1: '  Muy buen trabajo ' })
    expect(doc.obs1).toBe('Muy buen trabajo')
    const b = boletinOf({ year: '2026', student: { name: 'A' }, curso: { course: '3', section: 'A' }, doc, records: [] })
    expect(b.row.obs1).toBe('Muy buen trabajo')
    expect(b.pending).toEqual([])
  })
  it('un documento anterior, sin observaciones, se sigue pudiendo editar', () => {
    const { obs1, obs2, ...old } = emptyDoc()
    expect(toForm(old)).toMatchObject({ obs1: '', obs2: '' })
  })
  it('tienen un largo máximo', () => {
    expect(fromForm({ ...toForm(), obs2: 'x'.repeat(MAX_OBS + 1) }).error).toContain('Observaciones')
  })
})
