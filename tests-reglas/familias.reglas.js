// Invitaciones y familias (paso 3 de README.md) con el emulador. Corren en tu computadora (Java):
//   npm run test:reglas
// Cubren que nadie se asigne un rol ni hijos: solo se reclama lo que el docente cargó antes para ese email verificado.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, writeBatch, serverTimestamp } from 'firebase/firestore'

let env
const ctx = (uid, email, verified = true) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore()
const as = (uid) => ctx(uid, `${uid}@x.com`)
const unverified = (uid) => ctx(uid, `${uid}@x.com`, false)
const now = () => serverTimestamp()
const invite = (extra = {}) => ({ rol: 'familia', hijos: ['hijo1'], usada: false, at: now(), ...extra })

// Reclamo completo, como lo hace la app: rol + vínculo + invitación usada, en un solo lote.
const claim = (db, uid, email, { rol = 'familia', hijos = ['hijo1'] } = {}) => {
  const b = writeBatch(db)
  b.set(doc(db, 'roles', uid), { rol, at: now() })
  if (rol === 'familia') b.set(doc(db, 'familias', uid), { hijos, at: now() })
  b.update(doc(db, 'invitaciones', email), { usada: true, usadaPor: uid, usadaAt: now() })
  return b.commit()
}

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-familias', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'users/hijo1'), { name: 'Hijo Uno', email: 'hijo1@x.com', course: '1', section: 'A', visits: 1, pdfClicks: 0 })
    await setDoc(doc(db, 'users/hijo2'), { name: 'Hijo Dos', email: 'hijo2@x.com', course: '1', section: 'A', visits: 1, pdfClicks: 0 })
    await setDoc(doc(db, 'invitaciones/madre@x.com'), { rol: 'familia', hijos: ['hijo1'], usada: false })
    await setDoc(doc(db, 'invitaciones/director@x.com'), { rol: 'directivo', usada: false })
    await setDoc(doc(db, 'calificaciones/2026_1-A_matematica_hijo1'), { uid: 'hijo1', group: '1-A', published: true })
    await setDoc(doc(db, 'calificaciones/2026_1-A_matematica_hijo2'), { uid: 'hijo2', group: '1-A', published: true })
    await setDoc(doc(db, 'calificaciones/2026_1-A_lengua_hijo1'), { uid: 'hijo1', group: '1-A', published: false })
    await setDoc(doc(db, 'asistencia/1-A_2026-03-02_hijo1'), { group: '1-A', date: '2026-03-02', uid: 'hijo1', name: 'H', status: 'A', reason: '' })
    await setDoc(doc(db, 'consultas/de-hijo1'), { uid: 'hijo1', name: 'H', group: '1-A', subject: 's', text: 't', answer: null })
  })
})

describe('invitaciones: las carga el docente', () => {
  it('el docente invita a una familia con sus hijos y a otros roles sin hijos', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'invitaciones/padre@x.com'), invite({ hijos: ['hijo1', 'hijo2'], nombre: 'Padre' })))
    await assertSucceeds(setDoc(doc(as('docente'), 'invitaciones/prece@x.com'), { rol: 'preceptor', usada: false, at: now() }))
  })
  it('rechaza: familia sin hijos, otros roles con hijos, rol inexistente, usada en true, email inválido o en mayúsculas', async () => {
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/a@x.com'), invite({ hijos: [] })))
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/b@x.com'), { rol: 'docente', hijos: ['hijo1'], usada: false, at: now() }))
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/c@x.com'), invite({ rol: 'admin' })))
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/d@x.com'), invite({ usada: true })))
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/sin-arroba'), invite()))
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/Mayus@x.com'), invite()))
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/e@x.com'), invite({ permisos: ['todo'] })))
  })
  it('nadie más crea invitaciones, salvo el directivo y solo de docente', async () => {
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'roles/directivo'), { rol: 'directivo' }))
    await assertFails(setDoc(doc(as('hijo1'), 'invitaciones/yo@x.com'), invite()))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/otro@x.com'), invite()))
  })
  it('solo el docente lista; cada persona lee solo la de su email verificado', async () => {
    await assertSucceeds(getDocs(collection(as('docente'), 'invitaciones')))
    await assertFails(getDocs(collection(as('madre'), 'invitaciones')))
    await assertSucceeds(getDoc(doc(as('madre'), 'invitaciones/madre@x.com')))
    await assertSucceeds(getDoc(doc(ctx('madre', 'MADRE@x.com'), 'invitaciones/madre@x.com'))) // el email se compara en minúscula
    await assertFails(getDoc(doc(as('otra'), 'invitaciones/madre@x.com')))
    await assertFails(getDoc(doc(unverified('madre'), 'invitaciones/madre@x.com')))
  })
  it('el docente edita una invitación sin usar y la borra (revoca)', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'invitaciones/madre@x.com'), invite({ hijos: ['hijo1', 'hijo2'] })))
    await assertSucceeds(deleteDoc(doc(as('docente'), 'invitaciones/madre@x.com')))
  })
  it('una invitación usada ya no se modifica', async () => {
    await claim(as('madre'), 'madre', 'madre@x.com')
    await assertFails(setDoc(doc(as('docente'), 'invitaciones/madre@x.com'), invite({ hijos: ['hijo2'] })))
  })
})

describe('reclamar la invitación', () => {
  it('la familia con su email verificado crea su rol, sus hijos y marca la invitación', async () => {
    await assertSucceeds(claim(ctx('madre', 'madre@x.com'), 'madre', 'madre@x.com'))
    await assertSucceeds(getDoc(doc(as('madre'), 'roles/madre')))
    await assertSucceeds(getDoc(doc(as('madre'), 'familias/madre')))
  })
  it('también el directivo, sin hijos', async () => {
    await assertSucceeds(claim(ctx('dir', 'director@x.com'), 'dir', 'director@x.com', { rol: 'directivo' }))
  })
  it('sin email verificado no reclama', async () => {
    await assertFails(claim(ctx('madre', 'madre@x.com', false), 'madre', 'madre@x.com'))
  })
  it('sin invitación para su email no reclama nada', async () => {
    await assertFails(setDoc(doc(as('intruso'), 'roles/intruso'), { rol: 'familia', at: now() }))
    await assertFails(setDoc(doc(as('intruso'), 'familias/intruso'), { hijos: ['hijo1'], at: now() }))
  })
  it('no reclama otro rol que el invitado ni otros hijos', async () => {
    const db = ctx('madre', 'madre@x.com')
    await assertFails(setDoc(doc(db, 'roles/madre'), { rol: 'directivo', at: now() }))
    await assertFails(setDoc(doc(db, 'roles/madre'), { rol: 'docente', at: now() }))
    await assertFails(claim(db, 'madre', 'madre@x.com', { hijos: ['hijo1', 'hijo2'] }))
    await assertFails(claim(db, 'madre', 'madre@x.com', { hijos: ['hijo2'] }))
  })
  it('no usa el rol con un campo de más ni a nombre de otra cuenta', async () => {
    const db = ctx('madre', 'madre@x.com')
    await assertFails(setDoc(doc(db, 'roles/madre'), { rol: 'familia', hijos: ['hijo2'], at: now() }))
    await assertFails(setDoc(doc(db, 'roles/otra'), { rol: 'familia', at: now() }))
    await assertFails(setDoc(doc(db, 'familias/otra'), { hijos: ['hijo1'], at: now() }))
  })
  it('no marca la invitación como usada sin crear el rol ni a nombre de otro', async () => {
    const db = ctx('madre', 'madre@x.com')
    await assertFails(updateDoc(doc(db, 'invitaciones/madre@x.com'), { usada: true, usadaPor: 'madre', usadaAt: now() }))
    const b = writeBatch(db)
    b.set(doc(db, 'roles/madre'), { rol: 'familia', at: now() })
    b.set(doc(db, 'familias/madre'), { hijos: ['hijo1'], at: now() })
    b.update(doc(db, 'invitaciones/madre@x.com'), { usada: true, usadaPor: 'otra', usadaAt: now() })
    await assertFails(b.commit())
  })
  it('una invitación se reclama una sola vez', async () => {
    await claim(ctx('madre', 'madre@x.com'), 'madre', 'madre@x.com')
    await assertFails(claim(ctx('madre2', 'madre@x.com'), 'madre2', 'madre@x.com'))
    await env.withSecurityRulesDisabled(async (c) => deleteDoc(doc(c.firestore(), 'roles/madre')))
    await assertFails(setDoc(doc(as('madre'), 'roles/madre'), { rol: 'familia', at: now() })) // ya usada: el docente tiene que volver a invitar
  })
  it('una vez con el rol, la familia no cambia su rol ni sus hijos', async () => {
    const db = ctx('madre', 'madre@x.com')
    await claim(db, 'madre', 'madre@x.com')
    await assertFails(updateDoc(doc(db, 'roles/madre'), { rol: 'directivo', at: now() }))
    await assertFails(updateDoc(doc(db, 'familias/madre'), { hijos: ['hijo1', 'hijo2'], at: now() }))
    await assertFails(deleteDoc(doc(db, 'familias/madre')))
  })
})

describe('familias (vínculo con los hijos)', () => {
  it('el docente vincula, cambia y quita hijos', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'familias/madre'), { hijos: ['hijo1', 'hijo2'], at: now() }))
    await assertSucceeds(updateDoc(doc(as('docente'), 'familias/madre'), { hijos: ['hijo2'], at: now() }))
    await assertSucceeds(deleteDoc(doc(as('docente'), 'familias/madre')))
  })
  it('rechaza una familia sin hijos o con campos de más', async () => {
    await assertFails(setDoc(doc(as('docente'), 'familias/madre'), { hijos: [], at: now() }))
    await assertFails(setDoc(doc(as('docente'), 'familias/madre'), { hijos: ['hijo1'], rol: 'x', at: now() }))
  })
  it('cada familia lee solo lo suyo; solo el docente lista', async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'familias/madre'), { hijos: ['hijo1'] })
      await setDoc(doc(c.firestore(), 'familias/otra'), { hijos: ['hijo2'] })
    })
    await assertSucceeds(getDoc(doc(as('madre'), 'familias/madre')))
    await assertFails(getDoc(doc(as('madre'), 'familias/otra')))
    await assertFails(getDocs(collection(as('madre'), 'familias')))
    await assertSucceeds(getDocs(collection(as('docente'), 'familias')))
  })
})

describe('qué ve una familia de sus hijos (isFamilyOf)', () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'roles/madre'), { rol: 'familia' })
      await setDoc(doc(c.firestore(), 'familias/madre'), { hijos: ['hijo1'] })
    })
  })
  it('lee las notas publicadas de su hijo, pero no las sin publicar ni las de otro alumno', async () => {
    await assertSucceeds(getDoc(doc(as('madre'), 'calificaciones/2026_1-A_matematica_hijo1')))
    await assertFails(getDoc(doc(as('madre'), 'calificaciones/2026_1-A_lengua_hijo1')))
    await assertFails(getDoc(doc(as('madre'), 'calificaciones/2026_1-A_matematica_hijo2')))
  })
  it('lee con una consulta por cada hijo (una por hijo), y no si pide otro alumno', async () => {
    const q = (uid) => getDocs(query(collection(as('madre'), 'calificaciones'), where('uid', '==', uid), where('published', '==', true)))
    await assertSucceeds(q('hijo1'))
    await assertFails(q('hijo2'))
  })
  it('lee la asistencia de su hijo', async () => {
    await assertSucceeds(getDoc(doc(as('madre'), 'asistencia/1-A_2026-03-02_hijo1')))
  })
  // El perfil del hijo sí lo lee (para el selector); eso se prueba en «perfil de los hijos», más abajo.
  it('no lee consultas ni escribe nada de su hijo', async () => {
    await assertFails(getDoc(doc(as('madre'), 'consultas/de-hijo1')))
    await assertFails(updateDoc(doc(as('madre'), 'calificaciones/2026_1-A_matematica_hijo1'), { published: false }))
    await assertFails(setDoc(doc(as('madre'), 'asistencia/1-A_2026-03-02_hijo1'), { status: 'P' }))
  })
  it('sin email verificado no ve nada', async () => {
    await assertFails(getDoc(doc(unverified('madre'), 'calificaciones/2026_1-A_matematica_hijo1')))
  })
  it('si el docente le quita el rol, deja de ver aunque quede el vínculo', async () => {
    await env.withSecurityRulesDisabled(async (c) => deleteDoc(doc(c.firestore(), 'roles/madre')))
    await assertFails(getDoc(doc(as('madre'), 'calificaciones/2026_1-A_matematica_hijo1')))
  })
  it('un alumno común o una cuenta con otro rol no ve lo de ese hijo', async () => {
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'familias/hijo2'), { hijos: ['hijo1'] }))
    await assertFails(getDoc(doc(as('hijo2'), 'calificaciones/2026_1-A_matematica_hijo1'))) // tiene el vínculo, pero no el rol
  })
})

describe('perfil de los hijos (nombre para el selector)', () => {
  const vincular = () => env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'roles/madre'), { rol: 'familia', at: new Date() })
    await setDoc(doc(db, 'familias/madre'), { hijos: ['hijo1'], at: new Date() })
  })
  it('la familia lee el perfil de su hijo vinculado y no el de otro alumno', async () => {
    await vincular()
    await assertSucceeds(getDoc(doc(as('madre'), 'users/hijo1')))
    await assertFails(getDoc(doc(as('madre'), 'users/hijo2')))
  })
  it('la familia no escribe el perfil de su hijo', async () => {
    await vincular()
    await assertFails(updateDoc(doc(as('madre'), 'users/hijo1'), { name: 'Otro' }))
  })
  it('sin rol de familia no lee el perfil de nadie más', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'familias/madre'), { hijos: ['hijo1'], at: new Date() }))
    await assertFails(getDoc(doc(as('madre'), 'users/hijo1')))
  })
})


describe('alta de docentes por el directivo (solo rol docente)', () => {
  const docente = (extra = {}) => ({ rol: 'docente', usada: false, at: now(), ...extra })
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore()
      await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
      await setDoc(doc(db, 'roles/directivobaja'), { rol: 'directivo', activo: false })
      await setDoc(doc(db, 'roles/prece'), { rol: 'preceptor' })
      await setDoc(doc(db, 'invitaciones/doc1@x.com'), { rol: 'docente', usada: false })
      await setDoc(doc(db, 'invitaciones/doc2@x.com'), { rol: 'docente', usada: true, usadaPor: 'u' })
    })
  })
  it('el directivo invita a un docente, con o sin nombre', async () => {
    await assertSucceeds(setDoc(doc(as('directivo'), 'invitaciones/nuevo@x.com'), docente()))
    await assertSucceeds(setDoc(doc(as('directivo'), 'invitaciones/nuevo2@x.com'), docente({ nombre: 'Ana' })))
  })
  it('no puede invitar a otro rol: ni directivo, ni preceptor, ni familia, ni docente con hijos', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/a@x.com'), docente({ rol: 'directivo' })))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/b@x.com'), docente({ rol: 'preceptor' })))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/c@x.com'), invite()))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/d@x.com'), docente({ hijos: ['hijo1'] })))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/e@x.com'), docente({ rol: 'admin' })))
  })
  it('no puede pisar la invitación de otro rol ni una ya usada, ni convertir una de docente en otro rol', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/madre@x.com'), docente()))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/director@x.com'), docente()))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/doc2@x.com'), docente()))
    await assertFails(setDoc(doc(as('directivo'), 'invitaciones/doc1@x.com'), docente({ rol: 'directivo' })))
    await assertFails(updateDoc(doc(as('directivo'), 'invitaciones/doc1@x.com'), { rol: 'directivo' }))
  })
  it('edita una invitación de docente sin usar y la revoca; no revoca las usadas ni las de otros roles', async () => {
    await assertSucceeds(setDoc(doc(as('directivo'), 'invitaciones/doc1@x.com'), docente({ nombre: 'Otro nombre' })))
    await assertSucceeds(deleteDoc(doc(as('directivo'), 'invitaciones/doc1@x.com')))
    await assertFails(deleteDoc(doc(as('directivo'), 'invitaciones/doc2@x.com')))
    await assertFails(deleteDoc(doc(as('directivo'), 'invitaciones/madre@x.com')))
    await assertFails(deleteDoc(doc(as('directivo'), 'invitaciones/director@x.com')))
  })
  it('solo lista y lee las de docente: no ve las invitaciones de familias ni de otros roles', async () => {
    await assertSucceeds(getDocs(query(collection(as('directivo'), 'invitaciones'), where('rol', '==', 'docente'))))
    await assertFails(getDocs(collection(as('directivo'), 'invitaciones')))
    await assertFails(getDocs(query(collection(as('directivo'), 'invitaciones'), where('rol', '==', 'familia'))))
    await assertSucceeds(getDoc(doc(as('directivo'), 'invitaciones/doc1@x.com')))
    await assertFails(getDoc(doc(as('directivo'), 'invitaciones/madre@x.com')))
  })
  it('un directivo dado de baja, un preceptor y un alumno no pueden invitar', async () => {
    await assertFails(setDoc(doc(as('directivobaja'), 'invitaciones/x1@x.com'), docente()))
    await assertFails(setDoc(doc(as('prece'), 'invitaciones/x2@x.com'), docente()))
    await assertFails(setDoc(doc(as('hijo1'), 'invitaciones/x3@x.com'), docente()))
  })
  it('el docente invitado reclama su rol y no puede pedir otro', async () => {
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'invitaciones/profe@x.com'), { rol: 'docente', usada: false }))
    await assertFails(setDoc(doc(as('profe'), 'roles/profe'), { rol: 'directivo', at: now() }))
    await assertSucceeds(claim(as('profe'), 'profe', 'profe@x.com', { rol: 'docente' }))
  })
})
