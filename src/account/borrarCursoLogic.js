// Borrado definitivo de un curso (paso pedido el 8/12/2026). Lógica sin Firebase: qué bloquea el borrado, qué se borra
// en cascada y la frase que hay que escribir para confirmarlo.
// Regla de fondo: un curso con registros escolares (notas, faltas o boletín) NO se borra nunca: se da de baja. El borrado
// definitivo es para cursos armados por error o de prueba. Las reglas exigen además que el curso esté dado de baja y que
// lo haga el administrador (admins/{UID}).
import { TURNOS } from './estructuraLogic'

// Colecciones con registros escolares: si hay al menos un documento del curso, no se borra.
export const BLOQUEAN = [
  ['notasMateria', 'notas cargadas'],
  ['notasParciales', 'notas parciales'],
  ['notasValoraciones', 'valoración preliminar', 'valoraciones preliminares'],
  ['evaluaciones', 'lista de evaluaciones', 'listas de evaluaciones'],
  ['notasFinales', 'notas finales'],
  ['asistenciaBoletin', 'faltas del boletín'],
  ['asistenciaMateria', 'faltas de una materia'],
  ['boletinPublicaciones', 'un boletín publicado (o despublicado)'],
  ['boletinesPublicados', 'copias del boletín de los alumnos'],
]

// Colecciones que dependen del curso y se borran con él. Los códigos QR ya usados quedan como registro (las reglas no
// dejan borrarlos): siguen apuntando al curso, pero ya no sirven para entrar.
export const CASCADA = [
  ['cursoAsignaturas', 'materia', 'materias'],
  ['inscripciones', 'inscripción', 'inscripciones'],
  ['planteles', 'plantel', 'planteles'],
  ['codigos', 'código QR sin usar', 'códigos QR sin usar'],
  ['miniBoletines', 'permiso de mini boletín', 'permisos de mini boletín'],
  ['pedidosCarga', 'pedido de calificaciones', 'pedidos de calificaciones'],
  ['solicitudesNotas', 'pedido de notas parciales', 'pedidos de notas parciales'],
  ['resumenFaltasMateria', 'resumen de faltas', 'resúmenes de faltas'],
]

// Mayúsculas, sin tildes y con un solo espacio: «borrar 1a mañana» vale igual que «BORRAR 1A MANANA».
export const normPhrase = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim()

// Frase corta y fácil de escribir en el celular (sin comillas angulares): el nombre del curso si tiene uno, o año y
// sección con el turno («BORRAR 1A MAÑANA»).
export function deletePhrase(c) {
  const nombre = c.nombre?.trim()
  const turno = TURNOS.find((t) => t.id === c.turno)?.label || c.turno
  return `BORRAR ${(nombre || `${c.anio}${c.seccion} ${turno}`).toUpperCase()}`
}
export const phraseMatches = (typed, c) => normPhrase(typed) !== '' && normPhrase(typed) === normPhrase(deletePhrase(c))

// revision: { bloqueos: { coleccion: true|false }, docs: { coleccion: [ids] }, usados: n }
// Devuelve qué impide borrar (textos) y qué se va a borrar (textos con cantidad).
export function deletePlan(c, revision) {
  const blockers = []
  if (c.activo !== false) blockers.push('el curso está activo: primero hay que darlo de baja')
  for (const [col, text] of BLOQUEAN) if (revision.bloqueos?.[col]) blockers.push(`tiene ${text}`)
  const items = CASCADA.map(([col, one, many]) => {
    const n = revision.docs?.[col]?.length || 0
    return n ? `${n} ${n === 1 ? one : many}` : null
  }).filter(Boolean)
  return { canDelete: blockers.length === 0, blockers, items, kept: revision.usados || 0 }
}

// Referencias a borrar, en tandas de hasta «size» (+1 por el curso; un lote de Firestore admite 500 escrituras).
export function deleteBatches(cursoId, revision, size = 400) {
  const refs = CASCADA.flatMap(([col]) => (revision.docs?.[col] || []).map((id) => [col, id]))
  const out = []
  for (let i = 0; i < refs.length; i += size) out.push(refs.slice(i, i + size))
  // El curso va en la última tanda, junto con lo último que depende de él: si esa tanda falla, el curso sigue ahí.
  if (out.length === 0) out.push([])
  out[out.length - 1].push(['cursos', cursoId])
  return out
}
