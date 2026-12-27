import { describe, it, expect } from 'vitest'
import { fuenteBackend, fuentePanel } from './fuentes'
import { readFileSync } from 'node:fs'
import { siguienteCurso, planPromocion, codigosViejos, resumenOmitidos } from '../src/account/cicloLogic'

const curso = (anio, seccion, extra = {}) => ({ id: `secundaria-${anio}-${seccion}-manana`, nivel: 'secundaria', anio, seccion, turno: 'manana', activo: true, ...extra })
const cursos = [curso(1, 'A'), curso(2, 'A'), curso(3, 'A'), curso(5, 'A'), curso(6, 'A'), curso(1, 'B')]
const insc = (uid, c, anio = '2026', extra = {}) => ({ id: `${anio}_${c.id}_${uid}`, anio, cursoId: c.id, uid, activo: true, ...extra })

describe('siguienteCurso', () => {
  it('mismo nivel, sección y turno con el año siguiente', () => {
    expect(siguienteCurso(cursos[0], cursos).id).toBe('secundaria-2-A-manana')
  })
  it('null si no existe el siguiente o está inactivo', () => {
    expect(siguienteCurso(cursos[4], cursos)).toBeNull()
    expect(siguienteCurso(cursos[0], [cursos[0], curso(2, 'A', { activo: false })])).toBeNull()
    expect(siguienteCurso(cursos[5], cursos)).toBeNull()
  })
})

describe('planPromocion', () => {
  it('pasa 1.º A → 2.º A y arma id de inscripción y perfil sin tocar el origen', () => {
    const r = planPromocion({ origen: '2026', destino: '2027', cursos, inscripciones: [insc('u1', cursos[0])] })
    expect(r.ok).toBe(true)
    expect(r.items).toEqual([{ uid: 'u1', desdeId: cursos[0].id, cursoId: cursos[1].id, id: '2027_secundaria-2-A-manana_u1', course: '2', section: 'A' }])
  })
  it('omite recursantes, bajas, ya inscriptos, egresados y cursos inexistentes', () => {
    const r = planPromocion({
      origen: '2026', destino: '2027', cursos,
      cuentas: [{ uid: 'baja', estado: 'baja' }],
      inscripciones: [
        insc('rec', cursos[0], '2026', { soloMaterias: ['m1'], principalId: cursos[1].id }),
        insc('baja', cursos[0]), insc('ya', cursos[0]), insc('ya', cursos[1], '2027'),
        insc('egresa', cursos[4]), insc('fantasma', { id: 'no-existe' }), insc('inactivo', cursos[0], '2026', { activo: false }),
      ],
    })
    expect(r.items).toEqual([])
    expect(resumenOmitidos(r.omitidos)).toEqual({ recursante: 1, baja: 1, 'ya-inscripto': 1, 'sin-curso-siguiente': 1, 'curso-inexistente': 1 })
  })
  it('un curso siguiente fuera del perfil (4.º) se inscribe pero no cambia el curso del perfil', () => {
    const c3 = curso(3, 'A'); const c4 = curso(4, 'A')
    const r = planPromocion({ origen: '2026', destino: '2027', cursos: [c3, c4], inscripciones: [insc('u', c3)] })
    expect(r.items[0].course).toBeUndefined()
    expect(r.items[0].cursoId).toBe(c4.id)
  })
  it('rechaza años inválidos o iguales', () => {
    expect(planPromocion({ origen: '2026', destino: '2026' }).ok).toBe(false)
    expect(planPromocion({ origen: 'x', destino: '2027' }).ok).toBe(false)
  })
})

describe('codigosViejos', () => {
  const ciclo = { actual: '2027', cerrados: ['2026'] }
  const cod = (id, extra) => ({ id, tipo: 'alumno', usado: false, anio: '2026', ...extra })
  it('solo códigos de alumno sin usar de años cerrados o anteriores', () => {
    const r = codigosViejos([cod('a'), cod('b', { usado: true }), cod('c', { anio: '2027' }), cod('d', { tipo: 'familia', anio: undefined }), cod('e', { anio: '2025' })], ciclo)
    expect(r.map((x) => x.id)).toEqual(['a', 'e'])
  })
})

describe('pantallas del ciclo', () => {
  const leer = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
  it('el panel está en Ajustes → Archivo', () => {
    const t = leer('../src/account/Teacher.jsx')
    expect(t).toContain("['archivo', 'Archivo', ['ciclo', 'historial', 'respaldo']]")
    expect(t).toContain('<CicloPanel />')
  })
  it('las pantallas escolares abren en el ciclo activo, no en el reloj', () => {
    for (const f of ['Directivo', 'Pedidos', 'EstructuraPanel', 'RespaldoPanel', 'Materias', 'BoletinCurso', 'CodigosPanel', 'BoletinPublicado', 'Preceptor']) {
      const s = f === 'EstructuraPanel' ? fuentePanel() : leer(`../src/account/${f}.jsx`)
      expect(s, f).toContain('anioActivo()')
      expect(s, f).not.toMatch(/useState\((String\()?currentYear\(\)/)
      expect(s, f).not.toContain('new Date().getFullYear()')
    }
    expect(leer('../src/cursos/Calendario.jsx')).toContain('anioActivo()')
  })
  it('promoción y borrado de QR usan lotes chicos y el backend los expone', () => {
    const b = fuenteBackend()
    expect(b).toContain('export async function promoverAlumnos')
    expect(b).toContain('export async function deleteCodigos')
  })
})
