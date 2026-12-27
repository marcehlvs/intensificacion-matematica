// Periodos y notas por materia (paso 4 de README.md): lógica y texto de las reglas. Las reglas con el emulador
// están en tests-reglas/periodos.reglas.js.
import { readFileSync, readdirSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { solicitudEstado, parcialesRows,
  periodSlug, periodId, noteId, publicationId, checkPeriod, periodTree, consolidated,
  legacyToNotes, checkNote, emptyNote, average, round2,
  solicitudId, canAskAgain, canSeePartials, checkSolicitud, emptySolicitud, finalDoc, ALUMNOS_POR_LOTE,
} from '../src/account/periodosLogic'

// En Windows el archivo puede tener saltos de línea CRLF: se normalizan para cortar bien cada bloque.
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const block = (name) => {
  const i = rules.indexOf(`match /${name}/{id} {`)
  expect(i).toBeGreaterThan(-1)
  return rules.slice(i, rules.indexOf('\n    }\n', i))
}

const P = (id, tipo, padreId = null, extra = {}) => ({ id, nombre: id, tipo, anio: '2026', padreId, activo: true, ...extra })
const periods = [P('2026_anual', 'anual'), P('2026_c1', 'cuatrimestre', '2026_anual'), P('2026_c2', 'cuatrimestre', '2026_anual'), P('2026_t1', 'trimestre', '2026_c1')]

describe('ids', () => {
  it('el nombre pasa a un id que aceptan las reglas', () => {
    expect(periodSlug('1.º Cuatrimestre')).toBe('1-cuatrimestre')
    expect(periodSlug('  Nota Final ')).toBe('nota-final')
    expect(periodId('2026', 'Año completo')).toBe('2026_ano-completo')
    expect(noteId({ periodoId: '2026_c1', cursoId: 'secundaria-1-A-manana', asignaturaId: 'matematica-sec', uid: 'u1' })).toBe('2026_c1_secundaria-1-A-manana_matematica-sec_u1')
    expect(publicationId('2026', 'secundaria-1-A-manana')).toBe('2026_secundaria-1-A-manana')
  })
})

describe('checkPeriod', () => {
  it('acepta un periodo válido y rechaza los inválidos', () => {
    expect(checkPeriod({ nombre: '2.º Trimestre', tipo: 'trimestre', anio: '2026', padreId: '2026_c1' }, periods)).toBe('')
    expect(checkPeriod({ nombre: '', tipo: 'anual', anio: '2026' }, periods)).toMatch(/nombre/)
    expect(checkPeriod({ nombre: 'X', tipo: 'bimestre', anio: '2026' }, periods)).toMatch(/tipo/)
    expect(checkPeriod({ nombre: 'X', tipo: 'anual', anio: '26' }, periods)).toMatch(/año/)
    expect(checkPeriod({ nombre: 'c1', tipo: 'cuatrimestre', anio: '2026' }, periods)).toMatch(/Ya existe/)
    expect(checkPeriod({ nombre: 'c1', tipo: 'cuatrimestre', anio: '2026', editing: true }, periods)).toBe('')
  })
  it('el periodo superior tiene que existir, ser del mismo año y de un nivel más alto', () => {
    expect(checkPeriod({ nombre: 'A', tipo: 'cuatrimestre', anio: '2026', padreId: 'nada' }, periods)).toMatch(/no existe/)
    expect(checkPeriod({ nombre: 'A', tipo: 'cuatrimestre', anio: '2027', padreId: '2026_anual' }, periods)).toMatch(/mismo año/)
    expect(checkPeriod({ nombre: 'A', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_c1' }, periods)).toMatch(/nivel más alto/)
    expect(checkPeriod({ nombre: 'A', tipo: 'anual', anio: '2026', padreId: '2026_anual' }, periods)).toMatch(/nivel más alto/)
  })
  it('revisa las fechas', () => {
    expect(checkPeriod({ nombre: 'Z', tipo: 'anual', anio: '2026', fechaInicio: '2026-3-2' }, periods)).toMatch(/AAAA-MM-DD/)
    expect(checkPeriod({ nombre: 'Z', tipo: 'anual', anio: '2026', fechaInicio: '2026-07-01', fechaFin: '2026-03-01' }, periods)).toMatch(/posterior/)
    expect(checkPeriod({ nombre: 'Z', tipo: 'anual', anio: '2026', fechaInicio: '2026-03-01', fechaFin: '2026-12-15' }, periods)).toBe('')
  })
})

describe('periodTree', () => {
  it('ordena de arriba hacia abajo y deja afuera los dados de baja', () => {
    const tree = periodTree([...periods, P('2026_old', 'trimestre', '2026_c2', { activo: false }), P('2025_anual', 'anual', null, { anio: '2025' })], '2026')
    expect(tree.map((p) => `${p.depth}:${p.id}`)).toEqual(['0:2026_anual', '1:2026_c1', '2:2026_t1', '1:2026_c2'])
  })
})

describe('consolidated (NotaCalculadora)', () => {
  it('sin subperiodos promedia las notas sueltas', () => {
    expect(consolidated('2026_t1', periods, { '2026_t1': { g: [7, 8, 9] } })).toBe(8)
    expect(consolidated('2026_t1', periods, {})).toBeNull()
  })
  it('la nota cargada a mano gana sobre el promedio', () => {
    expect(consolidated('2026_t1', periods, { '2026_t1': { g: [2, 3], manual: 6 } })).toBe(6)
    expect(consolidated('2026_c1', periods, { '2026_c1': { g: [], manual: 9 }, '2026_t1': { g: [1] } })).toBe(9)
  })
  it('un cuatrimestre con subperiodos promedia los de abajo y sus propias sueltas no cuentan', () => {
    expect(consolidated('2026_c1', periods, { '2026_t1': { g: [6, 8] }, '2026_c1': { g: [1] } })).toBe(7)
  })
  it('el anual promedia sus cuatrimestres solo si todos tienen nota y están entre 7 y 10', () => {
    const ok = { '2026_t1': { g: [8] }, '2026_c2': { g: [7, 8] } }
    expect(consolidated('2026_anual', periods, ok)).toBe(7.75)
    expect(consolidated('2026_anual', periods, { '2026_t1': { g: [8] } })).toBeNull() // falta el 2.º
    expect(consolidated('2026_anual', periods, { '2026_t1': { g: [8] }, '2026_c2': { g: [6] } })).toBeNull() // uno bajo 7
    expect(consolidated('2026_anual', periods, { '2026_t1': { g: [8] }, '2026_c2': { g: [6] }, '2026_anual': { manual: 7 } })).toBe(7) // forzada a mano
  })
  it('los periodos dados de baja no cuentan', () => {
    const ps = periods.map((p) => (p.id === '2026_c2' ? { ...p, activo: false } : p))
    expect(consolidated('2026_anual', ps, { '2026_t1': { g: [9] } })).toBe(9)
  })
  it('un periodo que no existe da null y average/round2 redondean a centésimos', () => {
    expect(consolidated('nada', periods, {})).toBeNull()
    expect(average([7, 8, 8])).toBe(7.67)
    expect(average([])).toBeNull()
    expect(round2(1.005)).toBe(1.01)
  })
})

describe('checkNote', () => {
  const cuat = P('2026_c1', 'cuatrimestre'); const anual = P('2026_anual', 'anual')
  const n = (extra) => ({ ...emptyNote({ anio: '2026', cursoId: 'c', asignaturaId: 'm', periodoId: 'p', uid: 'u' }), ...extra })
  it('respeta los mismos límites que las reglas', () => {
    expect(checkNote(n({ g: [7, 8] }), cuat)).toBe('')
    expect(checkNote(n({ g: Array(21).fill(7) }), cuat)).toMatch(/20/)
    expect(checkNote(n({ g: [11] }), cuat)).toMatch(/0 a 10/)
    expect(checkNote(n({ valoracion: 'TEA' }), cuat)).toBe('')
    expect(checkNote(n({ valoracion: 'TEA' }), anual)).toMatch(/cuatrimestres/)
    expect(checkNote(n({ valoracion: 'XX' }), cuat)).toMatch(/cuatrimestres/)
    expect(checkNote(n({ dic: 6 }), anual)).toBe('')
    expect(checkNote(n({ dic: 6 }), cuat)).toMatch(/anual/)
    expect(checkNote(n({ obs: 'x'.repeat(151) }), cuat)).toMatch(/150/)
    expect(checkNote(n(), { ...cuat, activo: false })).toMatch(/baja/)
  })
})

describe('legacyToNotes (t1/t2 → periodos)', () => {
  const old = { year: '2026', group: '1-A', uid: 'u1', t1: { g: [7, 8], manual: null, prelim: 'TEA', inten: null }, t2: { g: [], manual: null, prelim: null, inten: null }, dic: 6, feb: null, finalManual: null, obs1: 'bien', obs2: '' }
  it('migra cada cuatrimestre con datos y la intensificación al periodo anual', () => {
    const out = legacyToNotes(old, { cursoId: 'c', asignaturaId: 'm', map: { t1: '2026_c1', t2: '2026_c2', anual: '2026_anual' } })
    expect(out.map((x) => x.periodoId)).toEqual(['2026_c1', '2026_anual'])
    expect(out[0]).toMatchObject({ g: [7, 8], valoracion: 'TEA', obs: 'bien', id: '2026_c1_c_m_u1' })
    expect(out[1]).toMatchObject({ dic: 6, feb: null, manual: null })
  })
  it('no genera nada si no hay datos', () => {
    const vacio = { year: '2026', uid: 'u', t1: { g: [], manual: null, prelim: null, inten: null }, t2: { g: [], manual: null, prelim: null, inten: null }, dic: null, feb: null, finalManual: null }
    expect(legacyToNotes(vacio, { cursoId: 'c', asignaturaId: 'm', map: { t1: 'a', t2: 'b', anual: 'c' } })).toEqual([])
  })
})

describe('reglas del paso 4 (texto)', () => {
  it('el alumno y la familia no leen notasMateria (las parciales visibles están en notasParciales)', () => {
    const r = block('notasMateria')
    expect(r).not.toMatch(/isStudent|isFamilyOf|boletinEscuela/)
  })

  it('los alumnos y las familias nunca escriben notas, periodos ni publicaciones', () => {
    for (const name of ['notasMateria', 'periodos', 'boletinPublicaciones']) {
      const escritura = block(name).split('\n').filter((l) => /allow (create|update|delete|write)/.test(l)).join('\n')
      expect(escritura).not.toMatch(/isStudent|isFamilyOf|isTester|toolOpen/)
    }
  })
  it('periodos y publicaciones no se borran; las notas las escribe el docente o el docente de la materia', () => {
    expect(block('periodos')).toContain('allow delete: if false')
    expect(block('boletinPublicaciones')).toContain('allow delete: if false')
    expect(block('notasMateria')).toContain("isTeacher() || teachesSubject(request.resource.data.cursoId, request.resource.data.asignaturaId)")
  })
  it('el directivo no escribe notas y el preceptor solo publica el boletín de su curso', () => {
    expect(block('notasMateria')).not.toMatch(/allow (create|update|delete)[^\n]*isDirective/)
    expect(block('boletinPublicaciones')).toContain('isPreceptorOf(request.resource.data.cursoId)')
    expect(block('notasMateria')).not.toMatch(/allow (create|update|delete)[^\n]*isPreceptorOf/)
  })
  it('la colección «calificaciones» (lo que usa la app hoy) no cambia', () => {
    expect(block('calificaciones')).toContain("d.keys().hasOnly(['year', 'group', 'subject', 'uid', 'name', 'tipo', 't1', 't2', 'dic', 'feb', 'finalManual', 'obs1', 'obs2', 'published', 'at'])")
  })
  it('no hay pantalla de alumno que use las colecciones nuevas', () => {
    // Sin grep (no existe en Windows): recorre src con Node.
    const src = new URL('../src/', import.meta.url)
    const usos = readdirSync(src, { recursive: true })
      .map((f) => String(f).replace(/\\/g, '/'))
      .filter((f) => /\.(js|jsx)$/.test(f))
      .filter((f) => /notasMateria|boletinPublicaciones|periodosLogic/.test(readFileSync(new URL(f, src), 'utf8')))
    // Solo las usan la lógica del paso 4, la del docente de materia y el único archivo que habla con Firebase; ninguna
    // pantalla del alumno (cuenta, progreso, intensificación) las toca.
    // El mini boletín (solo lógica; su pantalla no nombra estas colecciones) arma los ids de las notas finales con periodosLogic.
    // El boletín oficial por curso (solo lógica, para preceptor y directivo) también arma ids con periodosLogic.
    // El borrado definitivo de un curso (solo el administrador) las nombra para comprobar que el curso no tenga registros.
    // La copia de seguridad escolar (solo administrador y directivo) arma el respaldo JSON con estas colecciones.
    // El pedido de notas parciales (Solicitudes.jsx: solo directivo y docente) usa periodosLogic para armar ids y leer las notas con permiso.
    expect(usos.sort()).toEqual(['account/Solicitudes.jsx', 'account/boletinOficialLogic.js', 'account/borrarCuentaLogic.js', 'account/borrarCursoLogic.js', 'account/docenteLogic.js', 'account/miniBoletinLogic.js', 'account/periodosLogic.js', 'account/respaldoEscolarLogic.js', 'firebase/partes/escuela.js', 'firebase/partes/familia.js', 'firebase/partes/notas.js'])
  })
})

describe('directivo: notas finales y pedido de parciales', () => {
  const anual = { id: '2026_anual', tipo: 'anual', anio: '2026', padreId: null, activo: true, nombre: 'Anual' }
  const c1 = { id: '2026_c1', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_anual', activo: true, nombre: '1.º Cuatrimestre' }
  const c2 = { id: '2026_c2', tipo: 'cuatrimestre', anio: '2026', padreId: '2026_anual', activo: true, nombre: '2.º Cuatrimestre' }
  const t1 = { id: '2026_t1', tipo: 'trimestre', anio: '2026', padreId: '2026_c2', activo: true, nombre: '1.º Trimestre' } // bajo el 2.º, para que el 1.º no tenga subperiodos
  const periods = [anual, c1, c2, t1]
  const ids = { cursoId: 'curso', asignaturaId: 'mate', uid: 'alu' }

  it('las sueltas no ponen la nota final de un cuatrimestre ni van en el documento', () => {
    const d = finalDoc({ periodo: c1, periods, notes: { '2026_c1': { g: [7, 8, 9], valoracion: 'TEA' } }, ...ids })
    expect(d).toEqual({ anio: '2026', cursoId: 'curso', asignaturaId: 'mate', periodoId: '2026_c1', uid: 'alu', nota: null, valoracion: 'TEA', dic: null, feb: null })
    expect(Object.keys(d)).not.toContain('g')
  })
  it('la calificación a mano gana, y sin notas queda en null', () => {
    expect(finalDoc({ periodo: c1, periods, notes: { '2026_c1': { g: [4], manual: 6 } }, ...ids }).nota).toBe(6)
    expect(finalDoc({ periodo: c2, periods, notes: {}, ...ids }).nota).toBeNull()
  })
  it('el año lleva diciembre y febrero; el cuatrimestre, la valoración; el trimestre no tiene nota final', () => {
    const notes = { '2026_c1': { manual: 8 }, '2026_c2': { manual: 9 }, '2026_anual': { dic: 5, feb: 7, valoracion: 'TEA' } }
    const a = finalDoc({ periodo: anual, periods, notes, ...ids })
    expect(a).toMatchObject({ nota: 8.5, valoracion: null, dic: 5, feb: 7 })
    expect(finalDoc({ periodo: t1, periods, notes, ...ids })).toBeNull()
  })
  it('el pedido: id, motivo, estado inicial y cuándo se puede volver a pedir', () => {
    const base = { anio: '2026', cursoId: 'curso', asignaturaId: 'mate', periodoId: '2026_c1', directivoUid: 'dir', docenteUid: 'doc', motivo: '  Reunión de padres ' }
    expect(solicitudId(base)).toBe('2026_c1_curso_mate_dir')
    expect(emptySolicitud(base)).toMatchObject({ estado: 'pendiente', motivo: 'Reunión de padres', respuesta: '', resueltaPor: null })
    expect(checkSolicitud(base, c1)).toBe('')
    expect(checkSolicitud({ motivo: ' ' }, c1)).toMatch(/para qué/)
    expect(checkSolicitud({ motivo: 'x'.repeat(201) }, c1)).toMatch(/200/)
    expect(checkSolicitud(base, { ...c1, activo: false })).toMatch(/baja/)
    expect(checkSolicitud(base, null)).toMatch(/no existe/)
    expect(['pendiente', 'aceptada', 'rechazada', 'revocada'].map((estado) => canAskAgain({ estado }))).toEqual([false, false, true, true])
    expect(canAskAgain(undefined)).toBe(true)
    expect(canSeePartials({ estado: 'aceptada' })).toBe(true)
    expect(canSeePartials({ estado: 'pendiente' })).toBe(false)
  })
  it('las reglas: el directivo ya no lee notasMateria por ser directivo, y existen notasFinales y solicitudesNotas', () => {
    const notas = block('notasMateria')
    expect(notas).toMatch(/partialsAllowed\(resource\.data\)/)
    expect(notas.slice(notas.indexOf('allow read'), notas.indexOf('allow create'))).not.toMatch(/isDirective\(\)/)
    expect(rules).toMatch(/match \/notasFinales\/\{id\}/)
    expect(rules).toMatch(/match \/solicitudesNotas\/\{id\}/)
  })
  it('se guarda de a un alumno por lote: más no entran en el límite de lecturas de las reglas', () => {
    expect(ALUMNOS_POR_LOTE).toBe(1)
  })
})

describe('pedido de parciales: lo que se muestra', () => {
  it('el chip según el estado del pedido', () => {
    expect(solicitudEstado(undefined)).toEqual({ texto: 'Sin pedir', tone: '' })
    expect(solicitudEstado({ estado: 'pendiente' })).toEqual({ texto: 'Pendiente', tone: 'warn' })
    expect(solicitudEstado({ estado: 'aceptada' })).toEqual({ texto: 'Aceptado', tone: 'ok' })
    expect(solicitudEstado({ estado: 'rechazada' }).texto).toBe('Rechazado')
    expect(solicitudEstado({ estado: 'revocada' }).texto).toBe('Revocado')
  })
  it('las notas sueltas de cada alumno, con promedio; sin notas queda vacío; ordenado por nombre', () => {
    const ctx = { periodoId: '2026_1', cursoId: 'c', asignaturaId: 'm' }
    const notas = { '2026_1_c_m_u2': { g: [6, 8], valoracion: 'TEP' } }
    const rows = parcialesRows([{ uid: 'u2', nombre: 'Zeta' }, { uid: 'u1', nombre: 'Alfa' }], notas, ctx)
    expect(rows.map((r) => r.nombre)).toEqual(['Alfa', 'Zeta'])
    expect(rows[0]).toMatchObject({ g: [], promedio: null, valoracion: null })
    expect(rows[1]).toMatchObject({ g: [6, 8], promedio: 7, valoracion: 'TEP' })
  })
})

