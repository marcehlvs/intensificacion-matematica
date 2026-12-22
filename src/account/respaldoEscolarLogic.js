// Copia de seguridad y exportación de notas y faltas al cierre de cada cuatrimestre o ciclo lectivo (lógica sin Firebase).
// Arma planillas CSV listas para Excel (notas por materia, resumen de asistencia y detalle diario de faltas) y un respaldo
// JSON completo con los documentos del ciclo, filtrable por curso o de toda la escuela.
import { courseLabel } from './estructuraLogic'
import { standardPeriods, noteDocId, textoIntensificacion } from './docenteLogic'
import { estadoNota, estadoLabel } from './aprobacionNotas'
import { fraccion } from './faltasLogic'
import { faltasPorAlumno } from './directivoLogic'

const fmtNota = (n) => (n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ','))
const byCourse = (a, b) => (a.nivel || '').localeCompare(b.nivel || '') || (a.anio || 0) - (b.anio || 0) || (a.seccion || '').localeCompare(b.seccion || '') || (a.turno || '').localeCompare(b.turno || '')

// Filtra todos los documentos descargados del ciclo si se eligió un curso puntual (vacío = toda la escuela).
export function filtrarRespaldo(raw, cursoId = '') {
  const keep = (list) => (cursoId ? (list || []).filter((d) => d.cursoId === cursoId) : [...(list || [])])
  const cursos = (cursoId ? (raw.cursos || []).filter((c) => c.id === cursoId) : [...(raw.cursos || [])]).sort(byCourse)
  return {
    anio: String(raw.anio),
    cursoId: cursoId || '',
    incluyeParciales: !!raw.incluyeParciales,
    cursos,
    asignaturas: [...(raw.asignaturas || [])],
    periodos: [...(raw.periodos || [])],
    planteles: keep(raw.planteles),
    notasFinales: keep(raw.notasFinales),
    parciales: keep(raw.parciales),
    asistenciaBoletin: keep(raw.asistenciaBoletin),
    asistenciaMateria: keep(raw.asistenciaMateria),
    boletinesPublicados: keep(raw.boletinesPublicados),
    planillas: keep(raw.planillas),
  }
}

// Contadores para mostrar en pantalla qué contiene la copia antes de descargarla.
export function resumenRespaldo(pack) {
  const alumnos = new Set(pack.planteles.flatMap((p) => (p.alumnos || []).map((a) => a.uid))).size
  const aprobadas = pack.notasFinales.filter((f) => estadoNota(f) === 'aprobada').length
  return {
    cursos: pack.cursos.length,
    alumnos,
    notasFinales: pack.notasFinales.length,
    notasAprobadas: aprobadas,
    parciales: pack.parciales.length,
    faltasBoletin: pack.asistenciaBoletin.length,
    faltasMateria: pack.asistenciaMateria.length,
    boletinesPublicados: pack.boletinesPublicados.length,
    planillas: pack.planillas.length,
  }
}

// Planilla CSV de calificaciones: una fila por curso, alumno y materia del plantel (más cualquier nota suelta fuera del plantel).
export function planillaNotasCsv(pack) {
  const [anual, c1, c2] = standardPeriods(pack.anio)
  const finals = Object.fromEntries(pack.notasFinales.map((f) => [f.id || `${f.periodoId}_${f.cursoId}_${f.asignaturaId}_${f.uid}`, f]))
  const rawNotes = Object.fromEntries(pack.parciales.map((n) => [n.id || `${n.periodoId}_${n.cursoId}_${n.asignaturaId}_${n.uid}`, n]))
  const subjectName = Object.fromEntries(pack.asignaturas.map((s) => [s.id, s.nombre]))
  const courseById = Object.fromEntries(pack.cursos.map((c) => [c.id, c]))

  const header = [
    'Ciclo', 'Curso', 'Alumno', 'Materia',
    ...(pack.incluyeParciales ? ['Parciales 1.º cuat.'] : []),
    'Valoración 1.º cuat.', 'Calificación 1.º cuat.', 'Estado 1.º cuat.',
    ...(pack.incluyeParciales ? ['Parciales 2.º cuat.'] : []),
    'Valoración 2.º cuat.', 'Calificación 2.º cuat.', 'Estado 2.º cuat.',
    '1.ª intensif. 1.º cuat.', 'Diciembre', 'Febrero', 'Calificación final', 'Estado final',
  ]
  const rows = [header]
  const planteles = [...pack.planteles].sort((a, b) => byCourse(courseById[a.cursoId] || {}, courseById[b.cursoId] || {}))

  for (const pl of planteles) {
    const curso = courseById[pl.cursoId]
    const cursoTexto = curso ? courseLabel(curso) : pl.cursoId
    const alumnos = [...(pl.alumnos || [])].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    const materias = [...(pl.materias || [])].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    for (const al of alumnos) {
      for (const m of materias) {
        const f1 = finals[noteDocId(c1, pl.cursoId, m.id, al.uid)]
        const f2 = finals[noteDocId(c2, pl.cursoId, m.id, al.uid)]
        const fa = finals[noteDocId(anual, pl.cursoId, m.id, al.uid)]
        const p1 = rawNotes[noteDocId(c1, pl.cursoId, m.id, al.uid)]
        const p2 = rawNotes[noteDocId(c2, pl.cursoId, m.id, al.uid)]
        const pa = rawNotes[noteDocId(anual, pl.cursoId, m.id, al.uid)]
        const est = (f) => (f ? estadoLabel(estadoNota(f)) : '')
        const int1 = fa?.int1 ?? pa?.int1 ?? null
        rows.push([
          pack.anio,
          cursoTexto,
          al.nombre,
          m.nombre || subjectName[m.id] || m.id,
          ...(pack.incluyeParciales ? [(p1?.g || []).map(fmtNota).join(' ')] : []),
          f1?.valoracion || '',
          fmtNota(f1?.nota),
          est(f1),
          ...(pack.incluyeParciales ? [(p2?.g || []).map(fmtNota).join(' ')] : []),
          f2?.valoracion || '',
          fmtNota(f2?.nota),
          est(f2),
          fmtNota(int1),
          textoIntensificacion(fa || pa, 'dic'),
          textoIntensificacion(fa || pa, 'feb'),
          fmtNota(fa?.nota),
          est(fa),
        ])
      }
    }
  }
  return rows
}

// Planilla CSV con el resumen anual y por cuatrimestre de inasistencias del boletín (con la regla de Educación Física)
// más el detalle diario al pie o en archivo separado para conservar fechas y motivos de justificación.
export function planillaFaltasResumenCsv(pack) {
  const courseById = Object.fromEntries(pack.cursos.map((c) => [c.id, c]))
  const rows = [['Ciclo', 'Curso', 'Alumno', '1.º cuatrimestre', '2.º cuatrimestre', 'Total faltas', 'Días registrados', 'Presentismo %']]
  const planteles = [...pack.planteles].sort((a, b) => byCourse(courseById[a.cursoId] || {}, courseById[b.cursoId] || {}))
  for (const pl of planteles) {
    const curso = courseById[pl.cursoId]
    const cursoTexto = curso ? courseLabel(curso) : pl.cursoId
    const regs = pack.asistenciaBoletin.filter((r) => r.cursoId === pl.cursoId)
    for (const r of faltasPorAlumno(pl.alumnos || [], regs, curso?.diasEF || [], pack.anio)) {
      rows.push([
        pack.anio,
        cursoTexto,
        r.nombre,
        fraccion(r.t1),
        fraccion(r.t2),
        fraccion(r.total),
        r.dias,
        r.dias ? String(r.presentismo).replace('.', ',') : '',
      ])
    }
  }
  return rows
}

// Planilla CSV día por día de todas las asistencias del boletín cargadas (incluye clase, Educación Física y motivo).
export function planillaFaltasDetalleCsv(pack) {
  const courseById = Object.fromEntries(pack.cursos.map((c) => [c.id, c]))
  const nameOf = {}
  for (const pl of pack.planteles) for (const a of pl.alumnos || []) nameOf[`${pl.cursoId}|${a.uid}`] = a.nombre
  const sorted = [...pack.asistenciaBoletin].sort((a, b) => a.cursoId.localeCompare(b.cursoId) || a.fecha.localeCompare(b.fecha) || (nameOf[`${a.cursoId}|${a.uid}`] || a.uid).localeCompare(nameOf[`${b.cursoId}|${b.uid}`] || b.uid, 'es'))
  return [
    ['Ciclo', 'Curso', 'Fecha', 'Alumno', 'Clase', 'Educación Física', 'Motivo'],
    ...sorted.map((r) => {
      const curso = courseById[r.cursoId]
      return [pack.anio, curso ? courseLabel(curso) : r.cursoId, r.fecha, nameOf[`${r.cursoId}|${r.uid}`] || r.uid, r.clase || '', r.ef || '', r.reason || '']
    }),
  ]
}

// Objeto JSON completo listo para guardar como copia de seguridad integral del ciclo.
export function armarJsonRespaldo(pack, now = new Date()) {
  return {
    version: 1,
    generadoEl: now.toISOString(),
    anio: pack.anio,
    alcance: pack.cursoId || 'escuela-completa',
    incluyeParciales: pack.incluyeParciales,
    resumen: resumenRespaldo(pack),
    datos: {
      cursos: pack.cursos,
      asignaturas: pack.asignaturas,
      periodos: pack.periodos,
      planteles: pack.planteles,
      notasFinales: pack.notasFinales,
      ...(pack.incluyeParciales ? { notasMateria: pack.parciales } : {}),
      asistenciaBoletin: pack.asistenciaBoletin,
      asistenciaMateria: pack.asistenciaMateria,
      boletinesPublicados: pack.boletinesPublicados,
      planillas: pack.planillas,
    },
  }
}

export function nombreArchivoRespaldo(prefijo, anio, cursoId, ext, now = new Date()) {
  const hoy = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const sufijo = cursoId ? `-${cursoId}` : ''
  return `${prefijo}-${anio}${sufijo}-${hoy}.${ext}`
}
