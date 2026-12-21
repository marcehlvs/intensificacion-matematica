// Detalle de faltas: el alumno lista solo las suyas y solo con el candado «faltas».
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDocs, collection, query, where } from 'firebase/firestore'

let env
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'demo-mis-faltas', firestore: { rules: readFileSync('firestore.rules', 'utf8') } }) })
afterAll(() => env.cleanup())
beforeEach(() => env.clearFirestore())

const seed = (abierto) => env.withSecurityRulesDisabled(async (c) => {
  await setDoc(doc(c.firestore(), 'config/herramientas'), { faltas: abierto })
  await setDoc(doc(c.firestore(), 'asistenciaBoletin/c_2026-08-03_ana'), { cursoId: 'c', fecha: '2026-08-03', uid: 'ana', clase: 'J', ef: null, reason: 'Certificado' })
})
const listar = (quien, uid) => getDocs(query(collection(env.authenticatedContext(quien, { email_verified: true }).firestore(), 'asistenciaBoletin'), where('uid', '==', uid)))

describe('mis faltas', () => {
  it('con el candado abierto lista las propias y no las de otro', async () => {
    await seed(true)
    await assertSucceeds(listar('ana', 'ana'))
    await assertFails(listar('luis', 'ana'))
  })
  it('con el candado cerrado no lista', async () => {
    await seed(false)
    await assertFails(listar('ana', 'ana'))
  })
})
