// Historial de cambios: qué se guarda, qué no (privacidad), cómo se muestra y dónde se registra.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { ACCIONES, ACCIONES_PRECEPTOR, entrada, autor, rolObjeto, textoEntrada, filtrarHistorial } from '../src/account/historialLogic'

const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

describe('entrada', () => {
  it('arma la línea y recorta espacios y largo', () => {
    expect(entrada('curso.creado', '  Prueba  ')).toEqual({ accion: 'curso.creado', objeto: 'Prueba' })
    expect(entrada('materia.docente', 'Lengua · 1A', 'Docente: Ana')).toEqual({ accion: 'materia.docente', objeto: 'Lengua · 1A', detalle: 'Docente: Ana' })
    expect(entrada('curso.creado', 'x'.repeat(300)).objeto).toHaveLength(120)
    expect(entrada('curso.creado', 'P', 'y'.repeat(300)).detalle).toHaveLength(200)
  })
  it('descarta acciones desconocidas o sin objeto', () => {
    expect(entrada('nota.cargada', 'Juan')).toBeNull()
    expect(entrada('curso.creado', '   ')).toBeNull()
  })
  it('no hay acciones sobre notas, faltas, inscripciones ni familias', () => {
    for (const a of Object.keys(ACCIONES)) expect(a).toMatch(/^(curso|materia|rol|boletin|ciclo)\./)
  })
})

describe('privacidad y autor', () => {
  it('un rol de familia no lleva el nombre', () => {
    expect(rolObjeto('familia', 'Familia Pérez')).toBe('una familia')
    expect(rolObjeto('preceptor', 'Laura Gómez')).toBe('Laura Gómez')
    expect(rolObjeto('directivo', '')).toBe('una cuenta')
  })
  it('autor: nombre de la cuenta, o el email, o un texto fijo', () => {
    expect(autor({ displayName: 'Marcelo', email: 'm@x.com' })).toBe('Marcelo')
    expect(autor({ email: 'm@x.com' })).toBe('m@x.com')
    expect(autor(null)).toBe('Cuenta sin nombre')
  })
})

describe('pantalla', () => {
  const list = [
    { id: '1', accion: 'curso.creado', objeto: 'Prueba', nombre: 'Marcelo', at: new Date(2026, 11, 8, 7, 21) },
    { id: '2', accion: 'materia.docente', objeto: 'Lengua · 1A', detalle: 'Docente: Ana', nombre: 'Directivo', at: null },
  ]
  it('texto de cada fila', () => {
    const t = textoEntrada(list[0])
    expect(t.what).toBe('Creó un curso: Prueba')
    expect(t.who).toBe('Marcelo')
    expect(t.when).toMatch(/8\/12\/2026/)
    expect(textoEntrada(list[1]).when).toBe('recién')
  })
  it('el buscador mira quién, acción, objeto y detalle, sin tildes', () => {
    expect(filtrarHistorial(list, 'creo').map((e) => e.id)).toEqual(['1'])
    expect(filtrarHistorial(list, 'ANA').map((e) => e.id)).toEqual(['2'])
    expect(filtrarHistorial(list, '  ')).toHaveLength(2)
  })
})

describe('reglas y registro', () => {
  const rules = read('firestore.rules')
  const b = rules.slice(rules.indexOf('match /historial/{id} {'), rules.lastIndexOf('\n  }\n}'))
  it('las acciones de las reglas son las mismas que las de la app', () => {
    for (const a of Object.keys(ACCIONES)) expect(b).toContain(`'${a}'`)
    expect((b.match(/'(curso|materia|rol|boletin|ciclo)\.[a-z]+'/g) || []).filter((x, i, arr) => arr.indexOf(x) === i).sort())
      .toEqual(Object.keys(ACCIONES).map((a) => `'${a}'`).sort())
    expect(b).toContain(`hasRole('preceptor') && request.resource.data.accion in [${ACCIONES_PRECEPTOR.map((a) => `'${a}'`).join(', ')}]`)
  })
  it('lo lee solo el administrador y nadie lo edita ni lo borra', () => {
    expect(b).toContain('allow read: if isTeacher();')
    expect(b).toContain('allow update, delete: if false;')
    expect(b).toContain('d.por == request.auth.uid')
    expect(b).toContain('d.at == request.time')
  })
  it('se registra desde Estructura, Roles y Boletín, y la solapa está en Ajustes', () => {
    const e = read('src/account/EstructuraPanel.jsx')
    for (const a of ['curso.creado', 'curso.config', 'curso.borrado', 'materia.creada', 'materia.docente', 'materia.quitada', 'materia.sumada']) expect(e).toContain(`'${a}'`)
    expect(read('src/account/RolesPanel.jsx')).toContain("registrar('rol.asignado'")
    expect(read('src/account/RolesPanel.jsx')).toContain("registrar(activo ? 'rol.alta' : 'rol.baja'")
    expect(read('src/account/BoletinCurso.jsx')).toContain("'boletin.publicado' : 'boletin.despublicado'")
    expect(read('src/account/Teacher.jsx')).toContain("['historial', 'Historial']")
  })
  it('las inscripciones de alumnos no se registran', () => {
    const e = read('src/account/EstructuraPanel.jsx')
    const i = e.indexOf('function Enroll')
    expect(e.slice(i, e.indexOf('\nfunction ', i + 10))).not.toContain('registrar(')
  })
})
