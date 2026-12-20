// Quién intensifica Matemática (Progreso y Notas) y el preceptor por ciclo y turno.
import { describe, it, expect } from 'vitest'
import {
  deudaDeCurso, unirDeudas, textoDeuda, intensificaGrupo, intensificaAlgo, deudaDeAlumno, filtrarAlumnos, promedioAvance,
  estadoPlanillas, textoPlanillas, resultadoPlanilla, textoResultado, MATEMATICA_ID, QUIENES_POR_DEFECTO,
} from '../src/account/intensificanLogic'
import { cicloDe, cicloLabel, cursosDelPreceptor, PRECEPTORES_MAX } from '../src/account/estructuraLogic'

const terms = [{ id: 'p1' }, { id: 'p2' }]
const fin = (uid, periodoId, nota, asignaturaId = MATEMATICA_ID) => ({ uid, periodoId, asignaturaId, nota })

describe('deuda de Matemática', () => {
  const finales = [fin('a', 'p1', 5), fin('a', 'p2', 8), fin('b', 'p1', 8), fin('b', 'p2', 6.5), fin('c', 'p1', 4), fin('c', 'p2', 3),
    fin('d', 'p1', null), fin('e', 'p1', 2, 'lengua-sec')]
  const d = deudaDeCurso(finales, terms)
  it('debe el cuatrimestre con menos de 7', () => {
    expect(d.a).toEqual({ d1: true, d2: false })
    expect(d.b).toEqual({ d1: false, d2: true })
    expect(d.c).toEqual({ d1: true, d2: true })
  })
  it('sin nota cargada o de otra materia no cuenta', () => {
    expect(d.d).toBeUndefined()
    expect(d.e).toBeUndefined()
  })
  it('une las deudas de cursos del mismo grupo', () => {
    expect(unirDeudas([{ a: { d1: true, d2: false } }, { a: { d1: false, d2: true } }, undefined]).a).toEqual({ d1: true, d2: true })
  })
  it('lo dice en palabras', () => {
    expect(textoDeuda(d.a)).toBe('Debe el 1.er cuatrimestre')
    expect(textoDeuda(d.b)).toBe('Debe el 2.º cuatrimestre')
    expect(textoDeuda(d.c)).toBe('Debe los dos cuatrimestres')
    expect(textoDeuda(null)).toBe('')
  })
})

describe('filtro «Quiénes»', () => {
  const alumnos = [
    { uid: 'a', name: 'A', course: '1', section: 'A', lastVisitAt: 1 },
    { uid: 'b', name: 'B', course: '1', section: 'A' },
    { uid: 'c', name: 'C', course: '1', section: 'A', intensifica: ['1-A'] },
    { uid: 'd', name: 'D', course: '2', section: 'A', intensifica: ['1-A'], lastVisitAt: 2 },
    { uid: 'e', name: 'E', course: '1', section: 'A', lastVisitAt: 3 },
  ]
  const deudaGrupo = { a: { d1: true, d2: false }, b: { d1: false, d2: true } }
  const args = { alumnos, grupoId: '1-A', deudaGrupo, enCurso: (s) => s.course === '1' }
  const ids = (l) => l.map((s) => s.uid)
  it('por defecto muestra a los que intensifican', () => {
    expect(QUIENES_POR_DEFECTO).toBe('intensifican')
    expect(ids(filtrarAlumnos('intensifican', args))).toEqual(['a', 'b', 'c', 'd'])
  })
  it('«Todo el curso» es el curso entero', () => expect(ids(filtrarAlumnos('curso', args))).toEqual(['a', 'b', 'c', 'e']))
  it('«Sin ingresar» son los que intensifican y nunca ingresaron', () => expect(ids(filtrarAlumnos('sin', args))).toEqual(['b', 'c']))
  it('habilitado o deudor; en Notas, de cualquier grupo', () => {
    expect(intensificaGrupo(alumnos[4], '1-A', deudaGrupo)).toBe(false)
    expect(intensificaGrupo(alumnos[2], '1-A', {})).toBe(true)
    expect(intensificaAlgo(alumnos[4], { '1-A': deudaGrupo })).toBe(false)
    expect(intensificaAlgo(alumnos[0], { '1-A': deudaGrupo })).toBe(true)
    expect(intensificaAlgo(alumnos[3], {})).toBe(true)
    expect(deudaDeAlumno('a', { '1-A': deudaGrupo, '2-A': { a: { d1: false, d2: true } } })).toEqual({ d1: true, d2: true })
  })
  it('promedio de avance', () => {
    expect(promedioAvance([{ report: { advance: 40 } }, { report: { advance: 61 } }, { report: {} }])).toBe(51)
    expect(promedioAvance([])).toBeNull()
  })
})

describe('planillas en el resumen y en Notas', () => {
  const pl = [
    { anio: '2026', instancia: 'dic', cursoId: 'c1', asignaturaId: MATEMATICA_ID, estado: 'aprobada', filas: [{ uid: 'a', resultado: 'CCA', fecha: '2026-12-10' }, { uid: 'b', resultado: '' }] },
    { anio: '2026', instancia: 'feb', cursoId: 'c1', asignaturaId: MATEMATICA_ID, estado: 'borrador', filas: [{ uid: 'a', resultado: '4', fecha: '2027-02-10' }] },
    { anio: '2026', instancia: 'dic', cursoId: 'c2', asignaturaId: MATEMATICA_ID, estado: 'completa', filas: [] },
    { anio: '2026', instancia: 'dic', cursoId: 'c1', asignaturaId: 'lengua-sec', estado: 'aprobada', filas: [{ uid: 'a', resultado: '4' }] },
  ]
  it('estado por instancia', () => {
    expect(estadoPlanillas(pl, { anio: 2026, cursoIds: ['c1'] })).toEqual({ dic: 'aprobada', feb: 'borrador' })
    expect(estadoPlanillas(pl, { anio: 2026, cursoIds: ['c1', 'c2'] }).dic).toBe('completa')
    expect(estadoPlanillas(pl, { anio: 2026, cursoIds: ['zz'] })).toEqual({ dic: null, feb: null })
    expect(textoPlanillas({ dic: 'aprobada', feb: null })).toBe('Diciembre: aprobada · Febrero: sin iniciar')
  })
  it('resultado más reciente de un alumno, sin mezclar otras materias', () => {
    expect(resultadoPlanilla('a', pl, { anio: 2026 })).toMatchObject({ instancia: 'feb', resultado: '4', estado: 'borrador' })
    expect(resultadoPlanilla('b', pl, { anio: 2026 })).toBeNull()
    expect(textoResultado(resultadoPlanilla('a', pl.slice(0, 1), { anio: 2026 }))).toBe('Diciembre: Continúa con avances')
    expect(textoResultado(resultadoPlanilla('a', pl, { anio: 2026 }))).toContain('todavía sin aprobar')
  })
})

describe('preceptor: cuatro en total', () => {
  const mk = (anio, seccion, turno) => ({ id: `secundaria-${anio}-${seccion}-${turno}`, nivel: 'secundaria', anio, seccion, turno, activo: true })
  const cursos = [1, 2, 3, 4, 5, 6].flatMap((a) => ['manana', 'tarde'].map((t) => mk(a, 'A', t)))
  it('ciclos y etiquetas', () => {
    expect(cicloDe(3)).toBe('basico'); expect(cicloDe(4)).toBe('superior')
    expect(cicloLabel(2)).toBe('1.º a 3.º'); expect(cicloLabel(6)).toBe('4.º a 6.º')
  })
  it('cada preceptor cubre su ciclo y turno: son cuatro', () => {
    const grupos = new Set(cursos.map((c) => `${cicloDe(c.anio)}-${c.turno}`))
    expect(grupos.size).toBe(PRECEPTORES_MAX)
    const ids = (c) => cursosDelPreceptor(c, cursos).map((x) => x.id)
    expect(ids(mk(2, 'A', 'manana'))).toEqual(['secundaria-1-A-manana', 'secundaria-2-A-manana', 'secundaria-3-A-manana'])
    expect(ids(mk(5, 'A', 'tarde'))).toEqual(['secundaria-4-A-tarde', 'secundaria-5-A-tarde', 'secundaria-6-A-tarde'])
  })
  it('un curso de baja no recibe al preceptor', () => {
    const l = [...cursos.slice(0, 2), { ...mk(2, 'B', 'manana'), activo: false }]
    expect(cursosDelPreceptor(mk(1, 'A', 'manana'), l).map((c) => c.id)).toEqual(['secundaria-1-A-manana'])
  })
})

import { repartirPegado, esPegadoMultiple, opcionDe, filaVecina, promedio } from '../src/account/grillaLogic'
import { preceptorOptions } from '../src/account/estructuraLogic'

describe('grilla tipo Excel', () => {
  const filas = ['u1', 'u2', 'u3']
  const cols = ['a', 'b', 'c']
  it('reparte un bloque pegado desde Excel a partir de la celda elegida', () => {
    const r = repartirPegado('7\t8\n5\t6\n', { fila: 0, col: 1, cols, filas })
    expect(r).toEqual([{ fila: 'u1', clave: 'b', valor: '7' }, { fila: 'u1', clave: 'c', valor: '8' }, { fila: 'u2', clave: 'b', valor: '5' }, { fila: 'u2', clave: 'c', valor: '6' }])
  })
  it('una columna pegada baja por los alumnos y no se pasa del final', () => {
    const r = repartirPegado('4\r\n5\r\n6\r\n7', { fila: 1, col: 0, cols, filas })
    expect(r.map((x) => `${x.fila}:${x.valor}`)).toEqual(['u2:4', 'u3:5'])
  })
  it('las celdas que no corresponden se saltean', () => {
    const r = repartirPegado('1\n2\n3', { fila: 0, col: 0, cols, filas, deshabilitada: (id) => id === 'u2' })
    expect(r.map((x) => x.fila)).toEqual(['u1', 'u3'])
  })
  it('un solo valor se pega normal', () => {
    expect(esPegadoMultiple('7')).toBe(false)
    expect(esPegadoMultiple('7\n')).toBe(false)
    expect(esPegadoMultiple('7\n8')).toBe(true)
    expect(esPegadoMultiple('7\t8')).toBe(true)
  })
  it('valores pegados en una lista', () => {
    const op = [['', 'Sin valoración'], ['TEA', 'TEA (avanzada)'], ['TEP', 'TEP (en proceso)']]
    expect(opcionDe('tep', op)).toBe('TEP')
    expect(opcionDe('TEA (avanzada)', op)).toBe('TEA')
    expect(opcionDe('xx', op)).toBe('')
  })
  it('Enter baja a la fila habilitada siguiente', () => {
    expect(filaVecina(filas, 0, 'a', 1, (id) => id === 'u2')).toBe(2)
    expect(filaVecina(filas, 2, 'a', 1)).toBeNull()
    expect(filaVecina(filas, 2, 'a', -1)).toBe(1)
  })
  it('promedio de parciales', () => {
    expect(promedio([7, 8, 6])).toBe(7)
    expect(promedio([7, 8])).toBe(7.5)
    expect(promedio([])).toBeNull()
  })
})

describe('preceptores para elegir', () => {
  const roles = [{ uid: 'abcdef123', rol: 'preceptor' }, { uid: 'u2', rol: 'preceptor' }, { uid: 'u3', rol: 'preceptor', activo: false }, { uid: 'u4', rol: 'docente' }]
  it('muestra nombre, si no email y nunca el uid entero', () => {
    const o = preceptorOptions(roles, [{ uid: 'u2', name: 'Laura Gómez', email: 'laura@x.com' }, { uid: 'abcdef123', email: 'p@x.com' }])
    expect(o.map((x) => x.name)).toEqual(['Laura Gómez', 'p@x.com'])
    expect(o[0].email).toBe('laura@x.com')
    expect(preceptorOptions(roles.slice(0, 1), [])[0].name).toBe('Preceptor sin nombre (abcdef)')
  })
  it('deja afuera a los dados de baja y a otros roles', () => expect(preceptorOptions(roles, []).length).toBe(2))
})
