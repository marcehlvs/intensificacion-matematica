import { describe, it, expect } from 'vitest'
import {
  planillaId, temasPorCuatrimestre, normalizarPendientes, filaDeAlumno, sumarAlumnos, errorFila, errorPlanilla, faltantesParaEnviar,
  docentePuedeEditar, preceptorPuedeResolver, aprobarPendientes, aprobadasSinVer, devueltasSinVer, habilitada, filasParaExportar, MAX_FILAS,
} from '../src/account/planillaLogic.js'
import { COURSES } from '../src/intensificacion/data/courses.js'

const temas = { 1: ['Potenciación y radicación', 'M.C.M. y D.C.M.'], 2: ['Decimales', 'Porcentaje'] }
const fila = (o = {}) => ({ uid: 'u1', nombre: 'Ana Pérez', resultado: '', fecha: '', pendientes: [], c1: '', c2: '', ...o })

describe('planilla de intensificación', () => {
  it('el id junta ciclo, instancia, curso y materia', () => {
    expect(planillaId({ anio: '2026', instancia: 'dic', cursoId: 'secundaria-1-A-manana', asignaturaId: 'matematica-sec' })).toBe('2026_dic_secundaria-1-A-manana_matematica-sec')
  })
  it('los temas salen del curso de intensificación (1.º A)', () => {
    const t = temasPorCuatrimestre(COURSES.find((c) => c.id === '1').sections.A.terms)
    expect(t[1]).toEqual(['Potenciación y radicación', 'M.C.M. y D.C.M.', 'Racionales', 'Problemas'])
    expect(t[2]).toEqual(['Decimales', 'Porcentaje', 'Proporcionalidad', 'Ángulos', 'Estadística'])
    expect(temasPorCuatrimestre(undefined)).toEqual({ 1: [], 2: [] })
  })
  it('los contenidos pendientes se arman con los cuatrimestres que debe', () => {
    expect(filaDeAlumno({ uid: 'a', nombre: 'A' }, { debe1: true }, temas).pendientes).toEqual(temas[1])
    expect(filaDeAlumno({ uid: 'a', nombre: 'A' }, { debe2: true }, temas).pendientes).toEqual(temas[2])
    expect(filaDeAlumno({ uid: 'a', nombre: 'A' }, { debe1: true, debe2: true }, temas).pendientes).toHaveLength(4)
    expect(filaDeAlumno({ uid: 'a', nombre: 'A' }, {}, temas).pendientes).toEqual([])
  })
  it('normalizar quita vacíos y repetidos, y recorta', () => {
    expect(normalizarPendientes([' Decimales ', 'decimales', '', 'Porcentaje'])).toEqual(['Decimales', 'Porcentaje'])
    expect(normalizarPendientes(Array.from({ length: 30 }, (_, i) => `T${i}`))).toHaveLength(20)
    expect(normalizarPendientes(['x'.repeat(300)])[0]).toHaveLength(100)
  })
  it('sumar alumnos no pisa lo cargado y ordena por nombre', () => {
    const filas = [fila({ uid: 'b', nombre: 'Beto', resultado: '4' })]
    const out = sumarAlumnos(filas, [fila({ uid: 'b', nombre: 'Beto' }), fila({ uid: 'a', nombre: 'Álvaro' })])
    expect(out.map((f) => f.uid)).toEqual(['a', 'b'])
    expect(out.find((f) => f.uid === 'b').resultado).toBe('4')
    expect(sumarAlumnos([], Array.from({ length: 80 }, (_, i) => fila({ uid: `u${i}`, nombre: `N${i}` })))).toHaveLength(MAX_FILAS)
  })
  it('valida las tres opciones de nota, las fechas y los textos', () => {
    expect(errorFila(fila())).toBe('')
    for (const r of ['CCA', 'CSA', '4']) expect(errorFila(fila({ resultado: r, c1: r, c2: r, fecha: '2026-12-10' }))).toBe('')
    expect(errorFila(fila({ resultado: '7' }))).toMatch(/CCA, CSA o 4/)
    expect(errorFila(fila({ c1: 'X' }))).toMatch(/cuatrimestre/)
    expect(errorFila(fila({ fecha: '10/12/2026' }))).toMatch(/fecha/)
    expect(errorFila(fila({ pendientes: [''] }))).toMatch(/pendientes/)
    expect(errorFila(fila({ nombre: '' }))).toMatch(/nombre/)
  })
  it('valida la planilla: instancia, repetidos y tope', () => {
    expect(errorPlanilla({ instancia: 'dic', filas: [fila()] })).toBe('')
    expect(errorPlanilla({ instancia: 'mar', filas: [] })).toMatch(/diciembre o febrero/)
    expect(errorPlanilla({ instancia: 'feb', filas: [fila(), fila()] })).toMatch(/repetido/)
    expect(errorPlanilla({ instancia: 'feb', filas: Array.from({ length: 61 }, (_, i) => fila({ uid: `u${i}` })) })).toMatch(/hasta 60/)
  })
  it('para enviarla, cada alumno necesita nota y fecha', () => {
    expect(faltantesParaEnviar({ filas: [] })).toMatchObject({ ok: false, vacia: true })
    const p = { filas: [fila({ resultado: '4', fecha: '2026-12-10' }), fila({ uid: 'u2', nombre: 'Beto', resultado: 'CCA' })] }
    expect(faltantesParaEnviar(p)).toEqual({ ok: false, vacia: false, sin: ['Beto'] })
    p.filas[1].fecha = '2026-12-10'
    expect(faltantesParaEnviar(p).ok).toBe(true)
  })
  it('el circuito: docente edita en borrador, el preceptor resuelve lo enviado', () => {
    expect(docentePuedeEditar(null)).toBe(true)
    expect(docentePuedeEditar({ estado: 'borrador' })).toBe(true)
    expect(docentePuedeEditar({ estado: 'completa' })).toBe(false)
    expect(docentePuedeEditar({ estado: 'aprobada' })).toBe(false)
    expect(preceptorPuedeResolver({ estado: 'completa' })).toBe(true)
    expect(preceptorPuedeResolver({ estado: 'borrador' })).toBe(false)
    expect(preceptorPuedeResolver({ estado: 'aprobada' })).toBe(false)
  })
  it('avisos: el preceptor ve las enviadas; el docente, las aprobadas y devueltas sin ver', () => {
    const l = [{ estado: 'completa' }, { estado: 'borrador' }, { estado: 'aprobada', vistaDocente: false }, { estado: 'aprobada', vistaDocente: true }, { estado: 'borrador', motivoDevolucion: 'Falta la fecha de Ana' }]
    expect(aprobarPendientes(l)).toHaveLength(1)
    expect(aprobadasSinVer(l)).toHaveLength(1)
    expect(devueltasSinVer(l)).toHaveLength(1)
  })
  it('habilitación por ciclo e instancia', () => {
    const cfg = { anio: '2026', dic: true, feb: false }
    expect(habilitada(cfg, '2026', 'dic')).toBe(true)
    expect(habilitada(cfg, '2026', 'feb')).toBe(false)
    expect(habilitada(cfg, '2027', 'dic')).toBe(false)
    expect(habilitada(null, '2026', 'dic')).toBe(false)
  })
  it('exporta las dos tablas con los encabezados pedidos', () => {
    const p = { anio: '2026', instancia: 'dic', estado: 'borrador', filas: [fila({ resultado: 'CCA', fecha: '2026-12-10', pendientes: ['Decimales', 'Porcentaje'], c2: 'CSA' })] }
    const rows = filasParaExportar(p, { cursoLabel: '1.º A', materiaLabel: 'Matemática' })
    expect(rows[1][0]).toBe('Curso/Materia: 1.º A · Matemática')
    expect(rows).toContainEqual(['Nombre y apellido', 'Nota', 'Fecha', 'Diciembre'])
    expect(rows).toContainEqual(['Ana Pérez', 'CCA', '10/12/2026', 'Rindió'])
    expect(rows).toContainEqual(['Nombre y apellido', 'Contenidos pendientes', '1.er cuatrimestre', '2.º cuatrimestre'])
    expect(rows).toContainEqual(['Ana Pérez', 'Decimales · Porcentaje', '', 'CSA'])
  })
})

describe('hoja para imprimir', () => {
  it('escapa el texto y trae las dos tablas y las firmas', async () => {
    const { planillaHtml } = await import('../src/account/planillaLogic.js')
    const p = { anio: '2026', instancia: 'feb', estado: 'completa', filas: [fila({ nombre: 'Ana <b>&"', resultado: '4', fecha: '2026-02-20', pendientes: ['Decimales'] })] }
    const html = planillaHtml(p, { cursoLabel: '1.º A', materiaLabel: 'Matemática', escuela: 'Escuela <x>' })
    expect(html).not.toContain('<b>')
    expect(html).toContain('Ana &lt;b&gt;&amp;&quot;')
    expect(html).toContain('Escuela &lt;x&gt;')
    expect(html.match(/<table>/g)).toHaveLength(2)
    expect(html).toContain('<th>Febrero</th>')
    expect(html).toContain('<th>Contenidos pendientes</th>')
    expect(html).toContain('20/02/2026')
    expect(html).toContain('Preceptor')
  })
})
