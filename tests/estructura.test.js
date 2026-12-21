// Estructura de la escuela (paso 2): los ids tienen que coincidir con lo que exigen las reglas de Firestore.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { directorioDiff, personName, personLabel,
  courseId, courseLabel, subjectId, courseSubjectId, enrollmentId, checkCourse, checkSubject,
  availableSubjects, courseSubjects, enrolled, otherEnrollment, candidates, buildDirectorio, nombreCurso } from '../src/account/estructuraLogic'

const course = { id: 'secundaria-1-A-manana', nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana' }

describe('ids', () => {
  it('curso: nivel-año-sección-turno, como exigen las reglas', () => {
    expect(courseId({ nivel: 'secundaria', anio: 1, seccion: ' A ', turno: 'manana' })).toBe('secundaria-1-A-manana')
    expect(courseId({ nivel: 'primaria', anio: 6, seccion: 'B', turno: 'tarde' })).toBe('primaria-6-B-tarde')
  })
  it('materia: sin tildes ni espacios y con sufijo de nivel', () => {
    expect(subjectId('Matemática', 'secundaria')).toBe('matematica-sec')
    expect(subjectId('Prácticas del Lenguaje', 'primaria')).toBe('practicas-del-lenguaje-prim')
    expect(subjectId('  Ed. Física  ', 'secundaria')).toBe('ed-fisica-sec')
  })
  it('materia del curso e inscripción', () => {
    expect(courseSubjectId('secundaria-1-A-manana', 'matematica-sec')).toBe('secundaria-1-A-manana_matematica-sec')
    expect(enrollmentId('2026', 'secundaria-1-A-manana', 'u1')).toBe('2026_secundaria-1-A-manana_u1')
  })
  it('las reglas exigen esos mismos formatos', () => {
    const rules = readFileSync('firestore.rules', 'utf8')
    expect(rules).toContain("id == d.nivel + '-' + string(d.anio) + '-' + d.seccion + '-' + d.turno")
    expect(rules).toContain("id == d.cursoId + '_' + d.asignaturaId")
    expect(rules).toContain("id == d.anio + '_' + d.cursoId + '_' + d.uid")
  })
})

describe('checkCourse', () => {
  const ok = { nivel: 'secundaria', anio: '3', seccion: 'A', turno: 'tarde' }
  it('acepta un curso válido', () => expect(checkCourse(ok)).toBe(''))
  it('rechaza año, sección, turno o nivel inválidos', () => {
    expect(checkCourse({ ...ok, anio: '7' })).toMatch(/1 y 6/)
    expect(checkCourse({ ...ok, anio: '1.5' })).toMatch(/1 y 6/)
    expect(checkCourse({ ...ok, seccion: 'A B' })).toMatch(/sección/)
    expect(checkCourse({ ...ok, seccion: '' })).toMatch(/sección/)
    expect(checkCourse({ ...ok, turno: 'noche' })).toMatch(/turno/)
    expect(checkCourse({ ...ok, nivel: 'x' })).toMatch(/nivel/)
  })
  it('rechaza un curso repetido', () => {
    expect(checkCourse({ nivel: 'secundaria', anio: '1', seccion: 'A', turno: 'manana' }, [course])).toMatch(/ya existe/)
  })
})

describe('checkSubject', () => {
  it('pide nombre y evita repetidos en el mismo nivel', () => {
    expect(checkSubject('', 'secundaria')).toMatch(/nombre/)
    expect(checkSubject('Matemática', 'secundaria', [{ id: 'matematica-sec' }])).toMatch(/ya existe/)
    expect(checkSubject('Matemática', 'primaria', [{ id: 'matematica-sec' }])).toBe('')
    expect(checkSubject('¿¿', 'secundaria')).toMatch(/letras/)
  })
})

describe('materias y docentes de un curso', () => {
  const subjects = [
    { id: 'matematica-sec', nombre: 'Matemática', nivel: 'secundaria' },
    { id: 'lengua-sec', nombre: 'Lengua', nivel: 'secundaria' },
    { id: 'matematica-prim', nombre: 'Matemática', nivel: 'primaria' },
    { id: 'baja-sec', nombre: 'Vieja', nivel: 'secundaria', activo: false },
  ]
  const links = [{ id: 'secundaria-1-A-manana_matematica-sec', cursoId: course.id, asignaturaId: 'matematica-sec', docenteUid: 'd1' }]
  it('ofrece solo materias activas, del mismo nivel y que el curso todavía no tiene', () => {
    expect(availableSubjects(course, subjects, links).map((s) => s.id)).toEqual(['lengua-sec'])
  })
  it('lista las materias del curso con su docente (o sin docente)', () => {
    const more = [...links, { id: 'secundaria-1-A-manana_lengua-sec', cursoId: course.id, asignaturaId: 'lengua-sec', docenteUid: null }, { id: 'otro_x', cursoId: 'otro', asignaturaId: 'x' }]
    const rows = courseSubjects(course, subjects, more, (uid) => (uid === 'd1' ? 'Marce' : ''))
    expect(rows.map((r) => [r.nombre, r.docente])).toEqual([['Lengua', ''], ['Matemática', 'Marce']])
  })
})

describe('inscripciones', () => {
  const accounts = [{ uid: 'u1', name: 'Zoe', email: 'z@x.com' }, { uid: 'u2', name: 'Ana', email: 'a@x.com' }, { uid: 'u3', name: 'Beto', email: 'b@x.com' }]
  const enrollments = [
    { id: '2026_secundaria-1-A-manana_u1', anio: '2026', cursoId: course.id, uid: 'u1' },
    { id: '2026_secundaria-1-A-manana_u2', anio: '2026', cursoId: course.id, uid: 'u2' },
    { id: '2025_secundaria-1-A-manana_u3', anio: '2025', cursoId: course.id, uid: 'u3' },
    { id: '2026_secundaria-2-A-manana_u2', anio: '2026', cursoId: 'secundaria-2-A-manana', uid: 'u2' },
  ]
  it('lista los alumnos del curso y año ordenados por nombre', () => {
    expect(enrolled(course.id, '2026', enrollments, accounts).map((e) => e.name)).toEqual(['Ana', 'Zoe'])
  })
  it('detecta al alumno inscripto en otro curso el mismo año', () => {
    expect(otherEnrollment('u2', '2026', course.id, enrollments)?.cursoId).toBe('secundaria-2-A-manana')
    expect(otherEnrollment('u1', '2026', course.id, enrollments)).toBeNull()
    expect(otherEnrollment('u3', '2026', course.id, enrollments)).toBeNull()
  })
  it('ofrece para inscribir solo a quien no tiene curso ese año', () => {
    const match = (a, t) => a.name.toLowerCase().includes(t.toLowerCase())
    expect(candidates(accounts, '2026', enrollments, 'beto', match).items.map((a) => a.uid)).toEqual(['u3'])
    expect(candidates(accounts, '2026', enrollments, 'ana', match)).toEqual({ items: [], total: 0 })
    expect(candidates(accounts, '2026', enrollments, '', match)).toEqual({ items: [], total: 0 })
  })
  it('el nombre del curso usa el nombre propio si existe', () => {
    expect(courseLabel({ ...course, nombre: 'Primero A' })).toBe('Primero A')
    expect(courseLabel(course)).toBe('Secundaria 1.º «A» · Mañana')
  })
})

describe('directorio mínimo del directivo', () => {
  const accounts = [
    { uid: 'b', name: ' Zoe ', email: 'z@x.com', course: '1', section: 'A', visits: 4, estado: 'aprobado' },
    { uid: 'a', name: 'Ana', email: 'a@x.com', course: '9', section: 'C' },
    { uid: 'p', name: 'Pendiente', course: '2', section: 'A', estado: 'pendiente' },
    { uid: 'd', name: 'Docente', course: '3', section: 'B', estado: 'pendiente' },
    { uid: 'n', name: '  ', course: '1', section: 'A' },
  ]
  const out = buildDirectorio(accounts, [{ uid: 'd', rol: 'docente' }])
  it('lleva solo uid, nombre, curso y sección: nunca email ni visitas', () => {
    expect(out.find((x) => x.uid === 'b')).toEqual({ uid: 'b', name: 'Zoe', course: '1', section: 'A' })
    out.forEach((x) => expect(Object.keys(x).every((k) => ['uid', 'name', 'course', 'section'].includes(k))).toBe(true))
  })
  it('omite curso y sección que las reglas no aceptan, y las cuentas sin nombre', () => {
    expect(out.find((x) => x.uid === 'a')).toEqual({ uid: 'a', name: 'Ana' })
    expect(out.some((x) => x.uid === 'n')).toBe(false)
  })
  it('deja afuera a los pendientes, salvo que tengan un rol, y ordena por nombre', () => {
    expect(out.map((x) => x.uid)).toEqual(['a', 'd', 'b'])
  })
  it('las reglas: lo escribe solo el docente, lo lee el staff y el directivo lista roles pero no lee users', () => {
    const rules = readFileSync('firestore.rules', 'utf8').replace(/\r\n/g, '\n')
    const i = rules.indexOf('match /directorio/{uid} {')
    expect(i).toBeGreaterThan(-1)
    const b = rules.slice(i, rules.indexOf('\n    }\n', i))
    expect(b).toContain('allow read: if isStaff();')
    expect(b).toContain('allow create, update: if isTeacher()')
    expect(b).toContain("d.keys().hasOnly(['name', 'course', 'section', 'at'])")
    expect(b).not.toContain('email')
    expect(rules).toContain('allow list: if isTeacher() || isDirective();')
    const u = rules.slice(rules.indexOf('match /users/{uid} {'))
    expect(u.slice(0, u.indexOf('allow create'))).not.toContain('isDirective')
  })
})

describe('nombre de un docente en las listas', () => {
  const invites = [
    { id: 'ana@x.com', nombre: 'Ana', usada: true, usadaPor: 'u1' },
    { id: 'beto@x.com', nombre: '', usada: true, usadaPor: 'u2' },
  ]
  const accounts = [{ uid: 'u3', name: 'Perfil Tres' }]
  it('usa el perfil; si no hay, el nombre de la invitación; si no, el email; nunca el UID entero', () => {
    expect(personLabel('u3', accounts, invites)).toBe('Perfil Tres')
    expect(personLabel('u1', accounts, invites)).toBe('Ana')
    expect(personLabel('u2', accounts, invites)).toBe('beto@x.com')
    expect(personLabel('RN5OZ1mkYKZPz4o1UvhYbjJzaVa2', accounts, invites)).toBe('Docente sin nombre (RN5OZ1)')
  })
  it('personName no inventa: vacío si no hay nombre', () => {
    expect(personName('u2', accounts, invites)).toBe('')
    expect(personName('u1', accounts, invites)).toBe('Ana')
  })
})

describe('aviso del directorio del directivo', () => {
  const b = (uid, name, course, section) => ({ uid, name, ...(course ? { course } : {}), ...(section ? { section } : {}) })
  it('sin diferencias no hay aviso', () => {
    const d = directorioDiff([b('a', 'Ana', '1', 'A')], [{ uid: 'a', name: 'Ana', course: '1', section: 'A', at: 1 }])
    expect(d).toEqual({ nuevos: [], cambiados: [], sobran: [], total: 0 })
  })
  it('cuenta las nuevas, las cambiadas y las que sobran', () => {
    const stored = [{ uid: 'a', name: 'Ana', course: '1', section: 'A' }, { uid: 'b', name: 'Beto', course: '2', section: 'A' }, { uid: 'z', name: 'Vieja' }]
    const built = [b('a', 'Ana', '1', 'B'), b('b', 'Beto', '2', 'A'), b('c', 'Cleo', '3', 'A')]
    const d = directorioDiff(built, stored)
    expect(d.nuevos).toEqual(['c'])
    expect(d.cambiados).toEqual(['a'])
    expect(d.sobran).toEqual(['z'])
    expect(d.total).toBe(3)
  })
  it('un directorio vacío con cuentas avisa de todas', () => {
    expect(directorioDiff([b('a', 'Ana'), b('b', 'Beto')], []).total).toBe(2)
  })
})


describe('nombre de curso legible', () => {
  it('no muestra el id si el curso existe', () => {
    const c = { id: 'secundaria-1-A-manana', nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana' }
    expect(nombreCurso([c], c.id)).toBe('Secundaria 1.º «A» · Mañana')
    expect(nombreCurso([], c.id)).toBe(c.id)
  })
})
