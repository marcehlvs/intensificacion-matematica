// Asistencia compacta del preceptor y del docente de materia: resumen de la barra y renglón con botones.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { resumenEstados, ESTADOS, ESTADOS_EF } from '../src/account/faltasLogic'
import { FilaAsistencia } from '../src/account/FilaAsistencia'

describe('resumen del día', () => {
  it('cuenta solo lo que no es presente, en singular y plural', () => {
    expect(resumenEstados(['P', 'P'])).toBe('Todos presentes')
    expect(resumenEstados(['A', 'P', 'T', 'A', 'J'])).toBe('2 ausentes · 1 tarde · 1 justificado')
    expect(resumenEstados([])).toBe('Todos presentes')
  })
})

describe('renglón de asistencia', () => {
  const html = (props) => renderToStaticMarkup(createElement('ul', null, createElement(FilaAsistencia, props)))
  const noop = () => {}
  it('un botón por estado, con el nombre completo para el lector de pantalla', () => {
    const h = html({ nombre: 'Ana', falta: null, grupos: [{ id: 'clase', rotulo: 'Clase', opciones: ESTADOS, value: 'A', onChange: noop }] })
    expect(h.match(/type="radio"/g)).toHaveLength(4)
    expect(h).toContain('aria-label="Ausente"')
    expect(h).not.toContain('att-sub-label') // con un solo grupo no hace falta el rótulo
    expect(h).not.toContain('att-why')
  })
  it('día con Educación Física: dos grupos rotulados, falta del día y motivo', () => {
    const h = html({ nombre: 'Ana', falta: '¾', grupos: [
      { id: 'clase', rotulo: 'Clase', opciones: ESTADOS, value: 'T', onChange: noop },
      { id: 'ef', rotulo: 'EF', opciones: ESTADOS_EF, value: 'J', onChange: noop }],
    motivo: { value: '', onChange: noop } })
    expect(h.match(/type="radio"/g)).toHaveLength(7)
    expect(h).toContain('aria-label="EF: Ana"')
    expect(h).toContain('att-line falta')
    expect(h).toContain('¾')
    expect(h).toMatch(/Motivo <span class="sr-only">de Ana <\/span>/)
  })
  it('preceptor y docente de materia usan el mismo renglón y la barra fija', () => {
    for (const f of ['Preceptor.jsx', 'Materias.jsx']) {
      const src = readFileSync(new URL(`../src/account/${f}`, import.meta.url), 'utf8')
      expect(src).toContain('<FilaAsistencia')
      expect(src).toContain('<BarraGuardar')
      expect(src).toContain('<AvisoDia')
    }
  })
})
