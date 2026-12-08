// Alumno recursante (tanda 1): inscripción de materia suelta en un curso inferior, con el curso principal como referencia.
// Lógica sin Firebase y texto de las reglas; las reglas con el emulador están en tests-reglas/recursante.reglas.js.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  isPartial, cursaMateria, enrollmentDoc, checkSoloMaterias, enrolled, otherEnrollment, plantelAlumnos, MAX_SOLO_MATERIAS,
} from '../src/account/estructuraLogic'

const C2 = { id: 'secundaria-2-A-tarde', nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'tarde' }
const C3 = { id: 'secundaria-3-A-manana', nivel: 'secundaria', anio: 3, seccion: 'A', turno: 'manana' }
const P3 = { id: 'primaria-3-A-manana', nivel: 'primaria', anio: 3, seccion: 'A', turno: 'manana' }
const courses = [C2, C3, P3]
const links = [
  { cursoId: C2.id, asignaturaId: 'matematica-sec', activo: true },
  { cursoId: C2.id, asignaturaId: 'biologia-sec', activo: true },
  { cursoId: C2.id, asignaturaId: 'quimica-sec', activo: false },
]
const main = { id: `2026_${C3.id}_u1`, anio: '2026', cursoId: C3.id, uid: 'u1', activo: true }
const base = { anio: '2026', curso: C2, uid: 'u1', principalId: C3.id, soloMaterias: ['matematica-sec'], courses, links, enrollments: [main] }

describe('inscripción de materia suelta', () => {
  it('sin lista de materias, cursa todas (como siempre)', () => {
    expect(isPartial({ cursoId: C2.id })).toBe(false)
    expect(isPartial({ soloMaterias: [] })).toBe(false)
    expect(cursaMateria({ cursoId: C2.id }, 'cualquiera')).toBe(true)
  })
  it('con lista, cursa solo esas materias', () => {
    const e = { soloMaterias: ['matematica-sec'], principalId: C3.id }
    expect(isPartial(e)).toBe(true)
    expect(cursaMateria(e, 'matematica-sec')).toBe(true)
    expect(cursaMateria(e, 'biologia-sec')).toBe(false)
  })
  it('el documento solo lleva soloMaterias y principalId si corresponde, sin repetir ids', () => {
    expect(enrollmentDoc({ anio: 2026, cursoId: C2.id, uid: 'u1' })).toEqual({ anio: '2026', cursoId: C2.id, uid: 'u1', activo: true })
    expect(enrollmentDoc({ anio: '2026', cursoId: C2.id, uid: 'u1', soloMaterias: ['a', 'a', 'b'], principalId: C3.id }))
      .toEqual({ anio: '2026', cursoId: C2.id, uid: 'u1', activo: true, soloMaterias: ['a', 'b'], principalId: C3.id })
  })
})

describe('checkSoloMaterias', () => {
  it('acepta un caso válido', () => expect(checkSoloMaterias(base)).toBe(''))
  it('pide al menos una materia y no más del máximo', () => {
    expect(checkSoloMaterias({ ...base, soloMaterias: [] })).toMatch(/al menos una/)
    const muchas = Array.from({ length: MAX_SOLO_MATERIAS + 1 }, (_, i) => `m${i}`)
    expect(checkSoloMaterias({ ...base, soloMaterias: muchas })).toMatch(/máximo/)
  })
  it('el curso principal existe, es otro, del mismo nivel y de un año superior', () => {
    expect(checkSoloMaterias({ ...base, principalId: 'no-existe' })).toMatch(/curso principal/)
    expect(checkSoloMaterias({ ...base, principalId: C2.id })).toMatch(/otro curso/)
    expect(checkSoloMaterias({ ...base, principalId: P3.id })).toMatch(/mismo nivel/)
    expect(checkSoloMaterias({ ...base, curso: C3, principalId: C2.id, enrollments: [{ ...main, cursoId: C2.id }] })).toMatch(/año superior/)
  })
  it('el alumno ya tiene que estar inscripto (y activo) en el curso principal, y no en este curso', () => {
    expect(checkSoloMaterias({ ...base, enrollments: [] })).toMatch(/inscripto en el curso principal/)
    expect(checkSoloMaterias({ ...base, enrollments: [{ ...main, activo: false }] })).toMatch(/inscripto en el curso principal/)
    expect(checkSoloMaterias({ ...base, enrollments: [main, { cursoId: C2.id, uid: 'u1', anio: '2026', activo: true }] })).toMatch(/ya está inscripto/)
  })
  it('el curso principal no puede ser a su vez una inscripción de materia suelta', () => {
    expect(checkSoloMaterias({ ...base, enrollments: [{ ...main, soloMaterias: ['x'], principalId: 'otro' }] })).toMatch(/inscripto en el curso principal/)
  })
  it('las materias tienen que dictarse (activas) en este curso', () => {
    expect(checkSoloMaterias({ ...base, soloMaterias: ['historia-sec'] })).toMatch(/no se dicta/)
    expect(checkSoloMaterias({ ...base, soloMaterias: ['quimica-sec'] })).toMatch(/no se dicta/)
    expect(checkSoloMaterias({ ...base, soloMaterias: ['matematica-sec', 'biologia-sec'] })).toBe('')
  })
})

describe('listas de alumnos con materia suelta', () => {
  const accounts = [{ uid: 'u1', name: 'Ana', email: 'a@x.com' }, { uid: 'u2', name: 'Bruno', email: 'b@x.com' }]
  const insc = [
    { id: 'e1', anio: '2026', cursoId: C2.id, uid: 'u1', activo: true, soloMaterias: ['matematica-sec'], principalId: C3.id },
    { id: 'e2', anio: '2026', cursoId: C2.id, uid: 'u2', activo: true },
  ]
  it('«enrolled» conserva las materias y el curso principal solo de quien las tiene', () => {
    const lista = enrolled(C2.id, '2026', insc, accounts)
    expect(lista[0]).toMatchObject({ uid: 'u1', soloMaterias: ['matematica-sec'], principalId: C3.id })
    expect(lista[1]).not.toHaveProperty('soloMaterias')
  })
  it('el plantel lleva «materias» solo para el recursante', () => {
    const p = plantelAlumnos(enrolled(C2.id, '2026', insc, accounts))
    expect(p[0]).toEqual({ uid: 'u1', nombre: 'Ana', materias: ['matematica-sec'] })
    expect(p[1]).toEqual({ uid: 'u2', nombre: 'Bruno' })
  })
  it('la materia suelta no cuenta como «estar en otro curso»', () => {
    const todas = [main, ...insc]
    expect(otherEnrollment('u1', '2026', C3.id, todas)).toBeNull()
    expect(otherEnrollment('u1', '2026', C2.id, todas)).toBeNull()
    expect(otherEnrollment('u2', '2026', C3.id, todas)?.cursoId).toBe(C2.id)
  })
})

describe('las reglas', () => {
  const rules = readFileSync('firestore.rules', 'utf8')
  it('la inscripción acepta soloMaterias y principalId, y el alta por código no', () => {
    expect(rules).toContain("'activo', 'at', 'soloMaterias', 'principalId'])")
    expect(rules).toContain('validSoloMaterias(d)')
    expect(rules).toContain("!('soloMaterias' in request.resource.data) && !('principalId' in request.resource.data)")
  })
  it('las tres colecciones de notas exigen que el alumno curse esa materia', () => {
    expect(rules.match(/cursaMateria\(d\.anio, d\.cursoId, d\.uid, d\.asignaturaId\)/g)).toHaveLength(3)
  })
  it('el preceptor del curso principal lee y aprueba las notas finales, y nada más', () => {
    expect(rules).toContain('isPreceptorPrincipal(resource.data.anio, resource.data.cursoId, resource.data.uid)')
    const finales = rules.slice(rules.indexOf('match /notasFinales/{id}'))
    const fin = finales.slice(0, finales.indexOf('match /solicitudesNotas'))
    expect(fin.match(/isPreceptorPrincipal\(/g)).toHaveLength(2) // lectura y aprobación
    expect(fin).toContain("hasOnly(['estado', 'aviso', 'revisadoPor', 'revisadoAt'])")
  })
})
