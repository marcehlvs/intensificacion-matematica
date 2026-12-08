// Reglas del historial de cambios (8/12/2026) con el emulador. Corren en tu computadora (Java): npm run test:reglas
// Lo escribe el personal a su nombre y con la hora del servidor; el preceptor solo el boletín; lo lee solo el
// administrador; nadie lo edita ni lo borra.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const unverified = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: false }).firestore()
const entry = (por, extra = {}) => ({ accion: 'curso.creado', objeto: 'Prueba', por, nombre: 'Alguien', at: serverTimestamp(), ...extra })

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-historial', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/docente2'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/familia'), { rol: 'familia', hijos: ['alumno'] })
    await setDoc(doc(db, 'users/alumno'), { name: 'Alumno', course: '1', section: 'A' })
    await setDoc(doc(db, 'historial/h1'), { accion: 'curso.creado', objeto: 'Prueba', por: 'docente', nombre: 'Docente', at: new Date() })
  })
})

describe('historial', () => {
  it('el administrador y el directivo agregan líneas a su nombre', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'historial/a'), entry('docente')))
    await assertSucceeds(setDoc(doc(as('directivo'), 'historial/b'), entry('directivo', { accion: 'materia.docente', detalle: 'Docente: Ana' })))
  })
  it('nadie escribe a nombre de otro, sin hora del servidor, con una acción desconocida o con campos de más', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'historial/c'), entry('docente')))
    await assertFails(setDoc(doc(as('docente'), 'historial/d'), { ...entry('docente'), at: new Date() }))
    await assertFails(setDoc(doc(as('docente'), 'historial/e'), entry('docente', { accion: 'nota.cargada' })))
    await assertFails(setDoc(doc(as('docente'), 'historial/f'), entry('docente', { nota: 8 })))
    await assertFails(setDoc(doc(as('docente'), 'historial/g'), entry('docente', { objeto: '' })))
  })
  it('el preceptor registra solo la publicación del boletín', async () => {
    await assertSucceeds(setDoc(doc(as('preceptor'), 'historial/p1'), entry('preceptor', { accion: 'boletin.publicado' })))
    await assertSucceeds(setDoc(doc(as('preceptor'), 'historial/p2'), entry('preceptor', { accion: 'boletin.despublicado' })))
    await assertFails(setDoc(doc(as('preceptor'), 'historial/p3'), entry('preceptor', { accion: 'curso.borrado' })))
  })
  it('alumno, familia, docente por rol y cuentas sin verificar no escriben', async () => {
    for (const uid of ['alumno', 'familia', 'docente2']) await assertFails(setDoc(doc(as(uid), `historial/x-${uid}`), entry(uid)))
    await assertFails(setDoc(doc(unverified('directivo'), 'historial/x'), entry('directivo')))
  })
  it('lo lee solo el administrador', async () => {
    await assertSucceeds(getDoc(doc(as('docente'), 'historial/h1')))
    await assertSucceeds(getDocs(collection(as('docente'), 'historial')))
    for (const uid of ['directivo', 'preceptor', 'docente2', 'alumno', 'familia']) await assertFails(getDocs(collection(as(uid), 'historial')))
  })
  it('nadie lo edita ni lo borra, ni el administrador', async () => {
    await assertFails(updateDoc(doc(as('docente'), 'historial/h1'), { objeto: 'Otro' }))
    await assertFails(deleteDoc(doc(as('docente'), 'historial/h1')))
    await assertFails(deleteDoc(doc(as('directivo'), 'historial/h1')))
  })
})
