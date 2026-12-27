// Consultas, trabajos, calendario, avisos, material y pendientes.
import { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, query, where, serverTimestamp } from 'firebase/firestore'
import { emptyCalendar } from '../../cursos/calendarioLogic'
import { toDocData } from '../../cursos/materialLogic'
import { auth, db, toDate } from './base.js'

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
