// Cambio de ciclo lectivo (`config/ciclo`), años archivados en solo lectura (`yearOpen`) y renovación de QR de alumnos
// que ya tienen cuenta aprobada. Corre con el emulador de Firestore (requiere Java):
//   npm run test:reglas
import { readFileSync } from 'node:fs'
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, addDoc, writeBatch, serverTimestamp, arrayUnion } from 'firebase/firestore'

let env
const ctx = (uid, email, verified = true) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore()
const as = (uid) => ctx(uid, `${uid}@x.com`)
const now = () => serverTimestamp()

const C1 = 'secundaria-1-A-manana'
const C2 = 'secundaria-2-A-manana'
const MAT = 'matematica-sec'
const COD_26_LIBRE = 'L'.repeat(32)
const COD_26_USADO = 'U'.repeat(32)
const COD_ANA_27 = 'A'.repeat(32)
const COD_LUIS_27 = 'B'.repeat(32)

// Lote idéntico a `reclamarCicloNuevo` en `src/firebase/backend.js`.
function renovarAlumno(db, uid, codigo, { anio = '2027', cursoId = C2, course = '2', section = 'A', nombre = 'Ana Pérez', userExtra = {}, skipInsc = false } = {}) {
  const b = writeBatch(db)
  b.update(doc(db, 'users', uid), { course, section, codigo, lastVisitAt: now(), ...userExtra })
  b.set(doc(db, 'directorio', uid), { name: nombre, course, section, at: now() })
  if (!skipInsc) b.set(doc(db, 'inscripciones', `${anio}_${cursoId}_${uid}`), { anio, cursoId, uid, activo: true, at: now() })
  b.update(doc(db, 'codigos', codigo), { usado: true, usadoPor: uid, usadoAt: now() })
  return b.commit()
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'reglas-ciclo',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore()
    await setDoc(doc(db, 'admins/docente'), { rol: 'docente' })
    await setDoc(doc(db, 'roles/directivo'), { rol: 'directivo', activo: true })
    await setDoc(doc(db, 'roles/preceptor'), { rol: 'preceptor', activo: true })
    await setDoc(doc(db, 'roles/profesor'), { rol: 'docente', activo: true })
    await setDoc(doc(db, 'roles/madre'), { rol: 'familia', activo: true })
    await setDoc(doc(db, 'familias/madre'), { hijos: ['ana'], estado: 'aprobada' })
    await setDoc(doc(db, 'config/herramientas'), { boletinEscuela: true, miniBoletin: true })

    await setDoc(doc(db, `cursos/${C1}`), { nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', preceptorUid: 'preceptor', diasEF: [2], activo: true })
    await setDoc(doc(db, `cursos/${C2}`), { nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', preceptorUid: 'preceptor', diasEF: [2], activo: true })
    await setDoc(doc(db, `asignaturas/${MAT}`), { nombre: 'Matemática', nivel: 'secundaria', activo: true })
    await setDoc(doc(db, `cursoAsignaturas/${C1}_${MAT}`), { cursoId: C1, asignaturaId: MAT, anio: '2026', docenteUid: 'profesor', activo: true })
    await setDoc(doc(db, `cursoAsignaturas/${C2}_${MAT}`), { cursoId: C2, asignaturaId: MAT, anio: '2027', docenteUid: 'profesor', activo: true })

    // Datos de Ana en 2026 (1.º A) ya cursados y publicados.
    await setDoc(doc(db, 'users/ana'), {
      name: 'Ana Pérez', email: 'ana@x.com', course: '1', section: 'A', estado: 'aprobado',
      codigo: COD_26_USADO, visits: 15, pdfClicks: 4,
    })
    await setDoc(doc(db, 'directorio/ana'), { name: 'Ana Pérez', course: '1', section: 'A' })
    await setDoc(doc(db, `codigos/${COD_26_USADO}`), { tipo: 'alumno', nombre: 'Ana Pérez', anio: '2026', cursoId: C1, course: '1', section: 'A', usado: true, usadoPor: 'ana', creadoPor: 'docente' })
    await setDoc(doc(db, `codigos/${COD_26_LIBRE}`), { tipo: 'alumno', nombre: 'Beto Gómez', anio: '2026', cursoId: C1, course: '1', section: 'A', usado: false, creadoPor: 'docente' })
    await setDoc(doc(db, `inscripciones/2026_${C1}_ana`), { anio: '2026', cursoId: C1, uid: 'ana', activo: true })
    await setDoc(doc(db, `planteles/2026_${C1}`), { anio: '2026', cursoId: C1, alumnos: [{ uid: 'ana', nombre: 'Ana Pérez' }], docentes: ['profesor'], materias: [{ id: MAT, nombre: 'Matemática' }] })
    await setDoc(doc(db, 'periodos/2026_1c'), { nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, 'periodos/2027_1c'), { nombre: '1.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2027', padreId: null, fechaInicio: null, fechaFin: null, activo: true })
    await setDoc(doc(db, `notasMateria/2026_1c_${C1}_${MAT}_ana`), { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: '2026_1c', uid: 'ana', g: [8, 9], manual: null, valoracion: 'TEA', dic: null, feb: null, obs: '', por: 'profesor' })
    await setDoc(doc(db, `notasParciales/2026_1c_${C1}_${MAT}_ana`), { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: '2026_1c', uid: 'ana', g: [8, 9], por: 'profesor' })
    await setDoc(doc(db, `notasFinales/2026_1c_${C1}_${MAT}_ana`), { anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: '2026_1c', uid: 'ana', nota: 8.5, valoracion: 'TEA', dic: null, feb: null, estado: 'cargada', por: 'profesor' })
    await setDoc(doc(db, `miniBoletines/2026_${C1}_${MAT}`), { anio: '2026', cursoId: C1, asignaturaId: MAT, visible: true, parciales: true, asistencia: true, por: 'profesor' })
    await setDoc(doc(db, `asistenciaBoletin/${C1}_2026-05-10_ana`), { cursoId: C1, fecha: '2026-05-10', uid: 'ana', clase: 'A', ef: null, reason: '', por: 'preceptor' })
    await setDoc(doc(db, `asistenciaMateria/${C1}_${MAT}_2026-05-10_ana`), { cursoId: C1, asignaturaId: MAT, fecha: '2026-05-10', uid: 'ana', estado: 'A', reason: '', por: 'profesor' })
    await setDoc(doc(db, `resumenFaltasMateria/2026_${C1}_${MAT}_ana`), { anio: '2026', cursoId: C1, asignaturaId: MAT, uid: 'ana', c1: 1, c2: 0, por: 'profesor' })
    await setDoc(doc(db, `boletinPublicaciones/2026_${C1}`), { anio: '2026', cursoId: C1, publicado: true, publicadoPor: 'preceptor' })
    await setDoc(doc(db, 'boletinesPublicados/2026_ana'), { anio: '2026', cursoId: C1, uid: 'ana', hoja: { name: 'Ana Pérez', rows: [], days: { t1: 80, t2: 80 }, absences: { t1: { just: 0, injust: 1 }, t2: { just: 0, injust: 0 } } }, publicadoPor: 'preceptor' })
    await setDoc(doc(db, 'calendario/2026'), { year: '2026', t1: { from: '', to: '' }, t2: { from: '', to: '' }, holidays: [] })

    // Códigos nuevos de 2027 (2.º A).
    await setDoc(doc(db, `codigos/${COD_ANA_27}`), { tipo: 'alumno', nombre: 'Ana Pérez', anio: '2027', cursoId: C2, course: '2', section: 'A', usado: false, creadoPor: 'docente' })
    await setDoc(doc(db, `codigos/${COD_LUIS_27}`), { tipo: 'alumno', nombre: 'Luis Pérez', anio: '2027', cursoId: C2, course: '2', section: 'A', usado: false, creadoPor: 'docente' })
  })
})

describe('config/ciclo y historial', () => {
  it('lo escribe solo el administrador, cualquier cuenta verificada lo lee y rechaza el año activo dentro de cerrados', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], updatedAt: now() }))
    await assertSucceeds(getDoc(doc(as('ana'), 'config/ciclo')))
    await assertSucceeds(getDoc(doc(as('directivo'), 'config/ciclo')))
    await assertFails(getDoc(doc(ctx('ana', 'ana@x.com', false), 'config/ciclo')))

    await assertFails(setDoc(doc(as('directivo'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], updatedAt: now() }))
    await assertFails(setDoc(doc(as('preceptor'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], updatedAt: now() }))
    await assertFails(setDoc(doc(as('ana'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], updatedAt: now() }))

    // Validaciones del documento.
    await assertFails(setDoc(doc(as('docente'), 'config/ciclo'), { actual: '2027', cerrados: ['2027'], updatedAt: now() }))
    await assertFails(setDoc(doc(as('docente'), 'config/ciclo'), { actual: '27', cerrados: [], updatedAt: now() }))
    await assertFails(setDoc(doc(as('docente'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], extra: true, updatedAt: now() }))
  })

  it('el historial admite las acciones de ciclo para personal autorizado y no para preceptor ni alumno', async () => {
    for (const accion of ['ciclo.actual', 'ciclo.cerrado', 'ciclo.reabierto']) {
      await assertSucceeds(addDoc(collection(as('docente'), 'historial'), { accion, objeto: '2026', por: 'docente', nombre: 'Marcelo', at: now() }))
    }
    await assertFails(addDoc(collection(as('preceptor'), 'historial'), { accion: 'ciclo.cerrado', objeto: '2026', por: 'preceptor', nombre: 'Prece', at: now() }))
    await assertFails(addDoc(collection(as('ana'), 'historial'), { accion: 'ciclo.cerrado', objeto: '2026', por: 'ana', nombre: 'Ana', at: now() }))
  })
})

describe('año cerrado en solo lectura (2026 archivado, 2027 activo)', () => {
  beforeEach(async () => {
    await setDoc(doc(as('docente'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], updatedAt: now() })
  })

  it('todo 2026 sigue disponible para leer (docentes, directivo, preceptor, alumna y familia)', async () => {
    await assertSucceeds(getDoc(doc(as('profesor'), `notasMateria/2026_1c_${C1}_${MAT}_ana`)))
    await assertSucceeds(getDoc(doc(as('directivo'), `notasFinales/2026_1c_${C1}_${MAT}_ana`)))
    await assertSucceeds(getDoc(doc(as('preceptor'), `asistenciaBoletin/${C1}_2026-05-10_ana`)))
    await assertSucceeds(getDoc(doc(as('ana'), 'boletinesPublicados/2026_ana')))
    await assertSucceeds(getDoc(doc(as('madre'), 'boletinesPublicados/2026_ana')))
    await assertSucceeds(getDoc(doc(as('ana'), `notasFinales/2026_1c_${C1}_${MAT}_ana`)))
    await assertSucceeds(getDoc(doc(as('ana'), 'calendario/2026')))
  })

  it('bloquea crear, editar o borrar notas, faltas, inscripciones, planteles, periodos, boletines y calendario de 2026', async () => {
    // Notas (ni docente de la materia, ni administrador, ni preceptor aprobando).
    await assertFails(setDoc(doc(as('profesor'), `notasMateria/2026_1c_${C1}_${MAT}_ana`), {
      anio: '2026', cursoId: C1, asignaturaId: MAT, periodoId: '2026_1c', uid: 'ana',
      g: [10], manual: null, valoracion: 'TEA', dic: null, feb: null, obs: '', por: 'profesor', at: now(),
    }))
    await assertFails(deleteDoc(doc(as('docente'), `notasMateria/2026_1c_${C1}_${MAT}_ana`)))
    await assertFails(updateDoc(doc(as('preceptor'), `notasFinales/2026_1c_${C1}_${MAT}_ana`), {
      estado: 'aprobada', aviso: '', revisadoPor: 'preceptor', revisadoAt: now(),
    }))
    await assertFails(deleteDoc(doc(as('docente'), `notasFinales/2026_1c_${C1}_${MAT}_ana`)))
    await assertFails(deleteDoc(doc(as('docente'), `notasParciales/2026_1c_${C1}_${MAT}_ana`)))
    await assertFails(setDoc(doc(as('profesor'), `miniBoletines/2026_${C1}_${MAT}`), {
      anio: '2026', cursoId: C1, asignaturaId: MAT, visible: false, parciales: false, asistencia: false, por: 'profesor', at: now(),
    }))

    // Faltas del boletín y de materia.
    await assertFails(setDoc(doc(as('preceptor'), `asistenciaBoletin/${C1}_2026-05-11_ana`), {
      cursoId: C1, fecha: '2026-05-11', uid: 'ana', clase: 'P', ef: null, reason: '', por: 'preceptor', at: now(),
    }))
    await assertFails(deleteDoc(doc(as('docente'), `asistenciaBoletin/${C1}_2026-05-10_ana`)))
    await assertFails(setDoc(doc(as('profesor'), `asistenciaMateria/${C1}_${MAT}_2026-05-11_ana`), {
      cursoId: C1, asignaturaId: MAT, fecha: '2026-05-11', uid: 'ana', estado: 'P', reason: '', por: 'profesor', at: now(),
    }))
    await assertFails(deleteDoc(doc(as('docente'), `resumenFaltasMateria/2026_${C1}_${MAT}_ana`)))

    // Inscripciones, planteles, periodos, boletines y calendario de 2026.
    await assertFails(setDoc(doc(as('docente'), `inscripciones/2026_${C1}_otro`), { anio: '2026', cursoId: C1, uid: 'otro', activo: true, at: now() }))
    await assertFails(deleteDoc(doc(as('docente'), `inscripciones/2026_${C1}_ana`)))
    await assertFails(deleteDoc(doc(as('docente'), `planteles/2026_${C1}`)))
    await assertFails(setDoc(doc(as('docente'), 'periodos/2026_2c'), {
      nombre: '2.º Cuatrimestre', tipo: 'cuatrimestre', anio: '2026', padreId: null, fechaInicio: null, fechaFin: null, activo: true, at: now(),
    }))
    await assertFails(setDoc(doc(as('preceptor'), `boletinPublicaciones/2026_${C1}`), {
      anio: '2026', cursoId: C1, publicado: false, publicadoPor: 'preceptor', at: now(),
    }))
    await assertFails(deleteDoc(doc(as('docente'), 'boletinesPublicados/2026_ana')))
    await assertFails(setDoc(doc(as('docente'), 'calendario/2026'), {
      year: '2026', t1: { from: '', to: '' }, t2: { from: '', to: '' }, holidays: [], updatedAt: now(),
    }))
  })

  it('impide emitir o reclamar QR de 2026, pero deja borrar los QR de 2026 que quedaron sin usar y avanzar la materia a 2027', async () => {
    await assertFails(setDoc(doc(as('docente'), `codigos/${'N'.repeat(32)}`), {
      tipo: 'alumno', nombre: 'Nuevo', anio: '2026', cursoId: C1, course: '1', section: 'A', usado: false, creadoPor: 'docente', at: now(),
    }))

    // Nadie puede reclamar un QR viejo de un ciclo cerrado.
    const dbBeto = as('beto') // una sola instancia: un lote no admite referencias de instancias distintas
    const b = writeBatch(dbBeto)
    b.set(doc(dbBeto, 'users/beto'), {
      name: 'Beto Gómez', email: 'beto@x.com', course: '1', section: 'A', estado: 'aprobado',
      codigo: COD_26_LIBRE, visits: 1, pdfClicks: 0, createdAt: now(), lastVisitAt: now(),
    })
    b.set(doc(dbBeto, 'directorio/beto'), { name: 'Beto Gómez', course: '1', section: 'A', at: now() })
    b.set(doc(dbBeto, `inscripciones/2026_${C1}_beto`), { anio: '2026', cursoId: C1, uid: 'beto', activo: true, at: now() })
    b.update(doc(dbBeto, `codigos/${COD_26_LIBRE}`), { usado: true, usadoPor: 'beto', usadoAt: now() })
    await assertFails(b.commit())

    // Sí se puede limpiar el QR viejo que quedó sin usar, y pasar cursoAsignaturas de 2026 a 2027.
    await assertSucceeds(deleteDoc(doc(as('directivo'), `codigos/${COD_26_LIBRE}`)))
    await assertFails(setDoc(doc(as('directivo'), `cursoAsignaturas/${C1}_${MAT}`), {
      cursoId: C1, asignaturaId: MAT, anio: '2026', docenteUid: 'profesor', activo: true, at: now(),
    }))
    await assertSucceeds(setDoc(doc(as('directivo'), `cursoAsignaturas/${C1}_${MAT}`), {
      cursoId: C1, asignaturaId: MAT, anio: '2027', docenteUid: 'profesor', activo: true, at: now(),
    }))
  })

  it('si el administrador reabre 2026, se puede corregir una nota y volver a cerrarlo', async () => {
    await assertSucceeds(setDoc(doc(as('docente'), 'config/ciclo'), { actual: '2027', cerrados: [], updatedAt: now() }))
    await assertSucceeds(updateDoc(doc(as('preceptor'), `notasFinales/2026_1c_${C1}_${MAT}_ana`), {
      estado: 'aprobada', aviso: '', revisadoPor: 'preceptor', revisadoAt: now(),
    }))
    await assertSucceeds(setDoc(doc(as('docente'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], updatedAt: now() }))
  })
})

describe('renovación por QR de un alumno que ya tiene cuenta aprobada', () => {
  beforeEach(async () => {
    await setDoc(doc(as('docente'), 'config/ciclo'), { actual: '2027', cerrados: ['2026'], updatedAt: now() })
  })

  it('pasa de 1.º A (2026) a 2.º A (2027) conservando visitas, inscripción de 2026 y vínculo familiar', async () => {
    await assertSucceeds(renovarAlumno(as('ana'), 'ana', COD_ANA_27))
    await assertSucceeds(setDoc(doc(as('ana'), `planteles/2027_${C2}`), {
      anio: '2027', cursoId: C2, alumnos: [{ uid: 'ana', nombre: 'Ana Pérez' }], docentes: [], materias: [], at: now(),
    }))

    const perfil = (await getDoc(doc(as('ana'), 'users/ana'))).data()
    expect(perfil).toMatchObject({ name: 'Ana Pérez', course: '2', section: 'A', codigo: COD_ANA_27, visits: 15, pdfClicks: 4, estado: 'aprobado' })
    expect((await getDoc(doc(as('ana'), `inscripciones/2026_${C1}_ana`))).exists()).toBe(true)
    expect((await getDoc(doc(as('ana'), `inscripciones/2027_${C2}_ana`))).exists()).toBe(true)
    // La madre sigue vinculada por UID sin necesitar otro QR de familia.
    await assertSucceeds(getDoc(doc(as('madre'), 'users/ana')))
    await assertSucceeds(getDoc(doc(as('madre'), `inscripciones/2027_${C2}_ana`)))
  })

  it('rechaza el QR de otro alumno (hermano en el mismo celular), alterar contadores o saltear la inscripción', async () => {
    // Ana no puede reclamar el QR de Luis.
    await assertFails(renovarAlumno(as('ana'), 'ana', COD_LUIS_27, { nombre: 'Luis Pérez' }))
    // No puede alterar visitas ni dejar de crear la inscripción en el mismo lote.
    await assertFails(renovarAlumno(as('ana'), 'ana', COD_ANA_27, { userExtra: { visits: 99 } }))
    await assertFails(renovarAlumno(as('ana'), 'ana', COD_ANA_27, { skipInsc: true }))
  })

  it('no renueva dos veces en el mismo curso y año, ni con una cuenta pendiente o de baja', async () => {
    await assertSucceeds(renovarAlumno(as('ana'), 'ana', COD_ANA_27))
    const otroQrAna = 'Z'.repeat(32)
    await setDoc(doc(as('docente'), `codigos/${otroQrAna}`), {
      tipo: 'alumno', nombre: 'Ana Pérez', anio: '2027', cursoId: C2, course: '2', section: 'A', usado: false, creadoPor: 'docente', at: now(),
    })
    await assertFails(renovarAlumno(as('ana'), 'ana', otroQrAna))

    // Si la cuenta está de baja, tampoco puede reactivarse ni mudarse con un QR.
    const qr3 = 'T'.repeat(32)
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'cursos/secundaria-3-A-manana'), { nivel: 'secundaria', anio: 3, seccion: 'A', turno: 'manana', activo: true })
    })
    await setDoc(doc(as('docente'), `codigos/${qr3}`), {
      tipo: 'alumno', nombre: 'Ana Pérez', anio: '2027', cursoId: 'secundaria-3-A-manana', course: '3', section: 'A', usado: false, creadoPor: 'docente', at: now(),
    })
    await updateDoc(doc(as('docente'), 'users/ana'), { estado: 'baja' })
    await assertFails(renovarAlumno(as('ana'), 'ana', qr3, { cursoId: 'secundaria-3-A-manana', course: '3' }))
  })
})
