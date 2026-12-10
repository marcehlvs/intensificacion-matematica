import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { estados, nivel, exerciseCount, recienAbiertas, puntajeJuego, MIN_APROBADO, SEG, T, COLS } from '../src/juego/mapa'
import { fieldsOf, factorText } from '../src/intensificacion/engine/check'
import { COURSES } from '../src/intensificacion/data/courses'

const answerFor = (f) => {
  if (f.kind === 'factor') return factorText(f.answer)
  if (f.kind === 'point') return String(f.value)
  if (f.kind === 'pair') return `(${f.answer[0]} ; ${f.answer[1]})`
  if (f.kind === 'angle') return f.answer.map(String)
  return String(f.answer)
}

describe('modo aventura', () => {
  it('la puerta actual es la primera sin superar', () => {
    const r = estados([true, true, false, false])
    expect(r.states).toEqual(['done', 'done', 'current', 'locked'])
    expect(r.finished).toBe(false)
  })
  it('con todo superado, termina en la última puerta', () => {
    const r = estados([true, true])
    expect(r.finished).toBe(true)
    expect(r.current).toBe(1)
  })
  it('detecta solo las puertas que acaban de abrirse al volver de una actividad', () => {
    expect(recienAbiertas([true, false, false], [true, true, false])).toEqual([1])
    expect(recienAbiertas([true, false, false], [true, false, false])).toEqual([])
    expect(recienAbiertas([false, false], [true, true])).toEqual([0, 1])
  })
  it('hay una puerta por desafío, numeradas de abajo hacia arriba en un mapa compacto', () => {
    expect(SEG).toBe(4)
    const lv = nivel(5)
    expect(Object.keys(lv.gateAt)).toHaveLength(5)
    const rows = Object.keys(lv.gateAt).map(Number).sort((a, b) => b - a)
    expect(rows.map((r) => lv.gateAt[r])).toEqual([0, 1, 2, 3, 4])
    rows.forEach((r) => expect(lv.grid[r].split('G')).toHaveLength(2))
  })
  it('se puede llegar a la meta pasando por todas las puertas', () => {
    const lv = nivel(6)
    const sc = Math.floor(lv.start.x / T), sr = Math.floor(lv.start.y / T)
    expect(lv.grid[sr][sc]).toBe('.')
    const seen = new Set([`${sc},${sr}`]), q = [[sc, sr]]
    while (q.length) {
      const [c, r] = q.shift()
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr, ch = lv.grid[nr]?.[nc]
        if (nc < 0 || nc >= COLS || !ch || ch === '#' || seen.has(`${nc},${nr}`)) continue
        seen.add(`${nc},${nr}`); q.push([nc, nr])
      }
    }
    expect(seen.has('5,1')).toBe(true)
  })
  it('una puerta se abre solo cuando todos los ítems del ejercicio están comprobados bien', () => {
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const e = practica.exercises[0]
    const solve = (items) => ({
      values: Object.fromEntries(items.flatMap((i) => i.fields.map((f) => [f.key, f.answer]))),
      checked: Object.fromEntries(items.map((i) => [i.id, true])),
    })
    expect(exerciseCount(e, {})).toEqual({ ok: 0, total: e.items.length })
    expect(exerciseCount(e, solve(e.items.slice(0, 1))).ok).toBe(1)
    expect(exerciseCount(e, solve(e.items.slice(0, 1))).ok).toBeLessThan(e.items.length)
    const all = exerciseCount(e, solve(e.items))
    expect(all.ok).toBe(all.total)
  })
  it('el puntaje sobre 100 cuenta el primer intento (sin impedir abrir la puerta) y aprueba desde 70/100', () => {
    expect(MIN_APROBADO).toBe(70)
    const term = COURSES[0].sections.A.terms[0]
    const practica = term.activities.find((a) => a.mode === 'practica')
    const examen = term.activities.find((a) => a.mode === 'examen')
    const pItems = practica.exercises.flatMap((e) => e.items)
    const eItems = examen.exercises.flatMap((e) => e.items)

    // Todos los ítems corregidos bien para abrir todas las puertas, pero la mitad falló en su primera comprobación.
    const values = Object.fromEntries(pItems.flatMap((i) => fieldsOf(i).map((f) => [f.key, answerFor(f)])))
    const checked = Object.fromEntries(pItems.map((i) => [i.id, true]))
    const halfWrongFirst = Object.fromEntries(pItems.map((i, idx) => [i.id, idx % 2 === 0]))
    const allRightFirst = Object.fromEntries(pItems.map((i) => [i.id, true]))
    const examPerfect = {
      submitted: true,
      values: Object.fromEntries(eItems.flatMap((i) => fieldsOf(i).map((f) => [f.key, answerFor(f)]))),
    }
    const examEmpty = { submitted: true, values: {} }

    // Sin entregar el examen final todavía no está completo ni aprobado.
    const parcial = puntajeJuego(practica, { values, checked, first: allRightFirst }, examen, {})
    expect(parcial.practica.score).toBe(100)
    expect(parcial.completo).toBe(false)
    expect(parcial.aprobado).toBe(false)

    // Todo bien a la primera + examen perfecto = 100/100 aprobado.
    const alto = puntajeJuego(practica, { values, checked, first: allRightFirst }, examen, examPerfect)
    expect(alto.final).toBe(100)
    expect(alto.aprobado).toBe(true)

    // Práctica con errores al primer intento + examen en blanco queda debajo de 70/100 (no aprobado, aunque las puertas abrieron).
    const bajo = puntajeJuego(practica, { values, checked, first: halfWrongFirst }, examen, examEmpty)
    expect(bajo.completo).toBe(true)
    expect(bajo.final).toBeLessThan(70)
    expect(bajo.aprobado).toBe(false)
  })
  it('permanece oculto sin mosaico para alumnos, se carga con lazy y muestra el d-pad solo en pantallas táctiles', () => {
    const intensif = readFileSync('src/intensificacion/Intensificacion.jsx', 'utf8')
    expect(intensif).toContain("lazy(() => import('../juego/Juego'))")
    expect(intensif).toContain("slug === 'juego' && course.id === '1'")
    expect(intensif).not.toContain('<h3>Modo aventura</h3>')

    const css = readFileSync('src/juego/aventura.css', 'utf8')
    expect(css).toContain('.dpad-wrap { display: none; }')
    expect(css).toContain('@media (pointer: coarse)')
  })
})
