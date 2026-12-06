// Reglas de periodos, notas por materia y boletín publicado (paso 4 de docs/ROLES.md) con el emulador. Corren en tu
// computadora (Java):  npm run test:reglas
// Cubren: quién arma los periodos, quién carga notas (docente, docente de la materia), quién publica el boletín
// (docente, directivo, preceptor del curso) y, sobre todo, que alumnos y familias no vean nada mientras el candado
// «boletinEscuela» esté cerrado o el boletín no esté publicado. Fuera del docente (admins) se lee con getDoc.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const unverified = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: false }).firestore()
const anon = () => env.unauthenticatedContext().firestore()
const now = () => serverTimestamp()

const C1 = 'secundaria-1-A-manana'
const C2 = 'secundaria-2-A-manana'
const M = 'matematica-sec'
const period = (extra = {}) => ({ nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_anual', fechaInicio: '2026-03-02', fechaFin: '2026-06-30', activo: true, at: now(), ...extra })
const note = (por, extra = {}) => ({ anio: '2026', cursoId: C1, asignaturaId: M, periodoId: '2026_c1', uid: 'alumno', g: [7, 8], manual: null, valoracion: null, dic: null, feb: null, obs: '', por, at: now(), ...extra })
const pub = (por, extra = {}) => ({ anio: '2026', cursoId: C1, publicado: true, publicadoPor: por, at: now(), ...extra })
const N1 = `2026_c1_${C1}_${M}_alumno`
const noteId = (periodoId, uid, cursoId = C1) => `${periodoId}_${cursoId}_${M}_${uid}`
const P1 = `2026_${C1}`

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-periodos', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

// Estado de partida (sin reglas): docente (admins), directivo, preceptor del curso 1, otro preceptor, familia de «alumno»,
// docente2 (dicta Matemática en el curso 1) y docente3 (rol docente, no dicta), alumnos, estructura y periodos.
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/preceptor2'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/familia'), { rol: 'familia', hijos: ['alumno'] })
    await setDoc(doc(db, 'familias/familia'), { hijos: ['alumno'] })
    await setDoc(doc(db, 'roles/docente2'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/docente3'), { rol: 'docente' })
    await setDoc(doc(db, 'users/alumno'), { name: 'Alumno', email: 'a@x.com', course: '1', section: 'A', visits: 1, pdfClicks: 0 })
    await setDoc(doc(db, 'users/otro'), { name: 'Otro', email: 'o@x.com', course: '2', section: 'A', visits: 1, pdfClicks: 0 })
    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor' })
    await setDoc(doc(db, `cursos/${C2}`), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor2' })
    await setDoc(doc(db, `asignaturas/${M}`), { nombre: 'Matemática', nivel: 'secundaria', activo: true })
    await setDoc(doc(db, `cursoAsignaturas/${C1}_${M}`), { cursoId: C1, asignaturaId: M, anio: '2026', docenteUid: 'docente2', activo: true })
    await setDoc(doc(db, `cursoAsignaturas/${C2}_${M}`), { cursoId: C2, asignaturaId: M, anio: '2026', docenteUid: 'docente2', activo: true })
    await setDoc(doc(db, `inscripciones/2026_${C1}_alumno`), { anio: '2026', cursoId: C1, uid: 'alumno', activo: true })
    await setDoc(doc(db, `inscripciones/2026_${C2}_otro`), { anio: '2026', cursoId: C2, uid: 'otro', activo: true })
    await setDoc(doc(db, 'periodos/2026_anual'), { nombre: 'Anual', tipo: 'anual', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_c1'), { nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_anual', fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_t1'), { nombre: '1.º Trimestre', tipo: 'trimestre', anio: '2026', padreId: '2026_c1', fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_viejo'), { nombre: 'Viejo', tipo: 'trimestre', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: false })
  })
})

const openTool = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'config/herramientas'), { boletinEscuela: true }))
const seedNote = (extra = {}) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `notasMateria/${N1}`), note('docente2', { at: new Date(), ...extra })))
const seedPublication = (publicado = true, cursoId = C1) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `boletinPublicaciones/2026_${cursoId}`), { anio: '2026', cursoId, publicado, publicadoPor: 'docente', at: new Date() }))

describe('periodos', () => {
  it('el docente y el directivo crean y modifican periodos', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'periodos/2026_c2'), period({ nombre: '2.º Cuatrimestre' })))
    await assertSucceeds(setDoc(doc(as('directivo'), 'periodos/2026_t2'), period({ nombre: '2.º Trimestre', tipo: 'trimestre', padreId: '2026_c1' })))
    await assertSucceeds(updateDoc(doc(as('directivo'), 'periodos/2026_c1'), { fechaFin: '2026-07-10', at: now() }))
  })
  it('el id empieza con el año y solo lleva letras, números y guiones', async () => {
    await assertFails(setDoc(doc(as('docente'), 'periodos/c2'), period()))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2025_c2'), period())) // año distinto del id
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_C2'), period())) // mayúscula
  })
  it('la jerarquía va de trimestre a cuatrimestre a anual, dentro del mismo año', async () => {
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c9'), period({ padreId: '2026_c1' }))) // cuatrimestre bajo cuatrimestre
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_a2'), period({ tipo: 'anual', padreId: '2026_anual' }))) // anual con padre
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c8'), period({ padreId: 'no-existe' })))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c1'), period({ padreId: '2026_c1' }))) // su propio padre
    await assertFails(setDoc(doc(as('docente'), 'periodos/2027_c1'), period({ anio: '2027' }))) // padre de otro año
    await assertSucceeds(setDoc(doc(as('docente'), 'periodos/2026_c7'), period({ padreId: null }))) // sin padre
  })
  it('rechaza datos inválidos y campos de más', async () => {
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c3'), period({ tipo: 'bimestre' })))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c3'), period({ nombre: '' })))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c3'), period({ fechaInicio: '2026-3-2' })))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c3'), period({ fechaInicio: '2026-07-01', fechaFin: '2026-03-01' })))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c3'), period({ extra: 1 })))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_c3'), { ...period(), at: new Date() })) // sin hora del servidor
  })
  it('un periodo no se borra (se da de baja)', async () => {
    await assertFails(deleteDoc(doc(as('docente'), 'periodos/2026_c1')))
    await assertSucceeds(updateDoc(doc(as('docente'), 'periodos/2026_c1'), { activo: false, at: now() }))
  })
  it('alumno, familia, preceptor y docente por rol no escriben', async () => {
    for (const uid of ['alumno', 'familia', 'preceptor', 'docente2'])
      await assertFails(setDoc(doc(as(uid), 'periodos/2026_c5'), period()))
    await assertFails(setDoc(doc(unverified('directivo'), 'periodos/2026_c5'), period()))
    await assertFails(setDoc(doc(anon(), 'periodos/2026_c5'), period()))
  })
  it('lo leen el personal, los docentes y los preceptores; el alumno y la familia no, con el candado cerrado', async () => {
    for (const uid of ['docente', 'directivo', 'docente2', 'preceptor']) await assertSucceeds(getDoc(doc(as(uid), 'periodos/2026_c1')))
    for (const uid of ['alumno', 'familia']) await assertFails(getDoc(doc(as(uid), 'periodos/2026_c1')))
    await assertFails(getDoc(doc(anon(), 'periodos/2026_c1')))
  })
  it('con el candado abierto, cualquier cuenta verificada los lee, pero sigue sin escribir', async () => {
    await openTool()
    await assertSucceeds(getDoc(doc(as('alumno'), 'periodos/2026_c1')))
    await assertFails(getDoc(doc(unverified('alumno'), 'periodos/2026_c1')))
    await assertFails(setDoc(doc(as('alumno'), 'periodos/2026_c5'), period()))
  })
})

describe('notasMateria: quién escribe', () => {
  it('el docente (admins) carga notas', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente')))
  })
  it('el docente de esa materia en ese curso carga notas', async () => {
    await assertSucceeds(setDoc(doc(as('docente2'), `notasMateria/${N1}`), note('docente2')))
    await assertSucceeds(updateDoc(doc(as('docente2'), `notasMateria/${N1}`), { g: [9], at: now(), por: 'docente2' }))
  })
  it('un docente que no la dicta, el directivo, el preceptor, el alumno y la familia no cargan', async () => {
    for (const uid of ['docente3', 'directivo', 'preceptor', 'alumno', 'familia'])
      await assertFails(setDoc(doc(as(uid), `notasMateria/${N1}`), note(uid)))
    await assertFails(setDoc(doc(anon(), `notasMateria/${N1}`), note('x')))
  })
  it('el docente de una materia no carga en otro curso donde no la dicta', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `cursoAsignaturas/${C2}_${M}`), { cursoId: C2, asignaturaId: M, anio: '2026', docenteUid: 'docente3', activo: true }))
    await assertFails(setDoc(doc(as('docente2'), `notasMateria/${noteId('2026_c1', 'otro', C2)}`), note('docente2', { cursoId: C2, uid: 'otro' })))
  })
  it('un docente sin el rol «docente» no carga aunque figure como docenteUid', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `cursoAsignaturas/${C1}_${M}`), { cursoId: C1, asignaturaId: M, anio: '2026', docenteUid: 'sinrol', activo: true })
    })
    await assertFails(setDoc(doc(as('sinrol'), `notasMateria/${N1}`), note('sinrol')))
  })
  it('el id es «periodo_curso_materia_alumno» y «por» es quien escribe', async () => {
    await assertFails(setDoc(doc(as('docente'), 'notasMateria/cualquiera'), note('docente')))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente2'))) // «por» de otra persona
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), { ...note('docente'), at: new Date() }))
  })
  it('el periodo, la materia del curso y la inscripción tienen que existir y estar activos', async () => {
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${noteId('2026_nada', 'alumno')}`), note('docente', { periodoId: '2026_nada' })))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${noteId('2026_viejo', 'alumno')}`), note('docente', { periodoId: '2026_viejo' }))) // dado de baja
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${noteId('2026_c1', 'otro')}`), note('docente', { uid: 'otro' }))) // «otro» no está en el curso 1
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `inscripciones/2026_${C1}_alumno`), { anio: '2026', cursoId: C1, uid: 'alumno', activo: false }))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente'))) // inscripción dada de baja
  })
  it('el año de la nota coincide con el del periodo', async () => {
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { anio: '2027' })))
  })
  it('rechaza notas fuera de rango, de más y campos que no corresponden', async () => {
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { manual: 11 })))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { manual: -1 })))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { g: Array(21).fill(7) })))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { obs: 'x'.repeat(151) })))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { admin: true })))
    await assertSucceeds(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { manual: 8.5, g: Array(20).fill(7) })))
  })
  it('la valoración preliminar es solo del cuatrimestre y la intensificación solo del periodo anual', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { valoracion: 'TEA' })))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { valoracion: 'XYZ' })))
    const tri = noteId('2026_t1', 'alumno')
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${tri}`), note('docente', { periodoId: '2026_t1', valoracion: 'TEA' }))) // trimestre
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${N1}`), note('docente', { dic: 6 }))) // cuatrimestre
    const anual = noteId('2026_anual', 'alumno')
    await assertSucceeds(setDoc(doc(as('docente'), `notasMateria/${anual}`), note('docente', { periodoId: '2026_anual', g: [], dic: 6, feb: null })))
    await assertFails(setDoc(doc(as('docente'), `notasMateria/${anual}`), note('docente', { periodoId: '2026_anual', g: [], dic: 11 })))
  })
  it('se pueden borrar las notas propias, pero no las de otro curso', async () => {
    await seedNote()
    await assertFails(deleteDoc(doc(as('docente3'), `notasMateria/${N1}`)))
    await assertFails(deleteDoc(doc(as('alumno'), `notasMateria/${N1}`)))
    await assertSucceeds(deleteDoc(doc(as('docente2'), `notasMateria/${N1}`)))
    await seedNote()
    await assertSucceeds(deleteDoc(doc(as('docente'), `notasMateria/${N1}`)))
  })
  it('un lote de notas (hasta 8 alumnos) entra en el límite de lecturas de las reglas', async () => {
    const uids = Array.from({ length: 8 }, (_, i) => `alu${i}`)
    await env.withSecurityRulesDisabled(async (ctx) => {
      for (const u of uids) await setDoc(doc(ctx.firestore(), `inscripciones/2026_${C1}_${u}`), { anio: '2026', cursoId: C1, uid: u, activo: true })
    })
    const db = as('docente2') // una sola instancia: el lote y las referencias tienen que ser de la misma
    const batch = writeBatch(db)
    uids.forEach((u) => batch.set(doc(db, `notasMateria/${noteId('2026_c1', u)}`), note('docente2', { uid: u })))
    await assertSucceeds(batch.commit())
  })
})

describe('notasMateria: quién lee', () => {
  it('el docente, el docente de la materia y el preceptor del curso la leen; el directivo no (sus permisos: directivo.reglas.js)', async () => {
    await seedNote()
    for (const uid of ['docente', 'docente2', 'preceptor']) await assertSucceeds(getDoc(doc(as(uid), `notasMateria/${N1}`)))
    await assertFails(getDoc(doc(as('directivo'), `notasMateria/${N1}`)))
    await assertSucceeds(getDocs(collection(as('docente'), 'notasMateria')))
  })
  it('el preceptor de otro curso y el docente de otra materia no', async () => {
    await seedNote()
    await assertFails(getDoc(doc(as('preceptor2'), `notasMateria/${N1}`)))
    await assertFails(getDoc(doc(as('docente3'), `notasMateria/${N1}`)))
    await assertFails(getDoc(doc(anon(), `notasMateria/${N1}`)))
  })
  it('el alumno y la familia no ven nada con el candado cerrado, aunque el boletín esté publicado', async () => {
    await seedNote(); await seedPublication(true)
    for (const uid of ['alumno', 'familia']) await assertFails(getDoc(doc(as(uid), `notasMateria/${N1}`)))
  })
  it('con el candado abierto pero sin publicar, tampoco', async () => {
    await seedNote(); await openTool()
    for (const uid of ['alumno', 'familia']) await assertFails(getDoc(doc(as(uid), `notasMateria/${N1}`)))
    await seedPublication(false)
    for (const uid of ['alumno', 'familia']) await assertFails(getDoc(doc(as(uid), `notasMateria/${N1}`)))
  })
  it('con el candado abierto y el boletín del curso publicado, el alumno ve las suyas y la familia las de su hijo', async () => {
    await seedNote(); await openTool(); await seedPublication(true)
    for (const uid of ['alumno', 'familia']) await assertSucceeds(getDoc(doc(as(uid), `notasMateria/${N1}`)))
  })
  it('nadie más las ve: otro alumno, una familia sin vínculo, una cuenta sin verificar', async () => {
    await seedNote(); await openTool(); await seedPublication(true)
    await assertFails(getDoc(doc(as('otro'), `notasMateria/${N1}`)))
    await assertFails(getDoc(doc(unverified('alumno'), `notasMateria/${N1}`)))
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'roles/familia2'), { rol: 'familia', hijos: ['otro'] })
      await setDoc(doc(ctx.firestore(), 'familias/familia2'), { hijos: ['otro'] })
    })
    await assertFails(getDoc(doc(as('familia2'), `notasMateria/${N1}`)))
  })
  it('a la familia sin el rol «familia» no le sirve el vínculo', async () => {
    await seedNote(); await openTool(); await seedPublication(true)
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'roles/familia'), { rol: 'preceptor' }))
    await assertFails(getDoc(doc(as('familia'), `notasMateria/${N1}`)))
  })
  it('publicar otro curso no habilita este', async () => {
    await seedNote(); await openTool(); await seedPublication(true, C2)
    await assertFails(getDoc(doc(as('alumno'), `notasMateria/${N1}`)))
  })
  it('despublicar vuelve a ocultarlo', async () => {
    await seedNote(); await openTool(); await seedPublication(true)
    await assertSucceeds(getDoc(doc(as('alumno'), `notasMateria/${N1}`)))
    await assertSucceeds(updateDoc(doc(as('docente'), `boletinPublicaciones/${P1}`), { publicado: false, publicadoPor: 'docente', at: now() }))
    await assertFails(getDoc(doc(as('alumno'), `notasMateria/${N1}`)))
  })
  it('el alumno no puede listar la colección', async () => {
    await seedNote(); await openTool(); await seedPublication(true)
    await assertFails(getDocs(collection(as('alumno'), 'notasMateria')))
  })
})

describe('boletinPublicaciones', () => {
  it('el docente y el directivo publican cualquier curso', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), `boletinPublicaciones/${P1}`), pub('docente')))
    await assertSucceeds(setDoc(doc(as('directivo'), `boletinPublicaciones/2026_${C2}`), pub('directivo', { cursoId: C2 })))
  })
  it('el preceptor publica solo el curso a su cargo', async () => {
    await assertSucceeds(setDoc(doc(as('preceptor'), `boletinPublicaciones/${P1}`), pub('preceptor')))
    await assertFails(setDoc(doc(as('preceptor'), `boletinPublicaciones/2026_${C2}`), pub('preceptor', { cursoId: C2 })))
    await assertSucceeds(updateDoc(doc(as('preceptor'), `boletinPublicaciones/${P1}`), { publicado: false, publicadoPor: 'preceptor', at: now() }))
  })
  it('alumno, familia y docentes por rol no publican', async () => {
    for (const uid of ['alumno', 'familia', 'docente2', 'docente3'])
      await assertFails(setDoc(doc(as(uid), `boletinPublicaciones/${P1}`), pub(uid)))
    await assertFails(setDoc(doc(unverified('preceptor'), `boletinPublicaciones/${P1}`), pub('preceptor')))
  })
  it('el id es «año_cursoId», el curso existe y «publicadoPor» es quien escribe', async () => {
    await assertFails(setDoc(doc(as('docente'), 'boletinPublicaciones/cualquiera'), pub('docente')))
    await assertFails(setDoc(doc(as('docente'), `boletinPublicaciones/${P1}`), pub('directivo')))
    await assertFails(setDoc(doc(as('docente'), 'boletinPublicaciones/2026_no-existe'), pub('docente', { cursoId: 'no-existe' })))
    await assertFails(setDoc(doc(as('docente'), `boletinPublicaciones/${P1}`), pub('docente', { extra: 1 })))
    await assertFails(setDoc(doc(as('docente'), `boletinPublicaciones/${P1}`), { ...pub('docente'), at: new Date() }))
  })
  it('un preceptor no puede apropiarse de otro curso cambiando el curso de un documento', async () => {
    await seedPublication(true, C2)
    await assertFails(updateDoc(doc(as('preceptor'), `boletinPublicaciones/2026_${C2}`), { publicado: false, publicadoPor: 'preceptor', at: now() }))
  })
  it('no se borra', async () => {
    await seedPublication(true)
    await assertFails(deleteDoc(doc(as('docente'), `boletinPublicaciones/${P1}`)))
  })
  it('lo leen el personal y el preceptor del curso; el alumno y la familia, solo con el candado abierto', async () => {
    await seedPublication(true)
    for (const uid of ['docente', 'directivo', 'preceptor']) await assertSucceeds(getDoc(doc(as(uid), `boletinPublicaciones/${P1}`)))
    for (const uid of ['alumno', 'familia', 'preceptor2']) await assertFails(getDoc(doc(as(uid), `boletinPublicaciones/${P1}`)))
    await openTool()
    for (const uid of ['alumno', 'familia']) await assertSucceeds(getDoc(doc(as(uid), `boletinPublicaciones/${P1}`)))
    await assertFails(getDoc(doc(anon(), `boletinPublicaciones/${P1}`)))
  })
})

describe('convivencia con lo que ya funciona', () => {
  it('el alumno sigue sin tocar «calificaciones» ni la intensificación por estas reglas', async () => {
    await assertFails(setDoc(doc(as('alumno'), 'calificaciones/2026_1-A_matematica_alumno'), { year: '2026' }))
  })
  it('el candado «boletinEscuela» lo cambia solo el docente, con un valor booleano', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'config/herramientas'), { boletinEscuela: true, updatedAt: now() }))
    await assertFails(setDoc(doc(as('docente'), 'config/herramientas'), { boletinEscuela: 'si', updatedAt: now() }))
    await assertFails(setDoc(doc(as('directivo'), 'config/herramientas'), { boletinEscuela: true, updatedAt: now() }))
    await assertFails(setDoc(doc(as('alumno'), 'config/herramientas'), { boletinEscuela: true, updatedAt: now() }))
  })
})
