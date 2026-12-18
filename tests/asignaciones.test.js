// Cargar asignaciones docente-curso-materia pegando una lista «email ; curso ; materia» (sin Firebase).
import { describe, it, expect } from 'vitest'
import { normTxt, parseAsignaciones, cursoRef, resolveDocente, planAsignaciones } from '../src/account/asignacionesLogic'
import { courseSubjectId } from '../src/account/estructuraLogic'

const c1A = { id: 'secundaria-1-A-manana', nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana' }
const c1B = { id: 'secundaria-1-B-tarde', nivel: 'secundaria', anio: 1, seccion: 'B', turno: 'tarde' }
const baja = { id: 'secundaria-2-A-manana', nivel: 'secundaria', anio: 2, seccion: 'A', turno: 'manana', activo: false }
const subjects = [
  { id: 'matematica-sec', nombre: 'Matemática', nivel: 'secundaria' },
  { id: 'ingles-sec', nombre: 'Inglés', nivel: 'secundaria' },
  { id: 'artistica-sec', nombre: 'Artística', nivel: 'secundaria' },
]
const link = (c, a, docenteUid = null) => ({ id: courseSubjectId(c.id, a), cursoId: c.id, asignaturaId: a, anio: '2026', docenteUid, activo: true })
const links = [link(c1A, 'matematica-sec'), link(c1A, 'ingles-sec', 'otro'), link(c1B, 'matematica-sec', 'u1')]
const roles = [{ uid: 'u1', rol: 'docente' }, { uid: 'u2', rol: 'docente' }, { uid: 'u3', rol: 'preceptor' }, { uid: 'u4', rol: 'docente', activo: false }]
const invites = [
  { id: 'ana@x.com', usada: true, usadaPor: 'u1' },
  { id: 'beto@x.com', usada: true, usadaPor: 'u2' },
  { id: 'pablo@x.com', usada: true, usadaPor: 'u3' },
  { id: 'baja@x.com', usada: true, usadaPor: 'u4' },
  { id: 'nuevo@x.com', usada: false },
]
const ctx = { courses: [c1A, c1B, baja], subjects, links, roles, invites }
const plan = (text) => planAsignaciones(parseAsignaciones(text), ctx)

describe('leer la lista', () => {
  it('ignora líneas vacías y comentarios; separa por «;» o tabulación; email en minúscula', () => {
    const r = parseAsignaciones('# lista\n\nAna@X.com ; 1A ; Matemática\nbeto@x.com\t1B\tInglés\n')
    expect(r).toEqual([
      { linea: 3, email: 'ana@x.com', curso: '1A', materia: 'Matemática' },
      { linea: 4, email: 'beto@x.com', curso: '1B', materia: 'Inglés' },
    ])
  })
  it('una materia con coma no se parte', () => {
    expect(parseAsignaciones('a@b.com ; 5A ; Comunicación, Cultura y Sociedad')[0].materia).toBe('Comunicación, Cultura y Sociedad')
  })
  it('normaliza tildes y signos', () => {
    expect(normTxt(' Matemática. ')).toBe('matematica')
  })
})

describe('curso escrito de varias formas', () => {
  it.each(['1A', '1 A', '1a', '1.º A', '1° A', '1ro A', '1ro. A', '1 año A', '1.º año A'])('«%s» es 1.º A', (t) => {
    expect(cursoRef(t)).toEqual({ anio: 1, seccion: 'A' })
  })
  it('lo que no se entiende da null', () => {
    for (const t of ['', 'A', 'primero', '11A', '1']) expect(cursoRef(t)).toBeNull()
  })
})

describe('qué docente es', () => {
  it('por la invitación ya reclamada', () => expect(resolveDocente('ana@x.com', ctx)).toEqual({ uid: 'u1' }))
  it('invitación sin reclamar, email desconocido, otro rol y rol dado de baja', () => {
    expect(resolveDocente('nuevo@x.com', ctx).error).toMatch(/Todavía no ingresó/)
    expect(resolveDocente('nadie@x.com', ctx).error).toMatch(/no está invitado/)
    expect(resolveDocente('pablo@x.com', ctx).error).toMatch(/no tiene el rol Docente/)
    expect(resolveDocente('baja@x.com', ctx).error).toMatch(/no tiene el rol Docente/)
  })
  it('el administrador también puede resolver por el email del perfil', () => {
    expect(resolveDocente('perfil@x.com', { ...ctx, accounts: [{ uid: 'u2', email: 'Perfil@x.com' }] })).toEqual({ uid: 'u2' })
  })
})

describe('revisar la lista', () => {
  it('asigna una materia libre y una que el curso todavía no tiene (la suma)', () => {
    const p = plan('ana@x.com ; 1A ; Matemática\nana@x.com ; 1A ; Artística')
    expect(p.items.map((i) => i.estado)).toEqual(['ok', 'ok'])
    expect(p.items[1].msg).toMatch(/Se suma al curso/)
    expect(p.grupos).toHaveLength(1)
    expect(p.grupos[0].changes).toEqual([
      { id: courseSubjectId(c1A.id, 'matematica-sec'), asignaturaId: 'matematica-sec', docenteUid: 'u1' },
      { id: courseSubjectId(c1A.id, 'artistica-sec'), asignaturaId: 'artistica-sec', docenteUid: 'u1' },
    ])
  })
  it('el nombre de la materia no distingue tildes ni mayúsculas', () => {
    expect(plan('ana@x.com ; 1A ; matematica').ok).toBe(1)
  })
  it('lo que ya tiene va como «ya» y no se vuelve a asignar', () => {
    const p = plan('ana@x.com ; 1B ; Matemática')
    expect(p.items[0].estado).toBe('ya')
    expect(p.grupos).toEqual([])
  })
  it('no pisa la materia de otro docente', () => {
    const p = plan('ana@x.com ; 1A ; Inglés')
    expect(p.items[0]).toMatchObject({ estado: 'error', msg: expect.stringMatching(/otro docente/) })
  })
  it('la misma materia con dos docentes en la lista: la segunda da error; repetida con el mismo, «ya»', () => {
    const p = plan('ana@x.com ; 1A ; Matemática\nbeto@x.com ; 1A ; Matemática\nana@x.com ; 1A ; Matemática')
    expect(p.items.map((i) => i.estado)).toEqual(['ok', 'error', 'ya'])
    expect(p.grupos[0].changes).toHaveLength(1)
  })
  it('errores claros: faltan datos, email, curso, curso de baja, materia, docente', () => {
    const p = plan('ana@x.com ; 1A\nno-es-email ; 1A ; Matemática\nana@x.com ; xx ; Matemática\nana@x.com ; 2A ; Matemática\nana@x.com ; 1A ; Física\nnuevo@x.com ; 1A ; Matemática')
    expect(p.items.every((i) => i.estado === 'error')).toBe(true)
    expect(p.items.map((i) => i.msg)).toEqual([
      expect.stringMatching(/Faltan datos/), expect.stringMatching(/email no es válido/), expect.stringMatching(/No se entiende el curso/),
      expect.stringMatching(/no está cargado/), expect.stringMatching(/no está en el curso/), expect.stringMatching(/Todavía no ingresó/),
    ])
    expect(p.errores).toBe(6)
  })
  it('agrupa por curso', () => {
    const p = plan('ana@x.com ; 1A ; Matemática\nbeto@x.com ; 1B ; Artística')
    expect(p.grupos.map((g) => g.course.id)).toEqual([c1A.id, c1B.id])
    expect(p.ok).toBe(2)
  })
})
