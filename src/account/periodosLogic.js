// Periodos jerárquicos y notas por materia (paso 4 de docs/ROLES.md). Lógica sin Firebase: los ids y los límites
// coinciden con lo que exigen las reglas (firestore.rules: periodos, notasMateria y boletinPublicaciones).
// Modelo tomado de `Periodo`, `Nota`, `NotaCalculadora` y `BoletinPublicacion` del proyecto en C#
// (marcehlvs/proyecto-pagos-administracion, rama notas-boletin). Convive con `calificaciones` (t1/t2): no la reemplaza.
import { average, round2, PASS, MAX_GRADES, MAX_OBS, VALORACIONES } from '../cursos/notasLogic'

export const TIPOS = [
  { id: 'trimestre', label: 'Trimestre', rank: 1 },
  { id: 'cuatrimestre', label: 'Cuatrimestre', rank: 2 },
  { id: 'anual', label: 'Anual', rank: 3 },
]
export const rankOf = (tipo) => TIPOS.find((t) => t.id === tipo)?.rank ?? 3
export const tipoLabel = (tipo) => TIPOS.find((t) => t.id === tipo)?.label || tipo

const DATE = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export const isYear = (s) => /^20\d{2}$/.test(String(s || ''))

// «1.º Cuatrimestre» → «1-cuatrimestre» (letras, números y guiones, hasta 40).
export const periodSlug = (nombre) => String(nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '')
export const periodId = (anio, nombre) => `${anio}_${periodSlug(nombre)}`
export const noteId = ({ periodoId, cursoId, asignaturaId, uid }) => `${periodoId}_${cursoId}_${asignaturaId}_${uid}`
export const publicationId = (anio, cursoId) => `${anio}_${cursoId}`

// Devuelve el texto del problema o '' si el periodo es válido. `existing` son los periodos ya guardados ({ id, ... }).
export function checkPeriod(p, existing = []) {
  const nombre = String(p.nombre || '').trim()
  if (!nombre) return 'Escribí el nombre del periodo.'
  if (nombre.length > 50) return 'El nombre es demasiado largo (máximo 50).'
  if (!TIPOS.some((t) => t.id === p.tipo)) return 'Elegí el tipo de periodo.'
  if (!isYear(p.anio)) return 'El año lectivo tiene que ser un año válido (por ejemplo 2026).'
  const slug = periodSlug(nombre)
  if (!/^[a-z0-9-]{1,40}$/.test(slug)) return 'Usá letras o números en el nombre.'
  const id = periodId(p.anio, nombre)
  if (!p.editing && existing.some((x) => x.id === id)) return 'Ya existe un periodo con ese nombre en ese año.'
  if (p.padreId) {
    const padre = existing.find((x) => x.id === p.padreId)
    if (!padre) return 'El periodo superior no existe.'
    if (p.padreId === id) return 'Un periodo no puede ser su propio superior.'
    if (padre.anio !== p.anio) return 'El periodo superior tiene que ser del mismo año lectivo.'
    if (rankOf(padre.tipo) <= rankOf(p.tipo)) return 'El periodo superior tiene que ser de un nivel más alto (trimestre → cuatrimestre → anual).'
  }
  for (const k of ['fechaInicio', 'fechaFin']) if (p[k] && !DATE.test(p[k])) return 'Las fechas van como AAAA-MM-DD.'
  if (p.fechaInicio && p.fechaFin && p.fechaInicio > p.fechaFin) return 'La fecha de inicio no puede ser posterior a la de fin.'
  return ''
}

// Periodos activos de un año, de arriba hacia abajo: [{ ...periodo, depth }] (anuales, sus cuatrimestres, sus trimestres).
export function periodTree(periods, anio) {
  const list = periods.filter((p) => p.anio === anio && p.activo !== false)
  const out = []
  const walk = (parent, depth) => {
    list.filter((p) => (p.padreId || null) === parent)
      .sort((a, b) => (a.fechaInicio || '').localeCompare(b.fechaInicio || '') || a.nombre.localeCompare(b.nombre, 'es'))
      .forEach((p) => { out.push({ ...p, depth }); walk(p.id, depth + 1) })
  }
  const ids = new Set(list.map((p) => p.id))
  // Raíces: sin padre o con un padre que ya no está activo.
  list.filter((p) => !p.padreId || !ids.has(p.padreId)).sort((a, b) => rankOf(b.tipo) - rankOf(a.tipo) || a.nombre.localeCompare(b.nombre, 'es'))
    .forEach((p) => { out.push({ ...p, depth: 0 }); walk(p.id, 1) })
  return out
}
export const childrenOf = (periods, id) => periods.filter((p) => p.padreId === id && p.activo !== false)

// Documento de notas vacío (los campos que exigen las reglas).
export const emptyNote = ({ anio, cursoId, asignaturaId, periodoId, uid }) => ({ anio, cursoId, asignaturaId, periodoId, uid, g: [], manual: null, valoracion: null, dic: null, feb: null, obs: '' })

// Texto del problema o '' si el documento de notas es válido para ese periodo (mismos límites que las reglas).
export function checkNote(n, periodo) {
  if (!periodo) return 'El periodo no existe.'
  if (periodo.activo === false) return 'El periodo está dado de baja.'
  if (!Array.isArray(n.g) || n.g.length > MAX_GRADES) return `Hasta ${MAX_GRADES} notas sueltas por periodo.`
  if (n.g.some((v) => typeof v !== 'number' || !(v >= 0 && v <= 10))) return 'Las notas van de 0 a 10.'
  for (const k of ['manual', 'dic', 'feb']) if (n[k] != null && !(typeof n[k] === 'number' && n[k] >= 0 && n[k] <= 10)) return 'Las notas van de 0 a 10.'
  if (n.valoracion != null && (!VALORACIONES.includes(n.valoracion) || periodo.tipo !== 'cuatrimestre')) return 'La valoración preliminar es solo de los cuatrimestres (TEA, TEP o TED).'
  if ((n.dic != null || n.feb != null) && periodo.tipo !== 'anual') return 'La intensificación de diciembre y febrero va en el periodo anual.'
  if (String(n.obs || '').length > MAX_OBS) return `La observación admite hasta ${MAX_OBS} caracteres.`
  return ''
}

// REGLA ANTERIOR (referencia del C#): ninguna pantalla usa esta función ni `yearStatus`. La nota final vigente de la
// escuela es `finalCalculada` (src/account/docenteLogic.js, decidida el 7/12/2026). Se dejan como port fiel y probado de
// NotaCalculadora por si hace falta comparar con el proyecto en C#; no usarlas para el boletín.
// Nota consolidada de un periodo (port de NotaCalculadora.CalcularAsync del proyecto en C#):
//  - la calificación cargada a mano en ese periodo gana siempre;
//  - si tiene subperiodos, promedia sus notas consolidadas (recursivo). En un periodo anual solo se promedia si TODOS
//    los subperiodos tienen nota y todas están entre 7 y 10; si no, queda sin nota (null) y el alumno intensifica;
//  - si no tiene subperiodos, promedia las notas sueltas.
// `notes` es un objeto { [periodoId]: { g, manual } } del alumno en esa materia. Devuelve un número o null.
export function consolidated(periodoId, periods, notes) {
  const periodo = periods.find((p) => p.id === periodoId)
  if (!periodo) return null
  const own = notes?.[periodoId]
  if (own?.manual != null) return own.manual
  const subs = childrenOf(periods, periodoId)
  if (subs.length) {
    const values = subs.map((s) => consolidated(s.id, periods, notes)).filter((v) => v != null)
    if (periodo.tipo === 'anual' && (values.length !== subs.length || values.some((v) => v < PASS || v > 10))) return null
    return values.length ? average(values) : null
  }
  return own?.g?.length ? average(own.g) : null
}

// REGLA ANTERIOR (ver `consolidated`). aprobada: nota anual de 7 o más. intensifica: todos los periodos tienen nota y no alcanza la anual. curso: falta cargar.
export function yearStatus(anualId, periods, notes) {
  const f = consolidated(anualId, periods, notes)
  if (f != null) return f >= PASS ? 'aprobada' : 'intensifica'
  const subs = childrenOf(periods, anualId)
  return subs.length && subs.every((s) => consolidated(s.id, periods, notes) != null) ? 'intensifica' : 'curso'
}

// El boletín de un alumno se muestra solo si TODOS sus cursos de ese año están publicados (como en el proyecto en C#).
export function boletinVisible(anio, cursoIds, publications) {
  if (!cursoIds.length) return false
  return cursoIds.every((c) => publications.some((p) => p.id === publicationId(anio, c) && p.publicado === true))
}

// Pasa un documento de `calificaciones` (t1/t2, dic, feb, finalManual) a documentos de notasMateria. `map` dice qué periodo
// de la estructura nueva corresponde a cada cuatrimestre viejo: { t1, t2, anual } (ids de periodos). No escribe nada.
export function legacyToNotes(old, { cursoId, asignaturaId, map }) {
  const base = { anio: old.year, cursoId, asignaturaId, uid: old.uid }
  const out = []
  const term = (key, periodoId, obs) => {
    const t = old[key] || {}
    if (!(t.g?.length || t.manual != null || t.prelim)) return
    out.push({ ...emptyNote({ ...base, periodoId }), g: [...(t.g || [])], manual: t.manual ?? null, valoracion: t.prelim ?? null, obs: obs || '' })
  }
  term('t1', map.t1, old.obs1)
  term('t2', map.t2, old.obs2)
  if (old.dic != null || old.feb != null || old.finalManual != null) {
    out.push({ ...emptyNote({ ...base, periodoId: map.anual }), manual: old.finalManual ?? null, dic: old.dic ?? null, feb: old.feb ?? null })
  }
  return out.map((n) => ({ ...n, id: noteId(n) }))
}

// ---- Lo que ve el directivo (firestore.rules: notasFinales y solicitudesNotas) ----
// Las notas FINALES (de un cuatrimestre o del año) van en `notasFinales`, con el mismo id que `notasMateria` pero sin las
// notas sueltas: el directivo las lee siempre. Las PARCIALES (las sueltas) quedan en `notasMateria` y el directivo las ve
// solo si el docente de esa materia acepta su pedido (`solicitudesNotas`).
// Las reglas de Firestore pueden leer 20 documentos por lote y cada alumno suma lecturas (su inscripción, el docente, el
// periodo): con el emulador, 8 alumnos en un lote NO entran (falla en el 3.º o 4.º). Por eso se guarda de a UN alumno por
// lote (su `notasMateria` y su `notasFinales` juntas) y, para varios alumnos, se hacen varios lotes: cada lote es un
// pedido aparte con su propio límite, y pueden ir en paralelo.
export const ALUMNOS_POR_LOTE = 1
export const SOLICITUD_ESTADOS = ['pendiente', 'aceptada', 'rechazada', 'revocada']
export const MAX_MOTIVO = 200
export const solicitudId = ({ periodoId, cursoId, asignaturaId, directivoUid }) => `${periodoId}_${cursoId}_${asignaturaId}_${directivoUid}`
export const solicitudLabel = (estado) => ({ pendiente: 'Pendiente de respuesta', aceptada: 'Aceptada', rechazada: 'Rechazada', revocada: 'Revocada' }[estado] || estado)
// El directivo puede volver a pedir tras un rechazo o una revocación; con un pedido pendiente o aceptado, no.
export const canAskAgain = (solicitud) => !solicitud || solicitud.estado === 'rechazada' || solicitud.estado === 'revocada'
export const canSeePartials = (solicitud) => solicitud?.estado === 'aceptada'

// Texto del problema o '' si el pedido es válido (mismos límites que las reglas).
export function checkSolicitud(s, periodo) {
  if (!periodo) return 'El periodo no existe.'
  if (periodo.activo === false) return 'El periodo está dado de baja.'
  const motivo = String(s.motivo || '').trim()
  if (!motivo) return 'Contale al docente para qué necesitás ver las notas parciales.'
  if (motivo.length > MAX_MOTIVO) return `El motivo admite hasta ${MAX_MOTIVO} caracteres.`
  return ''
}
export const emptySolicitud = ({ anio, cursoId, asignaturaId, periodoId, directivoUid, docenteUid, motivo }) =>
  ({ anio, cursoId, asignaturaId, periodoId, directivoUid, docenteUid, estado: 'pendiente', motivo: String(motivo || '').trim(), respuesta: '', resueltaPor: null })

// Documento de `notasFinales` de un alumno en un cuatrimestre o en el año (null si el periodo es un trimestre: no tiene
// nota final propia). `notes` es { [periodoId]: { g, manual, valoracion, dic, feb } } del alumno en esa materia; la nota
// sale de consolidated(). Se guarda en el mismo lote que su `notasMateria`: UN alumno por lote (ver ALUMNOS_POR_LOTE).
export function finalDoc({ periodo, periods, notes, cursoId, asignaturaId, uid }) {
  if (!periodo || (periodo.tipo !== 'cuatrimestre' && periodo.tipo !== 'anual')) return null
  const own = notes?.[periodo.id] || {}
  const nota = consolidated(periodo.id, periods, notes)
  return {
    anio: periodo.anio, cursoId, asignaturaId, periodoId: periodo.id, uid,
    nota: nota == null ? null : round2(nota),
    valoracion: periodo.tipo === 'cuatrimestre' ? (own.valoracion ?? null) : null,
    dic: periodo.tipo === 'anual' ? (own.dic ?? null) : null,
    feb: periodo.tipo === 'anual' ? (own.feb ?? null) : null,
  }
}

export { average, round2 }
