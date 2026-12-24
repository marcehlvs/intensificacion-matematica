// Único archivo que habla con Firebase. Se carga aparte y solo si hay configuración.
import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut,
} from 'firebase/auth'
import {
  getFirestore, doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch,
  query, where, orderBy, limit, increment, arrayUnion, serverTimestamp, collectionGroup, runTransaction, onSnapshot,
} from 'firebase/firestore'
import { firebaseConfig, recaptchaSiteKey } from './config'
import { appCheckOptions } from './appCheckLogic'
import { enrollmentDoc } from '../account/estructuraLogic'
import { toDoc, fromDoc, legacyOf } from '../account/backup'
import { scoreOf } from '../intensificacion/engine/check'
import { emptyCalendar } from '../cursos/calendarioLogic'
import { toDocData } from '../cursos/materialLogic'
import { docMini } from '../account/miniBoletinLogic'
import { autor } from '../account/historialLogic'
import { DE_ALUMNO, SUBCOLECCIONES, sinAlumno, sinUid } from '../account/borrarCuentaLogic'
import { normalizeCiclo, cicloDoc, isYearOpen, canRenewWithCode } from '../account/cicloLogic'

const app = initializeApp(firebaseConfig)
// App Check (reCAPTCHA Enterprise): queda apagado hasta cargar la clave pública en config.js (ver docs/FIREBASE.md, sección 7).
if (typeof window !== 'undefined') {
  const ac = appCheckOptions({
    siteKey: recaptchaSiteKey,
    envKey: import.meta.env?.VITE_RECAPTCHA_SITE_KEY,
    hostname: window.location?.hostname,
    isDev: !!import.meta.env?.DEV,
  })
  if (ac.enabled) {
    if (ac.debug && !globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN) globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = true
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(ac.siteKey), isTokenAutoRefreshEnabled: true })
  }
}
const auth = getAuth(app)
auth.languageCode = 'es'
const db = getFirestore(app)

const toDate = (t) => t?.toDate?.() ?? null
const userRef = (uid) => doc(db, 'users', uid)
export const crearAlumnoSinCuenta = (id, { name, course, section }) =>
  setDoc(userRef(id), { name, email: '', course, section, estado: 'aprobado', manual: true, visits: 0, pdfClicks: 0, createdAt: serverTimestamp() })
const newEvent = (uid) => doc(collection(db, 'users', uid, 'events'))
const event = (type, activity = '', label = '') => ({ type, activity: activity.slice(0, 60), label: label.slice(0, 160), at: serverTimestamp() })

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
// Estructura de la escuela (paso 2): cursos, materias, qué docente dicta cada una en cada curso e inscripciones.
// Las escriben el docente y el directivo; los ids tienen que coincidir con las reglas (ver estructuraLogic.js).
const listAll = async (name) => (await getDocs(collection(db, name))).docs.map((d) => ({ id: d.id, ...d.data() }))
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
// Lee varios documentos por su id. Para preceptores y docentes, uno que todavía no existe responde «permiso denegado»
// (las reglas miran sus datos): eso cuenta como «no hay». Cualquier otro error se informa.
async function getExisting(col, ids) {
  const done = await Promise.allSettled(ids.map((id) => getDoc(doc(db, col, id))))
  const bad = done.find((r) => r.status === 'rejected' && r.reason?.code !== 'permission-denied')
  if (bad) throw bad.reason
  return done.filter((r) => r.status === 'fulfilled' && r.value.exists()).map((r) => r.value)
}
const byId = (docs) => Object.fromEntries(docs.map((d) => [d.id, d.data()]))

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
export const getProfile = async (uid) => (await getDoc(userRef(uid))).data() ?? null

// El alta cuenta como el primer ingreso.
export async function createProfile(uid, { name, email, course, section }) {
  const batch = writeBatch(db)
  batch.set(userRef(uid), { name, email, course, section, estado: 'pendiente', visits: 1, pdfClicks: 0, createdAt: serverTimestamp(), lastVisitAt: serverTimestamp() })
  batch.set(newEvent(uid), event('ingreso'))
  await batch.commit()
}
// Docente: curso actual y materias que el alumno intensifica (por ejemplo ['2-A']).
// La cuenta de prueba cambia su propio curso y sección (las reglas no se lo permiten a un alumno común).
export const setTestGroup = (uid, { course, section }) => updateDoc(userRef(uid), { course, section })
// Docente: aprueba a un alumno que se registró (o lo vuelve a dejar pendiente).
export const setStudentEstado = (uid, estado) => updateDoc(userRef(uid), { estado })
export const setStudentGroups = (uid, { name, course, section, intensifica }) => updateDoc(userRef(uid), { ...(name ? { name } : {}), course, section, intensifica })

export async function recordVisit(uid) {
  const batch = writeBatch(db)
  batch.update(userRef(uid), { visits: increment(1), lastVisitAt: serverTimestamp() })
  batch.set(newEvent(uid), event('ingreso'))
  await batch.commit()
}
const progressRef = (uid, activity) => doc(db, 'users', uid, 'progreso', activity)

// Personaje elegido (personaje, versión, gorra y anteojos). Va aparte del progreso: no cambia lo que se registra.
const avatarRef = (uid) => doc(db, 'users', uid, 'ajustes', 'avatar')
export const getAvatarPref = async (uid) => (await getDoc(avatarRef(uid))).data() ?? null
export const saveAvatarPref = (uid, pref) => setDoc(avatarRef(uid), { ...pref, updatedAt: serverTimestamp() })

// Respaldo para seguir en otro dispositivo: respuestas y lo ganado por el avatar, un documento por actividad.
const backupRef = (uid, activity) => doc(db, 'users', uid, 'respaldo', activity)
export const listBackups = async (uid) => Object.fromEntries(
  (await getDocs(collection(db, 'users', uid, 'respaldo'))).docs.map((d) => [d.id, fromDoc(d.data(), legacyOf(localStorage, uid))]))
// Lee y escribe en un solo paso, para que dos dispositivos no se pisen.
export const transactBackup = (uid, activity, decide) => runTransaction(db, async (tx) => {
  const ref = backupRef(uid, activity)
  const next = decide(fromDoc((await tx.get(ref)).data(), legacyOf(localStorage, uid)))
  if (next) tx.set(ref, { ...toDoc(next), updatedAt: serverTimestamp() })
})

export async function recordPdf(uid, activity, label) {
  const batch = writeBatch(db)
  batch.update(userRef(uid), { pdfClicks: increment(1) })
  batch.set(newEvent(uid), event('pdf', activity, label))
  batch.set(progressRef(uid, activity), { pdfs: increment(1), updatedAt: serverTimestamp() }, { merge: true })
  await batch.commit()
}
// items: { idDelÍtem: true | false | 'ayuda' | 'blanco' }. Se combinan con lo ya guardado.
// firstOnly (exámenes): si ya hay resultados guardados, no se cambian.
export async function recordResults(uid, activity, items, { firstOnly = false } = {}) {
  const ref = progressRef(uid, activity)
  if (firstOnly && Object.keys((await getDoc(ref)).data()?.items || {}).length) return
  await setDoc(ref, { items, updatedAt: serverTimestamp() }, { merge: true })
}

// Puntaje de un examen: se crea una sola vez (la primera corrección) y después solo se anota cuándo lo vio.
export const saveScore = (uid, activity, { label, exercises, items, seen }) => runTransaction(db, async (tx) => {
  const ref = doc(db, 'users', uid, 'notas', activity)
  const saved = (await tx.get(ref)).data()
  if (saved) {
    if (seen && !saved.seenAt) tx.update(ref, { seenAt: serverTimestamp() })
    return
  }
  // Si ya había resultados de una primera corrección, el puntaje sale de esos.
  const first = (await tx.get(progressRef(uid, activity))).data()?.items
  const { score, ok, total } = scoreOf(exercises, first && Object.keys(first).length ? first : items)
  tx.set(ref, { score, ok, total, label: label.slice(0, 160), at: serverTimestamp(), seenAt: seen ? serverTimestamp() : null, read: false })
})
// Panel docente: todos los puntajes, y se actualizan solos.
export const watchScores = (next, fail) => onSnapshot(collectionGroup(db, 'notas'), (snap) => next(snap.docs.map((d) => ({
  uid: d.ref.parent.parent.id, id: d.id, ...d.data(), at: toDate(d.data().at), seenAt: toDate(d.data().seenAt),
}))), fail)
export async function markScoresRead(list) {
  for (let i = 0; i < list.length; i += 400) {
    const batch = writeBatch(db)
    list.slice(i, i + 400).forEach((s) => batch.update(doc(db, 'users', s.uid, 'notas', s.id), { read: true }))
    await batch.commit()
  }
}

const byActivity = (docs) => Object.fromEntries(docs.map((d) => [d.id, d.data()]))
export const getProgress = async (uid) => byActivity((await getDocs(collection(db, 'users', uid, 'progreso'))).docs)

// Ejercicios ocultos (los elige el docente). null si todavía no se guardó ninguna lista.
const hiddenRef = doc(db, 'config', 'ocultos')
export async function getHidden() {
  const ids = (await getDoc(hiddenRef)).data()?.ids
  return Array.isArray(ids) ? ids : null
}
// Datos de la escuela para el encabezado del boletín (los lee cualquier cuenta con email verificado).
const schoolRef = doc(db, 'config', 'escuela')
export async function getSchool() {
  const d = (await getDoc(schoolRef)).data()
  return { school: d?.school || '', district: d?.district || '', shift: d?.shift || '' }
}
export const saveSchool = ({ school, district, shift }) => setDoc(schoolRef, { school, district, shift, updatedAt: serverTimestamp() })
export const saveHidden = (ids) => setDoc(hiddenRef, { ids, updatedAt: serverTimestamp() })
// Modo aventura abierto a los alumnos: config/aventura = { activo: true|false }. Sin documento, cerrado.
const aventuraRef = doc(db, 'config', 'aventura')
export const getAventura = async () => (await getDoc(aventuraRef)).data()?.activo === true
export const saveAventura = (activo) => setDoc(aventuraRef, { activo: activo === true, updatedAt: serverTimestamp() })

// «Tu año en nuestra escuela» abierto a los alumnos: config/tuAnio = { activo: true|false }. Sin documento, cerrado.
const tuAnioRef = doc(db, 'config', 'tuAnio')
export const getTuAnio = async () => (await getDoc(tuAnioRef)).data()?.activo === true
export const saveTuAnio = (activo) => setDoc(tuAnioRef, { activo: activo === true, updatedAt: serverTimestamp() })
// Ciclo lectivo activo y años cerrados en solo lectura: config/ciclo = { actual, cerrados, updatedAt }.
const cicloRef = doc(db, 'config', 'ciclo')
export const getCiclo = async () => normalizeCiclo((await getDoc(cicloRef)).data())
export const saveCiclo = ({ actual, cerrados }) => setDoc(cicloRef, { ...cicloDoc({ actual, cerrados }), updatedAt: serverTimestamp() })

// Para las pantallas que cargan varias cosas y alguna está cerrada: no consulta nada.
export const nada = async () => []

// ---------- Consultas al docente ----------
const questions = () => collection(db, 'consultas')
export const createQuestion = ({ uid, name, group, subject, text }) => setDoc(doc(questions()),
  { uid, name, group, subject, text, answer: null, answeredAt: null, at: serverTimestamp() })
// Sin uid: todas (solo el docente). Con uid: las de ese alumno.
export async function listQuestions(uid) {
  const snap = await getDocs(uid ? query(questions(), where('uid', '==', uid)) : questions())
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at), answeredAt: toDate(d.data().answeredAt), followAnswerAt: toDate(d.data().followAnswerAt) }))
}
export const answerQuestion = (id, answer) => updateDoc(doc(questions(), id), { answer, answeredAt: serverTimestamp() })
export const deleteQuestion = (id) => deleteDoc(doc(questions(), id))
export const askFollowUp = (id, followUp) => updateDoc(doc(questions(), id), { followUp, followUpAt: serverTimestamp() })
export const answerFollowUp = (id, followAnswer) => updateDoc(doc(questions(), id), { followAnswer, followAnswerAt: serverTimestamp() })
export const markClear = (id) => updateDoc(doc(questions(), id), { clear: true })

// Dudas frecuentes de un curso, las más nuevas arriba.
const faqs = () => collection(db, 'frecuentes')
export async function listFaqs(group) {
  const snap = await getDocs(query(faqs(), where('group', '==', group)))
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at) })).sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0))
}
export const saveFaq = ({ group, question, answer }) => setDoc(doc(faqs()), { group, question, answer, at: serverTimestamp() })
export const deleteFaq = (id) => deleteDoc(doc(faqs(), id))

// ---------- Trabajos y entregas ----------
const tasks = () => collection(db, 'trabajos')
const works = () => collection(db, 'entregas')
const listWorks = async (field, value) => (await getDocs(query(works(), where(field, '==', value)))).docs
  .map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at), feedbackAt: toDate(d.data().feedbackAt) }))
export const listMyWorks = (uid) => listWorks('uid', uid)
export const listTaskWorks = (task) => listWorks('task', task)
// Los de un curso, con la fecha límite más lejana arriba.
export async function listTasks(group) {
  const snap = await getDocs(query(tasks(), where('group', '==', group)))
  return snap.docs.map((d) => ({ id: d.id, ...d.data(), due: toDate(d.data().due), at: toDate(d.data().at) })).sort((a, b) => b.due - a.due)
}
export const createTask = ({ group, title, text, due }) => setDoc(doc(tasks()), { group, title, text, due, at: serverTimestamp() })
export async function deleteTask(id) {
  const list = (await getDocs(query(works(), where('task', '==', id)))).docs
  for (let i = 0; i < list.length; i += 400) {
    const batch = writeBatch(db)
    list.slice(i, i + 400).forEach((d) => batch.delete(d.ref))
    await batch.commit()
  }
  await deleteDoc(doc(tasks(), id))
}
// Una entrega por alumno y trabajo: el identificador es «trabajo_alumno».
export function submitWork({ task, group, uid, name, text, link }, exists) {
  const ref = doc(works(), `${task}_${uid}`)
  return exists ? updateDoc(ref, { text, link, at: serverTimestamp() })
    : setDoc(ref, { task, group, uid, name, text, link, at: serverTimestamp(), feedback: null, feedbackAt: null })
}
export const giveFeedback = (id, feedback) => updateDoc(doc(works(), id), { feedback, feedbackAt: serverTimestamp() })

// ---------- Calendario escolar ----------
// Un documento por ciclo lectivo con las fechas de los cuatrimestres y los feriados. Lo carga el docente; lo lee cualquier
// cuenta con email verificado (el boletín del alumno cuenta los días hábiles con esto).
const calendarRef = (year) => doc(db, 'calendario', year)
export async function getCalendar(year) {
  const d = (await getDoc(calendarRef(year))).data()
  return d ? { year, t1: d.t1, t2: d.t2, holidays: d.holidays || [] } : emptyCalendar(year)
}
export const saveCalendar = ({ year, t1, t2, holidays }) => setDoc(calendarRef(year), { year, t1, t2, holidays, updatedAt: serverTimestamp() })

// ---------- Avisos ----------
// Generales (scope «all») o de un curso (scope = curso). Los escribe el docente; el alumno lee los activos de su curso.
const notices = () => collection(db, 'avisos')
const readNotices = async (...filters) => (await getDocs(query(notices(), ...filters))).docs
  .map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at) }))
// Docente: los generales y los del curso, también los ocultos.
export async function listCourseNotices(group) {
  const [general, course] = await Promise.all([readNotices(where('scope', '==', 'all')), readNotices(where('scope', '==', group))])
  return [...general, ...course]
}
// Alumno: dos consultas (generales y de su curso), porque las reglas tienen que poder probar cada una.
export async function listMyNotices(group) {
  const [general, course] = await Promise.all([
    readNotices(where('scope', '==', 'all'), where('active', '==', true)),
    readNotices(where('scope', '==', group), where('active', '==', true)),
  ])
  return [...general, ...course]
}
export async function saveNotice({ id, scope, type, title, text, date, active }) {
  await setDoc(id ? doc(notices(), id) : doc(notices()), { scope, type, title, text, date, active, at: serverTimestamp() })
}
// Al borrar un aviso también se borran sus lecturas (el docente puede leerlas y borrarlas).
export async function deleteNotice(id) {
  const marks = await getDocs(query(collection(db, 'lecturas'), where('notice', '==', id)))
  await Promise.all(marks.docs.map((d) => deleteDoc(d.ref)))
  await deleteDoc(doc(notices(), id))
}

// Lecturas: un documento «aviso_alumno» por cada «Marcar como leído». El alumno lee solo las suyas; el docente, las de un curso.
const reads = () => collection(db, 'lecturas')
const readsOf = async (...filters) => (await getDocs(query(reads(), ...filters))).docs.map((d) => ({ ...d.data(), at: toDate(d.data().at) }))
export const listMyReads = (uid) => readsOf(where('uid', '==', uid))
export const listCourseReads = (group) => readsOf(where('group', '==', group))
export const markNoticeRead = (notice, group) => setDoc(doc(reads(), `${notice}_${auth.currentUser.uid}`),
  { notice, uid: auth.currentUser.uid, group, at: serverTimestamp() })

// ---------- Material del curso ----------
// Enlaces que publica el docente, para uno o varios cursos. El alumno consulta «visible» (vacío si está oculto).
const materials = () => collection(db, 'material')
const readMaterial = async (filter) => (await getDocs(query(materials(), filter))).docs
  .map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at) }))
export const listCourseMaterial = (group) => readMaterial(where('groups', 'array-contains', group))
export const listMyMaterial = (group) => readMaterial(where('visible', 'array-contains', group))
export async function saveMaterial({ id, ...data }) {
  await setDoc(id ? doc(materials(), id) : doc(materials()), { ...toDocData(data), at: serverTimestamp() })
}
export const deleteMaterial = (id) => deleteDoc(doc(materials(), id))

// ---------- Actividades ----------
// Qué apps se muestran en cada curso: config/actividades = { cursos: { '1-A': [ids] } }.
const activitiesRef = () => doc(db, 'config', 'actividades')
export const getActivities = async () => (await getDoc(activitiesRef())).data()?.cursos || {}
export const saveActivities = (cursos) => setDoc(activitiesRef(), { cursos, updatedAt: serverTimestamp() })

// ---------- Materias pendientes ----------
// Una por alumno y año adeudado («alumno_año»). Las escribe el docente; el alumno lee las suyas.
const pendings = () => collection(db, 'pendientes')
const readPending = async (...filters) => (await getDocs(query(pendings(), ...filters))).docs
  .map((d) => ({ id: d.id, ...d.data(), at: toDate(d.data().at) }))
export const listPending = () => readPending()
export const listMyPending = (uid) => readPending(where('uid', '==', uid))
export const savePending = ({ uid, name, year, approvedOn, note }) => setDoc(doc(pendings(), `${uid}_${year}`), { uid, name, year, approvedOn, note, at: serverTimestamp() })
export const deletePending = (id) => deleteDoc(doc(pendings(), id))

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

// Aperturas de «Tu año»: un documento por alumno y año, con cuántas veces lo abrió y la última.
export const registrarAperturaAnio = (uid, anio) => setDoc(doc(db, 'vistasAnio', `${anio}_${uid}`), { anio: String(anio), uid, veces: increment(1), at: serverTimestamp() }, { merge: true })
export const listVistasAnio = async () => (await getDocs(collection(db, 'vistasAnio'))).docs.map((d) => { const v = d.data(); return { uid: v.uid, anio: v.anio, veces: v.veces, at: toDate(v.at) } })
