import { describe, it, expect } from 'vitest'
import { newCode, validCode, groupOfCourse, parseListaCurso, buildCodigos, ingresoUrl, codeFromHash, claimStatus, paginarTarjetas, pendientesFamilias } from '../src/account/codigosLogic'

let n = 0
const gen = () => `COD${String(++n).padStart(29, '0')}`

describe('códigos de ingreso', () => {
  it('newCode genera 32 caracteres válidos y distintos', () => {
    const a = newCode(); const b = newCode()
    expect(a).toHaveLength(32); expect(validCode(a)).toBe(true); expect(a).not.toBe(b)
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/)
  })
  it('validCode rechaza cortos, largos y con símbolos', () => {
    expect(validCode('abc')).toBe(false)
    expect(validCode('a'.repeat(65))).toBe(false)
    expect(validCode('a'.repeat(31) + '/')).toBe(false)
    expect(validCode(null)).toBe(false)
  })
  it('groupOfCourse solo acepta los grupos del perfil', () => {
    expect(groupOfCourse('secundaria-1-A-manana')).toEqual({ course: '1', section: 'A' })
    expect(groupOfCourse('secundaria-5-B-tarde')).toEqual({ course: '5', section: 'B' })
    expect(groupOfCourse('secundaria-4-A-manana')).toBeNull()
    expect(groupOfCourse('secundaria-1-C-manana')).toBeNull()
    expect(groupOfCourse('x')).toBeNull()
  })
  it('parseListaCurso lee nombres, claves de familia, encabezado y errores', () => {
    const r = parseListaCurso('Nombre;Familia\nAna Pérez;perez\nLuis Pérez;perez\nMaría Gómez\n\nana pérez\n;x')
    expect(r.rows).toEqual([
      { nombre: 'Ana Pérez', familia: 'perez' }, { nombre: 'Luis Pérez', familia: 'perez' }, { nombre: 'María Gómez', familia: '' },
    ])
    expect(r.errors.map((e) => e.reason)).toEqual(['Ese alumno ya está en la lista.', 'Falta el nombre y apellido.'])
  })
  it('buildCodigos arma un código por alumno y uno por familia (hermanos juntos)', () => {
    n = 0
    const { rows } = parseListaCurso('Ana Pérez;perez\nLuis Pérez;perez\nMaría Gómez')
    const r = buildCodigos({ rows, cursoId: 'secundaria-1-A-manana', anio: 2026, creadoPor: 'uid1', gen })
    const al = r.codigos.filter((c) => c.data.tipo === 'alumno'); const fa = r.codigos.filter((c) => c.data.tipo === 'familia')
    expect(al).toHaveLength(3); expect(fa).toHaveLength(2)
    expect(al[0].data).toMatchObject({ nombre: 'Ana Pérez', anio: '2026', cursoId: 'secundaria-1-A-manana', course: '1', section: 'A', usado: false, creadoPor: 'uid1' })
    expect(fa[0].data.hijosCodigos).toEqual([al[0].id, al[1].id])
    expect(fa[0].data.nombre).toBe('Familia de Ana Pérez y Luis Pérez')
    expect(fa[1].data.hijosCodigos).toEqual([al[2].id])
    expect(new Set(r.codigos.map((c) => c.id)).size).toBe(5)
    expect(r.codigos.every((c) => validCode(c.id))).toBe(true)
    expect(r.tarjetas).toHaveLength(5)
  })
  it('buildCodigos valida curso, año, quien crea y tope de hijos', () => {
    const rows = [{ nombre: 'A', familia: '' }]
    expect(buildCodigos({ rows, cursoId: 'secundaria-4-A-manana', anio: 2026, creadoPor: 'u' }).error).toMatch(/no admite/)
    expect(buildCodigos({ rows, cursoId: 'secundaria-1-A-manana', anio: 'x', creadoPor: 'u' }).error).toMatch(/ciclo/)
    expect(buildCodigos({ rows, cursoId: 'secundaria-1-A-manana', anio: 2026 }).error).toMatch(/quien crea/)
    expect(buildCodigos({ rows: [], cursoId: 'secundaria-1-A-manana', anio: 2026, creadoPor: 'u' }).error).toMatch(/vacía/)
    const cinco = ['a', 'b', 'c', 'd', 'e'].map((x) => ({ nombre: x, familia: 'f' }))
    expect(buildCodigos({ rows: cinco, cursoId: 'secundaria-1-A-manana', anio: 2026, creadoPor: 'u' }).error).toMatch(/máximo es 4/)
  })
  it('ingresoUrl y codeFromHash van y vienen', () => {
    const c = 'a'.repeat(32)
    expect(ingresoUrl('https://x.web.app', c)).toBe(`https://x.web.app/#/ingreso/${c}`)
    expect(ingresoUrl('https://x.web.app/#/cuenta', c)).toBe(`https://x.web.app/#/ingreso/${c}`)
    expect(codeFromHash(`#/ingreso/${c}`)).toBe(c)
    expect(codeFromHash('#/ingreso/corto')).toBeNull()
    expect(codeFromHash('#/cuenta')).toBeNull()
  })
  it('claimStatus explica cada caso', () => {
    expect(claimStatus(null).reason).toBe('no-existe')
    expect(claimStatus({ tipo: 'alumno', usado: true }).reason).toBe('usado')
    expect(claimStatus({ tipo: 'alumno', usado: false })).toEqual({ ok: true, tipo: 'alumno' })
    const fam = { tipo: 'familia', usado: false, hijosCodigos: ['a', 'b'] }
    expect(claimStatus(fam, [{ usadoPor: 'u1' }, {}]).reason).toBe('hijos-pendientes')
    expect(claimStatus(fam, [{ usadoPor: 'u1' }, { usadoPor: 'u2' }])).toEqual({ ok: true, tipo: 'familia' })
  })
  it('paginarTarjetas ordena y reparte', () => {
    const t = [{ tipo: 'familia', nombre: 'F' }, { tipo: 'alumno', nombre: 'B' }, { tipo: 'alumno', nombre: 'A' }]
    const h = paginarTarjetas(t, 2)
    expect(h.map((x) => x.map((y) => y.nombre))).toEqual([['A', 'B'], ['F']])
  })
  it('pendientesFamilias filtra por estado', () => {
    expect(pendientesFamilias([{ estado: 'pendiente' }, { estado: 'aprobada' }, {}])).toHaveLength(1)
  })
})

import { tarjetasDelCurso, resumenCodigos } from '../src/account/codigosLogic'
describe('tarjetas y resumen por curso', () => {
  const C = 'secundaria-1-A-manana'
  const codes = [
    { id: 'a1', tipo: 'alumno', nombre: 'Ana', cursoId: C, anio: '2026', usado: false },
    { id: 'a2', tipo: 'alumno', nombre: 'Luis', cursoId: C, anio: '2026', usado: true },
    { id: 'a3', tipo: 'alumno', nombre: 'Otra', cursoId: 'secundaria-2-A-manana', anio: '2026', usado: false },
    { id: 'f1', tipo: 'familia', nombre: 'Familia Ana y Luis', hijosCodigos: ['a1', 'a2'], usado: false },
    { id: 'f2', tipo: 'familia', nombre: 'Familia de Otra', hijosCodigos: ['a3'], usado: false },
    { id: 'f3', tipo: 'familia', nombre: 'Usada', hijosCodigos: ['a2'], usado: true },
  ]
  it('imprime solo lo sin usar del curso, con los hijos de cada familia', () => {
    const t = tarjetasDelCurso(codes, C, 2026)
    expect(t.map((x) => x.codigo)).toEqual(['a1', 'f1'])
    expect(t[1].hijos).toEqual(['Ana', 'Luis'])
  })
  it('resumen cuenta quiénes ya ingresaron', () => {
    const r = resumenCodigos(codes, C, 2026)
    expect([r.alumnos.length, r.alumnosIngresaron, r.familias.length, r.familiasIngresaron]).toEqual([2, 1, 2, 1])
  })
})

describe('carga masiva', () => {
  it('no confunde «Apellido, Nombre» con una familia', () => {
    expect(parseListaCurso('Pérez, Ana\nLuis Gómez, gomez\nEva Ruiz;1').rows).toEqual([{ nombre: 'Ana Pérez', familia: '' }, { nombre: 'Luis Gómez', familia: 'gomez' }, { nombre: 'Eva Ruiz', familia: '1' }])
  })
  it('respeta el encabezado con coma e ignora los ejemplos', () => {
    expect(parseListaCurso('Nombre y apellido,Grupo familiar\nAna Paz,A\nEjemplo Luis,1').rows).toEqual([{ nombre: 'Ana Paz', familia: 'a' }])
  })
})
