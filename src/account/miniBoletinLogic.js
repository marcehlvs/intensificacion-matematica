// Mini boletín del alumno y la familia: nota final y valoración de cada materia que el docente autorizó y, si además lo
// marcó, las notas parciales y las faltas.
// Informativo: no reemplaza al boletín oficial. Lógica sin Firebase (la prueban los tests); los documentos coinciden con
// lo que exigen las reglas (miniBoletines, notasFinales y resumenFaltasMateria).
import { noteId } from './periodosLogic'
import { standardPeriods, VALORACIONES, faltaMateria } from './docenteLogic'
import { estadoNota } from './aprobacionNotas'
import { fraccion } from './faltasLogic'

// 1.º cuatrimestre: marzo a junio; 2.º: julio a diciembre (enero y febrero cuentan en el 1.º, como en la planilla).
export const cuatrimestreDe = (fecha) => (Number(String(fecha || '').slice(5, 7)) >= 7 ? 2 : 1)

// Id del resumen de faltas de un alumno en una materia y ciclo (igual que exigen las reglas).
export const resumenId = (anio, cursoId, asignaturaId, uid) => `${anio}_${cursoId}_${asignaturaId}_${uid}`

// Cuánto cambia el resumen cuando un día pasa de «prev» a «next» (estados P, A, T, J o vacío si no había registro).
export function faltaDelta(fecha, prev, next) {
  const d = faltaMateria(next) - faltaMateria(prev)
  return cuatrimestreDe(fecha) === 1 ? { c1: d, c2: 0 } : { c1: 0, c2: d }
}

// Recalcula el resumen de todos los alumnos desde los registros de cada día (para arreglar o armar el resumen desde cero).
// Devuelve { uid: { c1, c2 } } solo con los registros del ciclo pedido.
export function resumenDesdeRegistros(registros, anio) {
  const out = {}
  for (const r of registros) {
    if (!String(r.fecha || '').startsWith(`${anio}-`)) continue
    const row = (out[r.uid] ||= { c1: 0, c2: 0 })
    row[cuatrimestreDe(r.fecha) === 1 ? 'c1' : 'c2'] += faltaMateria(r.estado)
  }
  return out
}

// Ids de las notas finales que hay que leer: un cuatrimestre por materia (y el anual, que trae la nota del año).
export const idsNotasFinales = (anio, cursoId, asignaturas, uid) => standardPeriods(anio)
  .flatMap((p) => asignaturas.map((asignaturaId) => noteId({ periodoId: p.id, cursoId, asignaturaId, uid })))

const valoracionLabel = (v) => (VALORACIONES.find(([id]) => id === v)?.[1] || '').replace(/ \(.*\)$/, '')
const fmtNota = (n) => (n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ','))

// Ids de las notas parciales a leer: los dos cuatrimestres de las materias que las muestran.
export const idsParciales = (anio, cursoId, asignaturas, uid) => standardPeriods(anio).slice(1)
  .flatMap((p) => asignaturas.map((asignaturaId) => noteId({ periodoId: p.id, cursoId, asignaturaId, uid })))

// Filas para mostrar: una por materia autorizada, con sus dos cuatrimestres, el año y las faltas.
//   minis: [{ asignaturaId, parciales, asistencia }] autorizados; parciales: { idDeNota: documento }; nombres: { asignaturaId: 'Matemática' };
//   finals: { idDeNotaFinal: documento }; resumenes: { idDeResumen: documento }.
export function miniRows({ anio, cursoId, uid, minis, nombres = {}, finals = {}, resumenes = {}, parciales = {} }) {
  const [anual, c1, c2] = standardPeriods(anio)
  return minis.map(({ asignaturaId, parciales: verParciales, asistencia: verAsistencia }) => {
    const get = (p) => finals[noteId({ periodoId: p.id, cursoId, asignaturaId, uid })] || null
    const term = (p) => {
      const f = get(p)
      const g = verParciales ? parciales[noteId({ periodoId: p.id, cursoId, asignaturaId, uid })]?.g || [] : []
      return { parciales: g.map(fmtNota).join(' · '), nombre: p.nombre, nota: f ? fmtNota(f.nota) : '', valoracion: f?.valoracion ? valoracionLabel(f.valoracion) : '', aprobada: !!f && estadoNota(f) === 'aprobada', cargada: !!f && (f.nota != null || !!f.valoracion) }
    }
    const year = get(anual)
    const r = verAsistencia ? resumenes[resumenId(anio, cursoId, asignaturaId, uid)] || null : null
    return {
      asignaturaId,
      verAsistencia: !!verAsistencia,
      nombre: nombres[asignaturaId] || asignaturaId,
      cuatrimestres: [term(c1), term(c2)],
      anual: year && year.nota != null ? fmtNota(year.nota) : '',
      faltas: r ? { c1: fraccion(r.c1), c2: fraccion(r.c2), total: fraccion(r.c1 + r.c2) } : null,
    }
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

// ¿Hay algo para mostrar en esa fila?
export const rowHasData = (row) => row.cuatrimestres.some((t) => t.cargada || t.parciales) || !!row.anual || !!row.faltas
