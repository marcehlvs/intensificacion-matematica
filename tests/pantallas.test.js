import { describe, it, expect } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { COURSE_NAMES } from '../src/intensificacion/data/groups'
import { isInAppBrowser, matchesSearch } from '../src/account/logic'

describe('nombres de cursos', () => {
  it('coinciden con el contenido', () => {
    expect(COURSE_NAMES).toEqual(COURSES.map((c) => ({ id: c.id, title: c.title, sections: Object.keys(c.sections) })))
  })
})

describe('navegador dentro de otra app', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
  const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 8'
  it('se detecta', () => {
    expect(isInAppBrowser(`${ios} Mobile/15E148 Instagram 350.0`)).toBe(true)
    expect(isInAppBrowser(`${ios} Mobile/15E148`)).toBe(true)
    expect(isInAppBrowser(`${android}; wv) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36`)).toBe(true)
  })
  it('no avisa en navegadores comunes', () => {
    expect(isInAppBrowser(`${ios} Version/18.0 Mobile/15E148 Safari/604.1`)).toBe(false)
    expect(isInAppBrowser(`${ios} CriOS/130.0 Mobile/15E148 Safari/604.1`)).toBe(false)
    expect(isInAppBrowser(`${android}) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36`)).toBe(false)
    expect(isInAppBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36')).toBe(false)
  })
})

describe('buscador de alumnos', () => {
  const s = { name: 'Pérez María José', email: 'mjp@ejemplo.com' }
  it('ignora tildes, mayúsculas y orden', () => {
    expect(matchesSearch(s, 'maria PEREZ')).toBe(true)
    expect(matchesSearch(s, 'mjp@')).toBe(true)
    expect(matchesSearch(s, '  ')).toBe(true)
    expect(matchesSearch(s, 'gomez')).toBe(false)
  })
})
