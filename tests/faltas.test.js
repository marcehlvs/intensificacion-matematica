// Faltas del boletín: port de AsistenciaCalculadora del proyecto en C# (rama notas-boletin).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fraccionFalta, tieneEF, dayOfWeek, totalFaltas, faltasDelDia, presentismo, fraccion, diasRegistrados, faltaId, checkFalta, cleanDiasEF, esDiaHabil, ultimoDiaHabil } from '../src/account/faltasLogic'

// 2026-12-07 es lunes; 2026-12-08 martes; 2026-12-11 viernes; 2026-12-13 domingo.
const LUN = '2026-12-07', MAR = '2026-12-08', VIE = '2026-12-11', DOM = '2026-12-13'
const EF = [1, 5] // lunes y viernes

describe('días de Educación Física', () => {
  it('reconoce el día de la semana de una fecha', () => {
    expect(dayOfWeek(LUN)).toBe(1); expect(dayOfWeek(VIE)).toBe(5); expect(dayOfWeek(DOM)).toBe(0); expect(dayOfWeek('mal')).toBe(-1)
  })
  it('tieneEF mira los días del curso', () => {
    expect(tieneEF(LUN, EF)).toBe(true); expect(tieneEF(VIE, EF)).toBe(true)
    expect(tieneEF(MAR, EF)).toBe(false); expect(tieneEF(DOM, [0, 1, 7])).toBe(false); expect(tieneEF(LUN, [])).toBe(false)
  })
  it('limpia la lista: sin repetidos y solo de lunes a sábado', () => {
    expect(cleanDiasEF([5, 1, 1, 0, 7, '3'])).toEqual([1, 3, 5])
  })
})

describe('fracción de falta de cada registro', () => {
  it('día sin Educación Física: ausente 1, tarde 1/4', () => {
    expect(fraccionFalta('clase', 'A', false)).toBe(1); expect(fraccionFalta('clase', 'T', false)).toBe(0.25)
  })
  it('día con Educación Física: la clase vale 1/2 si falta y 1/4 si llega tarde', () => {
    expect(fraccionFalta('clase', 'A', true)).toBe(0.5); expect(fraccionFalta('clase', 'T', true)).toBe(0.25)
  })
  it('Educación Física: ausente 1/2 y tarde no suma', () => {
    expect(fraccionFalta('ef', 'A', true)).toBe(0.5); expect(fraccionFalta('ef', 'T', true)).toBe(0)
  })
  it('presente no suma y justificado cuenta como ausente', () => {
    for (const m of ['clase', 'ef']) {
      for (const e of ['P', null]) expect(fraccionFalta(m, e, true)).toBe(0)
      expect(fraccionFalta(m, 'J', true)).toBe(fraccionFalta(m, 'A', true))
    }
  })
})

describe('ejemplos del docente', () => {
  it('falta solo a Educación Física pero viene a la escuela: media falta', () => {
    expect(faltasDelDia({ fecha: LUN, clase: 'P', ef: 'A' }, EF)).toBe(0.5)
  })
  it('falta a Educación Física y llega tarde: tres cuartos', () => {
    expect(faltasDelDia({ fecha: VIE, clase: 'T', ef: 'A' }, EF)).toBe(0.75)
  })
  it('falta todo un día con Educación Física: una falta (1/2 + 1/2)', () => {
    expect(faltasDelDia({ fecha: LUN, clase: 'A', ef: 'A' }, EF)).toBe(1)
  })
  it('falta todo un día sin Educación Física: una falta, y nunca más de una', () => {
    expect(faltasDelDia({ fecha: MAR, clase: 'A', ef: null }, EF)).toBe(1)
    expect(faltasDelDia({ fecha: LUN, clase: 'A', ef: 'A' }, EF)).toBeLessThanOrEqual(1)
  })
})

describe('totales y presentismo', () => {
  const regs = [
    { fecha: LUN, clase: 'P', ef: 'A' }, // 1/2
    { fecha: MAR, clase: 'T', ef: null }, // 1/4
    { fecha: VIE, clase: 'T', ef: 'A' }, // 3/4
    { fecha: '2026-12-09', clase: 'A', ef: null }, // 1
  ]
  it('suma los días', () => { expect(totalFaltas(regs, EF)).toBe(2.5); expect(diasRegistrados(regs)).toBe(4) })
  it('presentismo = 100 − promedio de falta por día registrado', () => { expect(presentismo(regs, EF)).toBe(37.5) })
  it('sin días registrados es 100 y nunca baja de 0', () => {
    expect(presentismo([], EF)).toBe(100)
    expect(presentismo([{ fecha: MAR, clase: 'A', ef: null }, { fecha: '2026-12-09', clase: 'A', ef: null }], EF)).toBe(0)
  })
})

describe('formato en fracción', () => {
  it('usa ¼ ½ ¾ y no pone el cero adelante', () => {
    expect(fraccion(0)).toBe('0'); expect(fraccion(0.25)).toBe('¼'); expect(fraccion(0.5)).toBe('½'); expect(fraccion(0.75)).toBe('¾')
    expect(fraccion(3)).toBe('3'); expect(fraccion(3.25)).toBe('3¼'); expect(fraccion(2.5)).toBe('2½'); expect(fraccion(12.75)).toBe('12¾')
  })
  it('si no es múltiplo de 1/4 devuelve el decimal con coma', () => { expect(fraccion(1.3)).toBe('1,3') })
})

describe('registro válido', () => {
  const ok = { fecha: LUN, clase: 'P', ef: null, reason: '' }
  it('acepta un registro correcto y arma el id como las reglas', () => {
    expect(checkFalta(ok)).toBe('')
    expect(faltaId('secundaria-1-A-manana', LUN, 'u1')).toBe('secundaria-1-A-manana_2026-12-07_u1')
  })
  it('rechaza fecha mala, domingo, estados que no existen y justificado sin motivo', () => {
    expect(checkFalta({ ...ok, fecha: '07/12/2026' })).not.toBe('')
    expect(checkFalta({ ...ok, fecha: DOM })).not.toBe('')
    expect(checkFalta({ ...ok, clase: 'X' })).not.toBe('')
    expect(checkFalta({ ...ok, ef: 'T' })).not.toBe('') // tarde no se registra en EF
    expect(checkFalta({ ...ok, clase: 'J' })).not.toBe('')
    expect(checkFalta({ ...ok, ef: 'J', reason: 'certificado' })).toBe('')
  })
})

describe('reglas de Firestore (texto)', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const block = rules.slice(rules.indexOf('match /asistenciaBoletin/{id}'), rules.indexOf('// Lista de alumnos esperados.'))
  it('solo el preceptor del curso (o el docente de admins) escribe las faltas del boletín', () => {
    expect(block).toContain('allow create, update: if (isTeacher() || isPreceptorOf(request.resource.data.cursoId)) && validFalta')
    expect(block).toContain('allow delete: if resource != null && yearOpen(resource.data.fecha[0:4]) && (isTeacher() || isPreceptorOf(resource.data.cursoId))')
    expect(block).not.toMatch(/allow (create|update|delete)[^;]*isDirective/)
  })
  it('el directivo lee todas; el alumno y la familia solo con el candado abierto y el boletín publicado', () => {
    expect(block).toContain('allow read: if isStaff()')
    expect(block).toContain("toolOpen('boletinEscuela') && boletinPublished(")
  })
  it('el curso admite los días de Educación Física (lunes a sábado)', () => {
    expect(rules).toContain("'preceptorUid', 'diasEF', 'activo', 'at'")
    expect(rules).toContain('d.diasEF.hasOnly([1, 2, 3, 4, 5, 6])')
  })
})

describe('asistencia de lunes a viernes', () => {
  it('no admite sábado ni domingo', () => {
    expect(esDiaHabil('2026-12-18')).toBe(true)
    expect(esDiaHabil('2026-12-19')).toBe(false)
    expect(esDiaHabil('2026-12-20')).toBe(false)
  })
  it('el fin de semana abre en el viernes anterior', () => {
    expect(ultimoDiaHabil(new Date(2026, 11, 20))).toBe('2026-12-18')
    expect(ultimoDiaHabil(new Date(2026, 11, 21))).toBe('2026-12-21')
  })
})

describe('detalle de faltas para alumno y familia', () => {
  it('muestra justificadas, omite presentes y ordena por fecha', async () => {
    const { detalleFaltas } = await import('../src/account/faltasLogic')
    const r = (fecha, clase, ef = null) => ({ cursoId: 'c', fecha, clase, ef })
    expect(detalleFaltas([r('2026-08-03', 'J'), r('2026-08-04', 'P'), r('2026-08-05', 'P', 'A')]).map((d) => [d.fecha, d.valor]))
      .toEqual([['2026-08-05', 0.5], ['2026-08-03', 1]])
  })
})
