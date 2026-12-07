// Cuentas de prueba: los datos que siembra scripts/sembrar-pruebas.mjs tienen que cumplir lo que piden las reglas y el flujo.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildSeed, PRUEBAS, CURSO, MATERIA, AT } from '../scripts/pruebasData.mjs'
import { courseId } from '../src/account/estructuraLogic'
import { periodId } from '../src/account/periodosLogic'
import { cleanDiasEF } from '../src/account/faltasLogic'

const uids = { alumno: 'ua', docente: 'ud', preceptor: 'up', directivo: 'ui', familia: 'uf' }
const docs = buildSeed(uids, '2026')
const get = (path) => docs.find((d) => d.path === path)?.data

describe('datos de las cuentas de prueba', () => {
  it('hay cinco cuentas con email distinto', () => {
    expect(PRUEBAS.map((p) => p.clave)).toEqual(['alumno', 'docente', 'preceptor', 'directivo', 'familia'])
    expect(new Set(PRUEBAS.map((p) => p.email)).size).toBe(5)
  })
  it('el alumno es la cuenta de prueba: aprobado, en 1.º A, con pruebas/{uid}', () => {
    expect(get('users/ua')).toMatchObject({ estado: 'aprobado', course: '1', section: 'A' })
    expect(get('pruebas/ua')).toBeTruthy()
  })
  it('el alumno de prueba figura en el directorio mínimo del directivo, sin email', () => {
    expect(get('directorio/ua')).toEqual({ name: 'Alumno de Prueba', course: '1', section: 'A', at: AT })
  })
  it('la familia de prueba tiene su rol y está vinculada al alumno de prueba', () => {
    expect(get('roles/uf').rol).toBe('familia')
    expect(get('familias/uf').hijos).toEqual(['ua'])
  })
  it('docente, preceptor y directivo tienen su rol', () => {
    expect(get('roles/ud').rol).toBe('docente'); expect(get('roles/up').rol).toBe('preceptor'); expect(get('roles/ui').rol).toBe('directivo')
  })
  it('el curso usa el id que exigen las reglas, con preceptor y días de Educación Física', () => {
    expect(CURSO).toBe(courseId({ nivel: 'secundaria', anio: 1, seccion: 'A', turno: 'manana' }))
    const c = get(`cursos/${CURSO}`)
    expect(c.preceptorUid).toBe('up'); expect(cleanDiasEF(c.diasEF)).toEqual(c.diasEF); expect(c.diasEF.length).toBeGreaterThan(0)
  })
  it('la materia la dicta el docente y el alumno está inscripto y en el plantel (con el docente)', () => {
    expect(get(`cursoAsignaturas/${CURSO}_${MATERIA}`)).toMatchObject({ docenteUid: 'ud', activo: true })
    expect(get(`inscripciones/2026_${CURSO}_ua`)).toMatchObject({ uid: 'ua', activo: true })
    expect(get(`planteles/2026_${CURSO}`)).toMatchObject({ alumnos: [{ uid: 'ua', nombre: 'Alumno de Prueba' }], docentes: ['ud'] })
  })
  it('los periodos usan los mismos ids que la pantalla y el padre existe', () => {
    expect(get(`periodos/${periodId('2026', 'Anual')}`)).toBeTruthy()
    const c1 = get(`periodos/${periodId('2026', '1.º Cuatrimestre')}`)
    expect(c1.padreId).toBe('2026_anual'); expect(get(`periodos/${c1.padreId}`)).toBeTruthy()
  })
  it('todos los documentos con «at» llevan el marcador de hora del servidor', () => {
    for (const d of docs.filter((x) => 'at' in x.data)) expect(d.data.at).toBe(AT)
  })
  it('el script usa contraseña por variable de entorno y no guarda ninguna clave en el repositorio', () => {
    const script = readFileSync(new URL('../scripts/sembrar-pruebas.mjs', import.meta.url), 'utf8')
    expect(script).toContain('process.env.PRUEBA_CLAVE')
    expect(script).toContain('emailVerified: true')
    expect(script).not.toMatch(/password\s*[:=]\s*['"][^'"]{6,}['"]/)
  })
})
