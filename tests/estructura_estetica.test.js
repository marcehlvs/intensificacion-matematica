// Estructura → Cursos en el celular: los días de Educación Física son casillas chicas en dos columnas (no campos de
// texto gigantes) y la configuración del curso ocupa todo el ancho del renglón.
import { fuentePanel } from './fuentes'
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const jsx = fuentePanel()
const css = read('src/index.css')

describe('Estructura → Cursos (estética)', () => {
  it('los días van en .check-grid con labels .check dentro de un fieldset .att-row', () => {
    const i = jsx.indexOf('function CourseConfig')
    const block = jsx.slice(i, jsx.indexOf('\nfunction Courses', i))
    expect(block).toContain('<fieldset className="att-row">')
    expect(block).toContain('<div className="check-grid">')
    expect(block).toContain('className="check"><input type="checkbox"')
  })
  it('la configuración se dibuja fuera del texto del curso, a lo ancho', () => {
    expect(jsx).toContain("className={open === c.id ? 'wrap' : undefined}")
    const li = jsx.slice(jsx.indexOf("className={open === c.id ? 'wrap'"))
    const config = li.indexOf('<CourseConfig')
    expect(config).toBeGreaterThan(li.indexOf('Dar de baja'))
    expect(css).toContain('.slist li > .course-config { flex: 1 0 100%;')
  })
  it('una casilla dentro de .fields no hereda el tamaño de los campos de texto', () => {
    expect(css).toContain('.fields .check input { width: 22px; height: 22px; min-height: 0; padding: 0; flex: none; }')
  })
})
