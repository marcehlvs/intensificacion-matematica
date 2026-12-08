// Copias del boletín publicado («boletinesPublicados/{año_uid}») con el emulador. Corren en tu computadora (Java):
//   npm run test:reglas
// Cubren: quién las escribe (preceptor del curso, directivo, docente), que el alumno y su familia lean solo la propia y
// solo con el boletín publicado y el candado «boletinEscuela» abierto, y que nadie más vea nada.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp } from 'firebase/firestore'

let env
const ctx = (uid, verified = true) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: verified }).firestore()
const as = (uid) => ctx(uid)
const now = () => serverTimestamp()
const C1 = 'secundaria-1-A-manana'
const C2 = 'secundaria-2-A-manana'
const hoja = (name = 'Ana Pérez') => ({ year: '2026', name, school: 'E', district: 'D', shift: 'Mañana', level: '1°', section: 'A', rows: [{ subject: 'Matemática', cal1: '8' }], pending: [], days: { t1: '60', t2: '70', total: '130' }, absences: { t1: '1', t2: '', total: '1' } })
const copia = (por, extra = {}) => ({ anio: '2026', cursoId: C1, uid: 'ana', hoja: hoja(), publicadoPor: por, at: now(), ...extra })
const ID = '2026_ana'

const setup = async ({ publicado = true, candado = true } = {}) => env.withSecurityRulesDisabled(async (c) => {
  const db = c.firestore()
  await setDoc(doc(db, `boletinesPublicados/${ID}`), { anio: '2026', cursoId: C1, uid: 'ana', hoja: hoja(), publicadoPor: 'preceptor', at: new Date() })
  await setDoc(doc(db, 'boletinesPublicados/2026_luis'), { anio: '2026', cursoId: C1, uid: 'luis', hoja: hoja('Luis Gómez'), publicadoPor: 'preceptor', at: new Date() })
  await setDoc(doc(db, `boletinPublicaciones/2026_${C1}`), { anio: '2026', cursoId: C1, publicado, publicadoPor: 'preceptor', at: new Date() })
  if (candado) await setDoc(doc(db, 'config/herramientas'), { boletinEscuela: true })
})

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-boletin-publicado', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/otropreceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/madre'), { rol: 'familia' })
    await setDoc(doc(db, 'roles/madrepend'), { rol: 'familia' })
    await setDoc(doc(db, 'roles/otramadre'), { rol: 'familia' })
    await setDoc(doc(db, 'familias/madre'), { hijos: ['ana'], at: new Date() })
    await setDoc(doc(db, 'familias/madrepend'), { hijos: ['ana'], estado: 'pendiente', at: new Date() })
    await setDoc(doc(db, 'familias/otramadre'), { hijos: ['luis'], at: new Date() })
    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor' })
    await setDoc(doc(db, `cursos/${C2}`), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'otropreceptor' })
  })
})

describe('escribir las copias', () => {
  it('el preceptor del curso las crea (de a 3 por lote), el directivo y el docente también', async () => {
    const db = as('preceptor') // una sola conexión: el lote y los documentos tienen que ser de la misma
    const b = writeBatch(db)
    ;['ana', 'luis', 'eva'].forEach((u) => b.set(doc(db, `boletinesPublicados/2026_${u}`), copia('preceptor', { uid: u, hoja: hoja(`Alumno ${u}`) })))
    await assertSucceeds(b.commit())
    await assertSucceeds(setDoc(doc(as('directivo'), 'boletinesPublicados/2026_dani'), copia('directivo', { uid: 'dani' })))
    await assertSucceeds(setDoc(doc(as('docente'), 'boletinesPublicados/2026_fede'), copia('docente', { uid: 'fede' })))
  })
  it('un preceptor de otro curso, un alumno o una familia no las crean', async () => {
    await assertFails(setDoc(doc(as('otropreceptor'), `boletinesPublicados/${ID}`), copia('otropreceptor')))
    await assertFails(setDoc(doc(as('ana'), `boletinesPublicados/${ID}`), copia('ana')))
    await assertFails(setDoc(doc(as('madre'), `boletinesPublicados/${ID}`), copia('madre')))
  })
  it('rechazan: id que no es año_uid, publicadoPor ajeno, campo de más, hoja con otro campo, nombre vacío, más de 40 filas, curso inexistente', async () => {
    const put = (id, d) => setDoc(doc(as('preceptor'), `boletinesPublicados/${id}`), d)
    await assertFails(put('otro', copia('preceptor')))
    await assertFails(put(ID, copia('directivo')))
    await assertFails(put(ID, copia('preceptor', { nota: 10 })))
    await assertFails(put(ID, copia('preceptor', { hoja: { ...hoja(), script: 'x' } })))
    await assertFails(put(ID, copia('preceptor', { hoja: hoja('') })))
    await assertFails(put(ID, copia('preceptor', { hoja: { ...hoja(), rows: Array.from({ length: 41 }, () => ({ subject: 'x' })) } })))
    await assertFails(put(ID, copia('preceptor', { cursoId: 'secundaria-9-A-manana' })))
    await assertFails(put(ID, copia('preceptor', { anio: '26' })))
  })
  it('el preceptor actualiza la copia de su curso pero no pisa la de otro curso', async () => {
    await setup()
    await assertSucceeds(setDoc(doc(as('preceptor'), `boletinesPublicados/${ID}`), copia('preceptor', { hoja: hoja('Ana P.') })))
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'boletinesPublicados/2026_otro'), { anio: '2026', cursoId: C2, uid: 'otro', hoja: hoja('Otro'), publicadoPor: 'otropreceptor', at: new Date() }))
    await assertFails(setDoc(doc(as('preceptor'), 'boletinesPublicados/2026_otro'), copia('preceptor', { uid: 'otro' })))
  })
  it('el preceptor la borra; un alumno no', async () => {
    await setup()
    await assertFails(deleteDoc(doc(as('ana'), `boletinesPublicados/${ID}`)))
    await assertSucceeds(deleteDoc(doc(as('preceptor'), `boletinesPublicados/${ID}`)))
  })
})

describe('leer: alumno y familia, solo lo propio y solo publicado', () => {
  it('con el boletín publicado y el candado abierto, el alumno lee la suya y la familia la de su hijo', async () => {
    await setup()
    await assertSucceeds(getDoc(doc(as('ana'), `boletinesPublicados/${ID}`)))
    await assertSucceeds(getDoc(doc(as('madre'), `boletinesPublicados/${ID}`)))
  })
  it('no lee la de otro alumno, ni una familia la de un hijo ajeno', async () => {
    await setup()
    await assertFails(getDoc(doc(as('ana'), 'boletinesPublicados/2026_luis')))
    await assertFails(getDoc(doc(as('otramadre'), `boletinesPublicados/${ID}`)))
  })
  it('una familia pendiente no la lee', async () => {
    await setup()
    await assertFails(getDoc(doc(as('madrepend'), `boletinesPublicados/${ID}`)))
  })
  it('despublicado, no la lee nadie salvo la escuela', async () => {
    await setup({ publicado: false })
    await assertFails(getDoc(doc(as('ana'), `boletinesPublicados/${ID}`)))
    await assertFails(getDoc(doc(as('madre'), `boletinesPublicados/${ID}`)))
    await assertSucceeds(getDoc(doc(as('preceptor'), `boletinesPublicados/${ID}`)))
  })
  it('con el candado «boletinEscuela» cerrado, no la lee nadie salvo la escuela', async () => {
    await setup({ candado: false })
    await assertFails(getDoc(doc(as('ana'), `boletinesPublicados/${ID}`)))
    await assertFails(getDoc(doc(as('madre'), `boletinesPublicados/${ID}`)))
    await assertSucceeds(getDoc(doc(as('directivo'), `boletinesPublicados/${ID}`)))
    await assertSucceeds(getDoc(doc(as('docente'), `boletinesPublicados/${ID}`)))
  })
  it('sin email verificado o sin sesión no lee', async () => {
    await setup()
    await assertFails(getDoc(doc(ctx('ana', false), `boletinesPublicados/${ID}`)))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), `boletinesPublicados/${ID}`)))
  })
  it('un preceptor de otro curso no la lee', async () => {
    await setup()
    await assertFails(getDoc(doc(as('otropreceptor'), `boletinesPublicados/${ID}`)))
  })
  it('nadie las lista, salvo la escuela', async () => {
    await setup()
    await assertFails(getDocs(collection(as('ana'), 'boletinesPublicados')))
    await assertFails(getDocs(collection(as('madre'), 'boletinesPublicados')))
    await assertSucceeds(getDocs(collection(as('docente'), 'boletinesPublicados')))
  })
  it('el alumno no la modifica', async () => {
    await setup()
    await assertFails(updateDoc(doc(as('ana'), `boletinesPublicados/${ID}`), { hoja: hoja('Otro nombre'), publicadoPor: 'ana', at: now() }))
  })
})
