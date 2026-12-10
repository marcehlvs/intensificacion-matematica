import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import { estados, nivel, exerciseCount, newlyOpened, puntajeJuego, MIN_APROBADO, T, COLS } from '../src/juego/mapa'
import { COURSES } from '../src/intensificacion/data/courses'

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
  it('hay una puerta por desafío, numeradas de abajo hacia arriba', () => {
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
  it('las hojas de dibujos existen y tienen el tamaño que espera el juego', () => {
    const size = (f) => { const b = fs.readFileSync(`public/juego/${f}`); return [b.readUInt32BE(16), b.readUInt32BE(20)] }
    expect(size('heroe.png')).toEqual([120, 120]) // 3×3 celdas de 40
    expect(size('escenario.png')).toEqual([224, 112]) // 4×2 celdas de 56
    expect(size('objetos.png')).toEqual([160, 80]) // 4×2 celdas de 40
  })
  it('detecta puertas recién abiertas y calcula el puntaje sobre 100 con mínimo 70', () => {
    expect(newlyOpened([true, false, false], [true, true, false])).toEqual([1])
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const allIds = practica.exercises.flatMap((e) => e.items.map((i) => i.id))
    const first = Object.fromEntries(allIds.map((id, idx) => [id, idx < Math.ceil(allIds.length * 0.8)]))
    const res = puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', score: 8, pct: 80 })
    expect(res.practica).toBeGreaterThanOrEqual(70)
    expect(res.final).toBeGreaterThanOrEqual(MIN_APROBADO)
    expect(res.aprobado).toBe(true)
  })
  it('con el puntaje del examen oculto no hay resultado final todavía', () => {
    const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
    const first = Object.fromEntries(practica.exercises.flatMap((e) => e.items.map((i) => [i.id, true])))
    const res = puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', pct: 40, hidden: true })
    expect(res).toMatchObject({ pendiente: true, examen: null, final: null, aprobado: false })
    const visto = puntajeJuego(practica, { first }, { id: 'ex1' }, { status: 'done', pct: 40, hidden: false })
    expect(visto).toMatchObject({ pendiente: false, examen: 40, final: 70, aprobado: true })
  })
  it('el mosaico del juego sigue oculto en Intensificacion.jsx', () => {
    const src = fs.readFileSync('src/intensificacion/Intensificacion.jsx', 'utf8')
    expect(src).not.toContain('Jugar<Arrow')
    expect(src).toContain("slug === 'juego'")
    expect(src).toContain('lazy(')
  })
})
