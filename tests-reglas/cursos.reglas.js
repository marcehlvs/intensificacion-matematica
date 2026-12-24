// Reglas de Firestore con el emulador: todo lo que existe además de roles (ver roles.reglas.js).
// Corren en tu computadora (necesitan Java):  npm run test:reglas
//
// Cada colección se prueba con las mismas cuentas:
//   docente   (admins/docente)            alu1 y alu2: alumnos de 1.º A        alu3: alumna de 2.º A
//   prueba    (pruebas/prueba, 1.º A)      sinperfil: cuenta verificada sin perfil
// y con «sin sesión» y «sin email verificado». Las consultas de lectura son las mismas que hace la app
// (src/firebase/backend.js), porque Firestore solo deja listar si la consulta ya pide lo que la regla exige.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, collectionGroup, query, where,
  serverTimestamp, Timestamp,
} from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const unverified = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: false }).firestore()
const anon = () => env.unauthenticatedContext().firestore()
const seed = (fn) => env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore()))
const open = (tools) => seed((db) => setDoc(doc(db, 'config/herramientas'), tools)) // abre herramientas a los alumnos
const day = Timestamp.fromDate(new Date('2026-12-20T12:00:00Z'))

const profile = (name, course, section) => ({ name, email: 'a@x.com', course, section, visits: 1, pdfClicks: 0, createdAt: day, lastVisitAt: day })

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-cursos', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await seed(async (db) => {
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'pruebas/prueba'), { rol: 'prueba' })
    await setDoc(doc(db, 'users/prueba'), profile('Prueba', '1', 'A'))
    await setDoc(doc(db, 'users/alu1'), profile('Alumno Uno', '1', 'A'))
    await setDoc(doc(db, 'users/alu2'), profile('Alumno Dos', '1', 'A'))
    await setDoc(doc(db, 'users/alu3'), profile('Alumna Tres', '2', 'A'))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('herramientas cerradas a los alumnos (config/herramientas)', () => {
  const consulta = (extra = {}) => ({ uid: 'alu1', name: 'Alumno Uno', group: '1-A', subject: 'Ecuaciones', text: 'No entiendo', answer: null, answeredAt: null, at: serverTimestamp(), ...extra })
  const entrega = (extra = {}) => ({ task: 't1', group: '1-A', uid: 'alu1', name: 'Alumno Uno', text: 'Mi respuesta', link: '', at: serverTimestamp(), feedback: null, feedbackAt: null, ...extra })
  beforeEach(() => seed((db) => setDoc(doc(db, 'trabajos/t1'), { group: '1-A', title: 'TP', text: 'Resolvé', due: day, at: day })))

  it('sin el documento, el alumno no crea consultas ni entregas', async () => {
    await assertFails(setDoc(doc(as('alu1'), 'consultas/c1'), consulta()))
    await assertFails(setDoc(doc(as('alu1'), 'entregas/t1_alu1'), entrega()))
  })
  it('con la herramienta en false tampoco', async () => {
    await open({ consultas: false, entregas: false })
    await assertFails(setDoc(doc(as('alu1'), 'consultas/c1'), consulta()))
    await assertFails(setDoc(doc(as('alu1'), 'entregas/t1_alu1'), entrega()))
  })
  it('abrir una no abre la otra', async () => {
    await open({ consultas: true, entregas: false })
    await assertSucceeds(setDoc(doc(as('alu1'), 'consultas/c1'), consulta()))
    await assertFails(setDoc(doc(as('alu1'), 'entregas/t1_alu1'), entrega()))
  })
  it('abierta, el alumno entrega y después cambia su entrega', async () => {
    await open({ entregas: true })
    await assertSucceeds(setDoc(doc(as('alu1'), 'entregas/t1_alu1'), entrega()))
    await assertSucceeds(updateDoc(doc(as('alu1'), 'entregas/t1_alu1'), { text: 'Corregida', link: '', at: serverTimestamp() }))
  })
  it('si se cierra de nuevo, el alumno ya no cambia su entrega', async () => {
    await open({ entregas: true })
    await assertSucceeds(setDoc(doc(as('alu1'), 'entregas/t1_alu1'), entrega()))
    await open({ entregas: false })
    await assertFails(updateDoc(doc(as('alu1'), 'entregas/t1_alu1'), { text: 'Otra', link: '', at: serverTimestamp() }))
  })
  it('la cuenta de prueba las usa aunque estén cerradas', async () => {
    await assertSucceeds(setDoc(doc(as('prueba'), 'consultas/c1'), consulta({ uid: 'prueba', name: 'Prueba' })))
    await assertSucceeds(setDoc(doc(as('prueba'), 'entregas/t1_prueba'), entrega({ uid: 'prueba', name: 'Prueba' })))
  })
  it('el docente las usa siempre (responde y devuelve)', async () => {
    await seed((db) => setDoc(doc(db, 'consultas/c1'), consulta({ at: day })))
    await assertSucceeds(updateDoc(doc(as('docente'), 'consultas/c1'), { answer: 'Mirá el apunte', answeredAt: serverTimestamp() }))
  })
  it('solo el docente cambia el documento de herramientas, y solo con valores verdaderos o falsos', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'config/herramientas'), { consultas: true, entregas: false, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('docente'), 'config/herramientas'), { consultas: 'si', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('docente'), 'config/herramientas'), { consultas: true, material: true, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'config/herramientas'), { consultas: true, entregas: true, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('prueba'), 'config/herramientas'), { consultas: true, entregas: true, updatedAt: serverTimestamp() }))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('consultas', () => {
  const consulta = (extra = {}) => ({ uid: 'alu1', name: 'Alumno Uno', group: '1-A', subject: 'Ecuaciones', text: 'No entiendo', answer: null, answeredAt: null, at: serverTimestamp(), ...extra })
  beforeEach(async () => {
    await open({ consultas: true })
    await seed(async (db) => {
      await setDoc(doc(db, 'consultas/de-alu1'), consulta({ at: day }))
      await setDoc(doc(db, 'consultas/de-alu2'), consulta({ uid: 'alu2', name: 'Alumno Dos', at: day }))
      await setDoc(doc(db, 'consultas/respondida'), consulta({ answer: 'Hecho', answeredAt: day, at: day }))
    })
  })

  it('el alumno crea la suya con su nombre y su curso reales', async () => {
    await assertSucceeds(setDoc(doc(as('alu1'), 'consultas/nueva'), consulta()))
  })
  it('no crea una a nombre de otro, con otro curso o nombre, ni con campos de más o vacía', async () => {
    await assertFails(setDoc(doc(as('alu1'), 'consultas/n1'), consulta({ uid: 'alu2' })))
    await assertFails(setDoc(doc(as('alu1'), 'consultas/n2'), consulta({ name: 'Otro Nombre' })))
    await assertFails(setDoc(doc(as('alu1'), 'consultas/n3'), consulta({ group: '2-A' })))
    await assertFails(setDoc(doc(as('alu1'), 'consultas/n4'), consulta({ extra: 1 })))
    await assertFails(setDoc(doc(as('alu1'), 'consultas/n5'), consulta({ text: '' })))
    await assertFails(setDoc(doc(as('alu1'), 'consultas/n6'), consulta({ answer: 'ya respondida' })))
  })
  it('sin email verificado o sin sesión no crea', async () => {
    await assertFails(setDoc(doc(unverified('alu1'), 'consultas/n1'), consulta()))
    await assertFails(setDoc(doc(anon(), 'consultas/n2'), consulta()))
  })
  it('lee solo las suyas: la consulta que la app hace (por su uid) sí, la de otro y la lista completa no', async () => {
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'consultas'), where('uid', '==', 'alu1'))))
    await assertSucceeds(getDoc(doc(as('alu1'), 'consultas/de-alu1')))
    await assertFails(getDoc(doc(as('alu1'), 'consultas/de-alu2')))
    await assertFails(getDocs(query(collection(as('alu1'), 'consultas'), where('uid', '==', 'alu2'))))
    await assertFails(getDocs(collection(as('alu1'), 'consultas')))
  })
  it('el alumno no responde ni edita; solo borra las suyas sin respuesta', async () => {
    await assertFails(updateDoc(doc(as('alu1'), 'consultas/de-alu1'), { answer: 'Me respondo', answeredAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('alu1'), 'consultas/de-alu1'), { text: 'Cambiada' }))
    await assertFails(deleteDoc(doc(as('alu1'), 'consultas/de-alu2')))
    await assertFails(deleteDoc(doc(as('alu1'), 'consultas/respondida')))
    await assertSucceeds(deleteDoc(doc(as('alu1'), 'consultas/de-alu1')))
  })
  it('el docente las lee todas, responde solo con respuesta y hora, y las borra', async () => {
    await assertSucceeds(getDocs(collection(as('docente'), 'consultas')))
    await assertSucceeds(updateDoc(doc(as('docente'), 'consultas/de-alu2'), { answer: 'Mirá el apunte', answeredAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('docente'), 'consultas/de-alu1'), { answer: '', answeredAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('docente'), 'consultas/de-alu1'), { text: 'Reescrita', answer: 'x', answeredAt: serverTimestamp() }))
    await assertSucceeds(deleteDoc(doc(as('docente'), 'consultas/respondida')))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('trabajos y entregas', () => {
  const trabajo = (extra = {}) => ({ group: '1-A', title: 'TP 1', text: 'Resolvé', due: day, at: serverTimestamp(), ...extra })
  const entrega = (extra = {}) => ({ task: 't1', group: '1-A', uid: 'alu1', name: 'Alumno Uno', text: 'Mi respuesta', link: '', at: serverTimestamp(), feedback: null, feedbackAt: null, ...extra })
  beforeEach(async () => {
    await open({ entregas: true })
    await seed(async (db) => {
      await setDoc(doc(db, 'trabajos/t1'), { group: '1-A', title: 'TP 1', text: 'Resolvé', due: day, at: day })
      await setDoc(doc(db, 'trabajos/t2'), { group: '2-A', title: 'TP 2', text: 'Resolvé', due: day, at: day })
      await setDoc(doc(db, 'entregas/t1_alu2'), entrega({ uid: 'alu2', name: 'Alumno Dos', at: day }))
      await setDoc(doc(db, 'entregas/t1_alu1'), entrega({ at: day, feedback: 'Bien', feedbackAt: day }))
    })
  })

  it('el docente publica y borra consignas; el alumno no', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'trabajos/nuevo'), trabajo()))
    await assertFails(setDoc(doc(as('alu1'), 'trabajos/nuevo2'), trabajo()))
    await assertFails(deleteDoc(doc(as('alu1'), 'trabajos/t1')))
    await assertSucceeds(deleteDoc(doc(as('docente'), 'trabajos/t2')))
  })
  it('el alumno lee las consignas de su curso (la consulta de la app), no las de otro curso', async () => {
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'trabajos'), where('group', '==', '1-A'))))
    await assertSucceeds(getDoc(doc(as('alu1'), 'trabajos/t1')))
    await assertFails(getDoc(doc(as('alu1'), 'trabajos/t2')))
    await assertFails(getDocs(query(collection(as('alu1'), 'trabajos'), where('group', '==', '2-A'))))
  })
  it('sin perfil o sin sesión no lee consignas', async () => {
    await assertFails(getDoc(doc(as('sinperfil'), 'trabajos/t1')))
    await assertFails(getDoc(doc(anon(), 'trabajos/t1')))
  })
  it('el alumno entrega una vez por trabajo con su identificador, su nombre y su curso', async () => {
    await assertSucceeds(setDoc(doc(as('alu3'), 'entregas/t2_alu3'), entrega({ task: 't2', group: '2-A', uid: 'alu3', name: 'Alumna Tres' })))
  })
  it('no entrega a nombre de otro, con otro identificador, a un trabajo de otro curso, sin contenido o con un enlace que no es https', async () => {
    await assertFails(setDoc(doc(as('alu1'), 'entregas/t2_alu1'), entrega({ task: 't2' }))) // trabajo de 2.º A
    await assertFails(setDoc(doc(as('alu3'), 'entregas/t1_alu3'), entrega({ uid: 'alu3', name: 'Alumna Tres', group: '2-A' })))
    await assertFails(setDoc(doc(as('alu3'), 'entregas/cualquiera'), entrega({ task: 't2', group: '2-A', uid: 'alu3', name: 'Alumna Tres' })))
    await assertFails(setDoc(doc(as('alu3'), 'entregas/t2_alu2'), entrega({ task: 't2', group: '2-A', uid: 'alu2', name: 'Alumno Dos' })))
    await assertFails(setDoc(doc(as('alu3'), 'entregas/t2_alu3'), entrega({ task: 't2', group: '2-A', uid: 'alu3', name: 'Alumna Tres', text: '', link: '' })))
    await assertFails(setDoc(doc(as('alu3'), 'entregas/t2_alu3'), entrega({ task: 't2', group: '2-A', uid: 'alu3', name: 'Alumna Tres', link: 'http://sitio.com' })))
    await assertFails(setDoc(doc(as('alu3'), 'entregas/t2_alu3'), entrega({ task: 't2', group: '2-A', uid: 'alu3', name: 'Alumna Tres', feedback: 'Aprobado', feedbackAt: serverTimestamp() })))
  })
  it('puede cambiar su entrega mientras no tenga devolución, y después no', async () => {
    await assertSucceeds(updateDoc(doc(as('alu2'), 'entregas/t1_alu2'), { text: 'Corregida', link: '', at: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('alu1'), 'entregas/t1_alu1'), { text: 'Tarde', link: '', at: serverTimestamp() })) // ya devuelta
    await assertFails(updateDoc(doc(as('alu2'), 'entregas/t1_alu2'), { feedback: 'Me pongo diez', feedbackAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('alu1'), 'entregas/t1_alu2'), { text: 'Pisada', link: '', at: serverTimestamp() }))
  })
  it('lee solo la suya; el docente las lee todas', async () => {
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'entregas'), where('uid', '==', 'alu1'))))
    await assertFails(getDoc(doc(as('alu1'), 'entregas/t1_alu2')))
    await assertFails(getDocs(collection(as('alu1'), 'entregas')))
    await assertSucceeds(getDocs(query(collection(as('docente'), 'entregas'), where('task', '==', 't1'))))
  })
  it('el docente devuelve con comentario y hora, y no toca lo que escribió el alumno', async () => {
    await assertSucceeds(updateDoc(doc(as('docente'), 'entregas/t1_alu2'), { feedback: 'Muy bien', feedbackAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('docente'), 'entregas/t1_alu2'), { text: 'Reescrita por el docente', feedback: 'x', feedbackAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('docente'), 'entregas/t1_alu2'), { feedback: '', feedbackAt: serverTimestamp() }))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('asistencia', () => {
  const falta = (extra = {}) => ({ group: '1-A', date: '2026-12-01', uid: 'alu1', name: 'Alumno Uno', status: 'P', reason: '', at: serverTimestamp(), ...extra })
  const id = '1-A_2026-12-01_alu1'
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, `asistencia/${id}`), falta({ at: day }))
    await setDoc(doc(db, 'asistencia/1-A_2026-12-01_alu2'), falta({ uid: 'alu2', name: 'Alumno Dos', at: day }))
  }))

  it('el docente carga y corrige; el alumno no escribe ni borra', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'asistencia/1-A_2026-12-02_alu1'), falta({ date: '2026-12-02' })))
    await assertSucceeds(setDoc(doc(as('docente'), `asistencia/${id}`), falta({ status: 'A', reason: 'Enfermo' })))
    await assertFails(setDoc(doc(as('alu1'), 'asistencia/1-A_2026-12-03_alu1'), falta({ date: '2026-12-03' })))
    await assertFails(updateDoc(doc(as('alu1'), `asistencia/${id}`), { status: 'P' }))
    await assertFails(deleteDoc(doc(as('alu1'), `asistencia/${id}`)))
  })
  it('el estado y el motivo tienen que ser coherentes', async () => {
    const d = (date, extra) => setDoc(doc(as('docente'), `asistencia/1-A_${date}_alu1`), falta({ date, ...extra }))
    await assertSucceeds(d('2026-12-04', { status: 'J', reason: 'Turno médico' }))
    await assertFails(d('2026-12-05', { status: 'J', reason: '' })) // justificado sin motivo
    await assertFails(d('2026-12-06', { status: 'P', reason: 'No corresponde' })) // presente con motivo
    await assertFails(d('2026-12-07', { status: 'X' })) // estado que no existe
  })
  it('el curso, la fecha y el identificador tienen que ser válidos y coincidir', async () => {
    await assertFails(setDoc(doc(as('docente'), 'asistencia/4-A_2026-12-01_alu1'), falta({ group: '4-A' })))
    await assertFails(setDoc(doc(as('docente'), 'asistencia/1-A_01-12-2026_alu1'), falta({ date: '01-12-2026' })))
    await assertFails(setDoc(doc(as('docente'), 'asistencia/cualquiera'), falta()))
    await assertFails(setDoc(doc(as('docente'), `asistencia/${id}`), falta({ extra: 1 })))
  })
  it('el alumno lee solo la suya (la consulta de la app); el docente, por curso', async () => {
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'asistencia'), where('uid', '==', 'alu1'))))
    await assertSucceeds(getDoc(doc(as('alu1'), `asistencia/${id}`)))
    await assertFails(getDoc(doc(as('alu1'), 'asistencia/1-A_2026-12-01_alu2')))
    await assertFails(getDocs(query(collection(as('alu1'), 'asistencia'), where('group', '==', '1-A'))))
    await assertSucceeds(getDocs(query(collection(as('docente'), 'asistencia'), where('group', '==', '1-A'))))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('calificaciones (notas del curso)', () => {
  const term = (extra = {}) => ({ g: [7, 8], manual: null, prelim: 'TEA', inten: null, ...extra })
  const notas = (extra = {}) => ({
    year: '2026', group: '1-A', subject: 'matematica', uid: 'alu1', name: 'Alumno Uno', tipo: 'C',
    t1: term(), t2: term({ g: [], prelim: null }), dic: null, feb: null, finalManual: null, published: false, at: serverTimestamp(), ...extra,
  })
  const id = '2026_1-A_matematica_alu1'
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, `calificaciones/${id}`), notas({ at: day })) // sin publicar
    await setDoc(doc(db, 'calificaciones/2025_1-A_matematica_alu1'), notas({ year: '2025', published: true, at: day })) // publicada
    await setDoc(doc(db, 'calificaciones/2025_1-A_matematica_alu2'), notas({ year: '2025', uid: 'alu2', name: 'Alumno Dos', published: true, at: day }))
  }))

  it('el docente las carga, las corrige y las publica', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'calificaciones/2026_1-A_matematica_alu2'), notas({ uid: 'alu2', name: 'Alumno Dos' })))
    await assertSucceeds(setDoc(doc(as('docente'), `calificaciones/${id}`), notas({ published: true })))
  })
  it('rechaza notas fuera de rango, otra materia, otro curso, campos de más o un identificador que no coincide', async () => {
    const d = (docId, data) => setDoc(doc(as('docente'), `calificaciones/${docId}`), data)
    await assertFails(d(id, notas({ t1: term({ manual: 11 }) })))
    await assertFails(d(id, notas({ dic: -1 })))
    await assertFails(d(id, notas({ t1: term({ prelim: 'TXX' }) })))
    await assertFails(d('2026_1-A_lengua_alu1', notas({ subject: 'lengua' })))
    await assertFails(d('2026_4-A_matematica_alu1', notas({ group: '4-A' })))
    await assertFails(d(id, notas({ extra: 1 })))
    await assertFails(d('cualquiera', notas()))
    await assertFails(d(id, notas({ obs1: 'x'.repeat(151) })))
  })
  it('el alumno no escribe, ni siquiera para publicarse las notas', async () => {
    await assertFails(setDoc(doc(as('alu1'), `calificaciones/${id}`), notas({ published: true })))
    await assertFails(updateDoc(doc(as('alu1'), `calificaciones/${id}`), { published: true }))
    await assertFails(deleteDoc(doc(as('alu1'), `calificaciones/${id}`)))
  })
  it('el alumno lee solo las suyas y solo las publicadas', async () => {
    await assertFails(getDoc(doc(as('alu1'), `calificaciones/${id}`))) // sin publicar
    await assertSucceeds(getDoc(doc(as('alu1'), 'calificaciones/2025_1-A_matematica_alu1')))
    await assertFails(getDoc(doc(as('alu1'), 'calificaciones/2025_1-A_matematica_alu2'))) // de otro
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'calificaciones'), where('uid', '==', 'alu1'), where('published', '==', true))))
    await assertFails(getDocs(query(collection(as('alu1'), 'calificaciones'), where('uid', '==', 'alu1')))) // podría traer sin publicar
    await assertFails(getDocs(query(collection(as('alu1'), 'calificaciones'), where('group', '==', '1-A'))))
  })
  it('el docente las ve todas, publicadas o no', async () => {
    await assertSucceeds(getDocs(query(collection(as('docente'), 'calificaciones'), where('group', '==', '1-A'))))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('materias pendientes', () => {
  const pend = (extra = {}) => ({ uid: 'alu1', name: 'Alumno Uno', year: '1', approvedOn: '', note: '', at: serverTimestamp(), ...extra })
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, 'pendientes/alu1_1'), pend({ at: day }))
    await setDoc(doc(db, 'pendientes/alu2_1'), pend({ uid: 'alu2', name: 'Alumno Dos', at: day }))
  }))

  it('las escribe solo el docente', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'pendientes/alu1_2'), pend({ year: '2' })))
    await assertSucceeds(setDoc(doc(as('docente'), 'pendientes/alu1_1'), pend({ approvedOn: '2026-12-10' })))
    await assertFails(setDoc(doc(as('alu1'), 'pendientes/alu1_3'), pend({ year: '3' })))
    await assertFails(updateDoc(doc(as('alu1'), 'pendientes/alu1_1'), { approvedOn: '2026-12-10' }))
    await assertFails(deleteDoc(doc(as('alu1'), 'pendientes/alu1_1')))
  })
  it('rechaza un año que no existe, una fecha mal escrita o un identificador que no coincide', async () => {
    await assertFails(setDoc(doc(as('docente'), 'pendientes/alu1_7'), pend({ year: '7' })))
    await assertFails(setDoc(doc(as('docente'), 'pendientes/alu1_1'), pend({ approvedOn: '10/12/2026' })))
    await assertFails(setDoc(doc(as('docente'), 'pendientes/cualquiera'), pend()))
  })
  it('el alumno lee solo las suyas', async () => {
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'pendientes'), where('uid', '==', 'alu1'))))
    await assertFails(getDoc(doc(as('alu1'), 'pendientes/alu2_1')))
    await assertFails(getDocs(collection(as('alu1'), 'pendientes')))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('lecturas de avisos', () => {
  const aviso = (extra = {}) => ({ scope: 'all', type: 'aviso', title: 'Hola', text: 'Texto', date: '', active: true, at: day, ...extra })
  const lectura = (extra = {}) => ({ notice: 'general', uid: 'alu1', group: '1-A', at: serverTimestamp(), ...extra })
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, 'avisos/general'), aviso())
    await setDoc(doc(db, 'avisos/de-1a'), aviso({ scope: '1-A' }))
    await setDoc(doc(db, 'avisos/de-2a'), aviso({ scope: '2-A' }))
    await setDoc(doc(db, 'avisos/oculto'), aviso({ active: false }))
  }))

  it('con el candado «lecturas» cerrado, el alumno no marca; la cuenta de prueba sí', async () => {
    await assertFails(setDoc(doc(as('alu1'), 'lecturas/general_alu1'), lectura()))
    await assertSucceeds(setDoc(doc(as('prueba'), 'lecturas/general_prueba'), lectura({ uid: 'prueba' })))
  })
  describe('con el candado abierto', () => {
    beforeEach(() => open({ lecturas: true }))
    it('el alumno marca un aviso general o de su curso, una sola vez', async () => {
      await assertSucceeds(setDoc(doc(as('alu1'), 'lecturas/general_alu1'), lectura()))
      await assertSucceeds(setDoc(doc(as('alu1'), 'lecturas/de-1a_alu1'), lectura({ notice: 'de-1a' })))
      await assertFails(updateDoc(doc(as('alu1'), 'lecturas/general_alu1'), { at: serverTimestamp() }))
      await assertFails(deleteDoc(doc(as('alu1'), 'lecturas/general_alu1')))
    })
    it('no marca avisos de otro curso, ocultos, a nombre de otro, con otro id ni con campos de más', async () => {
      await assertFails(setDoc(doc(as('alu1'), 'lecturas/de-2a_alu1'), lectura({ notice: 'de-2a' })))
      await assertFails(setDoc(doc(as('alu1'), 'lecturas/oculto_alu1'), lectura({ notice: 'oculto' })))
      await assertFails(setDoc(doc(as('alu1'), 'lecturas/general_alu2'), lectura({ uid: 'alu2' })))
      await assertFails(setDoc(doc(as('alu1'), 'lecturas/cualquiera'), lectura()))
      await assertFails(setDoc(doc(as('alu1'), 'lecturas/general_alu1'), lectura({ group: '2-A' })))
      await assertFails(setDoc(doc(as('alu1'), 'lecturas/general_alu1'), lectura({ extra: 1 })))
      await assertFails(setDoc(doc(as('alu1'), 'lecturas/general_alu1'), lectura({ at: day })))
      await assertFails(setDoc(doc(unverified('alu1'), 'lecturas/general_alu1'), lectura()))
      await assertFails(setDoc(doc(anon(), 'lecturas/general_alu1'), lectura()))
    })
    it('el alumno lee solo las suyas; el docente lee las de un curso y las borra', async () => {
      await seed(async (db) => {
        await setDoc(doc(db, 'lecturas/general_alu1'), lectura({ at: day }))
        await setDoc(doc(db, 'lecturas/general_alu2'), lectura({ uid: 'alu2', at: day }))
      })
      await assertSucceeds(getDocs(query(collection(as('alu1'), 'lecturas'), where('uid', '==', 'alu1'))))
      await assertFails(getDocs(query(collection(as('alu1'), 'lecturas'), where('group', '==', '1-A'))))
      await assertFails(getDoc(doc(as('alu1'), 'lecturas/general_alu2')))
      await assertSucceeds(getDocs(query(collection(as('docente'), 'lecturas'), where('group', '==', '1-A'))))
      await assertSucceeds(getDocs(query(collection(as('docente'), 'lecturas'), where('notice', '==', 'general'))))
      await assertSucceeds(deleteDoc(doc(as('docente'), 'lecturas/general_alu1')))
      await assertFails(setDoc(doc(as('docente'), 'lecturas/general_alu3'), lectura({ uid: 'alu3' })))
    })
  })
})

describe('avisos', () => {
  const aviso = (extra = {}) => ({ scope: 'all', type: 'aviso', title: 'Hola', text: 'Texto', date: '', active: true, at: serverTimestamp(), ...extra })
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, 'avisos/general'), aviso({ at: day }))
    await setDoc(doc(db, 'avisos/de-1a'), aviso({ scope: '1-A', at: day }))
    await setDoc(doc(db, 'avisos/de-2a'), aviso({ scope: '2-A', at: day }))
    await setDoc(doc(db, 'avisos/oculto'), aviso({ active: false, at: day }))
  }))

  it('el docente los publica, edita y borra; el alumno no', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'avisos/nuevo'), aviso({ scope: '3-A' })))
    await assertSucceeds(setDoc(doc(as('docente'), 'avisos/cal'), aviso({ type: 'calendario', date: '2026-12-20' })))
    await assertFails(setDoc(doc(as('alu1'), 'avisos/nuevo2'), aviso()))
    await assertFails(updateDoc(doc(as('alu1'), 'avisos/general'), { text: 'Cambiado' }))
    await assertFails(deleteDoc(doc(as('alu1'), 'avisos/general')))
  })
  it('rechaza un curso que no existe, un calendario sin fecha o una fecha en un aviso común', async () => {
    await assertFails(setDoc(doc(as('docente'), 'avisos/n1'), aviso({ scope: '4-A' })))
    await assertFails(setDoc(doc(as('docente'), 'avisos/n2'), aviso({ type: 'calendario', date: '' })))
    await assertFails(setDoc(doc(as('docente'), 'avisos/n3'), aviso({ date: '2026-12-20' })))
    await assertFails(setDoc(doc(as('docente'), 'avisos/n4'), aviso({ type: 'otro' })))
  })
  it('el alumno ve los activos generales y los de su curso (las consultas de la app), no los de otro curso ni los ocultos', async () => {
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'avisos'), where('scope', '==', 'all'), where('active', '==', true))))
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'avisos'), where('scope', '==', '1-A'), where('active', '==', true))))
    await assertSucceeds(getDoc(doc(as('alu1'), 'avisos/general')))
    await assertFails(getDoc(doc(as('alu1'), 'avisos/de-2a')))
    await assertFails(getDoc(doc(as('alu1'), 'avisos/oculto')))
    await assertFails(getDocs(query(collection(as('alu1'), 'avisos'), where('scope', '==', '2-A'), where('active', '==', true))))
    await assertFails(getDocs(collection(as('alu1'), 'avisos')))
  })
  it('sin sesión o sin email verificado no ve nada', async () => {
    await assertFails(getDoc(doc(anon(), 'avisos/general')))
    await assertFails(getDoc(doc(unverified('alu1'), 'avisos/general')))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('material del curso', () => {
  const material = (extra = {}) => ({ groups: ['1-A'], visible: ['1-A'], type: 'apunte', title: 'Apunte', text: '', link: 'https://drive.google.com/x', active: true, at: serverTimestamp(), ...extra })
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, 'material/de-1a'), material({ at: day }))
    await setDoc(doc(db, 'material/de-2a'), material({ groups: ['2-A'], visible: ['2-A'], at: day }))
    await setDoc(doc(db, 'material/oculto'), material({ active: false, visible: [], at: day }))
  }))

  it('el docente lo publica, lo oculta y lo borra; el alumno no', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'material/nuevo'), material({ groups: ['1-A', '2-A'], visible: ['1-A', '2-A'] })))
    await assertSucceeds(setDoc(doc(as('docente'), 'material/de-1a'), material({ active: false, visible: [] })))
    await assertFails(setDoc(doc(as('alu1'), 'material/n1'), material()))
    await assertFails(deleteDoc(doc(as('alu1'), 'material/de-1a')))
  })
  it('rechaza enlaces que no son https, un curso que no existe, o «visible» que no coincide con lo activo', async () => {
    await assertFails(setDoc(doc(as('docente'), 'material/n1'), material({ link: 'http://sitio.com' })))
    await assertFails(setDoc(doc(as('docente'), 'material/n2'), material({ link: 'javascript:alert(1)' })))
    await assertFails(setDoc(doc(as('docente'), 'material/n3'), material({ groups: ['4-A'], visible: ['4-A'] })))
    await assertFails(setDoc(doc(as('docente'), 'material/n4'), material({ visible: [] }))) // activo pero sin visible
    await assertFails(setDoc(doc(as('docente'), 'material/n5'), material({ active: false }))) // oculto pero con visible
    await assertFails(setDoc(doc(as('docente'), 'material/n6'), material({ type: 'examen' })))
  })
  it('el alumno ve solo lo visible de su curso (la consulta de la app)', async () => {
    await assertSucceeds(getDocs(query(collection(as('alu1'), 'material'), where('visible', 'array-contains', '1-A'))))
    await assertSucceeds(getDoc(doc(as('alu1'), 'material/de-1a')))
    await assertFails(getDoc(doc(as('alu1'), 'material/de-2a')))
    await assertFails(getDoc(doc(as('alu1'), 'material/oculto')))
    await assertFails(getDocs(query(collection(as('alu1'), 'material'), where('visible', 'array-contains', '2-A'))))
    await assertFails(getDocs(collection(as('alu1'), 'material')))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('calendario y configuración', () => {
  const rango = (from, to) => ({ from, to })
  const calendario = (extra = {}) => ({ year: '2026', t1: rango('2026-03-02', '2026-07-17'), t2: rango('2026-08-03', '2026-12-18'), holidays: [], updatedAt: serverTimestamp(), ...extra })

  it('el calendario lo escribe solo el docente y lo lee cualquier cuenta verificada', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'calendario/2026'), calendario()))
    await assertFails(setDoc(doc(as('alu1'), 'calendario/2026'), calendario()))
    await seed((db) => setDoc(doc(db, 'calendario/2026'), { year: '2026' }))
    await assertSucceeds(getDoc(doc(as('alu1'), 'calendario/2026')))
    await assertFails(getDoc(doc(unverified('alu1'), 'calendario/2026')))
    await assertFails(getDoc(doc(anon(), 'calendario/2026')))
  })
  it('el calendario rechaza un año distinto del identificador, fechas mal escritas o demasiados feriados', async () => {
    await assertFails(setDoc(doc(as('docente'), 'calendario/2026'), calendario({ year: '2027' })))
    await assertFails(setDoc(doc(as('docente'), 'calendario/2026'), calendario({ t1: rango('2/3/2026', '2026-07-17') })))
    await assertFails(setDoc(doc(as('docente'), 'calendario/2026'), calendario({ holidays: new Array(81).fill({ date: '2026-05-01', name: 'x' }) })))
    await assertFails(setDoc(doc(as('docente'), 'calendario/dos-mil'), calendario({ year: 'dos-mil' })))
  })
  it('la configuración la lee cualquier cuenta verificada y solo el docente escribe los documentos que existen', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'config/ocultos'), { ids: ['a'], updatedAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('docente'), 'config/escuela'), { school: 'E.E.S.T. N.º 7', district: 'Quilmes', shift: 'Mañana', updatedAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('docente'), 'config/actividades'), { cursos: { '1-A': [] }, updatedAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('docente'), 'config/aventura'), { activo: true, updatedAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('docente'), 'config/aventura'), { activo: false, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('docente'), 'config/aventura'), { activo: 'si', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('docente'), 'config/aventura'), { activo: true, extra: 1, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'config/aventura'), { activo: true, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('prueba'), 'config/aventura'), { activo: true, updatedAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('docente'), 'config/tuAnio'), { activo: true, updatedAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('docente'), 'config/tuAnio'), { activo: false, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('docente'), 'config/tuAnio'), { activo: 'si', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('docente'), 'config/tuAnio'), { activo: true, extra: 1, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'config/tuAnio'), { activo: true, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('prueba'), 'config/tuAnio'), { activo: true, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('docente'), 'config/inventado'), { x: 1, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'config/ocultos'), { ids: [], updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'config/escuela'), { school: 'Mía', district: 'x', shift: 'x', updatedAt: serverTimestamp() }))
    await seed((db) => setDoc(doc(db, 'config/ocultos'), { ids: [] }))
    await assertSucceeds(getDoc(doc(as('alu1'), 'config/ocultos')))
    await assertFails(getDoc(doc(anon(), 'config/ocultos')))
    await seed((db) => setDoc(doc(db, 'config/aventura'), { activo: true }))
    await assertSucceeds(getDoc(doc(as('alu1'), 'config/aventura')))
    await assertFails(getDoc(doc(anon(), 'config/aventura')))
    await seed((db) => setDoc(doc(db, 'config/tuAnio'), { activo: true }))
    await assertSucceeds(getDoc(doc(as('alu1'), 'config/tuAnio')))
    await assertFails(getDoc(doc(anon(), 'config/tuAnio')))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('Examen 2 (privado) y lista de alumnos esperados (padron)', () => {
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, 'privado/e2-1a'), { released: true, audience: ['1-A'], title: 'Examen 2' })
    await setDoc(doc(db, 'privado/e2-cerrado'), { released: false, audience: ['1-A'], title: 'Examen 2' })
    await setDoc(doc(db, 'privado/e2-2a'), { released: true, audience: ['2-A'], title: 'Examen 2' })
    await setDoc(doc(db, 'padron/a@x.com'), { email: 'a@x.com', name: 'Alumno' })
  }))

  it('el alumno abre el Examen 2 solo si el docente lo habilitó para su curso', async () => {
    await assertSucceeds(getDoc(doc(as('alu1'), 'privado/e2-1a')))
    await assertFails(getDoc(doc(as('alu1'), 'privado/e2-cerrado')))
    await assertFails(getDoc(doc(as('alu1'), 'privado/e2-2a')))
  })
  it('el alumno no lista ni escribe el material privado; el docente sí', async () => {
    await assertFails(getDocs(collection(as('alu1'), 'privado')))
    await assertFails(setDoc(doc(as('alu1'), 'privado/mio'), { released: true, audience: ['1-A'] }))
    await assertFails(updateDoc(doc(as('alu1'), 'privado/e2-cerrado'), { released: true }))
    await assertSucceeds(getDocs(collection(as('docente'), 'privado')))
    await assertSucceeds(updateDoc(doc(as('docente'), 'privado/e2-cerrado'), { released: true }))
  })
  it('sin sesión o sin email verificado no abre nada', async () => {
    await assertFails(getDoc(doc(anon(), 'privado/e2-1a')))
    await assertFails(getDoc(doc(unverified('alu1'), 'privado/e2-1a')))
    await assertFails(getDoc(doc(as('sinperfil'), 'privado/e2-1a')))
  })
  it('la lista de alumnos esperados es solo del docente', async () => {
    await assertFails(getDocs(collection(as('alu1'), 'padron')))
    await assertFails(setDoc(doc(as('alu1'), 'padron/b@x.com'), { email: 'b@x.com' }))
    await assertSucceeds(getDocs(collection(as('docente'), 'padron')))
    await assertSucceeds(setDoc(doc(as('docente'), 'padron/b@x.com'), { email: 'b@x.com', name: 'B' }))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('perfil del alumno (users)', () => {
  const nuevo = (extra = {}) => ({ ...profile('Nuevo', '1', 'A'), email: 'nuevo@x.com', createdAt: serverTimestamp(), lastVisitAt: serverTimestamp(), estado: 'pendiente', ...extra })

  it('un alumno se registra con su propio email, en un curso que existe y con los contadores en cero', async () => {
    await assertSucceeds(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo()))
  })
  it('no se registra con otro email, en otro curso, con visitas de más ni a nombre de otro', async () => {
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo({ email: 'otro@x.com' })))
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo({ course: '4' })))
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo({ section: 'Z' })))
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo({ visits: 50 })))
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo({ name: '' })))
    await assertFails(setDoc(doc(as('nuevo'), 'users/alu1'), nuevo()))
    await assertFails(setDoc(doc(unverified('nuevo'), 'users/nuevo'), nuevo()))
  })
  it('un alumno nuevo nace pendiente: no puede registrarse ya aprobado ni sin estado', async () => {
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo({ estado: 'aprobado' })))
    const sinEstado = nuevo(); delete sinEstado.estado
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), sinEstado))
  })
  it('solo el docente aprueba: el alumno no cambia su estado, ni borrándolo', async () => {
    await assertSucceeds(setDoc(doc(as('nuevo'), 'users/nuevo'), nuevo()))
    await assertFails(updateDoc(doc(as('nuevo'), 'users/nuevo'), { estado: 'aprobado' }))
    await assertSucceeds(updateDoc(doc(as('docente'), 'users/nuevo'), { estado: 'aprobado' }))
    await assertFails(updateDoc(doc(as('docente'), 'users/nuevo'), { estado: 'otro' }))
    await assertFails(updateDoc(doc(as('nuevo'), 'users/nuevo'), { estado: 'pendiente' }))
  })
  it('un alumno pendiente no abre el Examen 2 aunque esté habilitado para su curso', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      await setDoc(doc(db, 'users/pend'), { ...profile('Pend', '1', 'A'), estado: 'pendiente' })
      await setDoc(doc(db, 'privado/e2-pend'), { released: true, audience: ['1-A'], title: 'Examen 2' })
    })
    await assertFails(getDoc(doc(as('pend'), 'privado/e2-pend')))
    await env.withSecurityRulesDisabled(async (ctx) => updateDoc(doc(ctx.firestore(), 'users/pend'), { estado: 'aprobado' }))
    await assertSucceeds(getDoc(doc(as('pend'), 'privado/e2-pend')))
  })
  it('el alumno cambia su nombre y suma una visita o un clic, pero no baja ni salta contadores', async () => {
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu1'), { name: 'Alumno Renombrado' }))
    await assertSucceeds(updateDoc(doc(as('alu1'), 'users/alu1'), { visits: 2, lastVisitAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(doc(as('alu1'), 'users/alu1'), { pdfClicks: 1 }))
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu1'), { visits: 9, lastVisitAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu1'), { visits: 0, lastVisitAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu1'), { pdfClicks: 7 }))
  })
  it('el alumno no lee ni cambia el perfil de otro, no lista y no borra el suyo', async () => {
    await assertSucceeds(getDoc(doc(as('alu1'), 'users/alu1')))
    await assertFails(getDoc(doc(as('alu1'), 'users/alu2')))
    await assertFails(getDocs(collection(as('alu1'), 'users')))
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu2'), { name: 'Pisado' }))
    await assertFails(deleteDoc(doc(as('alu1'), 'users/alu1')))
  })
  it('el docente cambia curso, sección y materias que intensifica, pero no valores inventados', async () => {
    await assertSucceeds(updateDoc(doc(as('docente'), 'users/alu1'), { course: '2', section: 'A' }))
    await assertSucceeds(updateDoc(doc(as('docente'), 'users/alu1'), { intensifica: ['2-A', '3-A'] }))
    await assertFails(updateDoc(doc(as('docente'), 'users/alu1'), { intensifica: ['9-Z'] }))
    await assertFails(updateDoc(doc(as('docente'), 'users/alu1'), { visits: 500 }))
    await assertFails(deleteDoc(doc(as('docente'), 'users/alu3'))) // primero la baja
    await assertSucceeds(updateDoc(doc(as('docente'), 'users/alu3'), { estado: 'baja' }))
    await assertSucceeds(deleteDoc(doc(as('docente'), 'users/alu3')))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('lo que guarda cada alumno en su cuenta (eventos, progreso, puntajes, respaldo, avatar)', () => {
  const evento = (extra = {}) => ({ type: 'ingreso', activity: 'general', label: 'Ingresó', at: serverTimestamp(), ...extra })
  const puntaje = (extra = {}) => ({ score: 80, ok: 8, total: 10, label: 'Examen 1', at: serverTimestamp(), seenAt: null, read: false, ...extra })
  const respaldo = (extra = {}) => ({ v: 'v1', state: '{}', won: [], best: 0, epoch: 0, updatedAt: serverTimestamp(), ...extra })

  it('eventos: el alumno registra los suyos con tipos válidos; no los edita ni escribe en la cuenta de otro', async () => {
    await assertSucceeds(setDoc(doc(as('alu1'), 'users/alu1/events/e1'), evento()))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/events/e2'), evento({ type: 'borrar' })))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu2/events/e3'), evento()))
    await seed((db) => setDoc(doc(db, 'users/alu1/events/e9'), evento({ at: day })))
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu1/events/e9'), { label: 'Cambiado' }))
    await assertFails(deleteDoc(doc(as('alu1'), 'users/alu1/events/e9')))
  })
  it('progreso: lo escribe el dueño; el docente lo lee en conjunto y el alumno no', async () => {
    await assertSucceeds(setDoc(doc(as('alu1'), 'users/alu1/progreso/a1'), { items: {}, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu2/progreso/a1'), { items: {}, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/progreso/a2'), { items: {}, pdfs: -1, updatedAt: serverTimestamp() }))
    await assertSucceeds(getDocs(collectionGroup(as('docente'), 'progreso')))
    await assertFails(getDocs(collectionGroup(as('alu1'), 'progreso')))
  })
  it('puntaje del examen: el alumno lo crea una vez y no lo cambia; el docente solo lo marca como leído', async () => {
    await assertSucceeds(setDoc(doc(as('alu1'), 'users/alu1/notas/ex1'), puntaje()))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/notas/ex2'), puntaje({ score: 101 })))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/notas/ex3'), puntaje({ read: true })))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu2/notas/ex1'), puntaje()))
    await seed((db) => setDoc(doc(db, 'users/alu1/notas/ex9'), puntaje({ at: day })))
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu1/notas/ex9'), { score: 100 }))
    await assertSucceeds(updateDoc(doc(as('alu1'), 'users/alu1/notas/ex9'), { seenAt: serverTimestamp() })) // anota cuándo lo vio
    await assertFails(updateDoc(doc(as('alu1'), 'users/alu1/notas/ex9'), { seenAt: serverTimestamp() })) // pero una sola vez
    await assertSucceeds(updateDoc(doc(as('docente'), 'users/alu1/notas/ex9'), { read: true }))
    await assertFails(updateDoc(doc(as('docente'), 'users/alu1/notas/ex9'), { score: 10 }))
    await assertSucceeds(getDocs(collectionGroup(as('docente'), 'notas')))
    await assertFails(getDocs(collectionGroup(as('alu1'), 'notas')))
  })
  it('respaldo y avatar: solo el dueño, con valores válidos', async () => {
    await assertSucceeds(setDoc(doc(as('alu1'), 'users/alu1/respaldo/a1'), respaldo()))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/respaldo/a2'), respaldo({ v: 'v3' })))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/respaldo/a3'), respaldo({ best: 99 })))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu2/respaldo/a1'), respaldo()))
    await assertSucceeds(setDoc(doc(as('alu1'), 'users/alu1/ajustes/avatar'), { character: 'buzo', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/ajustes/avatar'), { character: 'inventado', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as('alu1'), 'users/alu1/ajustes/otro'), { character: 'buzo', updatedAt: serverTimestamp() }))
    await assertFails(getDoc(doc(as('alu2'), 'users/alu1/respaldo/a1')))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('sin sesión y sin email verificado no se lee nada', () => {
  // Documentos que un alumno verificado sí puede leer (el control): si esas lecturas fallan con su cuenta verificada,
  // la prueba no sirve; lo que se comprueba es que la misma lectura falla sin sesión o sin verificar el email.
  const rutas = ['consultas/c1', 'trabajos/t1', 'entregas/t1_alu1', 'asistencia/1-A_2026-12-01_alu1', 'calificaciones/2025_1-A_matematica_alu1',
    'pendientes/alu1_1', 'avisos/general', 'material/de-1a', 'privado/e2-1a', 'calendario/2026', 'config/ocultos']
  beforeEach(() => seed(async (db) => {
    await setDoc(doc(db, 'consultas/c1'), { uid: 'alu1', name: 'Alumno Uno', group: '1-A', subject: 's', text: 't', answer: null, answeredAt: null, at: day })
    await setDoc(doc(db, 'trabajos/t1'), { group: '1-A', title: 'TP', text: 't', due: day, at: day })
    await setDoc(doc(db, 'entregas/t1_alu1'), { task: 't1', group: '1-A', uid: 'alu1', name: 'Alumno Uno', text: 'x', link: '', at: day, feedback: null, feedbackAt: null })
    await setDoc(doc(db, 'asistencia/1-A_2026-12-01_alu1'), { group: '1-A', date: '2026-12-01', uid: 'alu1', name: 'Alumno Uno', status: 'P', reason: '', at: day })
    await setDoc(doc(db, 'calificaciones/2025_1-A_matematica_alu1'), { uid: 'alu1', group: '1-A', year: '2025', published: true })
    await setDoc(doc(db, 'pendientes/alu1_1'), { uid: 'alu1', name: 'Alumno Uno', year: '1', approvedOn: '', note: '', at: day })
    await setDoc(doc(db, 'avisos/general'), { scope: 'all', type: 'aviso', title: 'Hola', text: 't', date: '', active: true, at: day })
    await setDoc(doc(db, 'material/de-1a'), { groups: ['1-A'], visible: ['1-A'], type: 'apunte', title: 'A', text: '', link: 'https://x.com', active: true, at: day })
    await setDoc(doc(db, 'privado/e2-1a'), { released: true, audience: ['1-A'], title: 'Examen 2' })
    await setDoc(doc(db, 'calendario/2026'), { year: '2026' })
    await setDoc(doc(db, 'config/ocultos'), { ids: [] })
  }))
  it('control: con su cuenta verificada el alumno sí las lee', async () => {
    for (const ruta of rutas) await assertSucceeds(getDoc(doc(as('alu1'), ruta)))
  })
  it('sin sesión no lee ninguna', async () => {
    for (const ruta of [...rutas, 'users/alu1', 'roles/alu1', 'admins/docente']) await assertFails(getDoc(doc(anon(), ruta)))
  })
  it('con el email sin verificar no lee ninguna', async () => {
    for (const ruta of rutas) await assertFails(getDoc(doc(unverified('alu1'), ruta)))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('pendientes y bajas no leen lo del curso (8/12/2026)', () => {
  beforeEach(() => seed((db) => setDoc(doc(db, 'trabajos/t1'), { group: '1-A', title: 'TP', text: 'Resolvé', due: day, at: day })))
  for (const estado of ['pendiente', 'baja']) {
    it(`un alumno «${estado}» no abre los trabajos`, async () => {
      await seed((db) => updateDoc(doc(db, 'users/alu1'), { estado }))
      await assertFails(getDoc(doc(as('alu1'), 'trabajos/t1')))
    })
  }
})

describe('alumnos sin cuenta', () => {
  const alta = () => ({ name: 'Sin Cuenta', email: '', course: '1', section: 'A', estado: 'aprobado', manual: true, visits: 0, pdfClicks: 0, createdAt: serverTimestamp() })
  const id = 'manual_0123456789abcdef01234567'
  it('solo el docente administrador los crea', async () => {
    await assertFails(setDoc(doc(as('alu1'), `users/${id}`), alta()))
    await assertSucceeds(setDoc(doc(as('docente'), `users/${id}`), alta()))
  })
  it('no sirve para crear el perfil de una cuenta', async () => {
    await assertFails(setDoc(doc(as('docente'), 'users/otro'), alta()))
  })
})

// ---------------------------------------------------------------------------------------------------------------
describe('repregunta, «me quedó claro» y dudas frecuentes', () => {
  const base = { uid: 'alu1', name: 'Alumno Uno', group: '1-A', subject: 'T', text: 'No entiendo', answer: 'Así', answeredAt: day, at: day }
  const repregunta = () => ({ followUp: 'Sigo sin ver el paso 2', followUpAt: serverTimestamp() })
  const faq = () => ({ group: '1-A', question: '¿Cómo?', answer: 'Así', at: serverTimestamp() })
  beforeEach(() => seed((db) => setDoc(doc(db, 'consultas/c1'), base)))

  it('cerrada, el alumno no repregunta ni marca', async () => {
    await assertFails(updateDoc(doc(as('alu1'), 'consultas/c1'), repregunta()))
    await assertFails(updateDoc(doc(as('alu1'), 'consultas/c1'), { clear: true }))
  })
  it('abierta, repregunta una sola vez y solo la suya', async () => {
    await open({ consultas: true })
    await assertFails(updateDoc(doc(as('alu2'), 'consultas/c1'), repregunta()))
    await assertSucceeds(updateDoc(doc(as('alu1'), 'consultas/c1'), repregunta()))
    await assertFails(updateDoc(doc(as('alu1'), 'consultas/c1'), repregunta()))
    await assertSucceeds(updateDoc(doc(as('docente'), 'consultas/c1'), { followAnswer: 'Mirá', followAnswerAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(doc(as('alu1'), 'consultas/c1'), { clear: true }))
  })
  it('el alumno no toca la respuesta', async () => {
    await open({ consultas: true })
    await assertFails(updateDoc(doc(as('alu1'), 'consultas/c1'), { answer: 'Otra' }))
  })
  it('las frecuentes las escribe el docente y las lee su curso', async () => {
    await assertFails(setDoc(doc(as('alu1'), 'frecuentes/f1'), faq()))
    await assertSucceeds(setDoc(doc(as('docente'), 'frecuentes/f1'), faq()))
    const lista = (uid, group) => getDocs(query(collection(as(uid), 'frecuentes'), where('group', '==', group)))
    await assertFails(lista('alu1', '1-A'))
    await assertSucceeds(lista('prueba', '1-A'))
    await open({ consultas: true })
    await assertSucceeds(lista('alu1', '1-A'))
    await assertFails(lista('alu3', '1-A'))
  })
})
