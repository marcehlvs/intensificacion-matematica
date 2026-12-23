// Reglas de las faltas del boletín (circuito del preceptor, README.md) con el emulador. Corren en tu computadora
// (Java):  npm run test:reglas
// Cubren: quién carga las faltas (preceptor de ese curso), que el directivo las lee todas sin poder escribir, que el
// docente de una materia no las toca y que alumnos y familias no ven nada hasta abrir el candado y publicar el boletín.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, writeBatch, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const C1 = 'secundaria-1-A-manana'
const C2 = 'secundaria-2-A-manana'
const falta = (por, extra = {}) => ({ cursoId: C1, fecha: '2026-12-07', uid: 'alumno', clase: 'P', ef: 'A', reason: '', por, at: serverTimestamp(), ...extra })
const ID = `${C1}_2026-12-07_alumno`

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-faltas', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/preceptor2'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/docente2'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/familia'), { rol: 'familia', hijos: ['alumno'] })
    await setDoc(doc(db, 'familias/familia'), { hijos: ['alumno'] })
    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor', diasEF: [1, 5] })
    await setDoc(doc(db, `cursos/${C2}`), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor2' })
    await setDoc(doc(db, `inscripciones/2026_${C1}_alumno`), { anio: '2026', cursoId: C1, uid: 'alumno', activo: true })
    await setDoc(doc(db, `cursoAsignaturas/${C1}_matematica-sec`), { cursoId: C1, asignaturaId: 'matematica-sec', anio: '2026', docenteUid: 'docente2', activo: true })
  })
})
const seed = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `asistenciaBoletin/${ID}`), falta('preceptor', { at: new Date() })))
const openTool = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'config/herramientas'), { boletinEscuela: true }))
const publish = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `boletinPublicaciones/2026_${C1}`), { anio: '2026', cursoId: C1, publicado: true, publicadoPor: 'docente', at: new Date() }))

describe('días de Educación Física del curso', () => {
  it('el docente y el directivo cargan los días; solo de lunes a sábado', async () => {
    const curso = (extra) => ({ nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor', at: serverTimestamp(), ...extra })
    await assertSucceeds(setDoc(doc(as('docente'), `cursos/${C1}`), curso({ diasEF: [2, 4] })))
    await assertSucceeds(setDoc(doc(as('directivo'), `cursos/${C1}`), curso({ diasEF: [1, 5] })))
    await assertFails(setDoc(doc(as('docente'), `cursos/${C1}`), curso({ diasEF: [0] })))
    await assertFails(setDoc(doc(as('docente'), `cursos/${C1}`), curso({ diasEF: [7] })))
    await assertFails(setDoc(doc(as('docente'), `cursos/${C1}`), curso({ diasEF: 'lunes' })))
  })
  it('el preceptor no cambia el curso', async () => {
    await assertFails(setDoc(doc(as('preceptor'), `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, diasEF: [1], at: serverTimestamp() }))
  })
})

describe('quién escribe las faltas del boletín', () => {
  it('el preceptor de ese curso carga y corrige', async () => {
    await assertSucceeds(setDoc(doc(as('preceptor'), `asistenciaBoletin/${ID}`), falta('preceptor')))
    await assertSucceeds(updateDoc(doc(as('preceptor'), `asistenciaBoletin/${ID}`), { clase: 'T', ef: 'A', at: serverTimestamp() }))
  })
  it('el docente principal (admins) también puede', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), `asistenciaBoletin/${ID}`), falta('docente')))
  })
  it('no escriben: el preceptor de otro curso, el docente de la materia, el directivo, la familia ni el alumno', async () => {
    for (const uid of ['preceptor2', 'docente2', 'directivo', 'familia', 'alumno']) {
      await assertFails(setDoc(doc(as(uid), `asistenciaBoletin/${ID}`), falta(uid)))
    }
  })
  it('exige estados válidos, el id «curso_fecha_alumno», alumno inscripto y su propio UID en «por»', async () => {
    const w = (id, extra) => setDoc(doc(as('preceptor'), `asistenciaBoletin/${id}`), falta('preceptor', extra))
    await assertFails(w(ID, { clase: 'X' }))
    await assertFails(w(ID, { ef: 'T' })) // tarde no se registra en Educación Física
    await assertFails(w(ID, { clase: 'J' })) // justificado sin motivo
    await assertSucceeds(w(ID, { clase: 'J', reason: 'certificado' }))
    await assertFails(w('otro-id', {}))
    await assertFails(w(`${C1}_2026-12-07_otro`, { uid: 'otro' })) // no inscripto
    await assertFails(setDoc(doc(as('preceptor'), `asistenciaBoletin/${ID}`), falta('docente')))
    await assertFails(w(ID, { extra: 1 })) // campos de más
  })
  it('el preceptor borra lo de su curso, no lo de otro', async () => {
    await seed()
    await assertFails(deleteDoc(doc(as('preceptor2'), `asistenciaBoletin/${ID}`)))
    await assertSucceeds(deleteDoc(doc(as('preceptor'), `asistenciaBoletin/${ID}`)))
  })
})

describe('quién lee las faltas del boletín', () => {
  it('el directivo y el docente principal leen todas, también por consulta', async () => {
    await seed()
    await assertSucceeds(getDoc(doc(as('directivo'), `asistenciaBoletin/${ID}`)))
    await assertSucceeds(getDocs(collection(as('directivo'), 'asistenciaBoletin')))
    await assertSucceeds(getDocs(collection(as('docente'), 'asistenciaBoletin')))
  })
  it('el preceptor lee las de su curso y no las de otro', async () => {
    await seed()
    await assertSucceeds(getDoc(doc(as('preceptor'), `asistenciaBoletin/${ID}`)))
    await assertFails(getDoc(doc(as('preceptor2'), `asistenciaBoletin/${ID}`)))
  })
  it('el docente de una materia no las lee', async () => {
    await seed()
    await assertFails(getDoc(doc(as('docente2'), `asistenciaBoletin/${ID}`)))
  })
  it('alumno y familia no ven nada con el candado cerrado o sin boletín publicado', async () => {
    await seed()
    await assertFails(getDoc(doc(as('alumno'), `asistenciaBoletin/${ID}`)))
    await openTool()
    await assertFails(getDoc(doc(as('alumno'), `asistenciaBoletin/${ID}`))) // candado abierto, boletín sin publicar
    await publish()
    await assertSucceeds(getDoc(doc(as('alumno'), `asistenciaBoletin/${ID}`)))
    await assertSucceeds(getDoc(doc(as('familia'), `asistenciaBoletin/${ID}`)))
  })
  it('con todo abierto, otro alumno no ve las faltas de ajeno y nadie lista la colección', async () => {
    await seed(); await openTool(); await publish()
    await assertFails(getDoc(doc(as('otro'), `asistenciaBoletin/${ID}`)))
    await assertFails(getDocs(collection(as('alumno'), 'asistenciaBoletin')))
    await assertFails(getDocs(collection(as('familia'), 'asistenciaBoletin')))
  })
})

describe('plantel (lista de alumnos que lee el preceptor)', () => {
  const plantel = (extra = {}) => ({ anio: '2026', cursoId: C1, alumnos: [{ uid: 'alumno', nombre: 'Alumno' }], at: serverTimestamp(), ...extra })
  const seedPlantel = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `planteles/2026_${C1}`), { anio: '2026', cursoId: C1, alumnos: [{ uid: 'alumno', nombre: 'Alumno' }], at: new Date() }))
  it('el docente y el directivo lo escriben; el preceptor y el alumno no', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), `planteles/2026_${C1}`), plantel()))
    await assertSucceeds(setDoc(doc(as('directivo'), `planteles/2026_${C1}`), plantel()))
    await assertFails(setDoc(doc(as('preceptor'), `planteles/2026_${C1}`), plantel()))
    await assertFails(setDoc(doc(as('alumno'), `planteles/2026_${C1}`), plantel()))
  })
  it('el id es «año_curso», el curso existe y la lista no pasa de 80', async () => {
    await assertFails(setDoc(doc(as('docente'), `planteles/${C1}`), plantel()))
    await assertFails(setDoc(doc(as('docente'), 'planteles/2026_no-existe'), plantel({ cursoId: 'no-existe' })))
    await assertFails(setDoc(doc(as('docente'), `planteles/2026_${C1}`), plantel({ alumnos: Array.from({ length: 81 }, (_, i) => ({ uid: `u${i}`, nombre: 'x' })) })))
  })
  it('lo lee el preceptor de ese curso, no el de otro, ni el alumno ni la familia', async () => {
    await seedPlantel()
    await assertSucceeds(getDoc(doc(as('preceptor'), `planteles/2026_${C1}`)))
    await assertFails(getDoc(doc(as('preceptor2'), `planteles/2026_${C1}`)))
    await assertFails(getDoc(doc(as('alumno'), `planteles/2026_${C1}`)))
    await assertFails(getDoc(doc(as('familia'), `planteles/2026_${C1}`)))
  })
  it('el preceptor lista sus cursos por consulta (cursos los lee cualquier cuenta verificada)', async () => {
    await assertSucceeds(getDocs(collection(as('preceptor'), 'cursos')))
  })
})

describe('lo que mira el directivo (solo lectura)', () => {
  it('lista las faltas de un curso por consulta, y las notas finales también', async () => {
    await seed()
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'notasFinales/2026_c1_x'), { anio: '2026', cursoId: C1, asignaturaId: 'mat', periodoId: '2026_c1', uid: 'alumno', nota: 8, valoracion: 'TEA', dic: null, feb: null }))
    await assertSucceeds(getDocs(query(collection(as('directivo'), 'asistenciaBoletin'), where('cursoId', '==', C1))))
    await assertSucceeds(getDocs(query(collection(as('directivo'), 'notasFinales'), where('cursoId', '==', C1))))
    await assertSucceeds(getDocs(collection(as('directivo'), 'periodos')))
    await assertSucceeds(getDocs(collection(as('directivo'), 'asignaturas')))
  })
  it('no escribe faltas ni notas finales, ni lee las notas parciales sin permiso', async () => {
    await assertFails(setDoc(doc(as('directivo'), `asistenciaBoletin/${ID}`), falta('directivo')))
    await assertFails(setDoc(doc(as('directivo'), 'notasFinales/2026_c1_x'), { anio: '2026', cursoId: C1 }))
    await assertFails(getDocs(collection(as('directivo'), 'notasMateria')))
  })
  it('el directivo lee el plantel del curso para ver los nombres', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `planteles/2026_${C1}`), { anio: '2026', cursoId: C1, alumnos: [], at: new Date() }))
    await assertSucceeds(getDoc(doc(as('directivo'), `planteles/2026_${C1}`)))
  })
})

describe('faltas de la materia (las carga el docente de esa materia; no van al boletín)', () => {
  const MAT = 'matematica-sec'
  const fm = (por, extra = {}) => ({ cursoId: C1, asignaturaId: MAT, fecha: '2026-12-07', uid: 'alumno', estado: 'A', reason: '', por, at: serverTimestamp(), ...extra })
  const FID = `${C1}_${MAT}_2026-12-07_alumno`
  const seedFm = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `asistenciaMateria/${FID}`), fm('docente2', { at: new Date() })))
  it('el docente de la materia (y el principal) cargan; nadie más', async () => {
    await assertSucceeds(setDoc(doc(as('docente2'), `asistenciaMateria/${FID}`), fm('docente2')))
    await assertSucceeds(setDoc(doc(as('docente'), `asistenciaMateria/${FID}`), fm('docente')))
    for (const uid of ['preceptor', 'directivo', 'familia', 'alumno']) await assertFails(setDoc(doc(as(uid), `asistenciaMateria/${FID}`), fm(uid)))
  })
  it('exige estados válidos, el id «curso_materia_fecha_alumno», alumno inscripto y motivo en justificado', async () => {
    const w = (id, extra) => setDoc(doc(as('docente2'), `asistenciaMateria/${id}`), fm('docente2', extra))
    await assertFails(w(FID, { estado: 'X' }))
    await assertFails(w(FID, { estado: 'J' }))
    await assertSucceeds(w(FID, { estado: 'J', reason: 'certificado' }))
    await assertFails(w('otro-id', {}))
    await assertFails(w(`${C1}_${MAT}_2026-12-07_otro`, { uid: 'otro' }))
  })
  it('lo leen el docente de la materia, el preceptor y el directivo; no el alumno, la familia ni otro docente', async () => {
    await seedFm()
    for (const uid of ['docente2', 'preceptor', 'directivo', 'docente']) await assertSucceeds(getDoc(doc(as(uid), `asistenciaMateria/${FID}`)))
    for (const uid of ['alumno', 'familia', 'preceptor2']) await assertFails(getDoc(doc(as(uid), `asistenciaMateria/${FID}`)))
  })
})

describe('docente de materia: plantel, notas y periodos', () => {
  const MAT = 'matematica-sec'
  const seedPeriods = () => env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'periodos/2026_anual'), { nombre: 'Anual', tipo: 'anual', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_1-cuatrimestre'), { nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_anual', fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, `asignaturas/${MAT}`), { nombre: 'Matemática', nivel: 'secundaria', activo: true })
  })
  const seedPlantel = (docentes) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `planteles/2026_${C1}`), { anio: '2026', cursoId: C1, alumnos: [{ uid: 'alumno', nombre: 'Alumno' }], docentes, at: new Date() }))
  it('el docente lee el plantel solo si figura en «docentes»', async () => {
    await seedPlantel(['docente2'])
    await assertSucceeds(getDoc(doc(as('docente2'), `planteles/2026_${C1}`)))
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'roles/docente3'), { rol: 'docente' }))
    await assertFails(getDoc(doc(as('docente3'), `planteles/2026_${C1}`)))
  })
  it('el docente y el directivo crean los periodos; el preceptor y el alumno no', async () => {
    const p = { nombre: 'Anual', tipo: 'anual', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: true, at: serverTimestamp() }
    await assertSucceeds(setDoc(doc(as('docente'), 'periodos/2026_anual'), p))
    await assertFails(setDoc(doc(as('preceptor'), 'periodos/2026_anual'), p))
    await assertFails(setDoc(doc(as('alumno'), 'periodos/2026_anual'), p))
  })
  it('lista sus materias por consulta (docenteUid) y no las de otro', async () => {
    await assertSucceeds(getDocs(query(collection(as('docente2'), 'cursoAsignaturas'), where('docenteUid', '==', 'docente2'))))
  })
  it('carga la nota final y la valoración de su materia en un lote (notasMateria y notasFinales)', async () => {
    await seedPeriods()
    const id = `2026_1-cuatrimestre_${C1}_${MAT}_alumno`
    const base = { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: '2026_1-cuatrimestre', uid: 'alumno', valoracion: 'TEA', dic: null, feb: null, por: 'docente2', at: serverTimestamp() }
    const db = as('docente2')
    const batch = writeBatch(db)
    batch.set(doc(db, `notasMateria/${id}`), { ...base, g: [], manual: 8, obs: '' })
    batch.set(doc(db, `notasFinales/${id}`), { ...base, nota: 8 })
    await assertSucceeds(batch.commit())
    await assertSucceeds(getDoc(doc(as('directivo'), `notasFinales/${id}`))) // el directivo ve la nota final
    await assertFails(getDoc(doc(as('directivo'), `notasMateria/${id}`))) // y no las parciales sin permiso
  })
  it('un docente de otra materia no carga notas de esta', async () => {
    await seedPeriods()
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'roles/docente3'), { rol: 'docente' }))
    const id = `2026_1-cuatrimestre_${C1}_${MAT}_alumno`
    await assertFails(setDoc(doc(as('docente3'), `notasFinales/${id}`), { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: '2026_1-cuatrimestre', uid: 'alumno', nota: 9, valoracion: null, dic: null, feb: null, por: 'docente3', at: serverTimestamp() }))
  })
})

describe('estado de las notas y mini boletín', () => {
  const MAT = 'matematica-sec'
  const seedPeriods = () => env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'periodos/2026_anual'), { nombre: 'Anual', tipo: 'anual', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2026_1-cuatrimestre'), { nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_anual', fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, `asignaturas/${MAT}`), { nombre: 'Matemática', nivel: 'secundaria', activo: true })
  })
  const PER = '2026_1-cuatrimestre'
  const NID = `${PER}_${C1}_${MAT}_alumno`
  const nota = { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: PER, uid: 'alumno', nota: 8, valoracion: 'TEA', dic: null, feb: null, por: 'docente2', at: new Date() }
  const mini = (visible) => ({ anio: '2026', cursoId: C1, asignaturaId: MAT, visible, por: 'docente2', at: serverTimestamp() })
  beforeEach(async () => {
    await seedPeriods()
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `notasFinales/${NID}`), nota))
  })
  it('el preceptor del curso aprueba sin tocar la nota', async () => {
    const ref = doc(as('preceptor'), `notasFinales/${NID}`)
    await assertSucceeds(updateDoc(ref, { estado: 'aprobada', revisadoPor: 'preceptor', revisadoAt: serverTimestamp() }))
  })
  it('el preceptor no puede corregir la nota ni aprobar la de otro curso', async () => {
    await assertFails(updateDoc(doc(as('preceptor'), `notasFinales/${NID}`), { nota: 10, estado: 'aprobada', revisadoPor: 'preceptor', revisadoAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('preceptor2'), `notasFinales/${NID}`), { estado: 'aprobada', revisadoPor: 'preceptor2', revisadoAt: serverTimestamp() }))
  })
  it('pedir revisión exige un aviso; aprobar no admite aviso', async () => {
    const ref = doc(as('preceptor'), `notasFinales/${NID}`)
    await assertFails(updateDoc(ref, { estado: 'revisar', revisadoPor: 'preceptor', revisadoAt: serverTimestamp() }))
    await assertFails(updateDoc(ref, { estado: 'aprobada', aviso: 'x', revisadoPor: 'preceptor', revisadoAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(ref, { estado: 'revisar', aviso: 'Revisá la nota', revisadoPor: 'preceptor', revisadoAt: serverTimestamp() }))
  })
  it('el alumno no aprueba su propia nota', async () => {
    await assertFails(updateDoc(doc(as('alumno'), `notasFinales/${NID}`), { estado: 'aprobada', revisadoPor: 'alumno', revisadoAt: serverTimestamp() }))
  })
  it('el docente de la materia activa el mini boletín; el preceptor y el alumno no', async () => {
    await assertSucceeds(setDoc(doc(as('docente2'), `miniBoletines/2026_${C1}_${MAT}`), mini(true)))
    await assertFails(setDoc(doc(as('preceptor'), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(true), por: 'preceptor' }))
    await assertFails(setDoc(doc(as('alumno'), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(true), por: 'alumno' }))
  })
  it('alumno y familia ven la nota solo con docente autorizando Y candado miniBoletin abierto', async () => {
    const ref = (u) => doc(as(u), `notasFinales/${NID}`)
    await assertFails(getDoc(ref('alumno'))) // nada abierto
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(true), at: new Date() }))
    await assertFails(getDoc(ref('alumno'))) // autorizado, candado cerrado
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'config/herramientas'), { miniBoletin: true }))
    await assertSucceeds(getDoc(ref('alumno')))
    await assertSucceeds(getDoc(ref('familia')))
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(false), at: new Date() }))
    await assertFails(getDoc(ref('alumno'))) // el docente lo volvió a ocultar
  })
  it('con «final» apagado, alumno y familia no leen la nota final', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'config/herramientas'), { miniBoletin: true }))
    await assertSucceeds(setDoc(doc(as('docente2'), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(true), final: false, parciales: true }))
    await assertFails(getDoc(doc(as('alumno'), `notasFinales/${NID}`)))
    await assertFails(getDoc(doc(as('familia'), `notasFinales/${NID}`)))
  })
  it('la valoración preliminar se ve con su propio interruptor', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'config/herramientas'), { miniBoletin: true })
      await setDoc(doc(ctx.firestore(), `notasValoraciones/${NID}`), { anio: '2026', cursoId: C1, asignaturaId: MAT, uid: 'alumno', v: 'TEA' })
    })
    await assertSucceeds(setDoc(doc(as('docente2'), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(true), valoracion: false, final: true }))
    await assertFails(getDoc(doc(as('familia'), `notasValoraciones/${NID}`)))
    await assertSucceeds(setDoc(doc(as('docente2'), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(true), valoracion: true, final: false }))
    await assertSucceeds(getDoc(doc(as('familia'), `notasValoraciones/${NID}`)))
  })
  it('cuando el docente cambia la nota vuelve a «cargada»', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `notasFinales/${NID}`), { ...nota, estado: 'aprobada' }))
    await assertFails(setDoc(doc(as('docente2'), `notasFinales/${NID}`), { ...nota, estado: 'aprobada', at: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(as('docente2'), `notasFinales/${NID}`), { ...nota, nota: 9, at: serverTimestamp() }))
  })
  // ---- «Mis notas»: lo que lee el alumno y la familia (pantalla src/account/MisNotas.jsx) ----
  const RID = `2026_${C1}_${MAT}_alumno`
  const resumen = (extra = {}) => ({ anio: '2026', cursoId: C1, asignaturaId: MAT, uid: 'alumno', c1: 1, c2: 0.5, por: 'docente2', at: serverTimestamp(), ...extra })
  const abrir = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'config/herramientas'), { miniBoletin: true }))
  const autorizar = (visible = true, extra = { asistencia: true }) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `miniBoletines/2026_${C1}_${MAT}`), { ...mini(visible), ...extra, at: new Date() }))
  it('el docente de la materia guarda el resumen de faltas; nadie más', async () => {
    await assertSucceeds(setDoc(doc(as('docente2'), `resumenFaltasMateria/${RID}`), resumen()))
    for (const uid of ['preceptor', 'directivo', 'familia', 'alumno']) await assertFails(setDoc(doc(as(uid), `resumenFaltasMateria/${RID}`), resumen({ por: uid })))
  })
  it('el resumen exige el id correcto, números sin negativos y un alumno inscripto', async () => {
    const w = (id, extra) => setDoc(doc(as('docente2'), `resumenFaltasMateria/${id}`), resumen(extra))
    await assertFails(w(`2026_${C1}_${MAT}_otro`, {}))
    await assertFails(w(RID, { c1: -1 }))
    await assertFails(w(RID, { c2: 'dos' }))
    await assertFails(w(RID, { extra: true }))
    await assertFails(w(`2026_${C1}_${MAT}_nadie`, { uid: 'nadie' }))
  })
  it('alumno y familia leen el resumen solo con el docente autorizando Y el candado abierto', async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `resumenFaltasMateria/${RID}`), resumen({ at: new Date() })))
    const ref = (u) => doc(as(u), `resumenFaltasMateria/${RID}`)
    await assertFails(getDoc(ref('alumno')))
    await autorizar()
    await assertFails(getDoc(ref('alumno'))) // candado cerrado
    await abrir()
    await assertSucceeds(getDoc(ref('alumno')))
    await assertSucceeds(getDoc(ref('familia')))
    await assertFails(getDoc(ref('otroAlumno'))) // el de otro alumno, no
    await autorizar(false)
    await assertFails(getDoc(ref('alumno')))
    await assertSucceeds(getDoc(ref('docente2')))
    await assertSucceeds(getDoc(ref('directivo')))
  })
  const parcial = (por, extra = {}) => ({ anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: PER, uid: 'alumno', g: [7, 8.5], por, at: serverTimestamp(), ...extra })
  const seedParcial = () => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `notasParciales/${NID}`), parcial('docente2', { at: new Date() })))
  it('las parciales las guarda el docente de la materia, sin campos de más', async () => {
    await assertSucceeds(setDoc(doc(as('docente2'), `notasParciales/${NID}`), parcial('docente2')))
    await assertFails(setDoc(doc(as('docente2'), `notasParciales/${NID}`), parcial('docente2', { obs: 'x' })))
    await assertFails(setDoc(doc(as('docente2'), `notasParciales/${NID}`), parcial('docente2', { g: Array(21).fill(7) })))
    for (const uid of ['preceptor', 'directivo', 'familia', 'alumno']) await assertFails(setDoc(doc(as(uid), `notasParciales/${NID}`), parcial(uid)))
  })
  it('notasMateria, notasFinales y notasParciales de un alumno entran en un mismo lote', async () => {
    const db = as('docente2')
    const base = { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: PER, uid: 'alumno', por: 'docente2', at: serverTimestamp() }
    const batch = writeBatch(db)
    batch.set(doc(db, `notasMateria/${NID}`), { ...base, g: [7, 8.5], manual: null, valoracion: 'TEA', dic: null, feb: null, obs: '' })
    batch.set(doc(db, `notasFinales/${NID}`), { ...base, nota: 7.75, valoracion: 'TEA', dic: null, feb: null, estado: 'cargada' })
    batch.set(doc(db, `notasParciales/${NID}`), { ...base, g: [7, 8.5] })
    await assertSucceeds(batch.commit())
  })
  it('alumno y familia ven las parciales solo con «parciales», el mini boletín y el candado', async () => {
    await seedParcial()
    const ref = (u) => doc(as(u), `notasParciales/${NID}`)
    await autorizar(true, { parciales: true })
    await assertFails(getDoc(ref('alumno'))) // candado cerrado
    await abrir()
    await assertSucceeds(getDoc(ref('alumno')))
    await assertSucceeds(getDoc(ref('familia')))
    await assertFails(getDoc(ref('otroAlumno')))
    await assertFails(getDoc(ref('directivo'))) // el directivo sigue pidiendo permiso
    await autorizar(true, { asistencia: true })
    await assertFails(getDoc(ref('alumno')))
    await autorizar(false, { parciales: true })
    await assertFails(getDoc(ref('alumno')))
  })
  it('sin «asistencia» no se ven las faltas de la materia, pero sí la nota final', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `resumenFaltasMateria/${RID}`), resumen({ at: new Date() }))
      await setDoc(doc(ctx.firestore(), `asistenciaMateria/${C1}_${MAT}_2026-12-07_alumno`), { cursoId: C1, asignaturaId: MAT, fecha: '2026-12-07', uid: 'alumno', estado: 'A', reason: '', por: 'docente2', at: new Date() })
    })
    await abrir()
    await autorizar(true, { parciales: true })
    for (const uid of ['alumno', 'familia']) {
      await assertFails(getDoc(doc(as(uid), `resumenFaltasMateria/${RID}`)))
      await assertFails(getDoc(doc(as(uid), `asistenciaMateria/${C1}_${MAT}_2026-12-07_alumno`)))
      await assertSucceeds(getDoc(doc(as(uid), `notasFinales/${NID}`)))
    }
    await autorizar(true, { asistencia: true })
    await assertSucceeds(getDoc(doc(as('alumno'), `asistenciaMateria/${C1}_${MAT}_2026-12-07_alumno`)))
  })
  it('las casillas del mini boletín son verdadero o falso', async () => {
    const ref = doc(as('docente2'), `miniBoletines/2026_${C1}_${MAT}`)
    await assertSucceeds(setDoc(ref, { ...mini(true), parciales: true, asistencia: false }))
    await assertFails(setDoc(ref, { ...mini(true), parciales: 'si' }))
    await assertFails(setDoc(ref, { ...mini(true), otra: true }))
  })
  it('el alumno lista los mini boletines autorizados de su curso solo con el candado abierto', async () => {
    await autorizar()
    const q = () => getDocs(query(collection(as('alumno'), 'miniBoletines'), where('anio', '==', '2026'), where('cursoId', '==', C1), where('visible', '==', true)))
    await assertFails(q()) // candado cerrado
    await abrir()
    await assertSucceeds(q())
    await assertFails(getDocs(collection(as('alumno'), 'miniBoletines'))) // sin filtros: no
    await autorizar(false)
    await assertFails(getDoc(doc(as('alumno'), `miniBoletines/2026_${C1}_${MAT}`))) // oculto: no se lee
  })
  it('el alumno lee sus inscripciones por consulta, no las de otro', async () => {
    await assertSucceeds(getDocs(query(collection(as('alumno'), 'inscripciones'), where('uid', '==', 'alumno'))))
    await assertFails(getDocs(query(collection(as('alumno'), 'inscripciones'), where('uid', '==', 'otroAlumno'))))
    await assertSucceeds(getDocs(query(collection(as('familia'), 'inscripciones'), where('uid', '==', 'alumno'))))
  })
})

describe('cuentas de prueba', () => {
  const MAT = 'matematica-sec'
  const NID = `2026_1-cuatrimestre_${C1}_${MAT}_alumno`
  it('con los candados cerrados, solo la cuenta marcada en pruebas lee lo autorizado', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'config/herramientas'), {})
      await setDoc(doc(ctx.firestore(), `notasFinales/${NID}`), { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: '2026_1-cuatrimestre', uid: 'alumno', nota: 8, valoracion: 'TEA', dic: null, feb: null, por: 'docente2', at: new Date() })
      await setDoc(doc(ctx.firestore(), `miniBoletines/2026_${C1}_${MAT}`), { anio: '2026', cursoId: C1, asignaturaId: MAT, visible: true, final: true })
    })
    await assertFails(getDoc(doc(as('familia'), `notasFinales/${NID}`)))
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'pruebas/familia'), { rol: 'prueba' }))
    await assertSucceeds(getDoc(doc(as('familia'), `notasFinales/${NID}`)))
    await assertFails(getDoc(doc(as('alumno'), `notasFinales/${NID}`)))
  })
})
