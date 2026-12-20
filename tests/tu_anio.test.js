// «Tu año en nuestra escuela»: historias, interruptor y pantalla solo con lo que el alumno ya puede leer.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { faltaNumero, mejorNota, mejorAsistencia, resumenIntensificacion, construirHistorias, tuAnioVisible } from '../src/anio/anioLogic'

const leer = (ruta) => fs.readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n')
const term = (n, nota = '') => ({ nombre: n, nota, valoracion: '', cargada: !!nota, parciales: '', aprobada: false })
const fila = (nombre, c1, c2, anual, total) => ({ nombre, cuatrimestres: [term('1.º', c1), term('2.º', c2)], anual, faltas: total == null ? null : { c1: '0', c2: '0', total } })

describe('faltas escritas con fracciones', () => {
  it('las convierte a número', () => {
    expect(['0', '3¼', '½', '¾', '2,5', '', null].map(faltaNumero)).toEqual([0, 3.25, 0.5, 0.75, 2.5, null, null])
  })
})

describe('mejores datos del año', () => {
  it('mejor nota entre cuatrimestres y año, con coma decimal', () => {
    const r = mejorNota([fila('Matemática', '7', '8,5', '8'), fila('Historia', '9', '', '')])
    expect(r).toMatchObject({ materia: 'Historia', nota: 9 })
    expect(mejorNota([fila('Matemática', '', '', '')])).toBeNull()
    expect(mejorNota([])).toBeNull()
  })
  it('mejor asistencia: la materia con menos faltas, ignorando las sin registro', () => {
    expect(mejorAsistencia([fila('A', '', '', '', '3¼'), fila('B', '', '', '', '½'), fila('C', '', '', '', null)])).toMatchObject({ materia: 'B', faltas: 0.5 })
    expect(mejorAsistencia([fila('C', '', '', '', null)])).toBeNull()
  })
  it('resumen de intensificación: sin actividad no hay resumen', () => {
    expect(resumenIntensificacion([])).toBeNull()
    expect(resumenIntensificacion([{ total: { ok: 0, done: 0, helped: 0 }, advance: 0, topics: [] }])).toBeNull()
    const r = resumenIntensificacion([{ total: { ok: 8, done: 10, helped: 1 }, advance: 60, topics: [{ title: 'Potencias', pct: 90, level: 'bien' }, { title: 'Raíces', pct: 40, level: 'reforzar' }] }])
    expect(r).toEqual({ avance: 60, aciertos: 80, ok: 8, done: 10, mejorTema: { titulo: 'Potencias', pct: 90 } })
  })
})

describe('historias', () => {
  it('sin datos solo quedan el inicio y el cierre (nunca un cero como logro)', () => {
    const h = construirHistorias({ nombre: 'Ana', anio: 2026 })
    expect(h.map((x) => x.id)).toEqual(['inicio', 'cierre'])
  })
  it('con datos arma una historia por logro y deja afuera lo que no hay', () => {
    const h = construirHistorias({
      nombre: 'Ana', anio: 2026,
      intensificacion: { avance: 60, aciertos: 80, ok: 8, done: 10, mejorTema: { titulo: 'Potencias', pct: 90 } },
      notas: [fila('Matemática', '8', '9', '9', '0')], avatar: { nombre: 'Leo', etapa: 8, etapas: 8 }, videos: 2,
    })
    expect(h.map((x) => x.id)).toEqual(['inicio', 'intensificacion', 'aciertos', 'tema', 'avatar', 'nota', 'asistencia', 'videos', 'cierre'])
    expect(h.find((x) => x.id === 'asistencia').grande).toBe('Sin faltas')
    expect(h.find((x) => x.id === 'avatar').compartir).toContain('todo el color')
  })
  it('un avatar sin etapa ganada no aparece', () => {
    expect(construirHistorias({ anio: 2026, avatar: { nombre: 'Leo', etapa: 0, etapas: 8 } }).some((x) => x.id === 'avatar')).toBe(false)
  })
})

describe('interruptor', () => {
  it('cerrado por defecto; lo abre el administrador; docente y prueba lo ven siempre', () => {
    expect(tuAnioVisible({})).toBe(false)
    expect(tuAnioVisible({ tuAnio: 'true' })).toBe(false)
    expect(tuAnioVisible({ tuAnio: true })).toBe(true)
    expect(tuAnioVisible({ teacher: true })).toBe(true)
    expect(tuAnioVisible({ tester: true })).toBe(true)
    expect(tuAnioVisible({ cuentas: false })).toBe(true)
  })
  it('las reglas dejan escribir config/tuAnio solo al docente y con un booleano', () => {
    const rules = leer('firestore.rules')
    expect(rules).toContain("id == 'tuAnio'")
    expect(rules).toMatch(/id == 'tuAnio'\n\s+&& request\.resource\.data\.keys\(\)\.hasOnly\(\['activo', 'updatedAt'\]\)\n\s+&& request\.resource\.data\.activo is bool/)
  })
  it('el estado arranca cerrado y ante un error queda cerrado', () => {
    const src = leer('src/account/store.js')
    expect(src).toContain('tuAnio: false')
    expect(src).toMatch(/catch \{ set\(\{ tuAnio: false \}\) \}/)
  })
  it('el administrador lo cambia desde Ajustes → Intensificación', () => {
    const src = leer('src/account/Teacher.jsx')
    expect(src).toContain("['tuanio', 'Tu año en la escuela']")
    expect(src).toContain('<TuAnioPanel />')
  })
  it('la dirección #/tu-anio está permitida para el alumno y la pantalla respeta el interruptor', () => {
    expect(leer('src/sections.js')).toContain("'tu-anio'")
    expect(leer('src/anio/TuAnio.jsx')).toContain('tuAnioVisible(')
  })
})
