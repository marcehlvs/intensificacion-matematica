// Baja de cuentas con rol (emulador). npm run test:reglas
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDocs, setDoc, updateDoc, collection, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-bajas', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(c.firestore(), 'roles/dir'), { rol: 'directivo' })
  })
})

describe('cuenta con rol de baja', () => {
  it('el directivo activo lista los roles y de baja no', async () => {
    await assertSucceeds(getDocs(collection(as('dir'), 'roles')))
    await assertSucceeds(updateDoc(doc(as('docente'), 'roles/dir'), { activo: false, at: serverTimestamp() }))
    await assertFails(getDocs(collection(as('dir'), 'roles')))
  })
  it('no puede darse de alta sola', async () => {
    await assertFails(updateDoc(doc(as('dir'), 'roles/dir'), { activo: true, at: serverTimestamp() }))
  })
})
