// Boletín oficial por curso: qué entra (solo lo aprobado), faltas del boletín con Educación Física, días hábiles del
// calendario y avisos antes de publicar. Lógica sin Firebase.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { boletinCurso, idsBoletin, avisoPublicar, hojasBoletin, copiasPublicables, seleccionInicial } from '../src/account/boletinOficialLogic'
import { standardPeriods } from '../src/account/docenteLogic'
import { noteId } from '../src/account/periodosLogic'

const CURSO = 'secundaria-1-A-manana'
const [ANUAL, C1, C2] = standardPeriods('2026')
const ana = { uid: 'ana', nombre: 'Ana Pérez' }
const luis = { uid: 'luis', nombre: 'Luis Gómez' }
const mate = { id: 'matematica', nombre: 'Matemática' }
const lengua = { id: 'lengua', nombre: 'Lengua' }
const id = (p, m, uid) => noteId({ periodoId: p.id, cursoId: CURSO, asignaturaId: m.id, uid })
const fin = (p, m, uid, over = {}) => [id(p, m, uid), { periodoId: p.id, asignaturaId: m.id, uid, nota: null, valoracion: null, dic: null, feb: null, estado: 'aprobada', ...over }]
const base = { anio: '2026', cursoId: CURSO, alumnos: [luis, ana], materias: [mate, lengua] }

describe('qué entra al boletín', () => {
  it('muestra solo lo aprobado, con la valoración preliminar y la calificación de cada cuatrimestre', () => {
    const finals = Object.fromEntries([
      fin(C1, mate, 'ana', { nota: 8.5, valoracion: 'TEA' }),
      fin(C2, mate, 'ana', { nota: 7, valoracion: 'TEP' }),
      fin(ANUAL, mate, 'ana', { nota: 7.75, dic: 8, feb: null }),
    ])
    const b = boletinCurso({ ...base, finals })
    const fila = b.alumnos.find((a) => a.uid === 'ana').filas.find((f) => f.asignaturaId === 'matematica')
    expect(fila).toMatchObject({ val1: 'TEA', cal1: '8,5', val2: 'TEP', cal2: '7', final: '7,75', dic: '8', feb: '' })
  })
  it('lo cargado sin aprobar o a revisar no se muestra y se cuenta como pendiente', () => {
    const finals = Object.fromEntries([
      fin(C1, mate, 'ana', { nota: 9, valoracion: 'TEA', estado: 'cargada' }),
      fin(C2, mate, 'ana', { nota: 4, valoracion: 'TED', estado: 'revisar' }),
    ])
    const b = boletinCurso({ ...base, finals })
    const ana1 = b.alumnos.find((a) => a.uid === 'ana')
    const fila = ana1.filas.find((f) => f.asignaturaId === 'matematica')
    expect(fila).toMatchObject({ val1: '', cal1: '', val2: '', cal2: '' })
    expect(fila.estados).toEqual({ c1: 'cargada', c2: 'revisar', anual: 'sin' })
    expect(ana1.conteo).toEqual({ aprobadas: 0, pendientes: 2, sinCargar: 2 }) // lengua: dos cuatrimestres sin cargar
    expect(b.sinPendientes).toBe(false)
    expect(b.completo).toBe(false)
  })
  it('ordena alumnos y materias por nombre y una fila por materia aunque no tenga nada', () => {
    const b = boletinCurso({ ...base })
    expect(b.alumnos.map((a) => a.nombre)).toEqual(['Ana Pérez', 'Luis Gómez'])
    expect(b.alumnos[0].filas.map((f) => f.asignatura)).toEqual(['Lengua', 'Matemática'])
    expect(b.resumen).toEqual({ aprobadas: 0, pendientes: 0, sinCargar: 8 })
  })
  it('está completo cuando todo está aprobado en los dos cuatrimestres', () => {
    const finals = Object.fromEntries([ana, luis].flatMap((al) => [mate, lengua].flatMap((m) => [
      fin(C1, m, al.uid, { nota: 8, valoracion: 'TEA' }), fin(C2, m, al.uid, { nota: 8, valoracion: 'TEA' }),
    ])))
    const b = boletinCurso({ ...base, finals })
    expect(b.resumen).toEqual({ aprobadas: 8, pendientes: 0, sinCargar: 0 })
    expect(b.completo).toBe(true)
    expect(b.sinPendientes).toBe(true)
  })
  it('el año vacío no cuenta como casilla sin cargar durante el ciclo', () => {
    const b = boletinCurso({ ...base, alumnos: [ana], materias: [mate] })
    expect(b.alumnos[0].conteo.sinCargar).toBe(2)
  })
})

describe('faltas y días hábiles', () => {
  const faltas = [
    { uid: 'ana', fecha: '2026-04-06', clase: 'A', ef: 'P' }, // lunes
    { uid: 'ana', fecha: '2026-04-07', clase: 'T', ef: 'P' }, // martes, tarde = ¼
    { uid: 'ana', fecha: '2026-08-04', clase: 'A', ef: 'P' }, // martes de 2.º cuatrimestre
    { uid: 'luis', fecha: '2026-04-06', clase: 'P', ef: 'P' },
    { uid: 'ana', fecha: '2025-04-06', clase: 'A', ef: 'A' }, // otro ciclo: no cuenta
  ]
  it('separa las faltas por cuatrimestre y usa solo el ciclo pedido', () => {
    const b = boletinCurso({ ...base, faltas, diasEF: [] })
    const a = b.alumnos.find((x) => x.uid === 'ana')
    expect(a.inasistencias).toEqual({ c1: '1¼', c2: '1', total: '2¼' })
    expect(b.alumnos.find((x) => x.uid === 'luis').inasistencias).toEqual({ c1: '0', c2: '', total: '0' }) // sin registros ni calendario en el 2.º, queda en blanco
  })
  it('un día con Educación Física pesa ½ la clase y ½ la EF', () => {
    const b = boletinCurso({ ...base, faltas, diasEF: [2] }) // martes con EF
    const a = b.alumnos.find((x) => x.uid === 'ana')
    expect(a.inasistencias).toEqual({ c1: '1¼', c2: '½', total: '1¾' }) // lunes 1 + martes tarde ¼; martes ausente ½
    const c = boletinCurso({ ...base, faltas: [{ uid: 'ana', fecha: '2026-08-04', clase: 'A', ef: 'A' }], diasEF: [2] })
    expect(c.alumnos.find((x) => x.uid === 'ana').inasistencias.c2).toBe('1')
  })
  it('sin registros ni calendario, las inasistencias y los días quedan en blanco', () => {
    const b = boletinCurso({ ...base })
    expect(b.alumnos[0].inasistencias).toEqual({ c1: '', c2: '', total: '' })
    expect(b.alumnos[0].dias).toEqual({ c1: '', c2: '', total: '' })
    expect(b.diasEnBlanco).toBe(true)
  })
  it('los días hábiles salen del calendario escolar, sin feriados', () => {
    const calendar = { year: '2026', t1: { from: '2026-03-02', to: '2026-03-06' }, t2: { from: '2026-07-20', to: '2026-07-24' }, holidays: [{ date: '2026-03-04', name: 'Feriado' }] }
    const b = boletinCurso({ ...base, calendar })
    expect(b.alumnos[0].dias).toEqual({ c1: '4', c2: '5', total: '9' })
    expect(b.diasEnBlanco).toBe(false)
    expect(b.alumnos[0].inasistencias.c1).toBe('0')
  })
})

describe('ids y avisos', () => {
  it('pide un id por periodo, materia y alumno', () => {
    const ids = idsBoletin(base)
    expect(ids).toHaveLength(3 * 2 * 2)
    expect(ids).toContain(id(C1, mate, 'ana'))
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('avisa antes de publicar lo que queda afuera', () => {
    const finals = Object.fromEntries([fin(C1, mate, 'ana', { nota: 9, estado: 'cargada' })])
    expect(avisoPublicar(boletinCurso({ ...base, finals }))).toMatch(/1 nota\(s\) cargadas sin aprobar.*casillas sin cargar.*días hábiles/)
    expect(avisoPublicar(boletinCurso({ ...base, alumnos: [] }))).toMatch(/no tiene alumnos/)
    expect(avisoPublicar(boletinCurso({ ...base, materias: [] }))).toMatch(/no tiene materias/)
  })
})

describe('hojas para BoletinSheet', () => {
  it('arma una hoja por alumno con una fila por materia y el encabezado de la escuela', () => {
    const finals = Object.fromEntries([fin(C1, mate, 'ana', { nota: 8, valoracion: 'TEA' })])
    const b = boletinCurso({ ...base, finals })
    const hojas = hojasBoletin({ boletin: b, curso: { anio: 1, seccion: 'A' }, school: { school: 'Escuela 1', district: 'Quilmes', shift: 'Mañana' } })
    expect(hojas.map((h) => h.name)).toEqual(['Ana Pérez', 'Luis Gómez'])
    const ana1 = hojas[0]
    expect(ana1).toMatchObject({ year: '2026', school: 'Escuela 1', district: 'Quilmes', shift: 'Mañana', level: '1°', section: 'A', pending: [] })
    expect(ana1.rows.map((r) => r.subject)).toEqual(['Lengua', 'Matemática'])
    expect(ana1.rows[1]).toMatchObject({ val1: 'TEA', cal1: '8', obs1: '' })
  })
  it('días hábiles e inasistencias llegan con las claves t1/t2 que lee BoletinSheet (no c1/c2)', () => {
    const faltas = [{ uid: 'ana', fecha: '2026-04-06', clase: 'A', ef: 'P' }]
    const b = boletinCurso({ ...base, faltas, diasEF: [] })
    const [hoja] = hojasBoletin({ boletin: b, curso: { anio: 1, seccion: 'A' } })
    const d = b.alumnos[0].dias
    const f = b.alumnos[0].inasistencias
    expect(hoja.days).toEqual({ t1: d.c1, t2: d.c2, total: d.total })
    expect(hoja.absences).toEqual({ t1: f.c1, t2: f.c2, total: f.total })
    expect(hoja.absences.t1).not.toBe('') // la hoja tiene datos: antes salían vacíos
    expect(hoja.days.c1).toBeUndefined()
    expect(hoja.absences.c1).toBeUndefined()
  })
  it('si config/escuela no fija un turno único, toma el turno del propio curso y Estructura permite editarlo a staff', () => {
    const b = boletinCurso({ ...base, alumnos: [ana], materias: [mate] })
    const [tarde] = hojasBoletin({ boletin: b, curso: { anio: 5, seccion: 'B', turno: 'tarde' }, school: { school: 'Escuela 1', district: 'Quilmes', shift: '' } })
    expect(tarde.shift).toBe('Tarde')
    const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
    expect(rules).toContain("allow write: if isStaff() && id == 'escuela'")
    expect(readFileSync(new URL('../src/account/EstructuraPanel.jsx', import.meta.url), 'utf8')).toContain('saveSchool')
  })
})

describe('copias del boletín publicado', () => {
  it('una por alumno con id año_uid, el curso y la hoja ya armada', () => {
    const alumnos = [{ uid: 'u2', nombre: 'Luis' }, { uid: 'u1', nombre: 'Ana' }]
    const materias = [{ id: 'mat', nombre: 'Matemática' }]
    const boletin = boletinCurso({ anio: '2026', cursoId: CURSO, alumnos, materias, finals: {}, faltas: [], diasEF: [], calendar: null })
    const copias = copiasPublicables({ boletin, curso: { anio: 1, seccion: 'A' }, school: { school: 'Escuela 1' } })
    expect(copias.map((c) => c.id)).toEqual(['2026_u1', '2026_u2'])
    expect(copias.map((c) => c.hoja.name)).toEqual(['Ana', 'Luis'])
    expect(copias[0]).toMatchObject({ uid: 'u1', anio: '2026', cursoId: CURSO })
    expect(copias[0].hoja.school).toBe('Escuela 1')
    expect(JSON.parse(JSON.stringify(copias[0].hoja))).toEqual(copias[0].hoja) // solo datos simples: se guardan tal cual en Firestore
  })
})

describe('alumno recursante (tanda 3: único boletín en el curso principal con filas «R»)', () => {
  const C3 = 'secundaria-3-A-manana'
  const C2_INF = 'secundaria-2-A-tarde'
  const historia = { id: 'historia', nombre: 'Historia' }

  it('el boletín del curso inferior no lista al recursante ni pide sus notas ni publica copia para él', () => {
    const alumnosInf = [luis, { uid: 'ana', nombre: 'Ana Pérez', materias: ['matematica'] }]
    const ids = idsBoletin({ anio: '2026', cursoId: C2_INF, materias: [mate, lengua], alumnos: alumnosInf })
    expect(ids.some((k) => k.endsWith('_ana'))).toBe(false)
    expect(ids).toHaveLength(3 * 2 * 1) // solo Luis
    const bInf = boletinCurso({ anio: '2026', cursoId: C2_INF, alumnos: alumnosInf, materias: [mate, lengua] })
    expect(bInf.alumnos.map((a) => a.uid)).toEqual(['luis'])
    expect(copiasPublicables({ boletin: bInf, curso: { anio: 2, seccion: 'A' } }).map((c) => c.uid)).toEqual(['luis'])
  })

  it('el boletín del curso principal suma las materias recursadas como filas de tipo «R» con el año del curso inferior', () => {
    const anaRec = {
      uid: 'ana',
      nombre: 'Ana Pérez',
      recursadas: [{ cursoId: C2_INF, anioCurso: 2, materias: [mate, historia] }],
    }
    const ids = idsBoletin({ anio: '2026', cursoId: C3, materias: [mate, lengua], alumnos: [anaRec, luis] })
    const recC1Mate = noteId({ periodoId: C1.id, cursoId: C2_INF, asignaturaId: 'matematica', uid: 'ana' })
    const recC2Hist = noteId({ periodoId: C2.id, cursoId: C2_INF, asignaturaId: 'historia', uid: 'ana' })
    expect(ids).toContain(recC1Mate)
    expect(ids).toContain(recC2Hist)

    const finals = {
      [noteId({ periodoId: C1.id, cursoId: C3, asignaturaId: 'matematica', uid: 'ana' })]: { nota: 8, valoracion: 'TEA', estado: 'aprobada' },
      [recC1Mate]: { nota: 7, valoracion: 'TEA', estado: 'aprobada' },
      [noteId({ periodoId: ANUAL.id, cursoId: C2_INF, asignaturaId: 'matematica', uid: 'ana' })]: { nota: 7, dic: null, feb: null, estado: 'aprobada' },
      [recC2Hist]: { nota: 6, valoracion: 'TEP', estado: 'cargada' }, // cargada sin aprobar: no se muestra y avisa
    }
    const bPrin = boletinCurso({ anio: '2026', cursoId: C3, alumnos: [anaRec], materias: [mate, lengua], finals })
    const a = bPrin.alumnos[0]
    expect(a.filas.map((f) => [f.tipo, f.asignatura, f.anioCurso || 3])).toEqual([
      ['C', 'Lengua', 3],
      ['C', 'Matemática', 3],
      ['R', 'Historia', 2],
      ['R', 'Matemática', 2],
    ])
    expect(a.filas[1]).toMatchObject({ tipo: 'C', cal1: '8', val1: 'TEA' })
    expect(a.filas[2]).toMatchObject({ tipo: 'R', cal2: '', val2: '' }) // sin aprobar no sale
    expect(a.filas[3]).toMatchObject({ tipo: 'R', cal1: '7', val1: 'TEA', final: '7' })
    expect(a.conteo.pendientes).toBe(1)
    expect(avisoPublicar(bPrin)).toMatch(/1 nota\(s\) cargadas sin aprobar/)

    const [hoja] = hojasBoletin({ boletin: bPrin, curso: { anio: 3, seccion: 'A', turno: 'manana' } })
    expect(hoja.rows.map((r) => ({ tipo: r.tipo, subject: r.subject, year: r.year }))).toEqual([
      { tipo: 'C', subject: 'Lengua', year: '3' },
      { tipo: 'C', subject: 'Matemática', year: '3' },
      { tipo: 'R', subject: 'Historia', year: '2' },
      { tipo: 'R', subject: 'Matemática', year: '2' },
    ])
    expect(readFileSync(new URL('../src/cursos/Boletin.jsx', import.meta.url), 'utf8')).toContain("r.year || b.level.replace('°', '')")
  })
})

describe('selección de boletines a publicar', () => {
  const al = (uid, aprobadas, pendientes) => ({ uid, conteo: { aprobadas, pendientes } })
  const lista = [al('ana', 3, 0), al('luis', 1, 2), al('eva', 0, 0)]
  it('sin copias previas tilda solo a quien no espera aprobación', () => expect(seleccionInicial(lista)).toEqual(['ana']))
  it('con copias previas respeta lo que ya estaba publicado', () => expect(seleccionInicial(lista, ['luis'])).toEqual(['luis']))
})
