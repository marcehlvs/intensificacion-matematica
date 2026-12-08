// Reglas de la estructura de la escuela (paso 2 de docs/ROLES.md) con el emulador. Corren en tu computadora (Java):
//   npm run test:reglas
// Cubren cursos, asignaturas, cursoAsignaturas (materia + docente) e inscripciones, y que el directivo no gane
// permisos fuera de esa estructura.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, serverTimestamp, writeBatch } from 'firebase/firestore'

let env
const as = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: true }).firestore()
const unverified = (uid) => env.authenticatedContext(uid, { email: `${uid}@x.com`, email_verified: false }).firestore()
const anon = () => env.unauthenticatedContext().firestore()

const profile = (course, section) => ({ name: 'Alumno', email: 'a@x.com', course, section, visits: 1, pdfClicks: 0 })
const now = () => serverTimestamp()
const course = (extra = {}) => ({ nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true, at: now(), ...extra })
const subject = (extra = {}) => ({ nombre: 'Matemática', nivel: 'secundaria', activo: true, at: now(), ...extra })
const courseSubject = (extra = {}) => ({ cursoId: 'secundaria-1-A-manana', asignaturaId: 'matematica-sec', anio: '2026', docenteUid: 'docente2', activo: true, at: now(), ...extra })
const enrollment = (extra = {}) => ({ anio: '2026', cursoId: 'secundaria-1-A-manana', uid: 'alumno', activo: true, at: now(), ...extra })

const C1 = 'secundaria-1-A-manana'
const CS1 = 'secundaria-1-A-manana_matematica-sec'
const E1 = '2026_secundaria-1-A-manana_alumno'

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-estructura', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

// Estado de partida (sin reglas): docente, directivo, alumnos, un curso, dos materias (secundaria y primaria),
// la materia dictada en el curso por «docente2» y la inscripción de «alumno».
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor' })
    await setDoc(doc(db, 'roles/familia'), { rol: 'familia', hijos: ['alumno'] })
    await setDoc(doc(db, 'roles/docente2'), { rol: 'docente' })
    await setDoc(doc(db, 'users/alumno'), profile('1', 'A'))
    await setDoc(doc(db, 'users/otro'), profile('2', 'A'))
    await setDoc(doc(db, 'directorio/alumno'), { name: 'Alumno', course: '1', section: 'A' })
    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true })
    await setDoc(doc(db, 'asignaturas/matematica-sec'), { nombre: 'Matemática', nivel: 'secundaria', activo: true })
    await setDoc(doc(db, 'asignaturas/matematica-prim'), { nombre: 'Matemática', nivel: 'primaria', activo: true })
    await setDoc(doc(db, `cursoAsignaturas/${CS1}`), { cursoId: C1, asignaturaId: 'matematica-sec', anio: '2026', docenteUid: 'docente2', activo: true })
    await setDoc(doc(db, `inscripciones/${E1}`), { anio: '2026', cursoId: C1, uid: 'alumno', activo: true })
    await setDoc(doc(db, 'inscripciones/2026_secundaria-2-A-manana_otro'), { anio: '2026', cursoId: 'secundaria-2-A-manana', uid: 'otro', activo: true })
    await setDoc(doc(db, 'cursos/secundaria-2-A-manana'), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', activo: true })
    await setDoc(doc(db, 'cursoAsignaturas/secundaria-2-A-manana_matematica-sec'), { cursoId: 'secundaria-2-A-manana', asignaturaId: 'matematica-sec', anio: '2026', docenteUid: null, activo: true })
  })
})

describe('cursos', () => {
  it('el docente y el directivo crean y modifican cursos', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'cursos/secundaria-3-A-tarde'), course({ anio: 3, turno: 'tarde' })))
    await assertSucceeds(setDoc(doc(as('directivo'), 'cursos/secundaria-5-B-manana'), course({ anio: 5, seccion: 'B', grupo: '5-B' })))
    await assertSucceeds(updateDoc(doc(as('directivo'), `cursos/${C1}`), { nombre: 'Primero A', at: now() }))
  })
  it('el id tiene que ser «nivel-año-sección-turno»: no se repite ni se inventa', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'cursos/cualquiera'), course()))
    await assertFails(setDoc(doc(as('directivo'), 'cursos/secundaria-1-A-tarde'), course())) // turno distinto del id
  })
  it('rechaza datos inválidos y campos de más', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'cursos/secundaria-7-A-manana'), course({ anio: 7 })))
    await assertFails(setDoc(doc(as('directivo'), 'cursos/secundaria-1-A-noche'), course({ turno: 'noche' })))
    await assertFails(setDoc(doc(as('directivo'), 'cursos/terciaria-1-A-manana'), course({ nivel: 'terciaria' })))
    await assertFails(setDoc(doc(as('directivo'), 'cursos/secundaria-1-B-manana'), course({ seccion: 'B', grupo: '4-A' })))
    await assertFails(setDoc(doc(as('directivo'), 'cursos/secundaria-1-C-manana'), course({ seccion: 'C', admin: true })))
    await assertFails(setDoc(doc(as('directivo'), 'cursos/secundaria-1-D-manana'), { ...course({ seccion: 'D' }), at: new Date() })) // sin hora del servidor
  })
  it('un curso activo no se borra (se da de baja)', async () => {
    await assertFails(deleteDoc(doc(as('docente'), `cursos/${C1}`)))
    await assertFails(deleteDoc(doc(as('directivo'), `cursos/${C1}`)))
    await assertSucceeds(updateDoc(doc(as('directivo'), `cursos/${C1}`), { activo: false, at: now() }))
  })
  // Borrado definitivo (8/12/2026): solo el administrador y solo un curso dado de baja. Que no tenga notas, faltas ni
  // boletín lo revisa la app antes de borrar (las reglas no pueden buscar en otras colecciones).
  it('el administrador borra definitivamente un curso dado de baja; el directivo y los demás, no', async () => {
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), `cursos/${C1}`), { activo: false }))
    for (const uid of ['directivo', 'preceptor', 'docente2', 'alumno', 'familia']) await assertFails(deleteDoc(doc(as(uid), `cursos/${C1}`)))
    await assertFails(deleteDoc(doc(unverified('directivo'), `cursos/${C1}`)))
    await assertSucceeds(deleteDoc(doc(as('docente'), `cursos/${C1}`)))
  })
  it('el administrador borra en un lote el curso de baja con sus materias e inscripciones', async () => {
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), `cursos/${C1}`), { activo: false }))
    const db = as('docente')
    const batch = writeBatch(db)
    batch.delete(doc(db, `cursoAsignaturas/${CS1}`))
    batch.delete(doc(db, `inscripciones/${E1}`))
    batch.delete(doc(db, `cursos/${C1}`))
    await assertSucceeds(batch.commit())
  })
  it('alumno, familia, preceptor y docente por rol no escriben', async () => {
    for (const uid of ['alumno', 'familia', 'preceptor', 'docente2']) {
      await assertFails(setDoc(doc(as(uid), 'cursos/secundaria-3-A-tarde'), course({ anio: 3, turno: 'tarde' })))
      await assertFails(updateDoc(doc(as(uid), `cursos/${C1}`), { activo: false, at: now() }))
    }
  })
  it('quien tiene rol de directivo pero no verificó el email no escribe', async () => {
    await assertFails(setDoc(doc(unverified('directivo'), 'cursos/secundaria-3-A-tarde'), course({ anio: 3, turno: 'tarde' })))
  })
  it('lee quien ingresó con email verificado; sin sesión o sin verificar, no', async () => {
    await assertSucceeds(getDoc(doc(as('alumno'), `cursos/${C1}`)))
    await assertSucceeds(getDocs(collection(as('alumno'), 'cursos')))
    await assertFails(getDoc(doc(unverified('alumno'), `cursos/${C1}`)))
    await assertFails(getDoc(doc(anon(), `cursos/${C1}`)))
  })
})

describe('asignaturas (catálogo)', () => {
  it('el docente y el directivo crean y editan materias', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'asignaturas/lengua-sec'), subject({ nombre: 'Lengua' })))
    await assertSucceeds(setDoc(doc(as('directivo'), 'asignaturas/historia-sec'), subject({ nombre: 'Historia' })))
    await assertSucceeds(updateDoc(doc(as('directivo'), 'asignaturas/matematica-sec'), { nombre: 'Matemática I', at: now() }))
  })
  it('rechaza nombre vacío, nivel inválido, id con espacios y campos de más', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'asignaturas/lengua-sec'), subject({ nombre: '' })))
    await assertFails(setDoc(doc(as('directivo'), 'asignaturas/lengua-sec'), subject({ nivel: 'otro' })))
    await assertFails(setDoc(doc(as('directivo'), 'asignaturas/Lengua Sec'), subject()))
    await assertFails(setDoc(doc(as('directivo'), 'asignaturas/lengua-sec'), subject({ docenteUid: 'x' })))
  })
  it('no se borran y los demás roles no escriben', async () => {
    await assertFails(deleteDoc(doc(as('directivo'), 'asignaturas/matematica-sec')))
    for (const uid of ['alumno', 'familia', 'preceptor', 'docente2']) {
      await assertFails(setDoc(doc(as(uid), 'asignaturas/lengua-sec'), subject()))
    }
  })
  it('las leen las cuentas verificadas', async () => {
    await assertSucceeds(getDocs(collection(as('alumno'), 'asignaturas')))
    await assertFails(getDocs(collection(anon(), 'asignaturas')))
  })
})

describe('cursoAsignaturas (qué materia se dicta en qué curso y quién la dicta)', () => {
  it('el directivo une una materia con un curso y le asigna docente (o lo deja vacío)', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => setDoc(doc(ctx.firestore(), 'asignaturas/lengua-sec'), { nombre: 'Lengua', nivel: 'secundaria', activo: true }))
    await assertSucceeds(setDoc(doc(as('directivo'), 'cursoAsignaturas/secundaria-1-A-manana_lengua-sec'), courseSubject({ asignaturaId: 'lengua-sec', docenteUid: null })))
    await assertSucceeds(updateDoc(doc(as('docente'), `cursoAsignaturas/${CS1}`), { docenteUid: 'otro-docente', at: now() }))
  })
  it('el curso y la materia tienen que existir', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'cursoAsignaturas/secundaria-9-A-manana_matematica-sec'), courseSubject({ cursoId: 'secundaria-9-A-manana' })))
    await assertFails(setDoc(doc(as('directivo'), 'cursoAsignaturas/secundaria-1-A-manana_fantasma'), courseSubject({ asignaturaId: 'fantasma' })))
  })
  it('la materia tiene que ser del mismo nivel que el curso', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'cursoAsignaturas/secundaria-1-A-manana_matematica-prim'), courseSubject({ asignaturaId: 'matematica-prim' })))
  })
  it('el id tiene que ser «cursoId_asignaturaId» y no admite campos de más', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'cursoAsignaturas/cualquiera'), courseSubject()))
    await assertFails(setDoc(doc(as('directivo'), `cursoAsignaturas/${CS1}`), courseSubject({ nota: 10 })))
  })
  it('los demás roles no escriben ni se asignan como docentes', async () => {
    for (const uid of ['alumno', 'familia', 'preceptor', 'docente2']) {
      await assertFails(updateDoc(doc(as(uid), `cursoAsignaturas/${CS1}`), { docenteUid: uid, at: now() }))
      await assertFails(deleteDoc(doc(as(uid), `cursoAsignaturas/${CS1}`)))
    }
  })
  it('lee el staff, el docente de esa materia y los inscriptos en ese curso; nadie más', async () => {
    await assertSucceeds(getDoc(doc(as('docente'), `cursoAsignaturas/${CS1}`)))
    await assertSucceeds(getDoc(doc(as('directivo'), `cursoAsignaturas/${CS1}`)))
    await assertSucceeds(getDoc(doc(as('docente2'), `cursoAsignaturas/${CS1}`)))
    await assertSucceeds(getDoc(doc(as('alumno'), `cursoAsignaturas/${CS1}`)))
    await assertFails(getDoc(doc(as('otro'), `cursoAsignaturas/${CS1}`))) // inscripto en otro curso
    await assertFails(getDoc(doc(as('familia'), `cursoAsignaturas/${CS1}`))) // la familia llega en el paso 3
    await assertFails(getDoc(doc(as('docente2'), 'cursoAsignaturas/secundaria-2-A-manana_matematica-sec'))) // no la dicta
    await assertFails(getDoc(doc(unverified('alumno'), `cursoAsignaturas/${CS1}`)))
  })
  it('un alumno no lista todas las materias de la escuela', async () => {
    await assertFails(getDocs(collection(as('alumno'), 'cursoAsignaturas')))
  })
})

describe('inscripciones', () => {
  it('el docente y el directivo inscriben, cambian y quitan', async () => {
    await assertSucceeds(setDoc(doc(as('directivo'), 'inscripciones/2026_secundaria-1-A-manana_otro'), enrollment({ uid: 'otro' })))
    await assertSucceeds(updateDoc(doc(as('docente'), `inscripciones/${E1}`), { activo: false, at: now() }))
    await assertSucceeds(deleteDoc(doc(as('directivo'), 'inscripciones/2026_secundaria-1-A-manana_otro')))
  })
  it('el id tiene que ser «año_cursoId_uid» y el curso tiene que existir', async () => {
    await assertFails(setDoc(doc(as('directivo'), 'inscripciones/cualquiera'), enrollment({ uid: 'otro' })))
    await assertFails(setDoc(doc(as('directivo'), 'inscripciones/2026_secundaria-9-A-manana_otro'), enrollment({ uid: 'otro', cursoId: 'secundaria-9-A-manana' })))
    await assertFails(setDoc(doc(as('directivo'), 'inscripciones/26_secundaria-1-A-manana_otro'), enrollment({ uid: 'otro', anio: '26' })))
  })
  it('un alumno no se inscribe, ni a otro, ni cambia la suya', async () => {
    await assertFails(setDoc(doc(as('otro'), 'inscripciones/2026_secundaria-1-A-manana_otro'), enrollment({ uid: 'otro' })))
    await assertFails(updateDoc(doc(as('alumno'), `inscripciones/${E1}`), { cursoId: 'secundaria-2-A-manana', at: now() }))
    await assertFails(deleteDoc(doc(as('alumno'), `inscripciones/${E1}`)))
  })
  it('familia, preceptor y docente por rol no escriben', async () => {
    for (const uid of ['familia', 'preceptor', 'docente2']) {
      await assertFails(setDoc(doc(as(uid), 'inscripciones/2026_secundaria-1-A-manana_otro'), enrollment({ uid: 'otro' })))
    }
  })
  it('el alumno lee solo las suyas (pidiendo su uid); no lista ni lee las de otro', async () => {
    await assertSucceeds(getDoc(doc(as('alumno'), `inscripciones/${E1}`)))
    await assertFails(getDoc(doc(as('alumno'), 'inscripciones/2026_secundaria-2-A-manana_otro')))
    await assertFails(getDocs(collection(as('alumno'), 'inscripciones')))
    await assertFails(getDoc(doc(unverified('alumno'), `inscripciones/${E1}`)))
  })
  it('el staff lista todas', async () => {
    await assertSucceeds(getDocs(collection(as('docente'), 'inscripciones')))
    await assertSucceeds(getDocs(collection(as('directivo'), 'inscripciones')))
  })
})

describe('el directivo no gana permisos fuera de la estructura', () => {
  it('no escribe notas, asistencia, avisos, material ni materias pendientes', async () => {
    const db = as('directivo')
    await assertFails(setDoc(doc(db, 'avisos/x'), { scope: '1-A', type: 'aviso', title: 'Hola', text: 'Hola', date: '', active: true }))
    await assertFails(setDoc(doc(db, 'calificaciones/2026_1-A_matematica_alumno'), { uid: 'alumno', group: '1-A', published: true }))
    await assertFails(setDoc(doc(db, 'asistencia/1-A_2026-03-02_alumno'), { group: '1-A', date: '2026-03-02', uid: 'alumno', name: 'A', status: 'A', reason: '', at: now() }))
    await assertFails(setDoc(doc(db, 'pendientes/alumno_2025'), { uid: 'alumno' }))
  })
  it('no se da roles ni los asigna a otros, ni lee el perfil de los alumnos', async () => {
    const db = as('directivo')
    await assertFails(setDoc(doc(db, 'roles/otro'), { rol: 'docente', at: now() }))
    await assertFails(setDoc(doc(db, 'roles/directivo'), { rol: 'directivo', at: now() }))
    await assertFails(getDoc(doc(db, 'users/alumno')))
  })
  it('un docente por rol (no el docente principal) tampoco escribe estructura', async () => {
    await assertFails(setDoc(doc(as('docente2'), `cursoAsignaturas/${CS1}`), courseSubject()))
  })
  it('el docente principal y el directivo editan config/escuela; los demás roles, no', async () => {
    const datos = { school: 'E.E.S.T. N.º 7', district: 'Quilmes', shift: '', updatedAt: now() }
    await assertSucceeds(setDoc(doc(as('docente'), 'config/escuela'), datos))
    await assertSucceeds(setDoc(doc(as('directivo'), 'config/escuela'), datos))
    for (const uid of ['preceptor', 'docente2', 'familia', 'alumno']) {
      await assertFails(setDoc(doc(as(uid), 'config/escuela'), datos))
    }
  })
})

describe('directorio mínimo y lista de roles (el directivo arma la estructura sin leer los perfiles)', () => {
  const entry = (extra = {}) => ({ name: 'Alumno Nuevo', course: '2', section: 'B', at: now(), ...extra })
  it('el docente y el directivo leen el directorio; nadie más', async () => {
    await assertSucceeds(getDoc(doc(as('docente'), 'directorio/alumno')))
    await assertSucceeds(getDoc(doc(as('directivo'), 'directorio/alumno')))
    await assertSucceeds(getDocs(collection(as('directivo'), 'directorio')))
    await assertFails(getDoc(doc(as('preceptor'), 'directorio/alumno')))
    await assertFails(getDoc(doc(as('familia'), 'directorio/alumno')))
    await assertFails(getDoc(doc(as('alumno'), 'directorio/alumno')))
    await assertFails(getDoc(doc(unverified('directivo'), 'directorio/alumno')))
    await assertFails(getDoc(doc(anon(), 'directorio/alumno')))
  })
  it('lo escribe solo el docente, con nombre, curso y sección válidos y sin otros campos', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'directorio/nuevo'), entry()))
    await assertSucceeds(setDoc(doc(as('docente'), 'directorio/sin-curso'), { name: 'Sin curso', at: now() }))
    await assertFails(setDoc(doc(as('docente'), 'directorio/x1'), entry({ email: 'a@x.com' })))
    await assertFails(setDoc(doc(as('docente'), 'directorio/x2'), entry({ visits: 3 })))
    await assertFails(setDoc(doc(as('docente'), 'directorio/x3'), entry({ course: '9' })))
    await assertFails(setDoc(doc(as('docente'), 'directorio/x4'), entry({ section: 'Z' })))
    await assertFails(setDoc(doc(as('docente'), 'directorio/x5'), entry({ name: '' })))
    await assertFails(setDoc(doc(as('docente'), 'directorio/x6'), entry({ at: new Date() })))
  })
  it('el directivo, el preceptor, la familia y los alumnos no lo escriben ni lo borran', async () => {
    for (const uid of ['directivo', 'preceptor', 'familia', 'alumno', 'docente2']) {
      await assertFails(setDoc(doc(as(uid), 'directorio/nuevo'), entry()))
      await assertFails(updateDoc(doc(as(uid), 'directorio/alumno'), { name: 'Otro', at: now() }))
      await assertFails(deleteDoc(doc(as(uid), 'directorio/alumno')))
    }
    await assertSucceeds(deleteDoc(doc(as('docente'), 'directorio/alumno')))
  })
  it('el directivo lista los roles (para elegir docentes y preceptor), pero sigue sin leer users ni asignar roles', async () => {
    const db = as('directivo')
    await assertSucceeds(getDocs(collection(db, 'roles')))
    await assertFails(getDocs(collection(db, 'users')))
    await assertFails(setDoc(doc(db, 'roles/otro'), { rol: 'docente', at: now() }))
    await assertFails(getDocs(collection(as('preceptor'), 'roles')))
    await assertFails(getDocs(collection(as('familia'), 'roles')))
    await assertFails(getDocs(collection(as('alumno'), 'roles')))
  })
})
