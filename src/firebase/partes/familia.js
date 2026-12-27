// Mini boletín, familias, pedidos de carga y unión de alumnos.
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, serverTimestamp } from 'firebase/firestore'
import { auth, db, userRef, getExisting, byId } from './base.js'
import { getNotasFinales } from './notas.js'

// Mini boletín del alumno y de la familia (solo lectura). Un documento que no existe responde «permiso denegado» (las
// reglas piden que exista), así que cada lectura se hace por separado y lo que falta queda como «no hay».
const getSafe = async (col, ids) => {
  const done = await Promise.allSettled(ids.map((id) => getDoc(doc(db, col, id))))
  return Object.fromEntries(done.map((r, i) => [ids[i], r.status === 'fulfilled' && r.value.exists() ? r.value.data() : null]).filter(([, v]) => v))
}
export const getMisInscripciones = async (uid, anio) => (await getDocs(query(collection(db, 'inscripciones'), where('uid', '==', uid)))).docs.map((d) => d.data()).filter((i) => i.anio === String(anio) && i.activo !== false)
export const listMinisVisibles = async (anio, cursoId) => (await getDocs(query(collection(db, 'miniBoletines'), where('anio', '==', String(anio)), where('cursoId', '==', cursoId), where('visible', '==', true)))).docs.map((d) => d.data())
export const getNotasFinalesSeguras = (ids) => getSafe('notasFinales', ids)
export const getResumenesSeguros = (ids) => getSafe('resumenFaltasMateria', ids)
export const getParcialesSeguras = (ids) => getSafe('notasParciales', ids)
export const getPreliminaresSeguras = (ids) => getSafe('notasValoraciones', ids)
export const getEvaluacionesSeguras = (ids) => getSafe('evaluaciones', ids)
// Docente: nombre y fecha de cada evaluación. «e» es { columna: { n, f } }.
export const saveEvaluaciones = ({ anio, cursoId, asignaturaId, periodoId }, e) => setDoc(doc(db, 'evaluaciones', `${periodoId}_${cursoId}_${asignaturaId}`), { anio, cursoId, asignaturaId, periodoId, e, por: auth.currentUser.uid, at: serverTimestamp() })
// Copia las valoraciones ya cargadas (de las notas finales) al documento que puede ver la familia.
export async function copiarPreliminares(ids) {
  const finals = await getNotasFinales(ids)
  await Promise.all(Object.entries(finals).map(([id, { anio, cursoId, asignaturaId, periodoId, uid, valoracion }]) =>
    setDoc(doc(db, 'notasValoraciones', id), { anio, cursoId, asignaturaId, periodoId, uid, v: valoracion ?? null, por: auth.currentUser.uid, at: serverTimestamp() })))
}
// Familia: los hijos vinculados (los carga la escuela) y sus nombres (la familia puede leer el perfil de cada hijo).
export async function getHijosDeFamilia(uid) {
  const fam = (await getDoc(doc(db, 'familias', uid))).data()
  const hijos = fam?.hijos ?? []
  // Una familia que reclamó con código queda «pendiente»: no lee a sus hijos hasta que la escuela la aprueba.
  if (fam?.estado === 'pendiente') return { hijos, nombres: {}, estado: 'pendiente' }
  const done = await Promise.allSettled(hijos.map((u) => getDoc(doc(db, 'users', u))))
  return { hijos, estado: fam?.estado || 'aprobada', nombres: Object.fromEntries(done.map((r, i) => [hijos[i], r.status === 'fulfilled' ? r.value.data()?.name || '' : ''])) }
}
// Fecha límite de carga (directivo) y pedido de calificaciones (preceptor) con «leído» del docente.
export const getFechasCarga = async (ids) => byId(await getExisting('fechasCarga', ids))
export const setFechaCarga = (periodo, fecha) => setDoc(doc(db, 'fechasCarga', periodo.id), { anio: periodo.anio, periodoId: periodo.id, fecha, por: auth.currentUser.uid, at: serverTimestamp() })
export const deleteFechaCarga = (id) => deleteDoc(doc(db, 'fechasCarga', id))
export const getPedidos = async (ids) => byId(await getExisting('pedidosCarga', ids))
export const pedirCarga = (p) => setDoc(doc(db, 'pedidosCarga', `${p.periodoId}_${p.cursoId}_${p.asignaturaId}`), { ...p, por: auth.currentUser.uid, at: serverTimestamp() })
export const marcarPedidoLeido = (id) => updateDoc(doc(db, 'pedidosCarga', id), { leidoPor: auth.currentUser.uid, leidoAt: serverTimestamp() })
// Pasa los registros del alumno sin cuenta a su cuenta. No borra los originales: el perfil cargado a mano queda de baja.
const DE_UNION = ['inscripciones', 'notasMateria', 'notasParciales', 'notasValoraciones', 'notasFinales', 'asistenciaMateria', 'asistenciaBoletin', 'resumenFaltasMateria', 'pendientes', 'boletinesPublicados']
export async function unirAlumno(desde, uid) {
  await updateDoc(userRef(uid), { unidoDe: desde })
  for (const col of DE_UNION) {
    const snap = await getDocs(query(collection(db, col), where('uid', '==', desde)))
    for (const d of snap.docs) {
      const destino = doc(db, col, d.id.replace(desde, uid))
      if (destino.id !== d.id && !(await getDoc(destino)).exists()) await setDoc(destino, { ...d.data(), uid })
    }
  }
  await updateDoc(userRef(desde), { estado: 'baja' })
}
