import { describe, it, expect } from 'vitest'
import { SECTION_1A } from '../src/intensificacion/data/1A'
import { itemResult, scoreOf } from '../src/intensificacion/engine/check'
import { examenResuelto } from '../src/juego/mapa'

describe('modo prueba del docente', () => {
  it.each(SECTION_1A.terms.map((t) => t.activities.find((a) => a.mode === 'examen')))('$id queda entregado con 100/100', (examen) => {
    const estado = examenResuelto(examen, { round: 2 })
    const results = Object.fromEntries(examen.exercises.flatMap((e) => e.items).map((i) => [i.id, itemResult(i, estado.values)]))
    expect(scoreOf(examen.exercises, results).score).toBe(100)
    expect(estado).toMatchObject({ submitted: true, round: 3 })
    expect(estado.scoreSeen).toBeUndefined()
  })
})
