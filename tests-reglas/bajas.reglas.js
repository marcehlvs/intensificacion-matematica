// Baja de cuentas con rol y bloqueo de alumnos pendientes o dados de baja (emulador). npm run test:reglas
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, collection, writeBatch, serverTimestamp } from 'firebase/firestore'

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

describe('alumno pendiente o de baja', () => {
  const C1 = 'secundaria-1-A-manana'
  const MAT = 'matematica-sec'
  const PER = '2026_1-cuatrimestre'
  const NID = `${PER}_${C1}_${MAT}_alu`

  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      const db = c.firestore()
      await setDoc(doc(db, 'config/herramientas'), { consultas: true, entregas: true, lecturas: true, boletinEscuela: true, miniBoletin: true })
      await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true })
      await setDoc(doc(db, `inscripciones/2026_${C1}_alu`), { anio: '2026', cursoId: C1, uid: 'alu', activo: true })
      await setDoc(doc(db, `miniBoletines/2026_${C1}_${MAT}`), { anio: '2026', cursoId: C1, asignaturaId: MAT, visible: true, parciales: true, asistencia: true })
      await setDoc(doc(db, `notasFinales/${NID}`), { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: PER, uid: 'alu', nota: 8, valoracion: 'TEA', dic: null, feb: null })
      await setDoc(doc(db, `boletinPublicaciones/2026_${C1}`), { anio: '2026', cursoId: C1, publicado: true })
      await setDoc(doc(db, 'boletinesPublicados/2026_alu'), { anio: '2026', cursoId: C1, uid: 'alu', hoja: { name: 'Alu', rows: [], days: '1', absences: '0' } })
    })
  })

  it('al registrarse puede anotar su primer evento de ingreso en el mismo lote, pero nada más mientras siga pendiente o de baja', async () => {
    const db = as('alu')
    const batch = writeBatch(db)
    batch.set(doc(db, 'users/alu'), { name: 'Alu', email: 'alu@x.com', course: '1', section: 'A', estado: 'pendiente', visits: 1, pdfClicks: 0, createdAt: serverTimestamp(), lastVisitAt: serverTimestamp() })
    batch.set(doc(db, 'users/alu/events/e0'), { type: 'ingreso', activity: 'general', label: 'Ingresó', at: serverTimestamp() })
    await assertSucceeds(batch.commit())

    for (const estado of ['pendiente', 'baja']) {
      await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), 'users/alu'), { estado }))
      await assertFails(updateDoc(doc(db, 'users/alu'), { visits: 2, lastVisitAt: serverTimestamp() }))
      await assertFails(setDoc(doc(db, 'users/alu/events/e1'), { type: 'ingreso', activity: 'general', label: 'Ingresó', at: serverTimestamp() }))
      await assertFails(setDoc(doc(db, 'users/alu/progreso/a1'), { items: {}, updatedAt: serverTimestamp() }))
      await assertFails(setDoc(doc(db, 'users/alu/notas/ex1'), { score: 80, ok: 8, total: 10, label: 'Ex 1', at: serverTimestamp(), seenAt: null, read: false }))
      await assertFails(setDoc(doc(db, 'users/alu/respaldo/a1'), { v: 'v1', state: '{}', won: [], best: 0, epoch: 0, updatedAt: serverTimestamp() }))
      await assertFails(setDoc(doc(db, 'users/alu/ajustes/avatar'), { character: 'buzo', updatedAt: serverTimestamp() }))
      await assertFails(getDoc(doc(db, `inscripciones/2026_${C1}_alu`)))
      await assertFails(getDoc(doc(db, `notasFinales/${NID}`)))
      await assertFails(getDoc(doc(db, 'boletinesPublicados/2026_alu')))
    }

    await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), 'users/alu'), { estado: 'aprobado' }))
    await assertSucceeds(updateDoc(doc(db, 'users/alu'), { visits: 2, lastVisitAt: serverTimestamp() }))
    await assertSucceeds(getDoc(doc(db, `notasFinales/${NID}`)))
    await assertSucceeds(getDoc(doc(db, 'boletinesPublicados/2026_alu')))
  })

  it('el docente puede abrir y cerrar lecturas y miniBoletin en config/herramientas', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'config/herramientas'), {
      consultas: false, entregas: false, lecturas: true, boletinEscuela: true, miniBoletin: true, updatedAt: serverTimestamp(),
    }))
  })
})

