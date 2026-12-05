import { describe, it, expect } from 'vitest'
import { validLink, validWork, validTask, dueDate, isLate, taskGroup } from '../src/cursos/entregas'
import { ALUMNOS_PRUEBA } from '../src/cursos/prueba'

describe('entregas', () => {
  it('solo acepta enlaces https', () => {
    expect(validLink('https://drive.google.com/x')).toBe(true)
    expect(validLink('javascript:alert(1)')).toBe(false)
    expect(validWork({ text: '', link: '' })).toBe(false)
    expect(validWork({ text: 'x = 2', link: '' })).toBe(true)
  })
  it('marca lo que llega después de la fecha límite', () => {
    const due = dueDate('2026-12-18')
    expect(isLate({ at: new Date(2026, 11, 18, 22) }, { due })).toBe(false)
    expect(isLate({ at: new Date(2026, 11, 19, 1) }, { due })).toBe(true)
    expect(validTask({ title: 'TP', text: 'Resolver', due: '' })).toBe(false)
  })
  it('un perfil viejo de 6.º A cuenta como 6.º B', () => {
    expect(taskGroup({ course: '6', section: 'A' })).toBe('6-B')
  })
})

describe('alumnos de prueba', () => {
  it('son 120, 20 por curso, sin repetidos y con correos de ejemplo', () => {
    expect(ALUMNOS_PRUEBA).toHaveLength(120)
    expect(new Set(ALUMNOS_PRUEBA.map((a) => a.email)).size).toBe(120)
    expect(ALUMNOS_PRUEBA.filter((a) => a.course === '5' && a.section === 'B')).toHaveLength(20)
    expect(ALUMNOS_PRUEBA.every((a) => a.email.endsWith('@ejemplo.com'))).toBe(true)
  })
})
