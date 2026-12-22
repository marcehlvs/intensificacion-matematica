// Copia de seguridad de notas y faltas al cierre de cada cuatrimestre (planillas CSV y respaldo JSON completo).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import RespaldoPanel from '../src/account/RespaldoPanel'
import {
  filtrarRespaldo, resumenRespaldo, planillaNotasCsv, planillaFaltasResumenCsv,
  planillaFaltasDetalleCsv, armarJsonRespaldo, nombreArchivoRespaldo,
} from '../src/account/respaldoEscolarLogic'

const C1 = 'secundaria-1-A-manana'
const C2 = 'secundaria-2-A-tarde'

const raw = {
  anio: '2026',
  incluyeParciales: true,
  cursos: [
    { id: C2, nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'tarde', diasEF: [] },
    { id: C1, nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', diasEF: [2] },
  ],
  asignaturas: [{ id: 'matematica-sec', nombre: 'Matemática' }, { id: 'lengua-sec', nombre: 'Lengua' }],
  periodos: [{ id: '2026_anual', anio: '2026', tipo: 'anual' }],
  planteles: [
    { cursoId: C1, anio: '2026', alumnos: [{ uid: 'ana', nombre: 'Ana Pérez' }], materias: [{ id: 'matematica-sec', nombre: 'Matemática' }] },
    { cursoId: C2, anio: '2026', alumnos: [{ uid: 'luis', nombre: 'Luis Gómez' }], materias: [{ id: 'lengua-sec', nombre: 'Lengua' }] },
  ],
  notasFinales: [
    { id: `2026_1-cuatrimestre_${C1}_matematica-sec_ana`, cursoId: C1, asignaturaId: 'matematica-sec', periodoId: '2026_1-cuatrimestre', uid: 'ana', nota: 8.5, valoracion: 'TEA', estado: 'aprobada' },
    { id: `2026_2-cuatrimestre_${C1}_matematica-sec_ana`, cursoId: C1, asignaturaId: 'matematica-sec', periodoId: '2026_2-cuatrimestre', uid: 'ana', nota: 7, valoracion: 'TEP', estado: 'cargada' },
    { id: `2026_anual_${C1}_matematica-sec_ana`, cursoId: C1, asignaturaId: 'matematica-sec', periodoId: '2026_anual', uid: 'ana', nota: 7.75, int1: null, dic: null, feb: null, estado: 'aprobada' },
  ],
  parciales: [
    { id: `2026_1-cuatrimestre_${C1}_matematica-sec_ana`, cursoId: C1, asignaturaId: 'matematica-sec', periodoId: '2026_1-cuatrimestre', uid: 'ana', g: [8, 9] },
  ],
  asistenciaBoletin: [
    { cursoId: C1, fecha: '2026-04-07', uid: 'ana', clase: 'A', ef: 'P', reason: '' }, // martes con EF: ½ falta
    { cursoId: C1, fecha: '2026-08-05', uid: 'ana', clase: 'J', ef: null, reason: 'Certificado médico' },
    { cursoId: C2, fecha: '2026-05-10', uid: 'luis', clase: 'A', ef: null, reason: '' },
  ],
  asistenciaMateria: [{ cursoId: C1, asignaturaId: 'matematica-sec', fecha: '2026-04-07', uid: 'ana', estado: 'A' }],
  boletinesPublicados: [{ id: '2026_ana', cursoId: C1, anio: '2026', uid: 'ana' }],
  planillas: [{ id: `2026_dic_${C1}_matematica-sec`, cursoId: C1, anio: '2026', instancia: 'dic', estado: 'aprobada', filas: [] }],
}

describe('copia de seguridad y exportación escolar', () => {
  it('resume toda la escuela y permite filtrar un curso puntual', () => {
    const todo = filtrarRespaldo(raw, '')
    expect(resumenRespaldo(todo)).toEqual({
      cursos: 2, alumnos: 2, notasFinales: 3, notasAprobadas: 2, parciales: 1,
      faltasBoletin: 3, faltasMateria: 1, boletinesPublicados: 1, planillas: 1,
    })
    const solo1A = filtrarRespaldo(raw, C1)
    expect(resumenRespaldo(solo1A)).toMatchObject({ cursos: 1, alumnos: 1, faltasBoletin: 2 })
  })

  it('arma la planilla CSV de notas con parciales para el administrador y sin parciales para el directivo', () => {
    const conParciales = planillaNotasCsv(filtrarRespaldo(raw, C1))
    expect(conParciales[0]).toContain('Parciales 1.º cuat.')
    expect(conParciales[1]).toEqual([
      '2026', 'Secundaria 1.º «A» · Mañana', 'Ana Pérez', 'Matemática',
      '8 9', 'TEA', '8,5', 'Aprobada',
      '', 'TEP', '7', 'Cargada',
      '', '', '', '7,75', 'Aprobada',
    ])

    const sinParciales = planillaNotasCsv(filtrarRespaldo({ ...raw, incluyeParciales: false, parciales: [] }, C1))
    expect(sinParciales[0]).not.toContain('Parciales 1.º cuat.')
    expect(sinParciales[1]).toContain('8,5')
    expect(sinParciales[1]).toContain('7,75')
  })

  it('arma el resumen de asistencia con la regla de Educación Física y el detalle día por día con motivos', () => {
    const pack = filtrarRespaldo(raw, C1)
    const res = planillaFaltasResumenCsv(pack)
    expect(res).toHaveLength(2)
    expect(res[1]).toEqual(['2026', 'Secundaria 1.º «A» · Mañana', 'Ana Pérez', '½', '1', '1½', 2, '25'])

    const det = planillaFaltasDetalleCsv(pack)
    expect(det).toHaveLength(3)
    expect(det[2]).toEqual(['2026', 'Secundaria 1.º «A» · Mañana', '2026-08-05', 'Ana Pérez', 'J', '', 'Certificado médico'])
  })

  it('arma el JSON completo y los nombres de archivo con fecha', () => {
    const fecha = new Date('2026-07-17T18:00:00Z')
    const jsonAdmin = armarJsonRespaldo(filtrarRespaldo(raw, ''), fecha)
    expect(jsonAdmin.version).toBe(1)
    expect(jsonAdmin.alcance).toBe('escuela-completa')
    expect(jsonAdmin.datos.notasMateria).toHaveLength(1)

    const jsonDir = armarJsonRespaldo(filtrarRespaldo({ ...raw, incluyeParciales: false, parciales: [] }, C1), fecha)
    expect(jsonDir.alcance).toBe(C1)
    expect(jsonDir.datos.notasMateria).toBeUndefined()

    expect(nombreArchivoRespaldo('respaldo-escolar', '2026', '', 'json', new Date(2026, 6, 17))).toBe('respaldo-escolar-2026-2026-07-17.json')
    expect(nombreArchivoRespaldo('notas', '2026', C1, 'csv', new Date(2026, 6, 17))).toBe(`notas-2026-${C1}-2026-07-17.csv`)
  })

  it('se monta en Ajustes del panel docente y en Directivo, sin operaciones de escritura', () => {
    const html = renderToStaticMarkup(createElement(RespaldoPanel, { admin: true }))
    expect(html).toContain('Preparar copia de')
    expect(html).toContain('notas parciales')
    const teacher = readFileSync(new URL('../src/account/Teacher.jsx', import.meta.url), 'utf8')
    const directivo = readFileSync(new URL('../src/account/Directivo.jsx', import.meta.url), 'utf8')
    expect(teacher).toContain('<RespaldoPanel admin />')
    expect(directivo).toContain('<RespaldoPanel />')
    const panel = readFileSync(new URL('../src/account/RespaldoPanel.jsx', import.meta.url), 'utf8')
    expect(panel).not.toMatch(/\.(save|set|delete|remove|assign)[A-Z]/)
  })
})

describe('planillas en la copia de seguridad', () => {
  it('van en el JSON y respetan el curso elegido', () => {
    expect(armarJsonRespaldo(filtrarRespaldo(raw, C1)).datos.planillas).toHaveLength(1)
    expect(armarJsonRespaldo(filtrarRespaldo(raw, C2)).datos.planillas).toEqual([])
  })
})
