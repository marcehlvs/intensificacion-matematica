// Reglas de las aperturas de «Tu año» (vistasAnio/{año_uid}).
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, increment, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const abrir = (quien, de = quien) => setDoc(doc(as(quien), `vistasAnio/2026_${de}`), { anio: '2026', uid: de, veces: increment(1), at: serverTimestamp() }, { merge: true })

beforeAll(async () => { env = await initializeTestEnvironment({ projectId: 'reglas-vistas', firestore: { rules: readFileSync('firestore.rules', 'utf8') } }) })
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'admins/admin'), { rol: 'docente' }))
})

describe('aperturas de Tu año', () => {
  it('el alumno suma la suya y solo el docente la lee', async () => {
    await assertSucceeds(abrir('ana'))
    await assertSucceeds(abrir('ana'))
    await assertSucceeds(getDoc(doc(as('admin'), 'vistasAnio/2026_ana')))
    await assertFails(getDoc(doc(as('ana'), 'vistasAnio/2026_ana')))
  })
  it('no puede anotar la de otro', async () => { await assertFails(abrir('beto', 'ana')) })
})
