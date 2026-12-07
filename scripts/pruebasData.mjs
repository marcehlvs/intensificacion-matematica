// Datos de las cuentas de prueba: un alumno, un docente de materia, un preceptor, un directivo y una familia, con un curso armado.
// Sin Firebase: devuelve la lista de documentos para que `sembrar-pruebas.mjs` los escriba y los tests los revisen.
// Los campos «at» llevan el marcador AT: el script lo cambia por la hora del servidor.
export const AT = '__AT__'
export const PRUEBAS = [
  { clave: 'alumno', email: 'alumno.prueba@matematica.test', nombre: 'Alumno de Prueba' },
  { clave: 'docente', email: 'docente.prueba@matematica.test', nombre: 'Docente de Prueba' },
  { clave: 'preceptor', email: 'preceptor.prueba@matematica.test', nombre: 'Preceptor de Prueba' },
  { clave: 'directivo', email: 'directivo.prueba@matematica.test', nombre: 'Directivo de Prueba' },
  { clave: 'familia', email: 'familia.prueba@matematica.test', nombre: 'Familia de Prueba' },
]
export const CURSO = 'secundaria-1-A-manana'
export const MATERIA = 'matematica-sec'

// uids: { alumno, docente, preceptor, directivo, familia } (los UID que devuelve Firebase Authentication).
export function buildSeed(uids, anio = String(new Date().getFullYear())) {
  const docs = []
  const add = (path, data) => docs.push({ path, data })
  add(`users/${uids.alumno}`, { name: 'Alumno de Prueba', email: PRUEBAS[0].email, course: '1', section: 'A', estado: 'aprobado', visits: 1, pdfClicks: 0, createdAt: AT, lastVisitAt: AT })
  add(`pruebas/${uids.alumno}`, { rol: 'prueba', at: AT })
  add(`directorio/${uids.alumno}`, { name: 'Alumno de Prueba', course: '1', section: 'A', at: AT }) // lo que lee el directivo (sin email ni visitas)
  add(`roles/${uids.docente}`, { rol: 'docente', at: AT })
  add(`roles/${uids.preceptor}`, { rol: 'preceptor', at: AT })
  add(`roles/${uids.directivo}`, { rol: 'directivo', at: AT })
  add(`roles/${uids.familia}`, { rol: 'familia', at: AT })
  add(`familias/${uids.familia}`, { hijos: [uids.alumno], at: AT }) // la familia de prueba ve al alumno de prueba
  add(`cursos/${CURSO}`, { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', grupo: '1-A', preceptorUid: uids.preceptor, diasEF: [1, 5], activo: true, at: AT })
  add(`asignaturas/${MATERIA}`, { nombre: 'Matemática', nivel: 'secundaria', activo: true, at: AT })
  add(`cursoAsignaturas/${CURSO}_${MATERIA}`, { cursoId: CURSO, asignaturaId: MATERIA, anio, docenteUid: uids.docente, activo: true, at: AT })
  add(`inscripciones/${anio}_${CURSO}_${uids.alumno}`, { anio, cursoId: CURSO, uid: uids.alumno, activo: true, at: AT })
  add(`planteles/${anio}_${CURSO}`, { anio, cursoId: CURSO, alumnos: [{ uid: uids.alumno, nombre: 'Alumno de Prueba' }], docentes: [uids.docente], materias: [{ id: MATERIA, nombre: 'Matemática' }], at: AT })
  const per = (id, nombre, tipo, padreId) => add(`periodos/${id}`, { nombre, tipo, anio, padreId, fechaInicio: null, fechaFin: null, activo: true, at: AT })
  per(`${anio}_anual`, 'Anual', 'anual', null)
  per(`${anio}_1-cuatrimestre`, '1.º Cuatrimestre', 'cuatrimestre', `${anio}_anual`)
  per(`${anio}_2-cuatrimestre`, '2.º Cuatrimestre', 'cuatrimestre', `${anio}_anual`)
  return docs
}
