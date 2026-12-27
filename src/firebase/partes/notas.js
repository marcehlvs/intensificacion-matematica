// Notas, planillas, boletín y faltas por materia.
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, query, where, increment, serverTimestamp } from 'firebase/firestore'
import { app, auth, db, listAll, getExisting, byId } from './base.js'
import { docMini } from '../../account/miniBoletinLogic'

export const listPeriodos = () => listAll('periodos')
// Crea periodos del ciclo (docente o directivo). Se guardan de a uno y en orden: el padre tiene que existir antes.
export async function savePeriodos(list) {
  for (const p of list) await setDoc(doc(db, 'periodos', p.id), { nombre: p.nombre, tipo: p.tipo, anio: p.anio, padreId: p.padreId, fechaInicio: p.fechaInicio, fechaFin: p.fechaFin, activo: p.activo, at: serverTimestamp() })
}
// Docente de una materia: sus materias, las notas de sus alumnos y las faltas de su materia.
export const listMisMaterias = async (uid) => (await getDocs(query(collection(db, 'cursoAsignaturas'), where('docenteUid', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }))
export const getNotasMateria = async (ids) => byId(await getExisting('notasMateria', ids))
// Pedido del directivo para ver las notas PARCIALES de una materia (solicitudesNotas): el directivo lo crea «pendiente»
// (o lo repite tras un rechazo o una revocación) y el docente de esa materia lo acepta, lo rechaza o lo revoca.
// El id lo arma la app (solicitudId). Las reglas exigen el mismo formato.
export const listSolicitudesDirectivo = async (uid) => (await getDocs(query(collection(db, 'solicitudesNotas'), where('directivoUid', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }))
export const listSolicitudesDocente = async (uid) => (await getDocs(query(collection(db, 'solicitudesNotas'), where('docenteUid', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }))
export const saveSolicitud = (id, s) => setDoc(doc(db, 'solicitudesNotas', id), { ...s, at: serverTimestamp() })
export const answerSolicitud = (id, estado, respuesta) => updateDoc(doc(db, 'solicitudesNotas', id), { estado, respuesta: String(respuesta || '').trim().slice(0, 200), resueltaPor: auth.currentUser.uid, at: serverTimestamp() })
export const deleteSolicitud = (id) => deleteDoc(doc(db, 'solicitudesNotas', id))
// Planillas de intensificación (firestore.rules: planillas y config/planillas). El directivo, el preceptor o el administrador
// habilitan diciembre y/o febrero; el docente completa y envía; el preceptor del curso aprueba o devuelve.
// Sin documento (nunca se habilitó) devuelve {}: useLoad toma null como «todavía cargando».
export const getConfigPlanillas = async () => (await getDoc(doc(db, 'config', 'planillas'))).data() ?? {}
export const setConfigPlanillas = (anio, dic, feb) => setDoc(doc(db, 'config', 'planillas'), { anio: String(anio), dic: !!dic, feb: !!feb, por: auth.currentUser.uid, updatedAt: serverTimestamp() })
export const listPlanillasDocente = async (uid) => (await getDocs(query(collection(db, 'planillas'), where('docenteUid', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }))
export const listPlanillasPreceptor = async (uid) => (await getDocs(query(collection(db, 'planillas'), where('preceptorUid', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }))
export const listPlanillas = () => listAll('planillas') // directivo y administrador
// El administrador puede preguntar por una planilla que todavía no existe; un docente de materia la busca entre las suyas.
export async function getPlanilla(id, docenteUid) {
  try {
    const s = await getDoc(doc(db, 'planillas', id))
    return s.exists() ? { id, ...s.data() } : null
  } catch {
    return (await listPlanillasDocente(docenteUid)).find((p) => p.id === id) ?? null
  }
}
export const crearPlanilla = (id, p) => setDoc(doc(db, 'planillas', id), {
  anio: p.anio, instancia: p.instancia, cursoId: p.cursoId, asignaturaId: p.asignaturaId, docenteUid: p.docenteUid, preceptorUid: p.preceptorUid,
  estado: p.estado || 'borrador', filas: p.filas, motivoDevolucion: '', vistaDocente: true, aprobadaPor: null, por: auth.currentUser.uid, at: serverTimestamp(),
})
export const guardarPlanilla = (id, filas, estado) => updateDoc(doc(db, 'planillas', id), { filas, estado, motivoDevolucion: '', por: auth.currentUser.uid, at: serverTimestamp() })
export const resolverPlanilla = (id, aprobar, motivo = '') => updateDoc(doc(db, 'planillas', id), aprobar
  ? { estado: 'aprobada', aprobadaPor: auth.currentUser.uid, vistaDocente: false, motivoDevolucion: '', at: serverTimestamp() }
  : { estado: 'borrador', aprobadaPor: null, vistaDocente: true, motivoDevolucion: String(motivo).trim().slice(0, 200), at: serverTimestamp() })
export const marcarPlanillaVista = (id) => updateDoc(doc(db, 'planillas', id), { vistaDocente: true, at: serverTimestamp() })
// Un alumno: sus tres documentos juntos (las reglas leen otros documentos; un alumno por lote, ver periodosLogic).
export async function saveNotaAlumno(note, final, partial, preliminar) {
  const id = `${note.periodoId}_${note.cursoId}_${note.asignaturaId}_${note.uid}`
  const batch = writeBatch(db)
  batch.set(doc(db, 'notasMateria', id), { ...note, por: auth.currentUser.uid, at: serverTimestamp() })
  batch.set(doc(db, 'notasFinales', id), { ...final, por: auth.currentUser.uid, at: serverTimestamp() })
  batch.set(doc(db, 'notasParciales', id), { ...partial, por: auth.currentUser.uid, at: serverTimestamp() })
  if (preliminar) batch.set(doc(db, 'notasValoraciones', id), { ...preliminar, por: auth.currentUser.uid, at: serverTimestamp() })
  await batch.commit()
}
// Estado de las notas finales: el docente las lee; el preceptor las aprueba o pide revisar (solo cambia estado y aviso).
export const getNotasFinales = async (ids) => byId(await getExisting('notasFinales', ids))
// Boletín publicado por curso y año («año_cursoId»): hasta que se publica, alumnos y familias no ven nada.
// Para el preceptor, un boletín que todavía no se publicó responde «permiso denegado» (las reglas miran sus datos): es «no hay».
export const getBoletinPublicacion = async (anio, cursoId) => (await getExisting('boletinPublicaciones', [`${anio}_${cursoId}`]))[0]?.data() ?? null
// Publica el boletín del curso: primero las copias por alumno (de a 3: cada una consulta varios documentos en las reglas)
// y al final la marca «publicado», así si algo falla a mitad de camino el boletín no queda a medio publicar.
export async function publicarBoletinCurso(anio, cursoId, copias, quitar = []) {
  // Primero se borran las copias destildadas que estaban publicadas: así no reaparecen.
  for (const uid of quitar) await deleteDoc(doc(db, 'boletinesPublicados', `${anio}_${uid}`))
  for (let i = 0; i < copias.length; i += 3) {
    const batch = writeBatch(db)
    copias.slice(i, i + 3).forEach((c) => batch.set(doc(db, 'boletinesPublicados', c.id), { anio: String(c.anio), cursoId: c.cursoId, uid: c.uid, hoja: c.hoja, publicadoPor: auth.currentUser.uid, at: serverTimestamp() }))
    await batch.commit()
  }
  await setBoletinPublicacion(anio, cursoId, true)
}
// Uid de los alumnos de este curso que ya tienen copia publicada (la que no existe cuenta como «no hay»).
export const getCopiasBoletin = async (anio, cursoId, uids) => (await getExisting('boletinesPublicados', uids.map((uid) => `${anio}_${uid}`))).map((d) => d.data()).filter((c) => c.cursoId === cursoId).map((c) => c.uid)
// Boletín oficial publicado de un alumno en un año (null si no hay o todavía no se puede ver).
export const getBoletinPublicado = async (uid, anio) => (await getDoc(doc(db, 'boletinesPublicados', `${anio}_${uid}`))).data()?.hoja ?? null
export const setBoletinPublicacion = (anio, cursoId, publicado) => setDoc(doc(db, 'boletinPublicaciones', `${anio}_${cursoId}`), { anio: String(anio), cursoId, publicado: !!publicado, publicadoPor: auth.currentUser.uid, at: serverTimestamp() })
export const aprobarNota = (id) => updateDoc(doc(db, 'notasFinales', id), { estado: 'aprobada', aviso: '', revisadoPor: auth.currentUser.uid, revisadoAt: serverTimestamp() })
export const pedirRevision = (id, aviso) => updateDoc(doc(db, 'notasFinales', id), { estado: 'revisar', aviso, revisadoPor: auth.currentUser.uid, revisadoAt: serverTimestamp() })
// Mini boletín de una materia: lo autoriza el docente que la dicta.
export const getMiniBoletin = async (anio, cursoId, asignaturaId) => (await getDoc(doc(db, 'miniBoletines', `${anio}_${cursoId}_${asignaturaId}`))).data() ?? null
export const setMiniBoletin = (anio, cursoId, asignaturaId, flags) => setDoc(doc(db, 'miniBoletines', `${anio}_${cursoId}_${asignaturaId}`), { anio: String(anio), cursoId, asignaturaId, ...docMini(flags), por: auth.currentUser.uid, at: serverTimestamp() })
export async function getFaltasMateriaDia(cursoId, asignaturaId, fecha, uids) {
  return (await getExisting('asistenciaMateria', uids.map((uid) => `${cursoId}_${asignaturaId}_${fecha}_${uid}`))).map((d) => d.data())
}
// Guarda la falta de un día y suma la diferencia al resumen que ve el alumno (un lote por alumno). «delta» es { c1, c2 }.
export async function saveFaltaMateria(cursoId, asignaturaId, { fecha, uid, estado, reason }, delta = { c1: 0, c2: 0 }) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'asistenciaMateria', `${cursoId}_${asignaturaId}_${fecha}_${uid}`),
    { cursoId, asignaturaId, fecha, uid, estado, reason: reason || '', por: auth.currentUser.uid, at: serverTimestamp() })
  const anio = fecha.slice(0, 4)
  batch.set(doc(db, 'resumenFaltasMateria', `${anio}_${cursoId}_${asignaturaId}_${uid}`),
    { anio, cursoId, asignaturaId, uid, c1: increment(delta.c1), c2: increment(delta.c2), por: auth.currentUser.uid, at: serverTimestamp() }, { merge: true })
  await batch.commit()
}
// Recalcula el resumen de todos los alumnos del curso desde cada día guardado (arma el de los días anteriores a este cambio).
export async function recalcularResumenFaltas(anio, cursoId, asignaturaId, resumenDesdeRegistros) {
  const regs = (await getDocs(query(collection(db, 'asistenciaMateria'), where('cursoId', '==', cursoId), where('asignaturaId', '==', asignaturaId)))).docs.map((d) => d.data())
  const rows = resumenDesdeRegistros(regs, anio)
  await Promise.all(Object.entries(rows).map(([uid, r]) => setDoc(doc(db, 'resumenFaltasMateria', `${anio}_${cursoId}_${asignaturaId}_${uid}`),
    { anio: String(anio), cursoId, asignaturaId, uid, c1: r.c1, c2: r.c2, por: auth.currentUser.uid, at: serverTimestamp() })))
  return Object.keys(rows).length
}
// Directivo (solo lectura): todas las faltas del boletín y las notas finales de un curso. Las reglas le permiten listarlas.
export const listFaltasCurso = async (cursoId) => (await getDocs(query(collection(db, 'asistenciaBoletin'), where('cursoId', '==', cursoId)))).docs.map((d) => d.data())
export const listNotasFinalesCurso = async (cursoId) => (await getDocs(query(collection(db, 'notasFinales'), where('cursoId', '==', cursoId)))).docs.map((d) => d.data())
