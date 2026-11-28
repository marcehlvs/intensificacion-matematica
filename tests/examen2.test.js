import { describe, it, expect } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { examen2Id, releasedExtras, termReport, hasActivity } from '../src/account/progressData'
import { readPrivateFile } from '../src/account/logic'
import { pack, unpack } from '../src/firebase/privateMaterial'

const first = COURSES[0].sections.A.terms[0]
const sixth = COURSES.find((c) => c.id === '6').sections.B.terms[1]
const fake = (term) => ({ slug: 'examen-2', mode: 'examen', title: 'Examen 2', id: examen2Id(term), exercises: [{ n: 1, title: 'Tema', items: [{ id: 'x1' }, { id: 'x2' }] }] })

describe('Examen 2 habilitado por el docente', () => {
  it('el identificador sale del de la práctica', () => {
    expect(examen2Id(first)).toBe('1A-c1-examen-2')
    expect(examen2Id(sixth)).toBe('6A-c2-examen-2')
  })

  it('solo entra al panel si el docente lo habilitó', () => {
    const doc = (released) => ({ id: examen2Id(first), released, json: pack(fake(first)) })
    expect(releasedExtras([], first, unpack)).toEqual([])
    expect(releasedExtras([doc(false)], first, unpack)).toEqual([])
    expect(releasedExtras([{ id: examen2Id(first), json: pack(fake(first)) }], first, unpack)).toEqual([])
    expect(releasedExtras([doc(true)], first, unpack).map((a) => a.id)).toEqual(['1A-c1-examen-2'])
    expect(releasedExtras([doc(true)], sixth, unpack)).toEqual([])
  })

  it('suma sus ítems al tema, al avance y a los PDF', () => {
    const progress = { [examen2Id(first)]: { items: { x1: false, x2: false }, pdfs: 1 } }
    const without = termReport(first, progress)
    const withExam = termReport(first, progress, [fake(first)])
    expect(without.topics[0].done).toBe(0)
    expect(withExam.topics[0]).toMatchObject({ ok: 0, done: 2, pct: 0, level: 'reforzar' })
    expect(withExam.pdfs.map((p) => p.title)).toEqual(['Práctica', 'Examen 1', 'Examen 2'])
    expect(withExam.pdfs.at(-1).count).toBe(1)
    expect(hasActivity(first, progress)).toBe(false)
    expect(hasActivity(first, progress, [fake(first)])).toBe(true)
  })

  it('el avance sigue en 100% si se resuelve todo, incluido el Examen 2', () => {
    const extra = fake(first)
    const all = Object.fromEntries([...first.activities, extra].map((a) => [a.id, { items: Object.fromEntries(a.exercises.flatMap((e) =>
      (e.choose ? e.choose.groups.slice(0, e.choose.k).flat() : e.items.map((i) => i.id))).map((id) => [id, true])) }]))
    expect(termReport(first, all, [extra]).advance).toBe(100)
  })
})

describe('Archivo de material privado', () => {
  const exam = { id: '5A-c1-examen-2', label: '5.º año «A» y «B» · 1.er cuatrimestre', course: '5.º año «A» y «B»', term: '1.er cuatrimestre', audience: ['5-A', '5-B'], json: '{}' }
  it('acepta el formato con los cursos que lo verán', () => {
    expect(readPrivateFile(JSON.stringify({ version: 1, exams: [exam] }))).toHaveLength(1)
  })
  it('rechaza un examen sin cursos o con cursos mal escritos', () => {
    const bad = (audience) => JSON.stringify({ version: 1, exams: [{ ...exam, audience }] })
    expect(() => readPrivateFile(bad(undefined))).toThrow()
    expect(() => readPrivateFile(bad([]))).toThrow()
    expect(() => readPrivateFile(bad(['todos']))).toThrow()
  })
})
