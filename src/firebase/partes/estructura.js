// Cursos, materias, planteles y asistencia del boletín.
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, query, where, serverTimestamp } from 'firebase/firestore'
import { auth, db, listAll, getExisting } from './base.js'

export const listCursos = () => listAll('cursos')
export const listAsignaturas = () => listAll('asignaturas')
export const listCursoAsignaturas = () => listAll('cursoAsignaturas')
export const listMateriasDeCurso = async (cursoId) => (await getDocs(query(collection(db, 'cursoAsignaturas'), where('cursoId', '==', cursoId)))).docs.map((d) => ({ id: d.id, ...d.data() }))
export const listInscripciones = () => listAll('inscripciones')
export const saveCurso = (id, { nivel, anio, seccion, turno, nombre, grupo, activo = true }) => setDoc(doc(db, 'cursos', id),
  { nivel, anio, seccion, turno, ...(nombre ? { nombre } : {}), ...(grupo ? { grupo } : {}), activo, at: serverTimestamp() })
// Docente o directivo: preceptor a cargo del curso (UID o nada) y días de Educación Física (1 = lunes … 6 = sábado).
export const setCursoConfig = (id, { preceptorUid, diasEF }) => updateDoc(doc(db, 'cursos', id), { preceptorUid: preceptorUid || null, diasEF, at: serverTimestamp() })
// Solo los días de Educación Física (sin tocar el preceptor ni el resto del curso).
export const setDiasEF = (id, diasEF) => updateDoc(doc(db, 'cursos', id), { diasEF, at: serverTimestamp() })
// Plantel (UID y nombre de cada alumno del curso en el año): lo arma el docente para que el preceptor tome asistencia.
export const savePlantel = (anio, cursoId, alumnos, { docentes = [], materias = [] } = {}) => setDoc(doc(db, 'planteles', `${anio}_${cursoId}`), { anio: String(anio), cursoId, alumnos, docentes, materias, at: serverTimestamp() })
export const getPlantel = async (anio, cursoId) => (await getDoc(doc(db, 'planteles', `${anio}_${cursoId}`))).data() ?? null
// Preceptor: cursos a su cargo, y las faltas del boletín de un día (se leen de a un documento por su id).
export const listMisCursos = async (uid) => (await getDocs(query(collection(db, 'cursos'), where('preceptorUid', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }))
export async function getFaltasDelDia(cursoId, fecha, uids) {
  return (await getExisting('asistenciaBoletin', uids.map((uid) => `${cursoId}_${fecha}_${uid}`))).map((d) => d.data())
}
// Un documento por alumno (no en lote: las reglas leen otros documentos y un lote tiene tope de lecturas).
export const saveFaltaDia = (cursoId, { fecha, uid, clase, ef, reason }) => setDoc(doc(db, 'asistenciaBoletin', `${cursoId}_${fecha}_${uid}`),
  { cursoId, fecha, uid, clase, ef: ef ?? null, reason: reason || '', por: auth.currentUser.uid, at: serverTimestamp() })
// Alumno o familia: todas las faltas del boletín de un alumno y los días de Educación Física de sus cursos.
export async function getMisFaltas(uid) {
  const registros = (await getDocs(query(collection(db, 'asistenciaBoletin'), where('uid', '==', uid)))).docs.map((d) => d.data())
  const cursos = await Promise.all([...new Set(registros.map((r) => r.cursoId))].map(async (id) => [id, (await getDoc(doc(db, 'cursos', id))).data()?.diasEF || []]))
  return { registros, diasEF: Object.fromEntries(cursos) }
}
