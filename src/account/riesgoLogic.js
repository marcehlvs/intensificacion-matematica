// Alumnos en riesgo (solo lectura, del curso que mira el directivo). Lógica sin Firebase.
// Criterio de la escuela: más de 20 faltas en el ciclo lectivo, o más de 4 materias desaprobadas entre las del ciclo y las
// pendientes de otros años. Los dos límites están acá para poder cambiarlos en un solo lugar.
import { cuatrimestres, debe1, debe2 } from './docenteLogic'
import { faltasPorAlumno } from './directivoLogic'

export const LIMITE_FALTAS = 20
export const LIMITE_MATERIAS = 4

// Materias del ciclo que el alumno debe: con la cursada de algún cuatrimestre cargada y sin aprobar (menos de 7 y sin la
// recuperación que ya prevé la app: debe1 / debe2), y sin nota final del año. Lo que todavía no tiene nota no cuenta.
export function materiasDesaprobadas(finalsDelAlumno, periods, anio) {
  const [t1, t2] = cuatrimestres(periods, anio)
  const anual = periods.find((p) => p.anio === String(anio) && p.tipo === 'anual' && p.activo !== false)
  const porMateria = new Map()
  for (const f of finalsDelAlumno) {
    if (String(f.anio) !== String(anio)) continue
    if (!porMateria.has(f.asignaturaId)) porMateria.set(f.asignaturaId, [])
    porMateria.get(f.asignaturaId).push(f)
  }
  const debidas = []
  for (const [asignaturaId, docs] of porMateria) {
    const f1 = docs.find((f) => t1 && f.periodoId === t1.id)
    const f2 = docs.find((f) => t2 && f.periodoId === t2.id)
    const fa = docs.find((f) => anual && f.periodoId === anual.id)
    if (fa?.nota != null) continue // el año está aprobado
    const c1 = f1?.nota ?? null
    const c2 = f2?.nota ?? null
    const v = { ...(f1 || {}), ...(fa || {}) }
    if ((c1 != null && debe1(c1, v)) || (c2 != null && debe2(c2))) debidas.push(asignaturaId)
  }
  return debidas
}

// Materias de años anteriores que el alumno está recursando (las que figuran en su plantel como «recursadas»).
export const pendientesDeAlumno = (alumno) => (alumno?.recursadas || []).reduce((s, r) => s + (r.materias?.length || 0), 0)

// Una fila por alumno regular, con sus faltas, sus materias y si está en riesgo (y por qué). Primero los de riesgo, de más a menos.
export function riesgoPorAlumno({ alumnos, registros, finals, periods, diasEF = [], anio }) {
  const faltas = Object.fromEntries(faltasPorAlumno(alumnos, registros, diasEF, anio).map((r) => [r.uid, r.total]))
  const rows = alumnos.filter((a) => a.uid in faltas).map((a) => {
    const desaprobadas = materiasDesaprobadas(finals.filter((f) => f.uid === a.uid), periods, anio).length
    const pendientes = pendientesDeAlumno(a)
    const f = faltas[a.uid]
    const materias = desaprobadas + pendientes
    const motivos = []
    if (f > LIMITE_FALTAS) motivos.push('faltas')
    if (materias > LIMITE_MATERIAS) motivos.push('materias')
    return { uid: a.uid, nombre: a.nombre, faltas: f, desaprobadas, pendientes, materias, motivos, enRiesgo: motivos.length > 0 }
  })
  return rows.sort((x, y) => (y.enRiesgo - x.enRiesgo) || (y.motivos.length - x.motivos.length) || (y.faltas - x.faltas) || (y.materias - x.materias) || x.nombre.localeCompare(y.nombre, 'es'))
}

export function resumenRiesgo(rows) {
  return {
    alumnos: rows.length,
    enRiesgo: rows.filter((r) => r.enRiesgo).length,
    porFaltas: rows.filter((r) => r.motivos.includes('faltas')).length,
    porMaterias: rows.filter((r) => r.motivos.includes('materias')).length,
  }
}
