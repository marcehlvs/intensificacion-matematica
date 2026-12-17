// Ciclo lectivo activo y años archivados en solo lectura (`config/ciclo`). Lógica pura sin Firebase.
// - `actual`: el año que abren por defecto todas las pantallas escolares (por ejemplo `'2027'`).
// - `cerrados`: años terminados que quedan congelados como archivo histórico (nadie crea, edita ni borra notas,
//   faltas, inscripciones, periodos, boletines ni reclama QR viejos de esos años; todo sigue disponible para leer y respaldar).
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
