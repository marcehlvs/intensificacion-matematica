// Interruptor del modo aventura (Ajustes → Intensificación → Modo aventura): el alumno lo ve solo si el administrador lo activó.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { aventuraVisible, CURSOS_JUEGO } from '../src/juego/cursos'

const leerFuente = (ruta) => fs.readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n')

describe('interruptor del modo aventura', () => {
  it('cerrado por defecto: el alumno no lo ve', () => {
    expect(aventuraVisible({})).toBe(false)
    expect(aventuraVisible({ cuentas: true })).toBe(false)
    expect(aventuraVisible({ aventura: 'true' })).toBe(false)
  })
  it('activado, lo ve el alumno', () => {
    expect(aventuraVisible({ aventura: true })).toBe(true)
  })
  it('el docente y la cuenta de prueba lo ven siempre', () => {
    expect(aventuraVisible({ teacher: true })).toBe(true)
    expect(aventuraVisible({ tester: true })).toBe(true)
  })
  it('sin cuentas (sin Firebase) no se oculta', () => {
    expect(aventuraVisible({ cuentas: false })).toBe(true)
  })
  it('los cursos con aventura son 1.º, 2.º, 3.º, 5.º y 6.º', () => {
    expect(Object.keys(CURSOS_JUEGO).sort()).toEqual(['1', '2', '3', '5', '6'])
  })
  it('la pantalla del alumno respeta el interruptor (mosaico y dirección)', () => {
    const src = leerFuente('src/intensificacion/Intensificacion.jsx')
    expect(src).toContain('aventuraVisible({ teacher, tester, aventura, cuentas: accountsEnabled })')
    expect(src).toContain("slug === 'juego' && verAventura && cursoConJuego(course.id)")
    expect(src).toContain('verAventura && cursoJuegoNuevo(course.id)')
  })
  it('el estado arranca cerrado y, ante un error al leer, queda cerrado', () => {
    const src = leerFuente('src/account/store.js')
    expect(src).toContain('aventura: false')
    expect(src).toMatch(/catch \{ set\(\{ aventura: false \}\) \}/)
  })
  it('el administrador lo cambia desde Ajustes → Intensificación', () => {
    const src = leerFuente('src/account/Teacher.jsx')
    expect(src).toContain("['aventura', 'Modo aventura']")
    expect(src).toContain("['ejercicios', 'material', 'aventura', 'tuanio']")
    expect(src).toContain('<AventuraPanel />')
  })
  it('las reglas dejan escribir config/aventura solo al docente y con un booleano', () => {
    const rules = leerFuente('firestore.rules')
    expect(rules).toContain("id == 'aventura'")
    expect(rules).toContain("hasOnly(['activo', 'updatedAt'])")
    expect(rules).toContain('request.resource.data.activo is bool')
  })
})
