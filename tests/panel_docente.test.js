// Panel docente: lista de alumnos con orden y filtro por actividad (para cientos de alumnos) y solapas ordenadas.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { sortStudents, inactiveSince, studentMeta, activeFilters, STUDENT_SORTS, INACTIVITY_FILTERS } from '../src/account/logic'

const dia = 86400000
const ahora = new Date('2026-12-06T12:00:00').getTime()
const ago = (d) => new Date(ahora - d * dia)
const lista = [
  { uid: 'a', name: 'Zoe Paz', visits: 9, lastVisitAt: ago(1) },
  { uid: 'b', name: 'Álvaro Gil', visits: 2, lastVisitAt: ago(40) },
  { uid: 'c', name: 'Bruno Sosa', visits: 5, lastVisitAt: ago(10) },
  { uid: 'd', name: 'Ana Rey', visits: 5, lastVisitAt: null },
]
const ids = (l) => l.map((s) => s.uid)

describe('sortStudents', () => {
  it('por nombre, sin importar tildes ni mayúsculas', () => {
    expect(ids(sortStudents(lista, 'nombre'))).toEqual(['b', 'd', 'c', 'a'])
  })
  it('por último ingreso, del más reciente al más antiguo (sin fecha, al final)', () => {
    expect(ids(sortStudents(lista, 'reciente'))).toEqual(['a', 'c', 'b', 'd'])
  })
  it('por último ingreso, del más antiguo (sin fecha, primero)', () => {
    expect(ids(sortStudents(lista, 'antiguo'))).toEqual(['d', 'b', 'c', 'a'])
  })
  it('por menos ingresos, y desempata por nombre', () => {
    expect(ids(sortStudents(lista, 'ingresos'))).toEqual(['b', 'd', 'c', 'a'])
  })
  it('no modifica la lista original y un orden desconocido cae en nombre', () => {
    const copia = [...lista]
    sortStudents(lista, 'reciente')
    expect(lista).toEqual(copia)
    expect(ids(sortStudents(lista, 'xyz'))).toEqual(ids(sortStudents(lista, 'nombre')))
  })
})

describe('inactiveSince', () => {
  it('sin filtro entran todos', () => {
    expect(lista.every((s) => inactiveSince(s, '', ahora))).toBe(true)
  })
  it('7 días: los que no entraron en la última semana, incluidos los sin fecha', () => {
    expect(ids(lista.filter((s) => inactiveSince(s, '7', ahora)))).toEqual(['b', 'c', 'd'])
  })
  it('30 días', () => {
    expect(ids(lista.filter((s) => inactiveSince(s, '30', ahora)))).toEqual(['b', 'd'])
  })
  it('las opciones del panel coinciden con lo que entiende el filtro', () => {
    expect(INACTIVITY_FILTERS.map(([id]) => id)).toEqual(['', '7', '30'])
    expect(STUDENT_SORTS.map(([id]) => id)).toEqual(['nombre', 'reciente', 'antiguo', 'ingresos'])
  })
})

describe('solapas del panel', () => {
  const fuente = readFileSync(new URL('../src/account/Teacher.jsx', import.meta.url), 'utf8')
  it('hay cinco solapas: Progreso, Notas, Planilla, Alumnos y Ajustes', () => {
    const tabs = fuente.match(/\[\['progreso'.*?\]\]\.map/s)[0]
    expect([...tabs.matchAll(/\['(\w+)',/g)].map((m) => m[1])).toEqual(['progreso', 'notas', 'planilla', 'alumnos', 'ajustes'])
  })
  it('Ejercicios, Material, Modo aventura, Tu año en la escuela, Roles, Estructura, Familias, Códigos de ingreso, Aprobar familias, Historial, Copia de seguridad y Ciclo lectivo viven dentro de Ajustes', () => {
    expect(fuente).toContain("const SETTINGS = [['ejercicios', 'Ejercicios'], ['material', 'Material'], ['aventura', 'Modo aventura'], ['tuanio', 'Tu año en la escuela'], ['roles', 'Roles'], ['estructura', 'Estructura'], ['familias', 'Familias'], ['codigos', 'Códigos de ingreso'], ['aprobar', 'Aprobar familias'], ['historial', 'Historial'], ['respaldo', 'Copia de seguridad'], ['ciclo', 'Ciclo lectivo']]")
  })
})

describe('Alumnos compacto (celular)', () => {
  const fuente = readFileSync(new URL('../src/account/Teacher.jsx', import.meta.url), 'utf8')
  it('el segundo renglón muestra curso, ingresos y último ingreso', () => {
    expect(studentMeta({ visits: 1, lastVisitAt: new Date(2026, 11, 3) }, '1.º «A»')).toBe('1.º «A» · 1 ingreso · últ. 03/12')
    expect(studentMeta({ visits: 12 }, '5.º «B»')).toBe('5.º «B» · 12 ingresos')
    expect(studentMeta({}, '2.º «A»')).toBe('2.º «A» · 0 ingresos')
  })
  it('cuenta los filtros que no están en su valor inicial', () => {
    expect(activeFilters({ group: '', sort: 'nombre', since: '' })).toBe(0)
    expect(activeFilters({ group: '1.º «A»', sort: 'ingresos', since: '7' })).toBe(3)
    expect(activeFilters({ sort: 'reciente' })).toBe(1)
  })
  it('la lista de alumnos esperados (por email) va después de la lista', () => {
    expect(fuente).toContain("tab === 'alumnos' ? <><Students /><Roster /></>")
  })
  it('cada alumno es una fila que abre su detalle', () => {
    expect(fuente).toContain('className="person" aria-expanded={isOpen}')
    expect(fuente).toContain('className={`fields filters${filters ? \' open\' : \'\'}`}')
  })
})
