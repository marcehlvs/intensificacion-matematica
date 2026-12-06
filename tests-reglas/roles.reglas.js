// Reglas de Firestore con el emulador. Corren en tu computadora (necesitan Java):
//   npm run test:reglas
// Cubren la cuenta de prueba y que un alumno común, o cualquier otra cuenta, no gane permisos por error.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const unverified = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: false }).firestore()

const profile = (course, section) => ({ name: 'Alumno', email: 'a@x.com', course, section, visits: 1, pdfClicks: 0 })

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-roles', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'pruebas/prueba'), { rol: 'prueba' })
    await setDoc(doc(db, 'users/prueba'), profile('1', 'A'))
    await setDoc(doc(db, 'users/alumno'), profile('1', 'A'))
    await setDoc(doc(db, 'users/otro'), profile('1', 'A'))
    await setDoc(doc(db, 'avisos/aviso-3a'), { scope: '3-A', type: 'aviso', title: 'Hola', text: 'Hola', date: '', active: true })
    await setDoc(doc(db, 'consultas/de-otro'), { uid: 'otro', name: 'Alumno', group: '1-A', subject: 's', text: 't', answer: null, answeredAt: null })
    await setDoc(doc(db, 'calificaciones/2026_1-A_matematica_alumno'), { uid: 'alumno', group: '1-A', published: false })
  })
})

describe('cuenta de prueba', () => {
  it('cambia su propio curso y sección', async () => {
    await assertSucceeds(updateDoc(doc(as('prueba'), 'users/prueba'), { course: '3', section: 'A' }))
    await assertSucceeds(updateDoc(doc(as('prueba'), 'users/prueba'), { course: '6', section: 'B' }))
  })
  it('no cambia a un curso que no existe ni toca otros campos', async () => {
    await assertFails(updateDoc(doc(as('prueba'), 'users/prueba'), { course: '4', section: 'A' }))
    await assertFails(updateDoc(doc(as('prueba'), 'users/prueba'), { course: '3', section: 'Z' }))
    await assertFails(updateDoc(doc(as('prueba'), 'users/prueba'), { course: '3', section: 'A', intensifica: ['2-A'] }))
    await assertFails(updateDoc(doc(as('prueba'), 'users/prueba'), { course: '3', section: 'A', visits: 99 }))
  })
  it('no toca el perfil de otro alumno', async () => {
    await assertFails(updateDoc(doc(as('prueba'), 'users/alumno'), { course: '3', section: 'A' }))
  })
  it('sin email verificado no cambia nada', async () => {
    await assertFails(updateDoc(doc(unverified('prueba'), 'users/prueba'), { course: '3', section: 'A' }))
  })
  it('después de cambiar de curso ve los avisos de ese curso (y antes no)', async () => {
    await assertFails(getDoc(doc(as('prueba'), 'avisos/aviso-3a')))
    await updateDoc(doc(as('prueba'), 'users/prueba'), { course: '3', section: 'A' })
    await assertSucceeds(getDoc(doc(as('prueba'), 'avisos/aviso-3a')))
  })
  it('sigue sin leer lo de otros alumnos ni las notas sin publicar', async () => {
    await assertFails(getDoc(doc(as('prueba'), 'consultas/de-otro')))
    await assertFails(getDoc(doc(as('prueba'), 'calificaciones/2026_1-A_matematica_alumno')))
  })
  it('lee su propio documento de pruebas, pero no lista ni escribe', async () => {
    await assertSucceeds(getDoc(doc(as('prueba'), 'pruebas/prueba')))
    await assertFails(getDocs(collection(as('prueba'), 'pruebas')))
    await assertFails(setDoc(doc(as('prueba'), 'pruebas/prueba'), { rol: 'x' }))
  })
})

describe('un alumno común no gana permisos', () => {
  it('no cambia su curso ni su sección', async () => {
    await assertFails(updateDoc(doc(as('alumno'), 'users/alumno'), { course: '3', section: 'A' }))
  })
  it('no se da de alta como cuenta de prueba ni lee quiénes lo son', async () => {
    await assertFails(setDoc(doc(as('alumno'), 'pruebas/alumno'), { rol: 'prueba' }))
    await assertFails(getDoc(doc(as('alumno'), 'pruebas/prueba')))
    await assertFails(getDocs(collection(as('alumno'), 'pruebas')))
  })
})

describe('docente', () => {
  it('lista las cuentas de prueba, pero tampoco las escribe desde la app', async () => {
    await assertSucceeds(getDocs(collection(as('docente'), 'pruebas')))
    await assertFails(setDoc(doc(as('docente'), 'pruebas/nueva'), { rol: 'prueba' }))
  })
  it('ve las notas de cualquier alumno aunque no estén publicadas («Ver como»)', async () => {
    await assertSucceeds(getDoc(doc(as('docente'), 'calificaciones/2026_1-A_matematica_alumno')))
  })
})

describe('roles (apagados)', () => {
  const role = (rol, extra = {}) => ({ rol, at: serverTimestamp(), ...extra })
  it('nadie se asigna un rol ni lee los de otros', async () => {
    await assertFails(setDoc(doc(as('alumno'), 'roles/alumno'), role('familia')))
    await assertFails(setDoc(doc(as('prueba'), 'roles/prueba'), role('docente')))
    await assertFails(getDocs(collection(as('alumno'), 'roles')))
  })
  it('el docente asigna, cambia y quita roles válidos', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'roles/alumno'), role('familia', { hijos: ['otro'] })))
    await assertSucceeds(setDoc(doc(as('docente'), 'roles/alumno'), role('preceptor'), { merge: true }))
    await assertSucceeds(getDoc(doc(as('alumno'), 'roles/alumno'))) // cada uno lee el suyo
    await assertFails(getDoc(doc(as('otro'), 'roles/alumno')))
    await assertSucceeds(deleteDoc(doc(as('docente'), 'roles/alumno')))
  })
  it('el docente no puede asignar un rol que no existe ni campos de más', async () => {
    await assertFails(setDoc(doc(as('docente'), 'roles/alumno'), role('admin')))
    await assertFails(setDoc(doc(as('docente'), 'roles/alumno'), role('alumno')))
    await assertFails(setDoc(doc(as('docente'), 'roles/alumno'), role('familia', { permisos: ['todo'] })))
    await assertFails(setDoc(doc(as('docente'), 'roles/alumno'), { rol: 'familia' })) // sin hora del servidor
  })
  it('un alumno no borra un rol', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'roles/alumno'), { rol: 'familia' }))
    await assertFails(deleteDoc(doc(as('alumno'), 'roles/alumno')))
  })
  it('un alumno no puede crear su perfil con un campo de rol', async () => {
    const mine = { ...profile('1', 'A'), email: 'nuevo@x.com', estado: 'pendiente', createdAt: serverTimestamp(), lastVisitAt: serverTimestamp() }
    await assertFails(setDoc(doc(as('nuevo'), 'users/nuevo'), { ...mine, rol: 'directivo' }))
    await assertSucceeds(setDoc(doc(as('nuevo'), 'users/nuevo'), mine)) // sin el campo de rol sí puede registrarse
  })
  it('el docente lista los roles asignados', async () => {
    await assertSucceeds(getDocs(collection(as('docente'), 'roles')))
  })
})
