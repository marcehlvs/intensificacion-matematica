// Panel docente: alumnos, padrón y material privado.
import { doc, collection, getDoc, getDocs, updateDoc, deleteDoc, writeBatch, query, where, orderBy, limit, serverTimestamp, collectionGroup, getCountFromServer } from 'firebase/firestore'
import { DE_ALUMNO, SUBCOLECCIONES, sinAlumno, sinUid } from '../../account/borrarCuentaLogic'
import { waiting } from '../../cursos/consultasLogic'
import { db, toDate, userRef } from './base.js'
import { removeRole } from './cuentas.js'

// ---------- Panel docente (las reglas solo se lo permiten al docente) ----------
// Las cuentas de prueba vuelven marcadas con «prueba: true» para no confundirlas con alumnos reales.
export async function listStudents() {
  const [snap, testers] = await Promise.all([getDocs(collection(db, 'users')), listTesters()])
  return snap.docs.map((d) => ({ uid: d.id, ...d.data(), lastVisitAt: toDate(d.data().lastVisitAt), ...(testers.has(d.id) ? { prueba: true } : {}) }))
}
// Sin las reglas nuevas publicadas no hay permiso: se sigue sin marcar nada en vez de frenar el panel.
async function listTesters() {
  try { return new Set((await getDocs(collection(db, 'pruebas'))).docs.map((d) => d.id)) } catch { return new Set() }
}
export async function listEvents(uid) {
  const snap = await getDocs(query(collection(db, 'users', uid, 'events'), orderBy('at', 'desc'), limit(100)))
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at) }))
}
// Borrado definitivo (solo el administrador y con la baja hecha). Ver src/account/borrarCuentaLogic.js.
const where_ = async (col, field, value, op = '==') => (await getDocs(query(collection(db, col), where(field, op, value)))).docs
async function deleteRefs(refs) {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db)
    refs.slice(i, i + 400).forEach((r) => batch.delete(r))
    await batch.commit()
  }
}
async function profileRefs(uid) {
  const parts = await Promise.all(SUBCOLECCIONES.map((name) => getDocs(collection(db, 'users', uid, name))))
  return parts.flatMap((p) => p.docs.map((d) => d.ref))
}
export async function revisarBorradoAlumno(uid) {
  const pairs = await Promise.all(DE_ALUMNO.map(async ([col]) => [col, (await where_(col, 'uid', uid)).length]))
  return Object.fromEntries(pairs)
}
export async function deleteStudent(uid) {
  const user = await getDoc(userRef(uid))
  for (const [col] of DE_ALUMNO) await deleteRefs((await where_(col, 'uid', uid)).map((d) => d.ref))
  // Fuera de los planteles y de la lista de hijos de cada familia.
  for (const d of (await getDocs(collection(db, 'planteles'))).docs) {
    const alumnos = d.data().alumnos || []
    if (alumnos.some((a) => a.uid === uid)) await updateDoc(d.ref, { alumnos: sinAlumno(alumnos, uid), at: serverTimestamp() })
  }
  for (const d of await where_('familias', 'hijos', uid, 'array-contains')) {
    const hijos = sinUid(d.data().hijos, uid)
    await (hijos.length ? updateDoc(d.ref, { hijos, at: serverTimestamp() }) : deleteDoc(d.ref))
  }
  for (const d of await where_('invitaciones', 'hijos', uid, 'array-contains')) await deleteDoc(d.ref)
  await deleteRefs((await where_('codigos', 'usadoPor', uid)).map((d) => d.ref))
  if (user.data()?.email) await deleteDoc(doc(db, 'padron', user.data().email.toLowerCase()))
  await deleteRefs(await profileRefs(uid))
  await deleteDoc(doc(db, 'directorio', uid))
  await deleteDoc(userRef(uid)) // al final: si algo falla antes, el alumno sigue en la lista y se puede reintentar
}
export const setRolActivo = (uid, activo) => updateDoc(doc(db, 'roles', uid), { activo, at: serverTimestamp() })
// Cuenta con rol: se quita de cursos, materias y planteles. Las notas y faltas que cargó quedan (son de los alumnos).
export async function borrarCuentaConRol(uid) {
  for (const d of await where_('cursos', 'preceptorUid', uid)) await updateDoc(d.ref, { preceptorUid: null, at: serverTimestamp() })
  for (const d of await where_('cursoAsignaturas', 'docenteUid', uid)) await updateDoc(d.ref, { docenteUid: null, at: serverTimestamp() })
  for (const d of await where_('planteles', 'docentes', uid, 'array-contains')) await updateDoc(d.ref, { docentes: sinUid(d.data().docentes, uid), at: serverTimestamp() })
  await deleteRefs([...await where_('solicitudesNotas', 'directivoUid', uid), ...await where_('solicitudesNotas', 'docenteUid', uid)].map((d) => d.ref))
  await deleteRefs([...await where_('invitaciones', 'usadaPor', uid), ...await where_('codigos', 'usadoPor', uid)].map((d) => d.ref))
  // Si además tenía un perfil de alumno, también se borra (las reglas lo permiten mientras el rol esté de baja).
  if ((await getDoc(userRef(uid))).exists()) await deleteStudent(uid)
  await removeRole(uid)
}
// { uid: { idDeActividad: datos } }
export async function listProgress() {
  const out = {}
  ;(await getDocs(collectionGroup(db, 'progreso'))).docs.forEach((d) => { (out[d.ref.parent.parent.id] ||= {})[d.id] = d.data() })
  return out
}
export const listRoster = async () => (await getDocs(collection(db, 'padron'))).docs.map((d) => d.data())
export async function saveRoster(entries) {
  for (let i = 0; i < entries.length; i += 400) {
    const batch = writeBatch(db)
    entries.slice(i, i + 400).forEach((e) => batch.set(doc(db, 'padron', e.email), e))
    await batch.commit()
  }
}
export const deleteRoster = (email) => deleteDoc(doc(db, 'padron', email))
export const listPrivate = async () => (await getDocs(collection(db, 'privado'))).docs.map((d) => d.data())
// «merge»: al reemplazar el material no se pierde qué está habilitado para los alumnos.
export async function savePrivate(exams) {
  const batch = writeBatch(db)
  exams.forEach(({ id, label, course, term, audience, json }) => batch.set(doc(db, 'privado', id), { id, label, course, term, audience, json }, { merge: true }))
  await batch.commit()
}
export const setReleased = (id, released) => updateDoc(doc(db, 'privado', id), { released: !!released })
// Un alumno solo puede leerlo si el docente lo habilitó para su curso. Devuelve false si no está disponible.
export async function getReleased(id) {
  try {
    return (await getDoc(doc(db, 'privado', id))).data() ?? false
  } catch (e) {
    if (e?.code === 'permission-denied') return false
    throw e
  }
}

// Pendientes del panel docente. getCountFromServer cobra 1 lectura cada 1000 resultados; los pedidos y las repreguntas se
// leen enteros porque Firestore no puede buscar un campo que todavía no existe.
export async function resumenPendientes({ anio, consultas, entregas }) {
  const contar = async (col, ...filtros) => (await getCountFromServer(query(collection(db, col), ...filtros))).data().count
  const leer = async (col, ...filtros) => (await getDocs(query(collection(db, col), ...filtros))).docs.map((d) => d.data())
  const [alumnos, familias, revisar, pedidos, sinRespuesta, repreguntas, sinDevolucion] = await Promise.all([
    contar('users', where('estado', '==', 'pendiente')),
    contar('familias', where('estado', '==', 'pendiente')),
    contar('notasFinales', where('anio', '==', String(anio)), where('estado', '==', 'revisar')),
    leer('pedidosCarga', where('anio', '==', String(anio))),
    consultas ? contar('consultas', where('answer', '==', null)) : 0,
    consultas ? leer('consultas', where('followUp', '!=', null)) : [],
    entregas ? contar('entregas', where('feedback', '==', null)) : 0,
  ])
  return {
    alumnos, familias, revisar, pedidos: pedidos.filter((p) => !p.leidoPor).length,
    ...(consultas ? { consultas: sinRespuesta + repreguntas.filter((c) => c.answer && waiting(c)).length } : {}),
    ...(entregas ? { entregas: sinDevolucion } : {}),
  }
}
