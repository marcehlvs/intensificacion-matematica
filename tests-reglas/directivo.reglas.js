// Qué ve el directivo de las notas: las FINALES (notasFinales) siempre; las PARCIALES (las notas sueltas, en
// notasMateria) solo si el docente de esa materia aceptó su pedido (solicitudesNotas). Corren con el emulador (Java):
//   npm run test:reglas
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, writeBatch, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const unverified = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: false }).firestore()
const now = () => serverTimestamp()

const C1 = 'secundaria-1-A-manana'
const C2 = 'secundaria-2-A-manana'
const M = 'matematica-sec'
const note = (por, extra = {}) => ({ anio: '2026', cursoId: C1, asignaturaId: M, periodoId: '2026_c1', uid: 'alumno', g: [7, 8], manual: null, valoracion: null, dic: null, feb: null, obs: '', por, at: now(), ...extra })
const fin = (por, extra = {}) => ({ anio: '2026', cursoId: C1, asignaturaId: M, periodoId: '2026_c1', uid: 'alumno', nota: 8, valoracion: null, dic: null, feb: null, por, at: now(), ...extra })
const sol = (extra = {}) => ({ anio: '2026', cursoId: C1, asignaturaId: M, periodoId: '2026_c1', directivoUid: 'directivo', docenteUid: 'docente2', estado: 'pendiente', motivo: 'Revisar el criterio de evaluación', respuesta: '', resueltaPor: null, at: now(), ...extra })
const N1 = `2026_c1_${C1}_${M}_alumno`
const NT1 = `2026_t1_${C1}_${M}_alumno`
const S1 = `2026_c1_${C1}_${M}_directivo`
const answer = (por, estado, extra = {}) => ({ estado, respuesta: 'ok', resueltaPor: por, at: now(), ...extra })

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-directivo', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

// Estado de partida (sin reglas): docente (admins), dos directivos, docente2 (dicta Matemática en el curso 1), docente3
// (rol docente, no dicta), preceptor, un alumno inscripto, estructura y periodos (anual, 1.º cuatrimestre, 1.º trimestre y uno de baja).
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/directivo2'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/docente2'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/docente3'), { rol: 'docente' })
    await setDoc(doc(db, 'users/alumno'), { name: 'Alumno', email: 'a@x.com', course: '1', section: 'A', visits: 1, pdfClicks: 0 })
    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor' })
    await setDoc(doc(db, `cursos/${C2}`), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', activo: true, preceptorUid: null })
    await setDoc(doc(db, `asignaturas/${M}`), { nombre: 'Matemática', nivel: 'secundaria', activo: true })
    await setDoc(doc(db, `cursoAsignaturas/${C1}_${M}`), { cursoId: C1, asignaturaId: M, anio: '2026', docenteUid: 'docente2', activo: true })
    await setDoc(doc(db, `inscripciones/2026_${C1}_alumno`), { anio: '2026', cursoId: C1, uid: 'alumno', activo: true })
    await setDoc(doc(db, 'periodos/2026_anual'), { nombre: 'Anual', tipo: 'anual', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_c1'), { nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_anual', fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_t1'), { nombre: '1.º Trimestre', tipo: 'trimestre', anio: '2026', padreId: '2026_c1', fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_viejo'), { nombre: 'Viejo', tipo: 'cuatrimestre', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: false })
  })
})

const seedNote = (id = N1, extra = {}) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `notasMateria/${id}`), note('docente2', { at: new Date(), ...extra })))
const seedFinal = (extra = {}) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `notasFinales/${N1}`), fin('docente2', { at: new Date(), ...extra })))
const seedSol = (estado, extra = {}) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `solicitudesNotas/${S1}`), sol({ estado, at: new Date(), resueltaPor: estado === 'pendiente' ? null : 'docente2', ...extra })))

describe('notasFinales: lo que el directivo ve sin pedir permiso', () => {
  it('el docente y el docente de la materia las cargan; el directivo las lee (por id y por consulta)', async () => {
    await assertSucceeds(setDoc(doc(as('docente2'), `notasFinales/${N1}`), fin('docente2')))
    await assertSucceeds(setDoc(doc(as('docente'), `notasFinales/${N1}`), fin('docente', { nota: 9 })))
    await assertSucceeds(getDoc(doc(as('directivo'), `notasFinales/${N1}`)))
    await assertSucceeds(getDocs(collection(as('directivo'), 'notasFinales')))
    await assertSucceeds(getDoc(doc(as('docente2'), `notasFinales/${N1}`)))
    await assertSucceeds(getDoc(doc(as('preceptor'), `notasFinales/${N1}`)))
  })
  it('el directivo no escribe notas finales; tampoco el docente que no dicta la materia, el preceptor ni el alumno', async () => {
    for (const uid of ['directivo', 'docente3', 'preceptor', 'alumno']) await assertFails(setDoc(doc(as(uid), `notasFinales/${N1}`), fin(uid)))
    await seedFinal()
    await assertFails(deleteDoc(doc(as('directivo'), `notasFinales/${N1}`)))
  })
  it('el alumno, una cuenta sin verificar y un docente de otra materia no las leen', async () => {
    await seedFinal()
    await assertFails(getDoc(doc(as('alumno'), `notasFinales/${N1}`)))
    await assertFails(getDoc(doc(as('docente3'), `notasFinales/${N1}`)))
    await assertFails(getDoc(doc(unverified('directivo'), `notasFinales/${N1}`)))
  })
  it('solo de un cuatrimestre o del año, con el id correcto y el alumno inscripto', async () => {
    const t1 = `2026_t1_${C1}_${M}_alumno`
    await assertFails(setDoc(doc(as('docente2'), `notasFinales/${t1}`), fin('docente2', { periodoId: '2026_t1' }))) // trimestre
    await assertFails(setDoc(doc(as('docente2'), `notasFinales/2026_viejo_${C1}_${M}_alumno`), fin('docente2', { periodoId: '2026_viejo' }))) // de baja
    await assertFails(setDoc(doc(as('docente2'), 'notasFinales/otro-id'), fin('docente2')))
    await assertFails(setDoc(doc(as('docente2'), `notasFinales/2026_c1_${C1}_${M}_otro`), fin('docente2', { uid: 'otro' }))) // no inscripto
    await assertFails(setDoc(doc(as('docente2'), `notasFinales/${N1}`), fin('docente3'))) // «por» es quien escribe
  })
  it('rechaza notas fuera de rango, campos de más, valoración en el año e intensificación en un cuatrimestre', async () => {
    for (const extra of [{ nota: 11 }, { nota: -1 }, { nota: '8' }, { extra: 1 }, { dic: 7 }, { valoracion: 'XX' }]) {
      await assertFails(setDoc(doc(as('docente2'), `notasFinales/${N1}`), fin('docente2', extra)))
    }
    const A1 = `2026_anual_${C1}_${M}_alumno`
    await assertFails(setDoc(doc(as('docente2'), `notasFinales/${A1}`), fin('docente2', { periodoId: '2026_anual', valoracion: 'TEA' })))
    await assertSucceeds(setDoc(doc(as('docente2'), `notasFinales/${A1}`), fin('docente2', { periodoId: '2026_anual', nota: null, dic: 4, feb: 7 })))
    await assertSucceeds(setDoc(doc(as('docente2'), `notasFinales/${N1}`), fin('docente2', { valoracion: 'TEA' })))
  })
  it('un alumno por lote (su notasMateria y su notasFinales juntas): 8 alumnos = 8 lotes a la vez', async () => {
    const uids = Array.from({ length: 8 }, (_, i) => `alu${i}`)
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      for (const u of uids) await setDoc(doc(db, `inscripciones/2026_${C1}_${u}`), { anio: '2026', cursoId: C1, uid: u, activo: true })
    })
    const db = as('docente2') // una sola instancia para los lotes y las referencias
    await Promise.all(uids.map((u) => {
      const batch = writeBatch(db)
      batch.set(doc(db, `notasMateria/2026_c1_${C1}_${M}_${u}`), note('docente2', { uid: u }))
      batch.set(doc(db, `notasFinales/2026_c1_${C1}_${M}_${u}`), fin('docente2', { uid: u }))
      return assertSucceeds(batch.commit())
    }))
  })
  it('mide cuántos alumnos entran en un solo lote (solo informa; exige que entre al menos uno)', async () => {
    const uids = Array.from({ length: 8 }, (_, i) => `alu${i}`)
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      for (const u of uids) await setDoc(doc(db, `inscripciones/2026_${C1}_${u}`), { anio: '2026', cursoId: C1, uid: u, activo: true })
    })
    const db = as('docente2')
    let max = 0
    for (let n = 1; n <= uids.length; n++) {
      const batch = writeBatch(db)
      uids.slice(0, n).forEach((u) => {
        batch.set(doc(db, `notasMateria/2026_c1_${C1}_${M}_${u}`), note('docente2', { uid: u }))
        batch.set(doc(db, `notasFinales/2026_c1_${C1}_${M}_${u}`), fin('docente2', { uid: u }))
      })
      try { await batch.commit(); max = n } catch { break }
    }
    console.log(`LOTE: entran ${max} alumno(s) con notasMateria + notasFinales en un solo lote`)
    if (max < 1) throw new Error('ni un alumno entra en un lote')
  })
})

describe('notasMateria: el directivo ve las parciales solo con el permiso del docente', () => {
  it('sin pedido, con pedido pendiente o rechazado, no las lee', async () => {
    await seedNote()
    await assertFails(getDoc(doc(as('directivo'), `notasMateria/${N1}`)))
    await seedSol('pendiente')
    await assertFails(getDoc(doc(as('directivo'), `notasMateria/${N1}`)))
    await seedSol('rechazada')
    await assertFails(getDoc(doc(as('directivo'), `notasMateria/${N1}`)))
  })
  it('con el pedido aceptado las lee; si el docente lo revoca, deja de leerlas', async () => {
    await seedNote(); await seedSol('aceptada')
    await assertSucceeds(getDoc(doc(as('directivo'), `notasMateria/${N1}`)))
    await assertSucceeds(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente2', 'revocada')))
    await assertFails(getDoc(doc(as('directivo'), `notasMateria/${N1}`)))
  })
  it('lo aceptado vale solo para ese periodo, curso y materia, y solo para quien lo pidió', async () => {
    await seedNote(); await seedNote(NT1, { periodoId: '2026_t1' }); await seedSol('aceptada')
    await assertSucceeds(getDoc(doc(as('directivo'), `notasMateria/${N1}`)))
    await assertFails(getDoc(doc(as('directivo'), `notasMateria/${NT1}`))) // otro periodo
    await assertFails(getDoc(doc(as('directivo2'), `notasMateria/${N1}`))) // otro directivo
    await assertFails(getDoc(doc(as('alumno'), `notasMateria/${N1}`)))
    await assertFails(getDoc(doc(unverified('directivo'), `notasMateria/${N1}`)))
  })
  it('el directivo no lista la colección ni escribe notas, aunque el pedido esté aceptado', async () => {
    await seedNote(); await seedSol('aceptada')
    await assertFails(getDocs(collection(as('directivo'), 'notasMateria')))
    await assertFails(setDoc(doc(as('directivo'), `notasMateria/${N1}`), note('directivo')))
    await assertFails(deleteDoc(doc(as('directivo'), `notasMateria/${N1}`)))
  })
  it('el docente de la materia, el docente (admins) y el preceptor siguen leyendo', async () => {
    await seedNote()
    for (const uid of ['docente', 'docente2', 'preceptor']) await assertSucceeds(getDoc(doc(as(uid), `notasMateria/${N1}`)))
  })
})

describe('solicitudesNotas: el pedido del directivo', () => {
  it('el directivo pide ver las parciales: queda pendiente, con motivo', async () => {
    await assertSucceeds(setDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), sol()))
  })
  it('no se pide aceptado, a nombre de otro directivo, sin motivo, con un docente que no corresponde ni con campos de más', async () => {
    for (const extra of [{ estado: 'aceptada' }, { resueltaPor: 'directivo' }, { respuesta: 'listo' }, { motivo: '' }, { motivo: 'x'.repeat(201) }, { docenteUid: 'docente3' }, { extra: 1 }]) {
      await assertFails(setDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), sol(extra)))
    }
    await assertFails(setDoc(doc(as('directivo2'), `solicitudesNotas/${S1}`), sol())) // id y directivoUid son de otro
    await assertFails(setDoc(doc(as('directivo'), `solicitudesNotas/2026_c1_${C1}_${M}_directivo2`), sol({ directivoUid: 'directivo2' })))
  })
  it('el periodo y la materia del curso tienen que existir y estar activos', async () => {
    await assertFails(setDoc(doc(as('directivo'), `solicitudesNotas/2026_viejo_${C1}_${M}_directivo`), sol({ periodoId: '2026_viejo' })))
    await assertFails(setDoc(doc(as('directivo'), `solicitudesNotas/2026_c1_${C2}_${M}_directivo`), sol({ cursoId: C2 }))) // el curso 2 no dicta la materia
    await assertFails(setDoc(doc(as('directivo'), `solicitudesNotas/2026_c1_${C1}_${M}_directivo`), sol({ anio: '2025' })))
  })
  it('solo el directivo pide: ni el docente, ni el preceptor, ni el alumno, ni una cuenta sin verificar', async () => {
    for (const uid of ['docente', 'docente2', 'preceptor', 'alumno']) await assertFails(setDoc(doc(as(uid), `solicitudesNotas/${S1}`), sol({ directivoUid: uid })))
    await assertFails(setDoc(doc(unverified('directivo'), `solicitudesNotas/${S1}`), sol()))
  })
  it('el directivo no se acepta a sí mismo el pedido ni cambia el motivo después', async () => {
    await seedSol('pendiente')
    await assertFails(updateDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), answer('directivo', 'aceptada')))
    await assertFails(updateDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), { motivo: 'Otro', at: now() })) // pendiente: no se edita
  })
  it('el docente de la materia (y el docente de admins) acepta, rechaza o revoca, sin tocar el resto', async () => {
    await seedSol('pendiente')
    await assertSucceeds(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente2', 'aceptada')))
    await assertSucceeds(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente2', 'rechazada', { respuesta: 'Todavía no cerré las notas' })))
    await assertSucceeds(updateDoc(doc(as('docente'), `solicitudesNotas/${S1}`), answer('docente', 'aceptada')))
    await assertFails(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente2', 'pendiente')))
    await assertFails(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente2', 'aceptada', { motivo: 'cambiado' })))
    await assertFails(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente2', 'aceptada', { directivoUid: 'directivo2' })))
    await assertFails(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente3', 'aceptada'))) // resueltaPor es quien escribe
    await assertFails(updateDoc(doc(as('docente2'), `solicitudesNotas/${S1}`), answer('docente2', 'aceptada', { respuesta: 'x'.repeat(201) })))
  })
  it('un docente que no dicta la materia, el preceptor y el alumno no resuelven', async () => {
    await seedSol('pendiente')
    for (const uid of ['docente3', 'preceptor', 'alumno', 'directivo2']) await assertFails(updateDoc(doc(as(uid), `solicitudesNotas/${S1}`), answer(uid, 'aceptada')))
  })
  it('tras un rechazo o una revocación, el directivo puede volver a pedir; con un pedido aceptado o pendiente, no', async () => {
    const again = { estado: 'pendiente', motivo: 'Necesito verlas para la reunión de padres', respuesta: '', resueltaPor: null, at: now() }
    await seedSol('rechazada')
    await assertSucceeds(updateDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), again))
    await assertFails(updateDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), { ...again, motivo: 'otra vez' })) // ahora está pendiente
    await seedSol('aceptada')
    await assertFails(updateDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), again))
    await seedSol('revocada')
    await assertSucceeds(updateDoc(doc(as('directivo'), `solicitudesNotas/${S1}`), again))
  })
  it('quién lee: el directivo los suyos, el docente de la materia los que le tocan, el docente (admins) todos', async () => {
    await seedSol('pendiente')
    await assertSucceeds(getDoc(doc(as('directivo'), `solicitudesNotas/${S1}`)))
    await assertSucceeds(getDocs(query(collection(as('directivo'), 'solicitudesNotas'), where('directivoUid', '==', 'directivo'))))
    await assertSucceeds(getDoc(doc(as('docente2'), `solicitudesNotas/${S1}`)))
    await assertSucceeds(getDocs(query(collection(as('docente2'), 'solicitudesNotas'), where('docenteUid', '==', 'docente2'))))
    await assertSucceeds(getDocs(collection(as('docente'), 'solicitudesNotas')))
    await assertFails(getDoc(doc(as('directivo2'), `solicitudesNotas/${S1}`)))
    await assertFails(getDocs(query(collection(as('directivo2'), 'solicitudesNotas'), where('directivoUid', '==', 'directivo'))))
    await assertFails(getDoc(doc(as('docente3'), `solicitudesNotas/${S1}`)))
    await assertFails(getDocs(query(collection(as('docente3'), 'solicitudesNotas'), where('docenteUid', '==', 'docente2'))))
    await assertFails(getDoc(doc(as('alumno'), `solicitudesNotas/${S1}`)))
  })
  it('el directivo cancela su pedido mientras está pendiente; después no lo borra', async () => {
    await seedSol('pendiente')
    await assertSucceeds(deleteDoc(doc(as('directivo'), `solicitudesNotas/${S1}`)))
    await seedSol('aceptada')
    await assertFails(deleteDoc(doc(as('directivo'), `solicitudesNotas/${S1}`)))
    await assertFails(deleteDoc(doc(as('docente2'), `solicitudesNotas/${S1}`)))
    await assertSucceeds(deleteDoc(doc(as('docente'), `solicitudesNotas/${S1}`)))
  })
})
