// Reglas de las planillas de intensificación (config/planillas y planillas/{año_instancia_curso_materia}) con el emulador.
// Corren en tu computadora (Java):  npm run test:reglas
// Cubren: quién habilita diciembre y febrero, quién completa la planilla (docente de la materia o administrador, solo con la
// instancia habilitada y en borrador), que el preceptor del curso la aprueba o la devuelve sin tocar las filas, que el docente
// no se aprueba a sí mismo y que alumnos y familias no leen nada.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const C1 = 'secundaria-1-A-manana'
const MAT = 'matematica-sec'
const ID = `2026_dic_${C1}_${MAT}`
const fila = (o = {}) => ({ uid: 'alumno', nombre: 'Ana Pérez', resultado: '4', fecha: '2026-12-10', pendientes: [], c1: '', c2: '', ...o })
const planilla = (por, extra = {}) => ({
  anio: '2026', instancia: 'dic', cursoId: C1, asignaturaId: MAT, docenteUid: 'docente2', preceptorUid: 'preceptor', estado: 'borrador',
  filas: [fila()], motivoDevolucion: '', vistaDocente: true, aprobadaPor: null, por, at: serverTimestamp(), ...extra,
})

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-planillas', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/admin'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/preceptor2'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/docente2'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/docente3'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/familia'), { rol: 'familia', hijos: ['alumno'] })
    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, preceptorUid: 'preceptor' })
    await setDoc(doc(db, `cursoAsignaturas/${C1}_${MAT}`), { cursoId: C1, asignaturaId: MAT, anio: '2026', docenteUid: 'docente2', activo: true })
  })
})
const habilitar = (extra = {}) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'config/planillas'), { anio: '2026', dic: true, feb: false, por: 'directivo', updatedAt: new Date(), ...extra }))
const sembrar = (estado = 'borrador', extra = {}) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `planillas/${ID}`), { ...planilla('docente2', { estado, at: new Date(), ...extra }) }))
const cfg = (por, extra = {}) => ({ anio: '2026', dic: true, feb: false, por, updatedAt: serverTimestamp(), ...extra })

describe('habilitar diciembre y febrero', () => {
  it('lo hacen el directivo, el preceptor y el administrador', async () => {
    for (const uid of ['directivo', 'preceptor', 'admin']) await assertSucceeds(setDoc(doc(as(uid), 'config/planillas'), cfg(uid)))
  })
  it('no lo hacen el docente de la materia, la familia ni el alumno', async () => {
    for (const uid of ['docente2', 'familia', 'alumno']) await assertFails(setDoc(doc(as(uid), 'config/planillas'), cfg(uid)))
  })
  it('exige año válido, booleanos y su propio UID', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'config/planillas'), cfg('directivo', { anio: '26' })))
    await assertFails(setDoc(doc(as('directivo'), 'config/planillas'), cfg('directivo', { dic: 'si' })))
    await assertFails(setDoc(doc(as('directivo'), 'config/planillas'), cfg('preceptor')))
  })
})

describe('crear y completar la planilla', () => {
  it('sin la instancia habilitada nadie crea', async () => {
    await assertFails(setDoc(doc(as('docente2'), `planillas/${ID}`), planilla('docente2')))
    await habilitar({ dic: false })
    await assertFails(setDoc(doc(as('docente2'), `planillas/${ID}`), planilla('docente2')))
  })
  it('con diciembre habilitado la crea el docente de la materia o el administrador (si él es el docente)', async () => {
    await habilitar()
    await assertSucceeds(setDoc(doc(as('docente2'), `planillas/${ID}`), planilla('docente2')))
  })
  it('el administrador la crea con el docente que figura en la materia', async () => {
    await habilitar()
    await assertSucceeds(setDoc(doc(as('admin'), `planillas/${ID}`), planilla('admin')))
  })
  it('no la crean otro docente, el preceptor, el directivo, la familia ni el alumno', async () => {
    await habilitar()
    for (const uid of ['docente3', 'preceptor', 'directivo', 'familia', 'alumno']) await assertFails(setDoc(doc(as(uid), `planillas/${ID}`), planilla(uid)))
  })
  it('nace en borrador y con el docente y el preceptor reales del curso', async () => {
    await habilitar()
    await assertFails(setDoc(doc(as('docente2'), `planillas/${ID}`), planilla('docente2', { estado: 'aprobada' })))
    await assertFails(setDoc(doc(as('docente2'), `planillas/${ID}`), planilla('docente2', { docenteUid: 'docente3' })))
    await assertFails(setDoc(doc(as('docente2'), `planillas/${ID}`), planilla('docente2', { preceptorUid: 'docente2' })))
    await assertFails(setDoc(doc(as('docente2'), `planillas/${ID}`), planilla('docente2', { filas: Array.from({ length: 61 }, (_, i) => fila({ uid: `u${i}` })) })))
    await assertFails(setDoc(doc(as('docente2'), `planillas/otro_id`), planilla('docente2')))
  })
  it('el docente guarda el borrador y lo envía', async () => {
    await habilitar(); await sembrar()
    await assertSucceeds(updateDoc(doc(as('docente2'), `planillas/${ID}`), { filas: [fila({ resultado: 'CCA' })], por: 'docente2', at: serverTimestamp() }))
    await assertSucceeds(updateDoc(doc(as('docente2'), `planillas/${ID}`), { estado: 'completa', por: 'docente2', at: serverTimestamp() }))
  })
  it('enviada, el docente ya no la edita ni se la aprueba', async () => {
    await habilitar(); await sembrar('completa')
    await assertFails(updateDoc(doc(as('docente2'), `planillas/${ID}`), { filas: [fila({ resultado: 'CSA' })], por: 'docente2', at: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('docente2'), `planillas/${ID}`), { estado: 'aprobada', aprobadaPor: 'docente2', vistaDocente: false, at: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('admin'), `planillas/${ID}`), { estado: 'aprobada', aprobadaPor: 'admin', vistaDocente: false, at: serverTimestamp() }))
  })
  it('con la instancia cerrada el docente no edita', async () => {
    await habilitar({ dic: false }); await sembrar()
    await assertFails(updateDoc(doc(as('docente2'), `planillas/${ID}`), { filas: [fila({ resultado: 'CSA' })], por: 'docente2', at: serverTimestamp() }))
  })
})

describe('el preceptor aprueba o devuelve', () => {
  it('el preceptor del curso aprueba lo enviado y no cambia las filas', async () => {
    await habilitar(); await sembrar('completa')
    await assertFails(updateDoc(doc(as('preceptor'), `planillas/${ID}`), { estado: 'aprobada', aprobadaPor: 'preceptor', vistaDocente: false, filas: [fila({ resultado: 'CSA' })], at: serverTimestamp() }))
    await assertSucceeds(updateDoc(doc(as('preceptor'), `planillas/${ID}`), { estado: 'aprobada', aprobadaPor: 'preceptor', vistaDocente: false, at: serverTimestamp() }))
  })
  it('la devuelve con un motivo; sin motivo no', async () => {
    await habilitar(); await sembrar('completa')
    await assertFails(updateDoc(doc(as('preceptor'), `planillas/${ID}`), { estado: 'borrador', motivoDevolucion: '', at: serverTimestamp() }))
    await assertSucceeds(updateDoc(doc(as('preceptor'), `planillas/${ID}`), { estado: 'borrador', motivoDevolucion: 'Falta la fecha de Ana', at: serverTimestamp() }))
  })
  it('no aprueban otro preceptor, el directivo, el docente ni la familia', async () => {
    await habilitar(); await sembrar('completa')
    for (const uid of ['preceptor2', 'directivo', 'docente2', 'docente3', 'familia', 'alumno']) {
      await assertFails(updateDoc(doc(as(uid), `planillas/${ID}`), { estado: 'aprobada', aprobadaPor: uid, vistaDocente: false, at: serverTimestamp() }))
    }
  })
  it('no se aprueba lo que está en borrador y lo aprobado queda firme', async () => {
    await habilitar(); await sembrar('borrador')
    await assertFails(updateDoc(doc(as('preceptor'), `planillas/${ID}`), { estado: 'aprobada', aprobadaPor: 'preceptor', vistaDocente: false, at: serverTimestamp() }))
    await sembrar('aprobada', { aprobadaPor: 'preceptor', vistaDocente: false })
    await assertFails(updateDoc(doc(as('preceptor'), `planillas/${ID}`), { estado: 'borrador', motivoDevolucion: 'otra vez', at: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('docente2'), `planillas/${ID}`), { filas: [fila({ resultado: 'CSA' })], por: 'docente2', at: serverTimestamp() }))
  })
  it('el docente marca como vista la planilla aprobada', async () => {
    await habilitar(); await sembrar('aprobada', { aprobadaPor: 'preceptor', vistaDocente: false })
    await assertSucceeds(updateDoc(doc(as('docente2'), `planillas/${ID}`), { vistaDocente: true, at: serverTimestamp() }))
  })
})

describe('quién lee', () => {
  it('leen el administrador, el directivo, su docente y su preceptor', async () => {
    await sembrar('completa')
    for (const uid of ['admin', 'directivo', 'docente2', 'preceptor']) await assertSucceeds(getDoc(doc(as(uid), `planillas/${ID}`)))
  })
  it('no leen otro docente, otro preceptor, la familia ni el alumno', async () => {
    await sembrar('completa')
    for (const uid of ['docente3', 'preceptor2', 'familia', 'alumno']) await assertFails(getDoc(doc(as(uid), `planillas/${ID}`)))
  })
  it('el preceptor y el docente listan las suyas por consulta', async () => {
    await sembrar('completa')
    await assertSucceeds(getDocs(query(collection(as('preceptor'), 'planillas'), where('preceptorUid', '==', 'preceptor'))))
    await assertSucceeds(getDocs(query(collection(as('docente2'), 'planillas'), where('docenteUid', '==', 'docente2'))))
    await assertFails(getDocs(query(collection(as('preceptor2'), 'planillas'), where('preceptorUid', '==', 'preceptor'))))
  })
  it('el administrador puede preguntar por una planilla que todavía no existe; el resto la busca por consulta', async () => {
    await assertSucceeds(getDoc(doc(as('admin'), `planillas/${ID}`)))
    await assertSucceeds(getDocs(query(collection(as('docente2'), 'planillas'), where('docenteUid', '==', 'docente2'))))
  })
  it('solo el administrador borra y nunca una aprobada', async () => {
    await sembrar('borrador')
    await assertFails(deleteDoc(doc(as('docente2'), `planillas/${ID}`)))
    await assertSucceeds(deleteDoc(doc(as('admin'), `planillas/${ID}`)))
    await sembrar('aprobada', { aprobadaPor: 'preceptor', vistaDocente: false })
    await assertFails(deleteDoc(doc(as('admin'), `planillas/${ID}`)))
  })
})

describe('materias del curso (tablero)', () => {
  const delCurso = (uid) => getDocs(query(collection(as(uid), 'cursoAsignaturas'), where('cursoId', '==', C1)))
  it('el preceptor del curso las lee; otro preceptor y la familia, no', async () => {
    await assertSucceeds(delCurso('preceptor'))
    await assertFails(delCurso('preceptor2'))
    await assertFails(delCurso('familia'))
  })
})
