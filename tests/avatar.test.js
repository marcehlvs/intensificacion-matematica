import { existsSync } from 'node:fs'
import { clamp, MARGIN, FLOOR } from '../src/avatar/position'
import { describe, it, expect } from 'vitest'
import { STAGES, stageFor, neededFor, emptyReward, addWin, earns, progressOf, requiredCount, HEADS, headOf } from '../src/avatar/rewards'

const ids = (n) => Array.from({ length: n }, (_, i) => `i${i}`)

describe('avatar', () => {
  it('con 22 ítems desbloquea a los 3, 6, 9, 11, 14, 17, 20 y 22', () => {
    expect(STAGES.map((_, i) => neededFor(i + 1, 22))).toEqual([3, 6, 9, 11, 14, 17, 20, 22])
    expect(stageFor(0, 22)).toBe(0)
    expect(stageFor(22, 22)).toBe(8)
    expect(stageFor(0, 0)).toBe(0)
  })
  it('cada ítem suma una sola vez', () => {
    const all = ids(22)
    const r = addWin(addWin(emptyReward(), 'i0', all, 22), 'i0', all, 22)
    expect(progressOf(r, all, 22).done).toBe(1)
  })
  it('no suma si está mal o si abrió el desarrollo', () => {
    expect(earns({ ok: true, sawSteps: false })).toBe(true)
    expect(earns({ ok: true, sawSteps: true })).toBe(false)
    expect(earns({ ok: false, sawSteps: false })).toBe(false)
  })
  it('lo recuperado no se pierde si cambia el total', () => {
    let r = emptyReward()
    ids(6).forEach((id) => { r = addWin(r, id, ids(16), 16) })
    expect(progressOf(r, ids(16), 16).stage).toBe(3)
    expect(progressOf(r, ids(30), 30).stage).toBe(3)
    expect(progressOf(r, ids(30), 30).next.left).toBeGreaterThan(0)
  })
  it('en «elegí» pide solo los necesarios y no cuenta de más', () => {
    const e = { items: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], choose: { k: 2, groups: [['a'], ['b'], ['c']] } }
    expect(requiredCount([e])).toBe(2)
    let r = emptyReward()
    ;['b', 'c', 'a'].forEach((id) => { r = addWin(r, id, ['a', 'b', 'c'], 2) })
    expect(progressOf(r, ['a', 'b', 'c'], 2).done).toBe(2)
  })
})

describe('Ventanita flotante', () => {
  const box = { width: 128, height: 96 }, view = { width: 400, height: 800 }
  it('queda donde se la deja si entra en la pantalla', () => {
    expect(clamp({ right: 50, bottom: 300 }, box, view)).toEqual({ right: 50, bottom: 300 })
  })
  it('no se puede sacar de la pantalla ni tapa la barra de abajo', () => {
    expect(clamp({ right: -80, bottom: 0 }, box, view)).toEqual({ right: MARGIN, bottom: FLOOR })
    expect(clamp({ right: 900, bottom: 900 }, box, view)).toEqual({ right: 400 - 128 - MARGIN, bottom: 800 - 96 - MARGIN })
  })
})

describe('Gorra y capucha', () => {
  it('cada opción tiene sus nueve imágenes', () => {
    for (const h of HEADS) for (let n = 0; n <= STAGES.length; n++) expect(existsSync(`public/avatar/${h.folder}/e${n}.jpg`), `${h.folder} e${n}`).toBe(true)
  })
  it('sin elección guardada (o desconocida) va sin nada', () => {
    expect(headOf(undefined).id).toBe('nada')
    expect(headOf('sombrero').id).toBe('nada')
    expect(headOf('gorra').folder).toBe('capucha-gorra')
  })
  it('cambiar lo de la cabeza no toca lo ganado', () => {
    const r = addWin(emptyReward(), 'i0', ids(8), 8)
    expect(progressOf({ ...r, head: 'capucha' }, ids(8), 8)).toEqual(progressOf(r, ids(8), 8))
  })
})
