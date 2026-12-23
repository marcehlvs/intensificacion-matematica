// Mini boletín del alumno y la familia: lógica del resumen de faltas y de las filas, política de «Mis notas» cerrada y
// texto de las reglas (las reglas con el emulador están en tests-reglas/faltas.reglas.js).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { cuatrimestreDe, faltaDelta, resumenDesdeRegistros, resumenId, idsNotasFinales, miniRows, rowHasData, docMini, flagsMini, evaluacionesId } from '../src/account/miniBoletinLogic'
import { standardPeriods } from '../src/account/docenteLogic'
import { noteId } from '../src/account/periodosLogic'
import { columnasDe } from '../src/account/docenteLogic'
import { MIS_NOTAS_ABIERTO, STUDENT_PATHS, sectionsFor, studentRedirect } from '../src/sections'

// En Windows el archivo puede tener saltos de línea CRLF: se normalizan para cortar bien cada bloque.
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const block = (name) => { const i = rules.indexOf(`match /${name}/{`); return rules.slice(i, rules.indexOf('\n    }\n', i)) }

describe('cuatrimestres y diferencias del resumen de faltas', () => {
  it('marzo a junio es el 1.º; julio a diciembre, el 2.º', () => {
    expect(['2026-03-02', '2026-06-30', '2026-02-10'].map(cuatrimestreDe)).toEqual([1, 1, 1])
    expect(['2026-07-01', '2026-12-18'].map(cuatrimestreDe)).toEqual([2, 2])
  })
  it('el cambio de un día suma o resta según el estado anterior', () => {
    expect(faltaDelta('2026-04-10', undefined, 'A')).toEqual({ c1: 1, c2: 0 })
    expect(faltaDelta('2026-04-10', 'A', 'T')).toEqual({ c1: -0.75, c2: 0 })
    expect(faltaDelta('2026-09-10', 'T', 'J')).toEqual({ c1: 0, c2: 0.75 })
    expect(faltaDelta('2026-09-10', 'P', 'P')).toEqual({ c1: 0, c2: 0 })
  })
  it('guardar dos veces lo mismo no cambia el resumen', () => {
    let c = 0
    c += faltaDelta('2026-05-04', undefined, 'A').c1
    c += faltaDelta('2026-05-04', 'A', 'A').c1
    expect(c).toBe(1)
  })
  it('recalcula por alumno desde los registros del ciclo y deja afuera otros años', () => {
    const regs = [
      { uid: 'a', fecha: '2026-04-01', estado: 'A' }, { uid: 'a', fecha: '2026-04-02', estado: 'T' },
      { uid: 'a', fecha: '2026-08-03', estado: 'A' }, { uid: 'b', fecha: '2026-08-03', estado: 'J' },
      { uid: 'a', fecha: '2025-04-01', estado: 'A' },
    ]
    expect(resumenDesdeRegistros(regs, 2026)).toEqual({ a: { c1: 1.25, c2: 1 }, b: { c1: 0, c2: 1 } })
  })
})

describe('filas del mini boletín', () => {
  const [anual, c1, c2] = standardPeriods(2026)
  const fid = (p, mat) => `${p.id}_C1_${mat}_u1`
  const finals = {
    [fid(c1, 'mate')]: { nota: 8, valoracion: 'TEA', estado: 'aprobada' },
    [fid(c2, 'mate')]: { nota: 7.5, valoracion: null, estado: 'cargada', aviso: 'ojo' },
    [fid(anual, 'mate')]: { nota: 8, valoracion: null },
  }
  const resumenes = { [resumenId(2026, 'C1', 'mate', 'u1')]: { c1: 2.25, c2: 0.5 } }
  const rows = miniRows({ anio: 2026, cursoId: 'C1', uid: 'u1', minis: [{ asignaturaId: 'mate', asistencia: true }, { asignaturaId: 'lengua' }], nombres: { mate: 'Matemática', lengua: 'Lengua' }, finals, resumenes })

  it('arma las ids de las notas finales de los tres periodos de cada materia autorizada', () => {
    const ids = idsNotasFinales(2026, 'C1', ['mate', 'lengua'], 'u1')
    expect(ids).toHaveLength(6)
    expect(ids).toContain(fid(c1, 'mate'))
  })
  it('muestra nota, valoración, revisión y faltas como fracciones', () => {
    const m = rows.find((r) => r.asignaturaId === 'mate')
    expect(m.cuatrimestres[0]).toMatchObject({ nota: '8', valoracion: 'TEA', aprobada: true, cargada: true })
    expect(m.cuatrimestres[1]).toMatchObject({ nota: '7,5', valoracion: '', aprobada: false })
    expect(m.anual).toBe('8')
    expect(m.faltas).toEqual({ c1: '2¼', c2: '½', total: '2¾' })
  })
  it('una materia sin nada cargado queda «sin datos» y las faltas sin resumen, sin registro', () => {
    const l = rows.find((r) => r.asignaturaId === 'lengua')
    expect(l.faltas).toBeNull()
    expect(rowHasData(l)).toBe(false)
    expect(rows.map((r) => r.nombre)).toEqual(['Lengua', 'Matemática'])
  })
  it('no muestra el aviso del preceptor', () => {
    expect(JSON.stringify(rows)).not.toContain('ojo')
  })
})

describe('candados por materia: parciales y asistencia', () => {
  const [, c1] = standardPeriods(2026)
  const nid = `${c1.id}_C1_mate_u1`
  const args = {
    anio: 2026, cursoId: 'C1', uid: 'u1',
    parciales: { [nid]: { g: [7, 8.5] } },
    resumenes: { [resumenId(2026, 'C1', 'mate', 'u1')]: { c1: 1, c2: 0 } },
  }
  const row = (flags) => miniRows({ ...args, minis: [{ asignaturaId: 'mate', ...flags }] })[0]
  it('sin marcar no muestra parciales ni faltas, aunque lleguen los datos', () => {
    const r = row({})
    expect(r.cuatrimestres[0].parciales).toBe('')
    expect(r.faltas).toBeNull()
    expect(r.verAsistencia).toBe(false)
    expect(rowHasData(r)).toBe(false)
  })
  it('cada casilla va por separado', () => {
    expect(row({ parciales: true }).cuatrimestres[0].parciales).toBe('7 · 8,5')
    expect(row({ parciales: true }).faltas).toBeNull()
    expect(row({ asistencia: true }).faltas.total).toBe('1')
    expect(row({ asistencia: true }).cuatrimestres[0].parciales).toBe('')
  })
  it('las reglas: parciales con su candado, y alumno y familia ya no leen notasMateria', () => {
    expect(block('notasParciales')).toContain("'parciales')")
    expect(block('notasParciales')).not.toContain('isDirective')
    expect(block('notasMateria')).not.toMatch(/isStudent|isFamilyOf/)
  })
})

describe('«Mis notas» está cerrada a los alumnos', () => {
  const alumno = { profile: { course: '1', section: 'A' } }
  it('no figura en el menú ni en las direcciones permitidas del alumno', () => {
    expect(MIS_NOTAS_ABIERTO).toBe(false)
    expect(sectionsFor(alumno, true).map((s) => s.path)).not.toContain('mis-notas')
    expect(STUDENT_PATHS).not.toContain('mis-notas')
    expect(studentRedirect(alumno, 'mis-notas')).toBe('#/')
  })
  it('la cuenta de prueba sí la ve', () => {
    expect(sectionsFor({ tester: true }, false).map((s) => s.path)).toContain('mis-notas')
  })
})

describe('reglas del mini boletín (texto)', () => {
  it('alumnos y familias leen miniBoletines solo si están autorizados, sin bloqueo y con el candado abierto', () => {
    expect(block('miniBoletines')).toContain("isVerified() && notBlocked() && toolOpen('miniBoletin') && resource.data.visible == true")
  })
  it('el resumen de faltas lo escribe el docente de la materia y lo leen alumno y familia con candado y autorización', () => {
    const b = block('resumenFaltasMateria')
    expect(b).toContain("toolOpen('miniBoletin') && miniShows(")
    expect(b).toContain("'asistencia')")
    expect(b).toContain('((isStudent(resource.data.uid) && notBlocked()) || isFamilyOf(resource.data.uid))')
    expect(b).toContain('teachesSubject(request.resource.data.cursoId, request.resource.data.asignaturaId)')
    expect(b).toContain("id == d.anio + '_' + d.cursoId + '_' + d.asignaturaId + '_' + d.uid")
  })
  it('las notas finales no exigen que el preceptor las haya aprobado (decisión del 6/12)', () => {
    const b = block('notasFinales')
    expect(b).toContain("toolOpen('miniBoletin') && miniShowsFinal(")
    expect(b).not.toContain("estado == 'aprobada'\n")
  })
})

describe('Mi curso: el alumno entra directo a su curso y adentro solo está la intensificación', () => {
  const alumno = { profile: { course: '1', section: 'A' } }
  it('el alumno con su curso cargado ve «Mi curso» en lugar de «Intensificación», con la misma dirección', () => {
    const s = sectionsFor(alumno, true)
    expect(s.map((x) => x.path)).toEqual(['intensificacion'])
    expect(s[0].label).toBe('Mi curso')
  })
  it('el docente, la cuenta de prueba y quien no tiene curso cargado siguen viendo «Intensificación»', () => {
    for (const cuenta of [{ teacher: true }, { tester: true }, { profile: { name: 'Ana' } }, {}]) {
      expect(sectionsFor(cuenta, false).find((x) => x.path === 'intensificacion').label).toBe('Intensificación')
    }
  })
  it('sigue sin abrirle nada más: ni «Mis cursos» ni «Mis notas»', () => {
    expect(sectionsFor(alumno, true).map((x) => x.path)).not.toContain('cursos')
    expect(sectionsFor(alumno, true).map((x) => x.path)).not.toContain('mis-notas')
  })
})

describe('interruptores independientes', () => {
  it('solo parciales: hay algo visible sin mostrar la nota final', () => {
    expect(docMini({ final: false, parciales: true, asistencia: false })).toEqual({ visible: true, valoracion: false, final: false, parciales: true, asistencia: false })
  })
  it('los tres apagados: nada visible', () => {
    expect(docMini({ final: false, parciales: false, asistencia: false }).visible).toBe(false)
  })
  it('un documento anterior (sin «final») sigue mostrando lo mismo que antes', () => {
    expect(flagsMini({ visible: true, parciales: false })).toEqual({ valoracion: true, final: true, parciales: false, asistencia: false })
    expect(flagsMini({ visible: false, parciales: true })).toEqual({ valoracion: false, final: false, parciales: false, asistencia: false })
  })
  it('sin «final», las filas no traen nota final ni anual aunque lleguen los documentos', () => {
    const [anual, c1] = standardPeriods('2026')
    const id = (p) => noteId({ periodoId: p.id, cursoId: 'c', asignaturaId: 'm', uid: 'u' })
    const [row] = miniRows({ anio: '2026', cursoId: 'c', uid: 'u', minis: [{ asignaturaId: 'm', visible: true, final: false, parciales: true }],
      finals: { [id(c1)]: { nota: 6, valoracion: 'TEP' }, [id(anual)]: { nota: 6 } }, parciales: { [id(c1)]: { g: [8] } } })
    expect(row.cuatrimestres[0]).toMatchObject({ nota: '', valoracion: '', cargada: false, parciales: '8' })
    expect(row.anual).toBe('')
  })
})

describe('valoración preliminar y evaluaciones', () => {
  const c1 = standardPeriods('2026')[1]
  const id = noteId({ periodoId: c1.id, cursoId: 'c', asignaturaId: 'm', uid: 'u' })
  const base = { anio: '2026', cursoId: 'c', uid: 'u' }
  it('la valoración se muestra sin la nota final', () => {
    const [row] = miniRows({ ...base, minis: [{ asignaturaId: 'm', visible: true, valoracion: true, final: false }],
      finals: { [id]: { nota: 6, valoracion: 'TED' } }, preliminares: { [id]: { v: 'TEA' } } })
    expect(row.cuatrimestres[0]).toMatchObject({ valoracion: 'TEA', nota: '' })
    expect(rowHasData(row)).toBe(true)
  })
  it('cada parcial sale con el nombre y la fecha de su columna, aunque falte una anterior', () => {
    const [row] = miniRows({ ...base, minis: [{ asignaturaId: 'm', visible: true, final: false, parciales: true }],
      parciales: { [id]: { g: [8], c: [1] } }, evaluaciones: { [evaluacionesId({ periodoId: c1.id, cursoId: 'c', asignaturaId: 'm' })]: { e: { 1: { n: 'Fracciones', f: '2026-05-12' } } } } })
    expect(row.cuatrimestres[0].detalle).toEqual([{ col: 1, rotulo: 'Fracciones · 12/05', nota: '8' }])
  })
  it('un casillero vacío no corre las columnas', () => {
    expect(columnasDe(['', '7', '', '9'])).toEqual([1, 3])
  })
})
