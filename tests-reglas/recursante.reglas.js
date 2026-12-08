// Reglas del alumno recursante (materias sueltas de un curso inferior) con el emulador. Corren en tu computadora (Java):
//   npm run test:reglas
// Cubren: la inscripción de materia suelta, que el docente cargue notas solo de esas materias y que el preceptor del curso
// principal lea y apruebe las notas finales del alumno en el curso inferior (sin cambiar la nota ni tocar otros cursos).
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const now = () => serverTimestamp()
const C2 = 'secundaria-2-A-tarde' // curso inferior: ahí recursa
const C3 = 'secundaria-3-A-manana' // curso principal
const C3B = 'secundaria-3-B-manana' // otro curso, con otro preceptor
const INS2 = `2026_${C2}_alumno`
const INS3 = `2026_${C3}_alumno`
const periodo = 'p-c1'
const finalId = (asig) => `${periodo}_${C2}_${asig}_alumno`

const inscripcion = (extra = {}) => ({ anio: '2026', cursoId: C2, uid: 'alumno', activo: true, soloMaterias: ['matematica-sec'], principalId: C3, at: now(), ...extra })
const nota = (asig, extra = {}) => ({
  anio: '2026', cursoId: C2, asignaturaId: asig, periodoId: periodo, uid: 'alumno', nota: 8, valoracion: 'TEA',
  dic: null, feb: null, por: 'docente2', at: now(), ...extra,
})

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-recursante', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/docente2'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/precep2'), { rol: 'preceptor' }) // preceptor del curso inferior
    await setDoc(doc(db, 'roles/precep3'), { rol: 'preceptor' }) // preceptor del curso principal
    await setDoc(doc(db, 'roles/precep3b'), { rol: 'preceptor' }) // preceptor de otro curso
    await setDoc(doc(db, `cursos/${C2}`), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'tarde', activo: true, preceptorUid: 'precep2' })
    await setDoc(doc(db, `cursos/${C3}`), { nivel: 'secundaria', anio: 3, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'precep3' })
    await setDoc(doc(db, `cursos/${C3B}`), { nivel: 'secundaria', anio: 3, seccion: 'B', turno: 'manana', activo: true, preceptorUid: 'precep3b' })
    await setDoc(doc(db, `periodos/${periodo}`), { anio: '2026', nombre: '1.er cuatrimestre', tipo: 'cuatrimestre', activo: true })
    for (const asig of ['matematica-sec', 'biologia-sec']) {
      await setDoc(doc(db, `cursoAsignaturas/${C2}_${asig}`), { cursoId: C2, asignaturaId: asig, anio: '2026', docenteUid: 'docente2', activo: true })
    }
    await setDoc(doc(db, `inscripciones/${INS3}`), { anio: '2026', cursoId: C3, uid: 'alumno', activo: true })
  })
})
const seedRecursante = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `inscripciones/${INS2}`), { anio: '2026', cursoId: C2, uid: 'alumno', activo: true, soloMaterias: ['matematica-sec'], principalId: C3 }))
const seedFinal = (asig = 'matematica-sec') => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `notasFinales/${finalId(asig)}`), nota(asig, { at: new Date(), estado: 'cargada' })))

describe('inscripción de materia suelta', () => {
  it('el docente y el directivo la crean si el alumno ya está activo en el curso principal', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion()))
  })
  it('el directivo también', async () => {
    await assertSucceeds(setDoc(doc(as('directivo'), `inscripciones/${INS2}`), inscripcion()))
  })
  it('exige curso principal inscripto, distinto del curso, y los dos campos juntos', async () => {
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion({ principalId: C3B }))) // sin inscripción ahí
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion({ principalId: C2 }))) // el mismo curso
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion({ principalId: 'no-existe' })))
    const sinPrincipal = inscripcion(); delete sinPrincipal.principalId
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), sinPrincipal))
    const sinMaterias = inscripcion(); delete sinMaterias.soloMaterias
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), sinMaterias))
  })
  it('la lista de materias tiene de 1 a 10 y es una lista', async () => {
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion({ soloMaterias: [] })))
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion({ soloMaterias: Array.from({ length: 11 }, (_, i) => `m${i}`) })))
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion({ soloMaterias: 'matematica-sec' })))
  })
  it('el curso principal no puede ser él mismo una inscripción de materia suelta', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `inscripciones/${INS3}`), { anio: '2026', cursoId: C3, uid: 'alumno', activo: true, soloMaterias: ['x'], principalId: C2 }))
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion()))
  })
  it('un curso principal dado de baja no sirve', async () => {
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), `inscripciones/${INS3}`), { activo: false }))
    await assertFails(setDoc(doc(as('docente'), `inscripciones/${INS2}`), inscripcion()))
  })
  it('ni el preceptor, ni un docente de materia, ni el alumno la crean', async () => {
    await assertFails(setDoc(doc(as('precep3'), `inscripciones/${INS2}`), inscripcion()))
    await assertFails(setDoc(doc(as('docente2'), `inscripciones/${INS2}`), inscripcion()))
    await assertFails(setDoc(doc(as('alumno'), `inscripciones/${INS2}`), inscripcion()))
  })
  it('una inscripción común sigue funcionando (sin los campos nuevos)', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), `inscripciones/${INS2}`), { anio: '2026', cursoId: C2, uid: 'alumno', activo: true, at: now() }))
  })
})

describe('notas del recursante', () => {
  it('el docente de la materia carga la nota final de una materia que el alumno cursa', async () => {
    await seedRecursante()
    await assertSucceeds(setDoc(doc(as('docente2'), `notasFinales/${finalId('matematica-sec')}`), nota('matematica-sec')))
  })
  it('no de una materia del curso inferior que no cursa', async () => {
    await seedRecursante()
    await assertFails(setDoc(doc(as('docente2'), `notasFinales/${finalId('biologia-sec')}`), nota('biologia-sec')))
  })
  it('un alumno con inscripción común sigue recibiendo notas de todas las materias del curso', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `inscripciones/${INS2}`), { anio: '2026', cursoId: C2, uid: 'alumno', activo: true }))
    await assertSucceeds(setDoc(doc(as('docente2'), `notasFinales/${finalId('biologia-sec')}`), nota('biologia-sec')))
  })
})

describe('preceptor del curso principal', () => {
  it('lee la nota final que el alumno tiene en el curso inferior; el preceptor de otro curso, no', async () => {
    await seedRecursante(); await seedFinal()
    await assertSucceeds(getDoc(doc(as('precep3'), `notasFinales/${finalId('matematica-sec')}`)))
    await assertSucceeds(getDoc(doc(as('precep2'), `notasFinales/${finalId('matematica-sec')}`)))
    await assertFails(getDoc(doc(as('precep3b'), `notasFinales/${finalId('matematica-sec')}`)))
  })
  it('sin inscripción de materia suelta no gana ningún acceso al curso inferior', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `inscripciones/${INS2}`), { anio: '2026', cursoId: C2, uid: 'alumno', activo: true }))
    await seedFinal()
    await assertFails(getDoc(doc(as('precep3'), `notasFinales/${finalId('matematica-sec')}`)))
  })
  it('los dos preceptores aprueban (y piden revisar) sin tocar la nota', async () => {
    await seedRecursante(); await seedFinal()
    await assertSucceeds(updateDoc(doc(as('precep3'), `notasFinales/${finalId('matematica-sec')}`), { estado: 'aprobada', revisadoPor: 'precep3', revisadoAt: now() }))
    await assertSucceeds(updateDoc(doc(as('precep2'), `notasFinales/${finalId('matematica-sec')}`), { estado: 'revisar', aviso: 'Falta la valoración', revisadoPor: 'precep2', revisadoAt: now() }))
    await assertFails(updateDoc(doc(as('precep3'), `notasFinales/${finalId('matematica-sec')}`), { estado: 'aprobada', nota: 10, revisadoPor: 'precep3', revisadoAt: now() }))
  })
  it('un preceptor ajeno no aprueba, ni el que aprueba lo hace a nombre de otro', async () => {
    await seedRecursante(); await seedFinal()
    await assertFails(updateDoc(doc(as('precep3b'), `notasFinales/${finalId('matematica-sec')}`), { estado: 'aprobada', revisadoPor: 'precep3b', revisadoAt: now() }))
    await assertFails(updateDoc(doc(as('precep3'), `notasFinales/${finalId('matematica-sec')}`), { estado: 'aprobada', revisadoPor: 'precep2', revisadoAt: now() }))
  })
  it('no escribe notas ni inscripciones', async () => {
    await seedRecursante()
    await assertFails(setDoc(doc(as('precep3'), `notasFinales/${finalId('matematica-sec')}`), nota('matematica-sec', { por: 'precep3' })))
    await assertFails(updateDoc(doc(as('precep3'), `inscripciones/${INS2}`), { activo: false, at: now() }))
  })
})
