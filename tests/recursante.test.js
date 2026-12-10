// Alumno recursante (tanda 1): inscripción de materia suelta en un curso inferior, con el curso principal como referencia.
// Lógica sin Firebase y texto de las reglas; las reglas con el emulador están en tests-reglas/recursante.reglas.js.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  isPartial, cursaMateria, enrollmentDoc, checkSoloMaterias, enrolled, otherEnrollment, plantelAlumnos, MAX_SOLO_MATERIAS,
  esRecursanteEnPlantel, alumnosRegulares, alumnosDeMateria, cursosSuperiores, recursanteCandidates, dependentPartials,
  recursadasDeAlumno, plantelCurso,
} from '../src/account/estructuraLogic'
import { revisadoPorLabel, recursadasParaAprobar } from '../src/account/aprobacionNotas'
import { faltasPorAlumno } from '../src/account/directivoLogic'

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
  it('las colecciones de notas y faltas de materia exigen que el alumno curse esa materia', () => {
    expect(rules.match(/cursaMateria\(d\.anio, d\.cursoId, d\.uid, d\.asignaturaId\)/g)).toHaveLength(4)
    expect(rules.match(/cursaMateria\(d\.fecha\[0:4\], d\.cursoId, d\.uid, d\.asignaturaId\)/g)).toHaveLength(1)
  })
  it('el preceptor del curso principal lee y aprueba las notas finales, y nada más', () => {
    expect(rules).toContain('isPreceptorPrincipal(resource.data.anio, resource.data.cursoId, resource.data.uid)')
    const finales = rules.slice(rules.indexOf('match /notasFinales/{id}'))
    const fin = finales.slice(0, finales.indexOf('match /solicitudesNotas'))
    expect(fin.match(/isPreceptorPrincipal\(/g)).toHaveLength(2) // lectura y aprobación
    expect(fin).toContain("hasOnly(['estado', 'aviso', 'revisadoPor', 'revisadoAt'])")
  })
})

describe('tanda 2: pantallas, filtrado por materia y doble preceptor', () => {
  const subjects = [
    { id: 'matematica-sec', nombre: 'Matemática', nivel: 'secundaria', activo: true },
    { id: 'biologia-sec', nombre: 'Biología', nivel: 'secundaria', activo: true },
    { id: 'historia-sec', nombre: 'Historia', nivel: 'secundaria', activo: true },
  ]
  const accounts = [
    { uid: 'u1', name: 'Ana', email: 'ana@x.com' },
    { uid: 'u2', name: 'Bruno', email: 'bruno@x.com' },
    { uid: 'u3', name: 'Carla', email: 'carla@x.com' },
  ]
  const insc = [
    main, // u1 en 3.º A (curso principal)
    { id: `2026_${C3.id}_u3`, anio: '2026', cursoId: C3.id, uid: 'u3', activo: true },
    { id: `2026_${C2.id}_u2`, anio: '2026', cursoId: C2.id, uid: 'u2', activo: true },
    { id: `2026_${C2.id}_u1`, anio: '2026', cursoId: C2.id, uid: 'u1', activo: true, soloMaterias: ['matematica-sec'], principalId: C3.id },
  ]

  it('el docente del curso inferior ve solo a quienes cursan su materia; asistencia general solo regulares', () => {
    const pInf = plantelCurso(C2.id, '2026', { enrollments: insc, accounts, courses, subjects, links }).alumnos
    expect(esRecursanteEnPlantel(pInf.find((a) => a.uid === 'u1'))).toBe(true)
    expect(esRecursanteEnPlantel(pInf.find((a) => a.uid === 'u2'))).toBe(false)
    expect(alumnosDeMateria(pInf, 'matematica-sec').map((a) => a.uid)).toEqual(['u1', 'u2'])
    expect(alumnosDeMateria(pInf, 'biologia-sec').map((a) => a.uid)).toEqual(['u2'])
    expect(alumnosRegulares(pInf).map((a) => a.uid)).toEqual(['u2'])
    expect(faltasPorAlumno(pInf, [], [], '2026').map((r) => r.uid)).toEqual(['u2'])
  })

  it('el plantel del curso principal guarda las materias recursadas para su preceptor y el boletín', () => {
    const pPrin = plantelCurso(C3.id, '2026', { enrollments: insc, accounts, courses, subjects, links }).alumnos
    const ana = pPrin.find((a) => a.uid === 'u1')
    expect(ana.recursadas).toEqual([{
      cursoId: C2.id,
      cursoNombre: 'Secundaria 2.º «A» · Tarde',
      anioCurso: 2,
      materias: [{ id: 'matematica-sec', nombre: 'Matemática' }],
    }])
    expect(pPrin.find((a) => a.uid === 'u3')).not.toHaveProperty('recursadas')
    expect(recursadasParaAprobar(pPrin)).toEqual([{
      uid: 'u1',
      nombre: 'Ana',
      cursoId: C2.id,
      cursoNombre: 'Secundaria 2.º «A» · Tarde',
      anioCurso: 2,
      asignaturaId: 'matematica-sec',
      asignatura: 'Matemática',
    }])
  })

  it('candidatos a recursar: solo alumnos con inscripción principal en un curso superior del mismo nivel que aún no están acá', () => {
    expect(cursosSuperiores(C2, courses).map((c) => c.id)).toEqual([C3.id])
    expect(cursosSuperiores(C3, courses)).toEqual([])
    const cand = recursanteCandidates({
      course: C2, anio: '2026', courses, enrollments: insc, accounts, text: 'a',
      match: (a, t) => a.name.toLowerCase().includes(t),
    })
    // Ana (u1) ya está como recursante en C2 y Bruno (u2) es de C2; solo aparece Carla (u3), de C3
    expect(cand.items.map((x) => ({ uid: x.uid, principalId: x.principalId }))).toEqual([{ uid: 'u3', principalId: C3.id }])
    expect(dependentPartials('u1', '2026', C3.id, insc).map((e) => e.cursoId)).toEqual([C2.id])
    expect(recursadasDeAlumno('u1', '2026', C3.id, insc, [], subjects)[0].anioCurso).toBe(2) // infiere el año desde el id si falta el curso
  })

  it('muestra quién aprobó o pidió revisar la nota entre ambos preceptores', () => {
    expect(revisadoPorLabel({ nota: 8, estado: 'cargada' }, 'p1')).toBe('')
    expect(revisadoPorLabel({ nota: 8, estado: 'aprobada', revisadoPor: 'p1' }, 'p1')).toBe('Aprobada por vos')
    expect(revisadoPorLabel({ nota: 8, estado: 'aprobada', revisadoPor: 'p2' }, 'p1')).toBe('Aprobada por otro preceptor')
    expect(revisadoPorLabel({ nota: 8, estado: 'revisar', revisadoPor: 'p1' }, 'p1')).toBe('Revisión pedida por vos')
    expect(revisadoPorLabel({ nota: 8, estado: 'revisar', revisadoPor: 'p2' }, 'p1')).toBe('Revisión pedida por otro preceptor')
  })

  it('cableado en pantallas: Estructura, Materias, Preceptor, Pedidos y MisNotas usan los filtros nuevos', () => {
    expect(readFileSync('src/account/EstructuraPanel.jsx', 'utf8')).toContain('EnrollRecursante')
    expect(readFileSync('src/account/Materias.jsx', 'utf8')).toContain('alumnosDeMateria(plantel?.alumnos || [], link.asignaturaId)')
    expect(readFileSync('src/account/Preceptor.jsx', 'utf8')).toContain('recursadasParaAprobar')
    expect(readFileSync('src/account/Pedidos.jsx', 'utf8')).toContain('alumnosDeMateria(alumnos, m.id)')
    expect(readFileSync('src/account/MisNotas.jsx', 'utf8')).toContain('cursaMateria(e, m.asignaturaId)')
  })
})
