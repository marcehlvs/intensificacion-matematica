// Vistas del directivo (solo lectura): faltas del boletín de un curso y notas finales con valoraciones.
// Lógica sin Firebase. Las faltas se calculan con faltasLogic.js (regla de Educación Física del C#).
import { textoIntensificacion } from './docenteLogic'
import { alumnosRegulares } from './estructuraLogic'
import { totalFaltas, diasRegistrados, presentismo } from './faltasLogic'

// Cuatrimestre de una fecha, igual que en la planilla de la app: 1.º marzo a junio, 2.º julio a diciembre.
export const termOf = (fecha) => { const m = Number(String(fecha || '').slice(5, 7)); return m >= 3 && m <= 6 ? 1 : m >= 7 && m <= 12 ? 2 : 0 }

// Una fila por alumno regular del plantel (los recursantes de materias sueltas tienen su asistencia general en su curso
// principal), con las faltas de cada cuatrimestre, el total del año, los días con asistencia cargada y el presentismo.
export function faltasPorAlumno(alumnos, registros, diasEF, anio) {
  const year = registros.filter((r) => String(r.fecha || '').startsWith(`${anio}-`))
  return alumnosRegulares(alumnos).map((a) => {
    const mine = year.filter((r) => r.uid === a.uid)
    return {
      uid: a.uid, nombre: a.nombre,
      t1: totalFaltas(mine.filter((r) => termOf(r.fecha) === 1), diasEF),
      t2: totalFaltas(mine.filter((r) => termOf(r.fecha) === 2), diasEF),
      total: totalFaltas(mine, diasEF), dias: diasRegistrados(mine), presentismo: presentismo(mine, diasEF),
    }
  }).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es') || x.uid.localeCompare(y.uid))
}

// Resumen del curso: total de faltas, promedio por alumno y cantidad de alumnos con asistencia cargada.
export function resumenFaltas(rows) {
  const conDatos = rows.filter((r) => r.dias > 0)
  const total = rows.reduce((s, r) => s + r.total, 0)
  return { alumnos: rows.length, conDatos: conDatos.length, total, promedio: rows.length ? total / rows.length : 0 }
}

// Notas finales de un curso: columnas = cuatrimestres y año del ciclo; filas = alumno × materia que tenga algo cargado.
export function notasMatriz(finals, periods, subjects, alumnos, anio) {
  const columns = periods.filter((p) => p.anio === anio && p.activo !== false && ['cuatrimestre', 'anual'].includes(p.tipo))
    .sort((a, b) => (a.tipo === 'anual') - (b.tipo === 'anual') || (a.fechaInicio || '').localeCompare(b.fechaInicio || '') || a.nombre.localeCompare(b.nombre, 'es'))
    .map((p) => ({ id: p.id, nombre: p.nombre, tipo: p.tipo }))
  const ids = new Set(columns.map((c) => c.id))
  const names = Object.fromEntries(alumnos.map((a) => [a.uid, a.nombre]))
  const subj = Object.fromEntries(subjects.map((s) => [s.id, s.nombre]))
  const byKey = new Map()
  for (const f of finals.filter((x) => x.anio === anio && ids.has(x.periodoId))) {
    const key = `${f.uid}|${f.asignaturaId}`
    if (!byKey.has(key)) byKey.set(key, { uid: f.uid, nombre: names[f.uid] || 'Sin nombre', asignaturaId: f.asignaturaId, asignatura: subj[f.asignaturaId] || f.asignaturaId, cells: {} })
    byKey.get(key).cells[f.periodoId] = { nota: f.nota ?? null, valoracion: f.valoracion ?? null, dic: f.dic ?? (textoIntensificacion(f, 'dic') || null), feb: f.feb ?? (textoIntensificacion(f, 'feb') || null) }
  }
  const rows = [...byKey.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.asignatura.localeCompare(b.asignatura, 'es'))
  return { columns, rows }
}

// Cuántas valoraciones de cada tipo hay por periodo (para una mirada rápida del curso).
export function conteoValoraciones(finals, periodoId) {
  const c = { TEA: 0, TEP: 0, TED: 0 }
  for (const f of finals) if (f.periodoId === periodoId && c[f.valoracion] !== undefined) c[f.valoracion] += 1
  return c
}
