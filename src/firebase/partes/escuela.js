// Respaldo, borrado de cursos, historial, inscripciones y promoción.
import { doc, collection, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, query, where, orderBy, limit, serverTimestamp } from 'firebase/firestore'
import { enrollmentDoc } from '../../account/estructuraLogic'
import { autor } from '../../account/historialLogic'
import { auth, db, toDate, userRef } from './base.js'

// Copia de seguridad de notas, faltas y boletines de un ciclo lectivo (administrador y directivo; ver respaldoEscolarLogic.js).
// Convierte marcas de tiempo de Firestore a texto ISO para que el JSON descargado sea limpio y legible.
const plainDoc = (d) => {
  const raw = d.data()
  const out = { id: d.id }
  for (const [k, v] of Object.entries(raw)) out[k] = typeof v?.toDate === 'function' ? v.toDate().toISOString() : v
  return out
}
export async function exportarRespaldoEscolar(anio, { incluirParciales = false } = {}) {
  const s = String(anio)
  const byAnio = (col) => getDocs(query(collection(db, col), where('anio', '==', s))).then((q) => q.docs.map(plainDoc))
  const byFecha = (col) => getDocs(query(collection(db, col), where('fecha', '>=', `${s}-01-01`), where('fecha', '<=', `${s}-12-31`))).then((q) => q.docs.map(plainDoc))
  const [cursos, asignaturas, periodos, planteles, notasFinales, parciales, asistenciaBoletin, asistenciaMateria, boletinesPublicados, planillas] = await Promise.all([
    getDocs(collection(db, 'cursos')).then((q) => q.docs.map(plainDoc)),
    getDocs(collection(db, 'asignaturas')).then((q) => q.docs.map(plainDoc)),
    byAnio('periodos'),
    byAnio('planteles'),
    byAnio('notasFinales'),
    incluirParciales ? byAnio('notasMateria') : Promise.resolve([]),
    byFecha('asistenciaBoletin'),
    byFecha('asistenciaMateria'),
    byAnio('boletinesPublicados'),
    byAnio('planillas'),
  ])
  return { anio: s, incluyeParciales: !!incluirParciales, cursos, asignaturas, periodos, planteles, notasFinales, parciales, asistenciaBoletin, asistenciaMateria, boletinesPublicados, planillas }
}
// Borrado definitivo de un curso (solo el administrador y con el curso de baja; ver borrarCursoLogic.js).
// Revisa qué registros tiene (alcanza con uno para bloquear) y junta lo que depende del curso.
export async function revisarBorradoCurso(cursoId, { BLOQUEAN, CASCADA }) {
  const byCurso = (col, n) => getDocs(n ? query(collection(db, col), where('cursoId', '==', cursoId), limit(n)) : query(collection(db, col), where('cursoId', '==', cursoId)))
  const bloqueos = Object.fromEntries(await Promise.all(BLOQUEAN.map(async ([col]) => [col, !(await byCurso(col, 1)).empty])))
  const docs = {}
  let usados = 0
  for (const [col] of CASCADA) {
    const snap = await byCurso(col)
    const list = col === 'codigos' ? snap.docs.filter((d) => d.data().usado === false) : snap.docs
    docs[col] = list.map((d) => d.id)
    if (col === 'codigos') {
      usados = snap.size - list.length
      // Los QR de familia sin usar cuyos hijos son todos de este curso también se van (quedarían sin hijo al que unirse).
      const borrados = new Set(docs[col])
      const familias = await getDocs(query(collection(db, 'codigos'), where('tipo', '==', 'familia'), where('usado', '==', false)))
      familias.docs.filter((d) => (d.data().hijosCodigos || []).length > 0 && d.data().hijosCodigos.every((h) => borrados.has(h))).forEach((d) => docs[col].push(d.id))
    }
  }
  return { bloqueos, docs, usados }
}
// Borra por tandas (lotes); el curso va en la última. «tandas» sale de deleteBatches.
export async function borrarCursoDefinitivo(tandas) {
  for (const tanda of tandas) {
    const batch = writeBatch(db)
    tanda.forEach(([col, id]) => batch.delete(doc(db, col, id)))
    await batch.commit()
  }
}
// Historial de cambios (ver src/account/historialLogic.js): se agrega una línea; nadie la edita ni la borra.
export const registrarCambio = ({ accion, objeto, detalle }) => setDoc(doc(collection(db, 'historial')), {
  accion, objeto, ...(detalle ? { detalle } : {}), por: auth.currentUser.uid,
  nombre: autor(auth.currentUser), at: serverTimestamp(),
})
// Las últimas «n» líneas, la más nueva primero (solo el administrador).
export const listHistorial = async (n = 200) => (await getDocs(query(collection(db, 'historial'), orderBy('at', 'desc'), limit(n))))
  .docs.map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at) }))
export const setCursoActivo = (id, activo) => updateDoc(doc(db, 'cursos', id), { activo, at: serverTimestamp() })
export const saveAsignatura = (id, { nombre, nivel, activo = true }) => setDoc(doc(db, 'asignaturas', id), { nombre, nivel, activo, at: serverTimestamp() })
export const setAsignaturaActiva = (id, activo) => updateDoc(doc(db, 'asignaturas', id), { activo, at: serverTimestamp() })
export const saveCursoAsignatura = (id, { cursoId, asignaturaId, anio, docenteUid = null, activo = true }) => setDoc(doc(db, 'cursoAsignaturas', id),
  { cursoId, asignaturaId, anio, docenteUid, activo, at: serverTimestamp() })
export const removeCursoAsignatura = (id) => deleteDoc(doc(db, 'cursoAsignaturas', id))
// «soloMaterias» y «principalId» solo van para el alumno recursante (ver estructuraLogic.js).
export const saveInscripcion = (id, { anio, cursoId, uid, soloMaterias, principalId }) => setDoc(doc(db, 'inscripciones', id), { ...enrollmentDoc({ anio, cursoId, uid, soloMaterias, principalId }), at: serverTimestamp() })
export const removeInscripcion = (id) => deleteDoc(doc(db, 'inscripciones', id))
// Ciclo nuevo: inscribe a cada alumno en el curso siguiente (sin tocar el año anterior) y, si se pide, actualiza su curso y
// sección del perfil. De a pocos por lote: las reglas de cada inscripción consultan otros documentos. Se puede repetir sin duplicar.
export async function promoverAlumnos(items, destino, { actualizarPerfil = true } = {}) {
  let hechos = 0
  for (let i = 0; i < items.length; i += 8) {
    const batch = writeBatch(db)
    items.slice(i, i + 8).forEach((it) => {
      batch.set(doc(db, 'inscripciones', it.id), { ...enrollmentDoc({ anio: destino, cursoId: it.cursoId, uid: it.uid }), at: serverTimestamp() })
      if (actualizarPerfil && it.course) batch.update(userRef(it.uid), { course: it.course, section: it.section })
    })
    await batch.commit()
    hechos += Math.min(8, items.length - i)
  }
  return hechos
}
// Borra códigos de alumno sin usar (las reglas no dejan borrar uno usado).
export async function deleteCodigos(ids) {
  for (let i = 0; i < ids.length; i += 100) {
    const batch = writeBatch(db)
    ids.slice(i, i + 100).forEach((id) => batch.delete(doc(db, 'codigos', id)))
    await batch.commit()
  }
  return ids.length
}
