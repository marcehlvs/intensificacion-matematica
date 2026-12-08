// Ingreso por código (QR del cuaderno de comunicaciones) con el emulador. Corren en tu computadora (Java):
//   npm run test:reglas
// Cubren que el alumno entre aprobado SOLO con el nombre, curso y sección que cargó la escuela; que la familia quede
// pendiente y vinculada solo a los hijos de su código; y que nadie reclame dos veces ni otro código.
import { readFileSync } from 'node:fs'
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, writeBatch, serverTimestamp, arrayUnion } from 'firebase/firestore'

let env
const ctx = (uid, email, verified = true) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore()
const as = (uid) => ctx(uid, `${uid}@x.com`)
const now = () => serverTimestamp()
const CURSO = 'secundaria-1-A-manana'
const COD_ANA = 'A'.repeat(32)
const COD_LUIS = 'B'.repeat(32)
const COD_FAM = 'F'.repeat(32)
const COD_FAM2 = 'G'.repeat(32)
const codAlumno = (nombre, extra = {}) => ({ tipo: 'alumno', nombre, anio: '2026', cursoId: CURSO, course: '1', section: 'A', usado: false, creadoPor: 'docente', at: now(), ...extra })
const codFamilia = (hijosCodigos, extra = {}) => ({ tipo: 'familia', nombre: 'Familia Pérez', hijosCodigos, usado: false, creadoPor: 'docente', at: now(), ...extra })

// Reclamo completo de un alumno, como lo hace la app (src/firebase/backend.js, claimCode).
const claimAlumno = (db, uid, codigo = COD_ANA, over = {}) => {
  const b = writeBatch(db)
  b.set(doc(db, 'users', uid), { name: 'Ana Pérez', email: `${uid}@x.com`, course: '1', section: 'A', estado: 'aprobado', codigo, visits: 1, pdfClicks: 0, createdAt: now(), lastVisitAt: now(), ...over.users })
  b.set(doc(db, 'directorio', uid), { name: 'Ana Pérez', course: '1', section: 'A', at: now(), ...over.directorio })
  b.set(doc(db, 'inscripciones', `2026_${CURSO}_${uid}`), { anio: '2026', cursoId: CURSO, uid, activo: true, at: now(), ...over.insc })
  b.update(doc(db, 'codigos', codigo), { usado: true, usadoPor: uid, usadoAt: now() })
  return b.commit()
}
const claimFamilia = (db, uid, codigo = COD_FAM, hijos = ['ana'], over = {}) => {
  const b = writeBatch(db)
  b.set(doc(db, 'roles', uid), { rol: 'familia', codigo, at: now() })
  b.set(doc(db, 'familias', uid), { hijos, estado: 'pendiente', codigo, at: now(), ...over })
  b.update(doc(db, 'codigos', codigo), { usado: true, usadoPor: uid, usadoAt: now() })
  return b.commit()
}

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'reglas-codigos', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo' })
    await setDoc(doc(db, `cursos/${CURSO}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: true })
    await setDoc(doc(db, `codigos/${COD_ANA}`), { tipo: 'alumno', nombre: 'Ana Pérez', anio: '2026', cursoId: CURSO, course: '1', section: 'A', usado: false, creadoPor: 'docente' })
    await setDoc(doc(db, `codigos/${COD_LUIS}`), { tipo: 'alumno', nombre: 'Luis Pérez', anio: '2026', cursoId: CURSO, course: '1', section: 'A', usado: false, creadoPor: 'docente' })
    await setDoc(doc(db, `codigos/${COD_FAM}`), { tipo: 'familia', nombre: 'Familia Pérez', hijosCodigos: [COD_ANA], usado: false, creadoPor: 'docente' })
    await setDoc(doc(db, `codigos/${COD_FAM2}`), { tipo: 'familia', nombre: 'Familia Pérez', hijosCodigos: [COD_ANA, COD_LUIS], usado: false, creadoPor: 'docente' })
  })
})

describe('códigos: los cargan el docente y el directivo', () => {
  it('crean códigos de alumno y de familia', async () => {
    const nuevo = 'C'.repeat(32)
    await assertSucceeds(setDoc(doc(as('docente'), `codigos/${nuevo}`), codAlumno('Beto Gómez')))
    await assertSucceeds(setDoc(doc(as('directivo'), `codigos/${'D'.repeat(32)}`), codAlumno('Cora Gómez', { creadoPor: 'directivo' })))
    await assertSucceeds(setDoc(doc(as('docente'), `codigos/${'E'.repeat(32)}`), codFamilia([nuevo])))
  })
  it('rechazan: id corto, ya usado, curso inexistente, grupo inválido, nombre vacío, campos de más, familia con 5 hijos', async () => {
    const id = (c) => `codigos/${c.repeat(32)}`
    await assertFails(setDoc(doc(as('docente'), 'codigos/corto'), codAlumno('X')))
    await assertFails(setDoc(doc(as('docente'), id('H')), codAlumno('X', { usado: true })))
    await assertFails(setDoc(doc(as('docente'), id('H')), codAlumno('X', { cursoId: 'secundaria-9-A-manana' })))
    await assertFails(setDoc(doc(as('docente'), id('H')), codAlumno('X', { course: '4' })))
    await assertFails(setDoc(doc(as('docente'), id('H')), codAlumno('')))
    await assertFails(setDoc(doc(as('docente'), id('H')), codAlumno('X', { rol: 'docente' })))
    await assertFails(setDoc(doc(as('docente'), id('H')), codFamilia(['a', 'b', 'c', 'd', 'e'].map((x) => x.repeat(32)))))
  })
  it('un alumno o una familia no crean códigos', async () => {
    await assertFails(setDoc(doc(as('ana'), `codigos/${'C'.repeat(32)}`), codAlumno('Yo', { creadoPor: 'ana' })))
  })
  it('nadie que no sea del personal los lista; cualquiera con sesión verificada lee uno por su id', async () => {
    await assertSucceeds(getDocs(collection(as('docente'), 'codigos')))
    await assertSucceeds(getDocs(collection(as('directivo'), 'codigos')))
    await assertFails(getDocs(collection(as('ana'), 'codigos')))
    await assertSucceeds(getDoc(doc(as('ana'), `codigos/${COD_ANA}`)))
    await assertFails(getDoc(doc(ctx('ana', 'ana@x.com', false), `codigos/${COD_ANA}`)))
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), `codigos/${COD_ANA}`)))
  })
  it('un código sin usar se borra; uno usado solo lo borra el administrador cuando la cuenta está de baja', async () => {
    await assertSucceeds(deleteDoc(doc(as('docente'), `codigos/${COD_LUIS}`)))
    await claimAlumno(as('ana'), 'ana')
    await assertFails(deleteDoc(doc(as('docente'), `codigos/${COD_ANA}`)))
    await assertSucceeds(updateDoc(doc(as('docente'), 'users/ana'), { estado: 'baja' }))
    await assertFails(deleteDoc(doc(as('directivo'), `codigos/${COD_ANA}`)))
    await assertSucceeds(deleteDoc(doc(as('docente'), `codigos/${COD_ANA}`)))
  })
})

describe('alumno: reclama su código', () => {
  it('entra aprobado, con su directorio e inscripción, y el código queda usado', async () => {
    await assertSucceeds(claimAlumno(as('ana'), 'ana'))
    const db = as('ana')
    await assertSucceeds(getDoc(doc(db, 'users/ana')))
    await assertFails(setDoc(doc(db, 'users/ana'), { name: 'Otra', email: 'ana@x.com', course: '1', section: 'A', estado: 'aprobado', codigo: COD_LUIS, visits: 1, pdfClicks: 0, createdAt: now(), lastVisitAt: now() }))
  })
  it('no sirve con el email sin verificar', async () => {
    await assertFails(claimAlumno(ctx('ana', 'ana@x.com', false), 'ana'))
  })
  it('no puede crear su perfil con el código sin marcarlo como usado', async () => {
    await assertFails(setDoc(doc(as('ana'), 'users/ana'), { name: 'Ana Pérez', email: 'ana@x.com', course: '1', section: 'A', estado: 'aprobado', codigo: COD_ANA, visits: 1, pdfClicks: 0, createdAt: now(), lastVisitAt: now() }))
  })
  it('un código no se usa dos veces', async () => {
    await claimAlumno(as('ana'), 'ana')
    await assertFails(claimAlumno(as('otro'), 'otro'))
  })
  it('no puede cambiar su nombre, curso ni sección: sale idéntico al código', async () => {
    await assertFails(claimAlumno(as('ana'), 'ana', COD_ANA, { users: { name: 'Otro Nombre' } }))
    await assertFails(claimAlumno(as('ana'), 'ana', COD_ANA, { users: { course: '2' } }))
    await assertFails(claimAlumno(as('ana'), 'ana', COD_ANA, { users: { section: 'B' } }))
    await assertFails(claimAlumno(as('ana'), 'ana', COD_ANA, { directorio: { name: 'Otro' } }))
  })
  it('no puede entrar pendiente de otro modo ni sumar campos', async () => {
    await assertFails(claimAlumno(as('ana'), 'ana', COD_ANA, { users: { estado: 'pendiente' } }))
    await assertFails(claimAlumno(as('ana'), 'ana', COD_ANA, { users: { admin: true } }))
  })
  it('no puede inscribirse en otro curso ni en otro año', async () => {
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'cursos/secundaria-2-A-manana'), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', activo: true }))
    const db = as('ana') // una sola instancia: cada as() crea un contexto nuevo y no se pueden mezclar referencias
    const b = writeBatch(db)
    b.set(doc(db, 'users/ana'), { name: 'Ana Pérez', email: 'ana@x.com', course: '1', section: 'A', estado: 'aprobado', codigo: COD_ANA, visits: 1, pdfClicks: 0, createdAt: now(), lastVisitAt: now() })
    b.set(doc(db, 'inscripciones/2026_secundaria-2-A-manana_ana'), { anio: '2026', cursoId: 'secundaria-2-A-manana', uid: 'ana', activo: true, at: now() })
    b.update(doc(db, `codigos/${COD_ANA}`), { usado: true, usadoPor: 'ana', usadoAt: now() })
    await assertFails(b.commit())
  })
  it('no puede marcar el código como usado sin crear su perfil, ni usar el de otro', async () => {
    await assertFails(updateDoc(doc(as('ana'), `codigos/${COD_ANA}`), { usado: true, usadoPor: 'ana', usadoAt: now() }))
    await assertFails(updateDoc(doc(as('ana'), `codigos/${COD_ANA}`), { usado: true, usadoPor: 'otro', usadoAt: now() }))
  })
  it('un alumno no se inscribe ni se agrega al directorio por su cuenta, sin código', async () => {
    await assertFails(setDoc(doc(as('ana'), `inscripciones/2026_${CURSO}_ana`), { anio: '2026', cursoId: CURSO, uid: 'ana', activo: true, at: now() }))
    await assertFails(setDoc(doc(as('ana'), 'directorio/ana'), { name: 'Ana', at: now() }))
  })
  it('después del reclamo se suma al plantel de su curso (solo su fila, sin tocar docentes ni materias)', async () => {
    await claimAlumno(as('ana'), 'ana')
    const pl = doc(as('ana'), `planteles/2026_${CURSO}`)
    await assertSucceeds(setDoc(pl, { anio: '2026', cursoId: CURSO, alumnos: [{ uid: 'ana', nombre: 'Ana Pérez' }], docentes: [], materias: [], at: now() }))
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), 'users/luis'), { name: 'Luis Pérez', email: 'luis@x.com', course: '1', section: 'A', estado: 'aprobado', codigo: COD_LUIS }))
    await env.withSecurityRulesDisabled(async (c) => updateDoc(doc(c.firestore(), `codigos/${COD_LUIS}`), { usado: true, usadoPor: 'luis' }))
    await assertSucceeds(updateDoc(doc(as('luis'), `planteles/2026_${CURSO}`), { alumnos: arrayUnion({ uid: 'luis', nombre: 'Luis Pérez' }), at: now() }))
    await assertFails(updateDoc(doc(as('luis'), `planteles/2026_${CURSO}`), { alumnos: arrayUnion({ uid: 'otro', nombre: 'Intruso' }), at: now() }))
    await assertFails(updateDoc(doc(as('luis'), `planteles/2026_${CURSO}`), { docentes: ['luis'], alumnos: arrayUnion({ uid: 'luis', nombre: 'Luis Pérez' }), at: now() }))
    await assertFails(getDoc(doc(as('luis'), `planteles/2026_${CURSO}`))) // no lee el plantel
  })
  it('quien no reclamó un código no entra al plantel', async () => {
    await env.withSecurityRulesDisabled(async (c) => setDoc(doc(c.firestore(), `planteles/2026_${CURSO}`), { anio: '2026', cursoId: CURSO, alumnos: [], docentes: [], materias: [], at: new Date() }))
    await assertFails(updateDoc(doc(as('ana'), `planteles/2026_${CURSO}`), { alumnos: arrayUnion({ uid: 'ana', nombre: 'Ana' }), at: now() }))
  })
})

describe('familia: reclama su código y queda pendiente', () => {
  it('con el hijo ya ingresado, la familia queda vinculada a ese hijo, pendiente', async () => {
    await claimAlumno(as('ana'), 'ana')
    await assertSucceeds(claimFamilia(as('madre'), 'madre', COD_FAM, ['ana']))
  })
  it('no puede reclamar antes de que ingrese su hijo', async () => {
    await assertFails(claimFamilia(as('madre'), 'madre', COD_FAM, ['ana']))
  })
  it('no elige sus hijos: solo los de su código, y nunca queda aprobada sola', async () => {
    await claimAlumno(as('ana'), 'ana')
    await assertFails(claimFamilia(as('madre'), 'madre', COD_FAM, ['ana', 'otro']))
    await assertFails(claimFamilia(as('madre'), 'madre', COD_FAM, ['otro']))
    await assertFails(claimFamilia(as('madre'), 'madre', COD_FAM, ['ana'], { estado: 'aprobada' }))
    await assertFails(claimFamilia(as('madre'), 'madre', COD_FAM, ['ana'], { admin: true }))
  })
  it('con dos hijos, hace falta que ingresen los dos y se vincula a ambos', async () => {
    await claimAlumno(as('ana'), 'ana')
    await assertFails(claimFamilia(as('madre'), 'madre', COD_FAM2, ['ana']))
    await env.withSecurityRulesDisabled(async (c) => updateDoc(doc(c.firestore(), `codigos/${COD_LUIS}`), { usado: true, usadoPor: 'luis' }))
    await assertSucceeds(claimFamilia(as('madre'), 'madre', COD_FAM2, ['ana', 'luis']))
  })
  it('un código de alumno no sirve para ser familia, ni al revés', async () => {
    await assertFails(claimFamilia(as('madre'), 'madre', COD_LUIS, ['luis']))
    await assertFails(claimAlumno(as('madre'), 'madre', COD_FAM))
  })
  it('un código de familia no se usa dos veces', async () => {
    await claimAlumno(as('ana'), 'ana')
    await claimFamilia(as('madre'), 'madre', COD_FAM, ['ana'])
    await assertFails(claimFamilia(as('padre'), 'padre', COD_FAM, ['ana']))
  })
  it('una familia pendiente no ve los datos del hijo; aprobada, sí', async () => {
    await claimAlumno(as('ana'), 'ana')
    await claimFamilia(as('madre'), 'madre', COD_FAM, ['ana'])
    await assertFails(getDoc(doc(as('madre'), 'users/ana')))
    await assertSucceeds(updateDoc(doc(as('directivo'), 'familias/madre'), { estado: 'aprobada', aprobadoPor: 'directivo', aprobadoAt: now() }))
    await assertSucceeds(getDoc(doc(as('madre'), 'users/ana')))
  })
})

describe('familia: la aprueba el directivo o el docente', () => {
  beforeEach(async () => {
    await claimAlumno(as('ana'), 'ana')
    await claimFamilia(as('madre'), 'madre')
  })
  it('el directivo lista las pendientes y las aprueba cambiando solo el estado', async () => {
    await assertSucceeds(getDocs(query(collection(as('directivo'), 'familias'), where('estado', '==', 'pendiente'))))
    await assertSucceeds(updateDoc(doc(as('directivo'), 'familias/madre'), { estado: 'aprobada', aprobadoPor: 'directivo', aprobadoAt: now() }))
  })
  it('el docente también aprueba', async () => {
    await assertSucceeds(updateDoc(doc(as('docente'), 'familias/madre'), { estado: 'aprobada', aprobadoPor: 'docente', aprobadoAt: now() }))
  })
  it('el directivo no cambia los hijos ni aprueba a nombre de otro', async () => {
    await assertFails(updateDoc(doc(as('directivo'), 'familias/madre'), { estado: 'aprobada', aprobadoPor: 'otro', aprobadoAt: now() }))
    await assertFails(updateDoc(doc(as('directivo'), 'familias/madre'), { estado: 'aprobada', hijos: ['otro'], aprobadoPor: 'directivo', aprobadoAt: now() }))
  })
  it('la familia no se aprueba a sí misma ni cambia sus hijos', async () => {
    await assertFails(updateDoc(doc(as('madre'), 'familias/madre'), { estado: 'aprobada', aprobadoPor: 'madre', aprobadoAt: now() }))
    await assertFails(updateDoc(doc(as('madre'), 'familias/madre'), { hijos: ['otro'] }))
  })
  it('el directivo rechaza una pendiente (la borra) pero no una ya aprobada', async () => {
    await assertSucceeds(deleteDoc(doc(as('directivo'), 'familias/madre')))
  })
  it('una aprobada no la borra el directivo', async () => {
    await updateDoc(doc(as('docente'), 'familias/madre'), { estado: 'aprobada', aprobadoPor: 'docente', aprobadoAt: now() })
    await assertFails(deleteDoc(doc(as('directivo'), 'familias/madre')))
  })
})
