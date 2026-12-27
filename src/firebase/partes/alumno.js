// Perfil, progreso, exámenes y ajustes generales.
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, writeBatch, increment, serverTimestamp, collectionGroup, runTransaction, onSnapshot } from 'firebase/firestore'
import { toDoc, fromDoc, legacyOf } from '../../account/backup'
import { scoreOf } from '../../intensificacion/engine/check'
import { normalizeCiclo, cicloDoc } from '../../account/cicloLogic'
import { db, toDate, userRef, newEvent, event } from './base.js'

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

// Aperturas de «Tu año»: un documento por alumno y año, con cuántas veces lo abrió y la última.
export const registrarAperturaAnio = (uid, anio) => setDoc(doc(db, 'vistasAnio', `${anio}_${uid}`), { anio: String(anio), uid, veces: increment(1), at: serverTimestamp() }, { merge: true })
export const listVistasAnio = async () => (await getDocs(collection(db, 'vistasAnio'))).docs.map((d) => { const v = d.data(); return { uid: v.uid, anio: v.anio, veces: v.veces, at: toDate(v.at) } })
