// Progreso del docente: una sola barra de filtros en lugar de cuatro filas de botones.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'

const leer = (ruta) => fs.readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n')

describe('barra de filtros del progreso', () => {
  const src = leer('src/account/ClassProgress.jsx')
  it('tiene los cuatro filtros con rótulo visible y accesible', () => {
    expect(src).toContain('className="pbar no-print"')
    for (const r of ['<span>Curso</span>', 'id="pbar-term">Cuatrimestre', '<span>Quiénes</span>', 'id="pbar-view">Ver como']) expect(src).toContain(r)
    expect(src).toContain('aria-labelledby="pbar-term"')
    expect(src).toContain('aria-labelledby="pbar-view"')
  })
  it('ya no apila filas de botones para curso y quiénes', () => {
    expect(src).not.toContain('<QuienesFiltro')
    expect(src).not.toContain('aria-label="Curso"')
  })
  it('lista todos los cursos y todas las opciones de «Quiénes»', () => {
    expect(src).toContain('GROUPS.map((g) => <option')
    expect(src).toContain('QUIENES.map((q) => <option')
  })
  it('en el celular la barra pasa a dos columnas', () => {
    const css = leer('src/index.css')
    expect(css).toMatch(/\.pbar \{ display: grid; grid-template-columns: 1fr 1fr; \}/)
  })
})
