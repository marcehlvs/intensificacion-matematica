// Borrado definitivo de una persona (alumno, docente, preceptor, directivo o familia). Va en dos pasos, como los cursos:
// primero se da de baja (no entra, pero no se pierde nada) y después, solo el administrador, la borra escribiendo una
// frase. Lógica sin Firebase.
import { normPhrase } from './borrarCursoLogic'

// Colecciones con documentos de un alumno (campo «uid»). «escolar»: son registros que dejan de existir en el boletín.
export const DE_ALUMNO = [
  ['calificaciones', 'notas del curso', true],
  ['notasMateria', 'notas por materia', true],
  ['notasParciales', 'notas parciales', true],
  ['notasValoraciones', 'valoraciones preliminares', true],
  ['notasFinales', 'notas finales', true],
  ['asistencia', 'asistencias del curso', true],
  ['asistenciaMateria', 'faltas de materia', true],
  ['asistenciaBoletin', 'faltas del boletín', true],
  ['boletinesPublicados', 'copias del boletín', true],
  ['pendientes', 'materias pendientes', true],
  ['resumenFaltasMateria', 'resúmenes de faltas'],
  ['inscripciones', 'inscripciones'],
  ['consultas', 'consultas'],
  ['entregas', 'entregas'],
  ['lecturas', 'avisos leídos'],
  ['vistasAnio', 'aperturas de «Tu año»'],
]
export const SUBCOLECCIONES = ['events', 'progreso', 'ajustes', 'respaldo', 'notas']

export const frase = (nombre, uid) => `BORRAR ${(nombre || uid || '').trim().toUpperCase()}`.slice(0, 60).trim()
export const fraseCoincide = (typed, nombre, uid) => normPhrase(typed) === normPhrase(frase(nombre, uid))

// conteo: { coleccion: cantidad }. Textos de lo que se va a borrar y si incluye registros escolares.
export function resumen(conteo) {
  const con = DE_ALUMNO.filter(([col]) => conteo[col] > 0)
  return { items: con.map(([col, texto]) => `${texto}: ${conteo[col]}`), escolar: con.some(([, , e]) => e) }
}

// Saca a un alumno de una lista de plantel o de hijos.
export const sinAlumno = (alumnos = [], uid) => alumnos.filter((a) => a.uid !== uid)
export const sinUid = (list = [], uid) => list.filter((x) => x !== uid)
