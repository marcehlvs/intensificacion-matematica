// Mini boletín del alumno y la familia: de cada materia, solo lo que el docente marcó (nota final y valoración, notas
// parciales y faltas, cada cosa por separado).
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

// Interruptores del docente. «visible» (hay algo autorizado) no se marca a mano: sale de los otros tres.
// Los documentos anteriores no tienen «final»: ahí «visible» significaba «muestro la nota final».
export function flagsMini(m) {
  const visible = !!m && m.visible !== false
  const final = visible && m.final !== false
  // Sin «valoracion» (documentos anteriores) acompaña a la nota final, como se veía antes.
  return { valoracion: visible && (m.valoracion ?? final), final, parciales: visible && !!m.parciales, asistencia: visible && !!m.asistencia }
}
export const docMini = ({ valoracion, final, parciales, asistencia }) => ({ visible: !!(valoracion || final || parciales || asistencia), valoracion: !!valoracion, final: !!final, parciales: !!parciales, asistencia: !!asistencia })

// Ids de las notas finales que hay que leer: un cuatrimestre por materia (y el anual, que trae la nota del año).
export const idsNotasFinales = (anio, cursoId, asignaturas, uid) => standardPeriods(anio)
  .flatMap((p) => asignaturas.map((asignaturaId) => noteId({ periodoId: p.id, cursoId, asignaturaId, uid })))

const valoracionLabel = (v) => (VALORACIONES.find(([id]) => id === v)?.[1] || '').replace(/ \(.*\)$/, '')
const fmtNota = (n) => (n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ','))

// Ids de las notas parciales a leer: los dos cuatrimestres de las materias que las muestran.
export const idsParciales = (anio, cursoId, asignaturas, uid) => standardPeriods(anio).slice(1)
  .flatMap((p) => asignaturas.map((asignaturaId) => noteId({ periodoId: p.id, cursoId, asignaturaId, uid })))

// Id del documento con el nombre y la fecha de cada evaluación (uno por periodo, curso y materia).
export const evaluacionesId = ({ periodoId, cursoId, asignaturaId }) => `${periodoId}_${cursoId}_${asignaturaId}`
const diaMes = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(f || '') ? `${f.slice(8)}/${f.slice(5, 7)}` : '')
// «Prueba de fracciones · 12/05»; sin datos cargados, «Evaluación 2».
export const rotuloEvaluacion = (e, columna) => [e?.n || `Evaluación ${columna + 1}`, diaMes(e?.f)].filter(Boolean).join(' · ')

// Filas para mostrar: una por materia autorizada, con sus dos cuatrimestres, el año y las faltas.
//   minis: [{ asignaturaId, parciales, asistencia }] autorizados; parciales: { idDeNota: documento }; nombres: { asignaturaId: 'Matemática' };
//   finals: { idDeNotaFinal: documento }; resumenes: { idDeResumen: documento }.
export function miniRows({ anio, cursoId, uid, minis, nombres = {}, finals = {}, resumenes = {}, parciales = {}, preliminares = {}, evaluaciones = {} }) {
  const [anual, c1, c2] = standardPeriods(anio)
  return minis.map((mini) => {
    const { asignaturaId } = mini
    const { valoracion: verValoracion, final: verFinal, parciales: verParciales, asistencia: verAsistencia } = flagsMini(mini)
    const get = (p) => (verFinal ? finals[noteId({ periodoId: p.id, cursoId, asignaturaId, uid })] || null : null)
    const term = (p) => {
      const f = get(p)
      const id = noteId({ periodoId: p.id, cursoId, asignaturaId, uid })
      const doc = verParciales ? parciales[id] : null
      const g = doc?.g || []
      const nombresEval = evaluaciones[evaluacionesId({ periodoId: p.id, cursoId, asignaturaId })]?.e || {}
      const detalle = g.map((n, i) => { const col = doc.c?.[i] ?? i; return { col, rotulo: rotuloEvaluacion(nombresEval[col], col), nota: fmtNota(n) } })
      // La copia de la valoración manda; las cargadas antes de que existiera salen de la nota final, si está a la vista.
      const v = !verValoracion ? null : id in preliminares ? preliminares[id].v : f?.valoracion
      return { detalle, parciales: g.map(fmtNota).join(' · '), nombre: p.nombre, nota: f ? fmtNota(f.nota) : '', valoracion: v ? valoracionLabel(v) : '', aprobada: !!f && estadoNota(f) === 'aprobada', cargada: !!f && (f.nota != null || !!v) }
    }
    const year = get(anual)
    const r = verAsistencia ? resumenes[resumenId(anio, cursoId, asignaturaId, uid)] || null : null
    return {
      asignaturaId,
      verValoracion,
      verFinal,
      verParciales,
      verAsistencia,
      nombre: nombres[asignaturaId] || asignaturaId,
      cuatrimestres: [term(c1), term(c2)],
      anual: year && year.nota != null ? fmtNota(year.nota) : '',
      faltas: r ? { c1: fraccion(r.c1), c2: fraccion(r.c2), total: fraccion(r.c1 + r.c2) } : null,
    }
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

// Lo que se ve de una materia sin desplegarla: un dato por cuatrimestre y el total de inasistencias. Vale la valoración;
// si no hay, la nota final; si solo se muestran parciales, cuántos son. Sin dato va «—», nunca un cero.
export function resumenFila(row) {
  const cuatris = row.cuatrimestres.map((t, i) => {
    const n = t.detalle.length
    const valor = t.valoracion || t.nota || (!row.verValoracion && !row.verFinal && n ? `${n} ${n === 1 ? 'nota' : 'notas'}` : '—')
    return { rotulo: `${i + 1}.º cuat.`, valor, tono: t.valoracion ? t.valoracion.slice(0, 3).toLowerCase() : '' }
  })
  const notas = row.verValoracion || row.verFinal || row.verParciales ? cuatris : []
  return row.verAsistencia ? [...notas, { rotulo: 'Inasist.', valor: row.faltas ? row.faltas.total : '—', tono: '' }] : notas
}

// ¿Hay algo para mostrar en esa fila?
export const rowHasData = (row) => row.cuatrimestres.some((t) => t.cargada || t.parciales || t.valoracion) || !!row.anual || !!row.faltas
