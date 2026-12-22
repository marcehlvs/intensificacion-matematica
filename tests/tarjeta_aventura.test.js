import { describe, it, expect } from 'vitest'
import { COURSES } from '../src/intensificacion/data/courses'
import { countedItems } from '../src/intensificacion/engine/check'
import { examenResuelto } from '../src/juego/mapa'
import { estadoAventura } from '../src/juego/tarjeta'

const practica = COURSES[0].sections.A.terms[0].activities.find((a) => a.mode === 'practica')
// Práctica entera comprobada bien.
const { values } = examenResuelto(practica)
const completa = { values, checked: Object.fromEntries(practica.exercises.flatMap((e) => countedItems(e, values)).map((i) => [i.id, true])) }
const total = practica.exercises.length + 1
const examen = (status, extra = {}) => ({ status, ...extra })

describe('tarjeta del modo aventura', () => {
  it('sin nada hecho: sin empezar', () => {
    expect(estadoAventura(practica, {}, examen('none')).chip).toBe('Sin empezar')
  })
  it('práctica completa y examen sin entregar: no figura completa, falta el jefe', () => {
    const r = estadoAventura(practica, completa, examen('none'))
    expect(r).toMatchObject({ chip: 'Falta el jefe', abiertas: total - 1, total })
  })
  it('examen entregado sin ver el puntaje', () => {
    expect(estadoAventura(practica, completa, examen('done', { hidden: true, pct: 90 })).texto).toBe('Falta ver el resultado')
  })
  it('menos del mínimo: el jefe resistió', () => {
    expect(estadoAventura(practica, completa, examen('done', { pct: 59 })).chip).toBe('El jefe resistió')
  })
  it('con el mínimo: completa', () => {
    expect(estadoAventura(practica, completa, examen('done', { pct: 60 }))).toMatchObject({ chip: 'Completa', abiertas: total })
  })
})
