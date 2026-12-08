// Borrado definitivo de un curso: frase de confirmación, qué lo bloquea, qué se borra y en qué orden.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { BLOQUEAN, CASCADA, normPhrase, deletePhrase, phraseMatches, deletePlan, deleteBatches } from '../src/account/borrarCursoLogic'

const base = { id: 'secundaria-1-A-manana', nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana', activo: false }
const empty = { bloqueos: {}, docs: {}, usados: 0 }

describe('frase de confirmación', () => {
  it('usa el nombre del curso si tiene uno', () => expect(deletePhrase({ ...base, nombre: ' Prueba ' })).toBe('BORRAR PRUEBA'))
  it('si no, año y sección con el turno (sin comillas angulares)', () => {
    expect(deletePhrase(base)).toBe('BORRAR 1A MAÑANA')
    expect(deletePhrase({ ...base, turno: 'tarde', seccion: 'B' })).toBe('BORRAR 1B TARDE')
  })
  it('no distingue mayúsculas, tildes ni espacios de más', () => {
    expect(normPhrase('  borrar   1a mañana ')).toBe('BORRAR 1A MANANA')
    expect(phraseMatches('borrar 1a manana', base)).toBe(true)
    expect(phraseMatches('Borrar prueba', { ...base, nombre: 'Prueba' })).toBe(true)
  })
  it('no acepta otra frase ni vacío', () => {
    expect(phraseMatches('', base)).toBe(false)
    expect(phraseMatches('BORRAR 1A', base)).toBe(false)
    expect(phraseMatches('BORRAR 1A TARDE', base)).toBe(false)
  })
})

describe('qué bloquea y qué se borra', () => {
  it('un curso activo no se borra', () => {
    const plan = deletePlan({ ...base, activo: true }, empty)
    expect(plan.canDelete).toBe(false)
    expect(plan.blockers[0]).toMatch(/darlo de baja/)
  })
  it('cualquier registro escolar lo bloquea', () => {
    for (const [col] of BLOQUEAN) expect(deletePlan(base, { ...empty, bloqueos: { [col]: true } }).canDelete).toBe(false)
    expect(deletePlan(base, { ...empty, bloqueos: { notasFinales: true } }).blockers).toEqual(['tiene notas finales'])
  })
  it('sin registros se puede borrar y lista lo que se va con él', () => {
    const plan = deletePlan(base, { bloqueos: {}, docs: { cursoAsignaturas: ['m1', 'm2'], inscripciones: ['i1'], codigos: [] }, usados: 2 })
    expect(plan.canDelete).toBe(true)
    expect(plan.items).toEqual(['2 materias', '1 inscripción'])
    expect(plan.kept).toBe(2)
  })
  it('las notas y faltas nunca están en la cascada', () => {
    const cascada = CASCADA.map(([c]) => c)
    for (const [col] of BLOQUEAN) expect(cascada).not.toContain(col)
  })
})

describe('tandas', () => {
  it('el curso va siempre en la última tanda, con lo último que depende de él', () => {
    expect(deleteBatches('c', empty)).toEqual([[['cursos', 'c']]])
    const out = deleteBatches('c', { docs: { inscripciones: ['a', 'b', 'c'] } }, 2)
    expect(out).toEqual([[['inscripciones', 'a'], ['inscripciones', 'b']], [['inscripciones', 'c'], ['cursos', 'c']]])
  })
  it('ninguna tanda pasa las 500 escrituras de un lote', () => {
    const docs = { inscripciones: Array.from({ length: 1200 }, (_, i) => `i${i}`) }
    expect(Math.max(...deleteBatches('c', { docs }).map((t) => t.length))).toBeLessThanOrEqual(500)
  })
})

describe('reglas y pantalla', () => {
  const rules = readFileSync('firestore.rules', 'utf8').replace(/\r\n/g, '\n')
  const cursos = rules.slice(rules.indexOf('match /cursos/{id} {'), rules.indexOf('match /asignaturas/{id} {'))
  it('solo el administrador borra, y solo un curso de baja', () => {
    expect(cursos).toContain('allow delete: if isTeacher() && resource.data.activo == false;')
  })
  it('un código QR usado lo borra solo el administrador y recién con la cuenta dada de baja', () => {
    expect(rules).toContain("allow delete: if (isStaff() && resource.data.usado == false)\n        || (isTeacher() && isBajaOrGone(resource.data.get('usadoPor', '')));")
  })
  it('el botón aparece solo para el administrador y con el curso de baja, y pide la frase', () => {
    const jsx = readFileSync('src/account/EstructuraPanel.jsx', 'utf8')
    expect(jsx).toContain("admin && c.activo === false && <><br /><button type=\"button\" className=\"link danger\"")
    expect(jsx).toContain('phrase={deletePhrase(course)}')
    expect(jsx).toContain("<Courses admin={!directivo}")
  })
})
