// Boletín oficial por curso: todas las materias de cada alumno, en el formato del RITE. Lógica sin Firebase (la prueban los
// tests). Modelo tomado de `BoletinService` y `BoletinData` del proyecto en C# (rama notas-boletin): una fila por materia,
// con la valoración preliminar y la calificación de cada cuatrimestre, la nota del año, diciembre y febrero, más los días
// hábiles y las inasistencias de cada cuatrimestre.
//
// Reglas de lo que entra al boletín (README.md):
//   - solo entra lo que el preceptor APROBÓ; lo «cargada» o «a revisar» queda afuera y se cuenta como pendiente;
//   - las faltas son las del boletín (asistenciaBoletin, con la regla de Educación Física), no las de cada materia;
//   - los días hábiles salen del calendario escolar; sin fechas cargadas quedan en blanco.
import { noteId } from './periodosLogic'
import { TURNOS, alumnosRegulares } from './estructuraLogic'
import { standardPeriods, VALORACIONES, textoIntensificacion, tieneIntensificacion } from './docenteLogic'
import { estadoNota } from './aprobacionNotas'
import { totalFaltas, fraccion } from './faltasLogic'
import { termOf } from './directivoLogic'
import { termDays } from '../cursos/calendarioLogic'

const fmtNota = (n) => (n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ','))
const valoracionLabel = (v) => (VALORACIONES.find(([id]) => id === v)?.[1] || '').replace(/ \(.*\)$/, '')

// Una celda del boletín (una materia en un cuatrimestre o en el año). «aprobada» es lo único que se muestra; el resto se
// informa para que el preceptor sepa qué falta antes de publicar.
function celda(f) {
  const estado = estadoNota(f) // 'sin' | 'cargada' | 'revisar' | 'aprobada'
  const tieneDatos = !!f && (f.nota != null || !!f.valoracion || tieneIntensificacion(f))
  return { estado, tieneDatos, aprobada: estado === 'aprobada' && tieneDatos }
}

const anioDeCursoId = (id) => Number(/^[^-]+-([1-6])-/.exec(String(id || ''))?.[1]) || null

// Ids de las notas finales que hay que leer para armar el boletín de un curso: periodos × materias × alumnos regulares, más
// las materias que cada alumno recursa en cursos inferiores (filas de tipo «R»). Los alumnos que están en este curso solo
// por materias sueltas quedan afuera: su boletín único sale en su curso principal.
export function idsBoletin({ anio, cursoId, materias, alumnos }) {
  const regulares = alumnosRegulares(alumnos)
  const periods = standardPeriods(anio)
  const propios = periods.flatMap((p) => materias.flatMap((m) => regulares.map((a) => noteId({ periodoId: p.id, cursoId, asignaturaId: m.id, uid: a.uid }))))
  const recursadas = regulares.flatMap((a) => (a.recursadas || []).flatMap((rec) => (rec.materias || []).flatMap((m) =>
    periods.map((p) => noteId({ periodoId: p.id, cursoId: rec.cursoId, asignaturaId: m.id, uid: a.uid })))))
  return [...new Set([...propios, ...recursadas])]
}

// Boletín de todo el curso.
//   alumnos: [{ uid, nombre, materias?, recursadas? }]; materias: [{ id, nombre }] (las del plantel);
//   finals: { idDeNotaFinal: documento }; faltas: registros de asistenciaBoletin del curso;
//   diasEF: días con Educación Física del curso; calendar: calendario escolar del año (o null).
export function boletinCurso({ anio, cursoId, alumnos, materias, finals = {}, faltas = [], diasEF = [], calendar = null }) {
  const [anual, c1, c2] = standardPeriods(anio)
  const get = (p, cId, asignaturaId, uid) => finals[noteId({ periodoId: p.id, cursoId: cId, asignaturaId, uid })] || null
  const year = faltas.filter((r) => String(r.fecha || '').startsWith(`${anio}-`))
  const d1 = termDays(calendar, 1)
  const d2 = termDays(calendar, 2)
  const materiasOrdenadas = [...materias].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const regulares = alumnosRegulares(alumnos)

  const lista = [...regulares].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.uid.localeCompare(b.uid)).map((al) => {
    const conteo = { aprobadas: 0, pendientes: 0, sinCargar: 0 }
    const cuenta = (c) => { if (c.aprobada) conteo.aprobadas += 1; else if (c.tieneDatos) conteo.pendientes += 1; else conteo.sinCargar += 1 }
    const armarFila = (cId, m, tipo, anioCurso = null) => {
      const f1 = get(c1, cId, m.id, al.uid)
      const f2 = get(c2, cId, m.id, al.uid)
      const fa = get(anual, cId, m.id, al.uid)
      const k1 = celda(f1)
      const k2 = celda(f2)
      const ka = celda(fa)
      ;[k1, k2].forEach(cuenta)
      if (ka.tieneDatos) cuenta(ka) // el año solo cuenta si ya tiene algo: durante el ciclo es normal que esté vacío
      return {
        tipo,
        ...(anioCurso ? { anioCurso } : {}),
        ...(tipo === 'R' ? { cursoId: cId } : {}),
        asignaturaId: m.id,
        asignatura: m.nombre,
        val1: k1.aprobada ? valoracionLabel(f1.valoracion) : '',
        cal1: k1.aprobada ? fmtNota(f1.nota) : '',
        val2: k2.aprobada ? valoracionLabel(f2.valoracion) : '',
        cal2: k2.aprobada ? fmtNota(f2.nota) : '',
        final: ka.aprobada ? fmtNota(fa.nota) : '',
        dic: ka.aprobada ? textoIntensificacion(fa, 'dic') : '',
        feb: ka.aprobada ? textoIntensificacion(fa, 'feb') : '',
        estados: { c1: k1.estado, c2: k2.estado, anual: ka.estado },
      }
    }

    const filasCurso = materiasOrdenadas.map((m) => armarFila(cursoId, m, 'C'))
    const bloquesRec = [...(al.recursadas || [])].sort((x, y) => ((x.anioCurso || anioDeCursoId(x.cursoId) || 0) - (y.anioCurso || anioDeCursoId(y.cursoId) || 0)) || String(x.cursoId || '').localeCompare(String(y.cursoId || '')))
    const filasRecursadas = bloquesRec.flatMap((rec) => {
      const anioInf = rec.anioCurso || anioDeCursoId(rec.cursoId)
      const mats = [...(rec.materias || [])].sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'))
      return mats.map((m) => armarFila(rec.cursoId, m, 'R', anioInf))
    })
    const filas = [...filasCurso, ...filasRecursadas]

    const mine = year.filter((r) => r.uid === al.uid)
    const f1 = totalFaltas(mine.filter((r) => termOf(r.fecha) === 1), diasEF)
    const f2 = totalFaltas(mine.filter((r) => termOf(r.fecha) === 2), diasEF)
    const hay1 = d1 != null || mine.some((r) => termOf(r.fecha) === 1)
    const hay2 = d2 != null || mine.some((r) => termOf(r.fecha) === 2)
    return {
      uid: al.uid,
      nombre: al.nombre,
      filas,
      conteo,
      dias: { c1: d1 == null ? '' : String(d1), c2: d2 == null ? '' : String(d2), total: d1 == null && d2 == null ? '' : String((d1 || 0) + (d2 || 0)) },
      inasistencias: { c1: hay1 ? fraccion(f1) : '', c2: hay2 ? fraccion(f2) : '', total: hay1 || hay2 ? fraccion(f1 + f2) : '' },
    }
  })

  const total = lista.reduce((s, a) => ({ aprobadas: s.aprobadas + a.conteo.aprobadas, pendientes: s.pendientes + a.conteo.pendientes, sinCargar: s.sinCargar + a.conteo.sinCargar }), { aprobadas: 0, pendientes: 0, sinCargar: 0 })
  return {
    anio: String(anio),
    cursoId,
    materias: materiasOrdenadas.length,
    alumnos: lista,
    resumen: total,
    // Se puede publicar con lo que haya, pero el preceptor tiene que saber qué queda afuera.
    sinPendientes: total.pendientes === 0,
    completo: total.pendientes === 0 && total.sinCargar === 0 && lista.length > 0,
    diasEnBlanco: d1 == null || d2 == null,
  }
}

// Aviso para el preceptor antes de publicar (texto vacío si no hay nada que advertir).
export function avisoPublicar(b) {
  if (!b.alumnos.length) return 'El curso no tiene alumnos en el plantel.'
  if (!b.materias) return 'El curso no tiene materias en el plantel.'
  const partes = []
  if (b.resumen.pendientes) partes.push(`${b.resumen.pendientes} nota(s) cargadas sin aprobar (no van al boletín)`)
  if (b.resumen.sinCargar) partes.push(`${b.resumen.sinCargar} casillas sin cargar`)
  if (b.diasEnBlanco) partes.push('días hábiles sin calendario escolar')
  return partes.length ? `Antes de publicar: ${partes.join('; ')}.` : ''
}

// Qué boletines aparecen tildados: los que ya tienen copia publicada; si no hay ninguna, los que no esperan aprobación.
export function seleccionInicial(alumnos, copiados = []) {
  const conCopia = alumnos.filter((a) => copiados.includes(a.uid))
  const base = conCopia.length ? conCopia : alumnos.filter((a) => a.conteo.pendientes === 0 && a.conteo.aprobadas > 0)
  return base.map((a) => a.uid)
}

// Hojas listas para dibujar con BoletinSheet (src/cursos/Boletin.jsx): una por alumno, con una fila por materia.
// «curso» es el documento de cursos/{id} ({ anio, seccion, turno }); «school» es config/escuela ({ school, district, shift }).
// Si «school.shift» está vacío, toma el turno del propio curso («Mañana» o «Tarde»).
export function hojasBoletin({ boletin, curso, school = {} }) {
  const turnoCurso = TURNOS.find((t) => t.id === curso.turno)?.label || ''
  return boletin.alumnos.map((a) => ({
    year: boletin.anio,
    name: a.nombre,
    school: school.school || '',
    district: school.district || '',
    shift: school.shift || turnoCurso,
    level: `${curso.anio}°`,
    section: curso.seccion || '',
    rows: a.filas.map((f) => ({ tipo: f.tipo || 'C', year: String(f.anioCurso || curso.anio), subject: f.asignatura, val1: f.val1, cal1: f.cal1, val2: f.val2, cal2: f.cal2, dic: f.dic, feb: f.feb, final: f.final, obs1: '', obs2: '' })),
    pending: [],
    // BoletinSheet lee t1/t2 (como boletinLogic.js); boletinCurso devuelve c1/c2.
    days: { t1: a.dias.c1, t2: a.dias.c2, total: a.dias.total },
    absences: { t1: a.inasistencias.c1, t2: a.inasistencias.c2, total: a.inasistencias.total },
  }))
}

// Copias que se guardan al publicar: una por alumno, con la hoja ya armada (solo textos). Así el boletín oficial queda
// congelado como lo publicó el preceptor y el alumno y la familia lo leen sin tocar notas ni asistencia crudas.
export function copiasPublicables({ boletin, curso, school = {} }) {
  const hojas = hojasBoletin({ boletin, curso, school })
  return boletin.alumnos.map((a, i) => ({ id: `${boletin.anio}_${a.uid}`, uid: a.uid, anio: boletin.anio, cursoId: boletin.cursoId, hoja: hojas[i] }))
}
