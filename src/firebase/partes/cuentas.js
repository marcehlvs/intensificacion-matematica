// Ingreso, roles, invitaciones, códigos y familias.
import { onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut } from 'firebase/auth'
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, query, where, arrayUnion, serverTimestamp } from 'firebase/firestore'
import { isYearOpen, canRenewWithCode } from '../../account/cicloLogic'
import { auth, db, userRef, listAll } from './base.js'
import { getCiclo } from './alumno.js'

const asUser = (u) => u && { uid: u.uid, email: u.email, name: u.displayName || '', verified: u.emailVerified }
export const onUser = (cb) => onAuthStateChanged(auth, (u) => cb(asUser(u)))
export const sendVerification = () => sendEmailVerification(auth.currentUser)
// Después de abrir el enlace del correo hay que pedir los datos y el permiso de nuevo.
export async function refreshUser() {
  await auth.currentUser.reload()
  await auth.currentUser.getIdToken(true)
  return asUser(auth.currentUser)
}
export const loginGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())
export const loginEmail = (email, password) => signInWithEmailAndPassword(auth, email, password)
export async function registerEmail(email, password) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await sendEmailVerification(user)
}
export const resetPassword = (email) => sendPasswordResetEmail(auth, email)
export const logout = () => signOut(auth)
// Rol de la cuenta (documento roles/{su UID}); null si no tiene. El dueño puede leer el suyo.
export const getMyRole = async (uid) => {
  const data = (await getDoc(doc(db, 'roles', uid))).data()
  return data?.activo === false ? 'baja' : data?.rol ?? null
}
export const isTeacher = async (uid) => (await getDoc(doc(db, 'admins', uid))).exists()
// Cuenta de prueba: existe pruebas/{su UID} (se crea a mano desde la consola). Se comporta como un alumno.
export const isTester = async (uid) => (await getDoc(doc(db, 'pruebas', uid))).exists()
// Roles asignados a mano desde la consola («roles/{UID}»). Solo el docente los lista.
// Directorio mínimo del directivo (UID, nombre, curso y sección): lo actualiza el docente, lo lee el directivo.
export const listDirectorio = async () => (await getDocs(collection(db, 'directorio'))).docs.map((d) => ({ uid: d.id, ...d.data() }))
export async function syncDirectorio(list) {
  const current = (await getDocs(collection(db, 'directorio'))).docs.map((d) => d.id)
  const keep = new Set(list.map((x) => x.uid))
  const ops = [...list.map((x) => ({ x })), ...current.filter((id) => !keep.has(id)).map((id) => ({ id }))]
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db)
    ops.slice(i, i + 400).forEach((o) => (o.x
      ? batch.set(doc(db, 'directorio', o.x.uid), { name: o.x.name, ...(o.x.course ? { course: o.x.course } : {}), ...(o.x.section ? { section: o.x.section } : {}), at: serverTimestamp() })
      : batch.delete(doc(db, 'directorio', o.id))))
    await batch.commit()
  }
  return { total: list.length }
}
export const listRoles = async () => (await getDocs(collection(db, 'roles'))).docs.map((d) => ({ uid: d.id, ...d.data() }))
// Asignar o quitar un rol (las reglas solo se lo permiten al docente). «merge» conserva «hijos» si ya los tenía.
export const assignRole = (uid, rol) => setDoc(doc(db, 'roles', uid), { rol, activo: true, at: serverTimestamp() }, { merge: true })
// Quitar el rol también quita el vínculo con los hijos: sin rol la familia no ve nada, y así no queda un vínculo suelto.
export async function removeRole(uid) {
  const batch = writeBatch(db)
  batch.delete(doc(db, 'roles', uid))
  batch.delete(doc(db, 'familias', uid))
  await batch.commit()
}
// Invitaciones por email (paso 3): las carga el docente; la persona las reclama al ingresar con ese email verificado.
export const listInvitaciones = () => listAll('invitaciones')
export const saveInvitacion = (email, { rol, hijos, nombre }) => setDoc(doc(db, 'invitaciones', email),
  { rol, ...(rol === 'familia' ? { hijos } : {}), ...(nombre ? { nombre } : {}), usada: false, at: serverTimestamp() })
// Solo las de rol «docente»: es lo único que el directivo puede leer (las reglas piden este filtro).
export const listInvitacionesDocentes = async () => (await getDocs(query(collection(db, 'invitaciones'), where('rol', '==', 'docente')))).docs.map((d) => ({ id: d.id, ...d.data() }))
export const deleteInvitacion = (email) => deleteDoc(doc(db, 'invitaciones', email))
// Al ingresar con un email verificado: si hay una invitación sin usar, crea el rol (y los hijos) y la marca como usada,
// todo en un solo lote. Devuelve el rol reclamado, o null si no había invitación. Las reglas no dejan reclamar otra cosa.
export async function claimInvitation(uid, email) {
  const ref = doc(db, 'invitaciones', String(email || '').toLowerCase())
  const snap = await getDoc(ref)
  if (!snap.exists() || snap.data().usada) return null
  const { rol, hijos = [] } = snap.data()
  const batch = writeBatch(db)
  batch.set(doc(db, 'roles', uid), { rol, at: serverTimestamp() })
  if (rol === 'familia') batch.set(doc(db, 'familias', uid), { hijos, at: serverTimestamp() })
  batch.update(ref, { usada: true, usadaPor: uid, usadaAt: serverTimestamp() })
  await batch.commit()
  return rol
}
// Ingreso por código (QR del cuaderno): el docente o el directivo cargan los códigos; cada persona reclama el suyo al
// ingresar con Google o email verificado. Las reglas (firestore.rules, «codigos») exigen el mismo formato.
// De a 10 por lote: las reglas de cada código consultan otros documentos y un lote tiene tope de lecturas.
export async function saveCodigos(list) {
  for (let i = 0; i < list.length; i += 10) {
    const batch = writeBatch(db)
    list.slice(i, i + 10).forEach((c) => batch.set(doc(db, 'codigos', c.id), { ...c.data, at: serverTimestamp() }))
    await batch.commit()
  }
}
export const listCodigos = () => listAll('codigos')
export const deleteCodigo = (id) => deleteDoc(doc(db, 'codigos', id))
const getCodigo = async (id) => { const s = await getDoc(doc(db, 'codigos', id)); return s.exists() ? { id: s.id, ...s.data() } : null }
// Reclamo de un código por quien acaba de ingresar. Devuelve { tipo } o lanza un Error con «reason» (no-existe, usado,
// hijos-pendientes, ya-tiene-cuenta). Alumno: perfil aprobado + directorio + inscripción + código usado, en un lote;
// el plantel se suma después, aparte, y si falla no importa (el docente o el directivo lo actualizan desde Estructura).
export async function claimCode(uid, email, codigo, { year } = {}) {
  const fail = (reason, message) => Object.assign(new Error(message || reason), { reason })
  const code = await getCodigo(codigo)
  if (!code) throw fail('no-existe')
  if (code.usado) throw fail('usado')
  const ref = doc(db, 'codigos', codigo)
  const usedFields = { usado: true, usadoPor: uid, usadoAt: serverTimestamp() }
  if (code.tipo === 'alumno') {
    const ciclo = await getCiclo().catch(() => null)
    if (ciclo && !isYearOpen(code.anio, ciclo)) throw fail('ciclo-cerrado')
    if ((await getDoc(userRef(uid))).exists()) throw fail('ya-tiene-cuenta')
    const batch = writeBatch(db)
    batch.set(userRef(uid), { name: code.nombre, email, course: code.course, section: code.section, estado: 'aprobado', codigo,
      visits: 1, pdfClicks: 0, createdAt: serverTimestamp(), lastVisitAt: serverTimestamp() })
    batch.set(doc(db, 'directorio', uid), { name: code.nombre, course: code.course, section: code.section, at: serverTimestamp() })
    batch.set(doc(db, 'inscripciones', `${code.anio}_${code.cursoId}_${uid}`), { anio: code.anio, cursoId: code.cursoId, uid, activo: true, at: serverTimestamp() })
    batch.update(ref, usedFields)
    await batch.commit()
    await addToPlantel(code, uid).catch(() => {})
    return { tipo: 'alumno', nombre: code.nombre }
  }
  if (code.tipo === 'familia') {
    const kids = await Promise.all((code.hijosCodigos || []).map((id) => getCodigo(id)))
    const hijos = kids.map((k) => k?.usadoPor || '')
    if (!hijos.length || hijos.includes('')) throw fail('hijos-pendientes')
    const batch = writeBatch(db)
    batch.set(doc(db, 'roles', uid), { rol: 'familia', codigo, at: serverTimestamp() })
    batch.set(doc(db, 'familias', uid), { hijos, estado: 'pendiente', codigo, at: serverTimestamp() })
    batch.update(ref, usedFields)
    await batch.commit()
    return { tipo: 'familia', nombre: code.nombre }
  }
  throw fail('tipo')
}
// Alumno con cuenta ya aprobada que escanea su propio QR de un nuevo ciclo lectivo: actualiza curso y sección,
// suma la inscripción del nuevo año y marca el QR como usado sin perder sus visitas ni su progreso.
// Devuelve null si el QR es de otra persona, de familia o ya estaba inscripto en ese curso y año.
export async function reclamarCicloNuevo(uid, profile, codigo) {
  const fail = (reason, message) => Object.assign(new Error(message || reason), { reason })
  if (!profile || (profile.estado ?? 'aprobado') !== 'aprobado') return null
  const [code, ciclo] = await Promise.all([getCodigo(codigo), getCiclo().catch(() => null)])
  if (!code) throw fail('no-existe')
  if (code.tipo !== 'alumno' || String(profile.name ?? '') !== String(code.nombre ?? '')) return null
  if (code.usado) throw fail('usado')
  const inscRef = doc(db, 'inscripciones', `${code.anio}_${code.cursoId}_${uid}`)
  const check = canRenewWithCode(profile, code, { enrolledInCourse: (await getDoc(inscRef)).exists(), ciclo })
  if (!check.ok) {
    if (check.reason === 'ciclo-cerrado') throw fail('ciclo-cerrado')
    return null
  }
  const batch = writeBatch(db)
  batch.update(userRef(uid), { course: code.course, section: code.section, codigo, lastVisitAt: serverTimestamp() })
  batch.set(doc(db, 'directorio', uid), { name: code.nombre, course: code.course, section: code.section, at: serverTimestamp() })
  batch.set(inscRef, { anio: code.anio, cursoId: code.cursoId, uid, activo: true, at: serverTimestamp() })
  batch.update(doc(db, 'codigos', codigo), { usado: true, usadoPor: uid, usadoAt: serverTimestamp() })
  await batch.commit()
  await addToPlantel(code, uid).catch(() => {})
  return { tipo: 'alumno', nombre: code.nombre, anio: code.anio, renovado: true }
}
// Suma al alumno al plantel de su curso. El alumno no lee el plantel (tiene los nombres de sus compañeros): lo agrega con
// arrayUnion, que aplica el servidor, y las reglas verifican que sea solo su propia fila. Si el plantel no existe, lo crea.
async function addToPlantel(code, uid) {
  const pref = doc(db, 'planteles', `${code.anio}_${code.cursoId}`)
  const entry = { uid, nombre: code.nombre }
  try {
    await updateDoc(pref, { alumnos: arrayUnion(entry), at: serverTimestamp() })
  } catch (e) {
    if (e?.code !== 'not-found') throw e
    await setDoc(pref, { anio: code.anio, cursoId: code.cursoId, alumnos: [entry], docentes: [], materias: [], at: serverTimestamp() })
  }
}
// Familias que reclamaron un código y esperan el visto bueno del directivo o del docente.
const listFamiliasPendientes = async () => (await getDocs(query(collection(db, 'familias'), where('estado', '==', 'pendiente')))).docs.map((d) => ({ uid: d.id, ...d.data() }))
// Para la pantalla de aprobación: cada familia pendiente con el nombre del código y sus hijos (nombre, curso y sección del directorio).
export async function listFamiliasPorAprobar() {
  const [pend, dir] = await Promise.all([listFamiliasPendientes(), listDirectorio()])
  const byUid = Object.fromEntries(dir.map((d) => [d.uid, d]))
  return Promise.all(pend.map(async (f) => ({
    uid: f.uid,
    nombre: (await getCodigo(f.codigo).catch(() => null))?.nombre || 'Familia',
    hijos: f.hijos.map((u) => ({ uid: u, nombre: byUid[u]?.name || u, curso: byUid[u]?.course ? `${byUid[u].course}.º ${byUid[u].section || ''}`.trim() : '' })),
  })))
}
export const aprobarFamilia = (uid) => updateDoc(doc(db, 'familias', uid), { estado: 'aprobada', aprobadoPor: auth.currentUser.uid, aprobadoAt: serverTimestamp() })
export const rechazarFamilia = (uid) => deleteDoc(doc(db, 'familias', uid))
