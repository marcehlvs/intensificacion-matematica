// Ciclo lectivo activo y años archivados en solo lectura (`config/ciclo`). Lógica pura sin Firebase.
// - `actual`: el año que abren por defecto todas las pantallas escolares (por ejemplo `'2027'`).
// - `cerrados`: años terminados que quedan congelados como archivo histórico (nadie crea, edita ni borra notas,
//   faltas, inscripciones, periodos, boletines ni reclama QR viejos de esos años; todo sigue disponible para leer y respaldar).
import { isPartial, enrollmentId } from './estructuraLogic'

export const MAX_CERRADOS = 30
export const isYear = (s) => /^20\d{2}$/.test(String(s || ''))
export const defaultYear = () => String(new Date().getFullYear())

export function normalizeCiclo(doc, fallbackYear = defaultYear()) {
  const actual = isYear(doc?.actual) ? String(doc.actual) : (isYear(fallbackYear) ? String(fallbackYear) : defaultYear())
  const raw = Array.isArray(doc?.cerrados) ? doc.cerrados : []
  const cerrados = [...new Set(raw.map((y) => String(y ?? '').trim()).filter((y) => isYear(y) && y !== actual))]
    .sort()
    .slice(0, MAX_CERRADOS)
  return { actual, cerrados }
}

// Devuelve '' si el documento es válido o el motivo en castellano si las reglas lo rechazarían.
export function checkCiclo({ actual, cerrados = [] } = {}) {
  const a = String(actual ?? '')
  if (!isYear(a)) return 'Ingresá un año válido de cuatro cifras (por ejemplo, 2027).'
  if (!Array.isArray(cerrados)) return 'La lista de años cerrados no es válida.'
  if (cerrados.length > MAX_CERRADOS) return `Como máximo se pueden archivar ${MAX_CERRADOS} ciclos cerrados.`
  if (cerrados.some((y) => typeof y !== 'string' || !isYear(y))) return 'Todos los años cerrados tienen que tener cuatro cifras.'
  if (new Set(cerrados).size !== cerrados.length) return 'Hay años repetidos en la lista de cerrados.'
  if (cerrados.includes(a)) return 'El ciclo lectivo activo no puede estar cerrado al mismo tiempo.'
  return ''
}

export const cicloDoc = ({ actual, cerrados = [] }) => ({
  actual: String(actual),
  cerrados: [...new Set(cerrados.map((y) => String(y)))].sort(),
})

export const isYearClosed = (anio, ciclo) => Array.isArray(ciclo?.cerrados) && ciclo.cerrados.includes(String(anio))
export const isYearOpen = (anio, ciclo) => isYear(anio) && !isYearClosed(anio, ciclo)

// Helpers inmutables para pasar de ciclo, archivar un año terminado o reabrirlo si hace falta corregir algo.
export function cerrarAnio(ciclo, anio) {
  const base = normalizeCiclo(ciclo)
  const y = String(anio ?? '').trim()
  const next = { actual: base.actual, cerrados: base.cerrados.includes(y) ? base.cerrados : [...base.cerrados, y].sort() }
  const error = checkCiclo(next)
  return error ? { ok: false, error, ciclo: base } : { ok: true, error: '', ciclo: next }
}

export function reabrirAnio(ciclo, anio) {
  const base = normalizeCiclo(ciclo)
  const y = String(anio ?? '').trim()
  return { ok: true, error: '', ciclo: { actual: base.actual, cerrados: base.cerrados.filter((x) => x !== y) } }
}

export function cambiarAnioActual(ciclo, nuevoActual, { cerrarAnterior = false } = {}) {
  const base = normalizeCiclo(ciclo)
  const a = String(nuevoActual ?? '').trim()
  let cerrados = base.cerrados.filter((x) => x !== a)
  if (cerrarAnterior && base.actual !== a && !cerrados.includes(base.actual)) cerrados = [...cerrados, base.actual].sort()
  const next = { actual: a, cerrados }
  const error = checkCiclo(next)
  return error ? { ok: false, error, ciclo: base } : { ok: true, error: '', ciclo: next }
}

// Comprueba si un alumno que YA tiene cuenta aprobada puede usar un QR de alumno del nuevo ciclo lectivo.
// Exige coincidencia exacta de nombre con el código (evita que un hermano con sesión abierta en el mismo celular
// reclame por accidente el QR del otro), que el ciclo del código esté abierto y que todavía no esté inscripto en ese curso y año.
export function canRenewWithCode(profile, code, { enrolledInCourse = false, ciclo = null } = {}) {
  if (!profile || (profile.estado ?? 'aprobado') !== 'aprobado') return { ok: false, reason: 'perfil' }
  if (!code) return { ok: false, reason: 'no-existe' }
  if (code.usado) return { ok: false, reason: 'usado' }
  if (code.tipo !== 'alumno') return { ok: false, reason: 'tipo' }
  if (!isYearOpen(code.anio, ciclo)) return { ok: false, reason: 'ciclo-cerrado' }
  if (String(profile.name ?? '') !== String(code.nombre ?? '')) return { ok: false, reason: 'otro-alumno' }
  if (enrolledInCourse) return { ok: false, reason: 'ya-inscripto' }
  return { ok: true }
}

// ---------- Tanda 2: promoción de alumnos y limpieza de QR viejos ----------
const CURSOS_PERFIL = ['1', '2', '3', '5', '6']
const SECCIONES_PERFIL = ['A', 'B']

// Curso del año siguiente con el mismo nivel, sección y turno (por ejemplo, 1.º «A» → 2.º «A»), o null si no existe.
export function siguienteCurso(curso, cursos = []) {
  if (!curso) return null
  const next = Number(curso.anio) + 1
  return cursos.find((c) => c.activo !== false && c.nivel === curso.nivel && c.seccion === curso.seccion
    && c.turno === curso.turno && Number(c.anio) === next) || null
}

// Arma el plan para pasar a los alumnos de un ciclo al siguiente sin tocar nada del origen. No ejecuta nada.
// - items: inscripción nueva (destino) y, si el curso nuevo es válido para el perfil, el curso y la sección nuevos.
// - omitidos: quienes no se pueden pasar solos, con el motivo (se resuelven a mano en Estructura).
export function planPromocion({ origen, destino, cursos = [], inscripciones = [], cuentas = [] } = {}) {
  const o = String(origen ?? '')
  const d = String(destino ?? '')
  if (!isYear(o) || !isYear(d)) return { ok: false, error: 'Elegí dos años de cuatro cifras.', items: [], omitidos: [] }
  if (o === d) return { ok: false, error: 'El año de origen y el de destino no pueden ser el mismo.', items: [], omitidos: [] }
  const activas = inscripciones.filter((e) => e.activo !== false)
  const yaEnDestino = new Set(activas.filter((e) => e.anio === d && !isPartial(e)).map((e) => e.uid))
  const bajas = new Set(cuentas.filter((a) => a.estado === 'baja').map((a) => a.uid))
  const items = []
  const omitidos = []
  for (const e of activas.filter((x) => x.anio === o)) {
    if (isPartial(e)) { omitidos.push({ uid: e.uid, cursoId: e.cursoId, motivo: 'recursante' }); continue }
    if (bajas.has(e.uid)) { omitidos.push({ uid: e.uid, cursoId: e.cursoId, motivo: 'baja' }); continue }
    if (yaEnDestino.has(e.uid)) { omitidos.push({ uid: e.uid, cursoId: e.cursoId, motivo: 'ya-inscripto' }); continue }
    const curso = cursos.find((c) => c.id === e.cursoId)
    const next = siguienteCurso(curso, cursos)
    if (!next) { omitidos.push({ uid: e.uid, cursoId: e.cursoId, motivo: curso ? 'sin-curso-siguiente' : 'curso-inexistente' }); continue }
    const course = String(next.anio)
    const perfilOk = next.nivel === 'secundaria' && CURSOS_PERFIL.includes(course) && SECCIONES_PERFIL.includes(next.seccion)
    items.push({
      uid: e.uid, desdeId: e.cursoId, cursoId: next.id, id: enrollmentId(d, next.id, e.uid),
      ...(perfilOk ? { course, section: next.seccion } : {}),
    })
  }
  return { ok: true, error: '', items, omitidos }
}

export const MOTIVOS_OMITIDO = {
  recursante: 'Recursante (materias sueltas): se inscribe a mano.',
  baja: 'Cuenta dada de baja.',
  'ya-inscripto': 'Ya tiene inscripción en el año nuevo.',
  'sin-curso-siguiente': 'No hay curso del año siguiente (egresa o falta crearlo en Estructura).',
  'curso-inexistente': 'El curso de origen ya no existe.',
}

export function resumenOmitidos(omitidos = []) {
  const out = {}
  for (const o of omitidos) out[o.motivo] = (out[o.motivo] || 0) + 1
  return out
}

// Códigos de alumno sin usar que ya no sirven: de un año cerrado o anterior al ciclo activo. Los de familia y los usados no entran.
export function codigosViejos(codigos = [], ciclo = null) {
  const c = normalizeCiclo(ciclo)
  return codigos.filter((x) => x.tipo === 'alumno' && x.usado === false && isYear(x.anio)
    && (c.cerrados.includes(String(x.anio)) || Number(x.anio) < Number(c.actual)))
}
