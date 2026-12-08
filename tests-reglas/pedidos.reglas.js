// Reglas del pedido de calificaciones (pedidosCarga) y de la fecha límite de carga (fechasCarga). Emulador (Java):
// npm run test:reglas
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const C1 = 'secundaria-1-A-manana'
const M = 'matematica-sec'
const P = '2026_c1'
const ID = `${P}_${C1}_${M}`
const pedido = (por, extra = {}) => ({ anio: '2026', cursoId: C1, asignaturaId: M, periodoId: P, mensaje: 'Faltan notas', por, at: serverTimestamp(), ...extra })
const fecha = (por, extra = {}) => ({ anio: '2026', periodoId: P, fecha: '2026-12-15', por, at: serverTimestamp(), ...extra })
const leido = (uid) => ({ leidoPor: uid, leidoAt: serverTimestamp() })

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-pedidos', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    for (const [uid, rol] of [['directivo', 'directivo'], ['preceptor', 'preceptor'], ['preceptor2', 'preceptor'], ['docente2', 'docente'], ['docente3', 'docente'], ['familia', 'familia']]) await setDoc(doc(db, `roles/${uid}`), { rol })
    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor' })
    await setDoc(doc(db, `cursoAsignaturas/${C1}_${M}`), { cursoId: C1, asignaturaId: M, anio: '2026', docenteUid: 'docente2', activo: true })
    await setDoc(doc(db, `periodos/${P}`), { nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: null, activo: true })
  })
})
const seed = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `pedidosCarga/${ID}`), pedido('preceptor', { at: new Date() })))

describe('pedidosCarga', () => {
  it('lo crean el preceptor del curso y el administrador; nadie más', async () => {
    for (const uid of ['preceptor2', 'directivo', 'docente2', 'familia', 'alumno']) await assertFails(setDoc(doc(as(uid), `pedidosCarga/${ID}`), pedido(uid)))
    await assertSucceeds(setDoc(doc(as('preceptor'), `pedidosCarga/${ID}`), pedido('preceptor')))
    await assertSucceeds(setDoc(doc(as('docente'), `pedidosCarga/${ID}`), pedido('docente')))
  })
  it('exige id, mensaje corto y no admite nacer leído', async () => {
    const w = (id, extra) => setDoc(doc(as('preceptor'), `pedidosCarga/${id}`), pedido('preceptor', extra))
    await assertFails(w('otro', {}))
    await assertFails(w(ID, { mensaje: 'x'.repeat(201) }))
    await assertFails(w(ID, leido('docente2')))
  })
  it('el docente de la materia solo marca como leído, y una vez', async () => {
    await seed()
    await assertFails(updateDoc(doc(as('docente3'), `pedidosCarga/${ID}`), leido('docente3')))
    await assertFails(updateDoc(doc(as('docente2'), `pedidosCarga/${ID}`), { mensaje: 'otro', ...leido('docente2') }))
    await assertSucceeds(updateDoc(doc(as('docente2'), `pedidosCarga/${ID}`), leido('docente2')))
    await assertFails(updateDoc(doc(as('docente2'), `pedidosCarga/${ID}`), leido('docente2')))
    await assertSucceeds(setDoc(doc(as('preceptor'), `pedidosCarga/${ID}`), pedido('preceptor'))) // volver a pedir
  })
  it('quién lo lee y lo borra', async () => {
    await seed()
    for (const uid of ['preceptor', 'docente2', 'directivo', 'docente']) await assertSucceeds(getDoc(doc(as(uid), `pedidosCarga/${ID}`)))
    for (const uid of ['preceptor2', 'docente3', 'familia', 'alumno']) await assertFails(getDoc(doc(as(uid), `pedidosCarga/${ID}`)))
    await assertFails(deleteDoc(doc(as('docente2'), `pedidosCarga/${ID}`)))
    await assertSucceeds(deleteDoc(doc(as('preceptor'), `pedidosCarga/${ID}`)))
  })
})

describe('fechasCarga', () => {
  it('la ponen el directivo y el administrador', async () => {
    for (const uid of ['preceptor', 'docente2', 'familia', 'alumno']) await assertFails(setDoc(doc(as(uid), `fechasCarga/${P}`), fecha(uid)))
    await assertSucceeds(setDoc(doc(as('directivo'), `fechasCarga/${P}`), fecha('directivo')))
    await assertFails(setDoc(doc(as('directivo'), `fechasCarga/${P}`), fecha('directivo', { fecha: '15/12' })))
    await assertSucceeds(deleteDoc(doc(as('directivo'), `fechasCarga/${P}`)))
  })
  it('la ven preceptores y docentes (también si no existe), no alumnos ni familias', async () => {
    for (const uid of ['preceptor', 'docente2', 'directivo']) await assertSucceeds(getDoc(doc(as(uid), `fechasCarga/${P}`)))
    for (const uid of ['familia', 'alumno']) await assertFails(getDoc(doc(as(uid), `fechasCarga/${P}`)))
  })
})

describe('campos de intensificación en la nota del año', () => {
  const nota = (periodoId, extra) => ({ anio: '2026', cursoId: C1, asignaturaId: M, periodoId, uid: 'alumno', nota: 4, valoracion: null, dic: null, feb: null, por: 'docente2', at: serverTimestamp(), ...extra })
  const w = (periodoId, extra) => setDoc(doc(as('docente2'), `notasFinales/${periodoId}_${C1}_${M}_alumno`), nota(periodoId, extra))
  beforeEach(() => env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), 'periodos/2026_anual'), { nombre: 'Anual', tipo: 'anual', anio: '2026', padreId: null, activo: true })
    await setDoc(doc(ctx.firestore(), `inscripciones/2026_${C1}_alumno`), { anio: '2026', cursoId: C1, uid: 'alumno', activo: true })
  }))
  it('van solo en el año y de 0 a 10', async () => {
    await assertSucceeds(w('2026_anual', { int1: 8, dic1: null, dic2: 4, feb1: null, feb2: null }))
    await assertFails(w('2026_anual', { dic2: 11 }))
    await assertFails(w(P, { dic1: 4 }))
  })
})
