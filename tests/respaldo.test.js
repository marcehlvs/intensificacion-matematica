import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { syncOne, localActivities, wiped, toDoc, fromDoc, cleanKey } from '../src/account/backup'

// Un navegador de mentira y una cuenta de mentira: así se simulan el celular y la computadora.
const device = () => {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null, get length() { return m.size },
  }
}
const account = () => {
  const docs = {}
  let writes = 0
  return {
    docs, get writes() { return writes },
    transact: (id) => async (decide) => { const next = decide(fromDoc(docs[id])); if (next) { docs[id] = toDoc(next); writes++ } },
  }
}
const ID = '6A-c1-practica'
const sync = (d, cloud) => syncOne(d, 'u', ID, 'v1', cloud.transact(ID))
const state = (d) => JSON.parse(d.getItem(`intensificacion:v1:${ID}@u`))
// Lo ganado por el personaje por defecto («buzo»), que es el de las pruebas sin personaje elegido.
const reward = (d, id = 'buzo') => JSON.parse(d.getItem(`avatar:${ID}@u`))?.by?.[id] ?? { won: [], best: 0 }
// Lo que hace la actividad: guarda y marca que hay cambios.
const solve = (d, patch, won) => {
  const s = state(d) || { values: {}, checked: {}, submitted: false }
  d.setItem(`intensificacion:v1:${ID}@u`, JSON.stringify({ ...s, ...patch, values: { ...s.values, ...patch.values }, checked: { ...s.checked, ...patch.checked } }))
  if (won) d.setItem(`avatar:${ID}@u`, JSON.stringify({ by: { buzo: { won, best: 1 } } }))
  d.removeItem(cleanKey('u', ID))
}

describe('seguir en otro dispositivo', () => {
  it('lo que ya estaba en el celular se sube y aparece en la computadora, con el avatar', async () => {
    const phone = device(), pc = device(), cloud = account()
    solve(phone, { values: { a: '3' }, checked: { '1a': true } }, ['1a'])
    await sync(phone, cloud)
    expect((await sync(pc, cloud)).changed).toBe(true)
    expect(state(pc).values).toEqual({ a: '3' })
    expect(reward(pc)).toMatchObject({ won: ['1a'], best: 1 })
  })

  it('una actividad abierta sin resolver en la computadora no pisa lo del celular', async () => {
    const phone = device(), pc = device(), cloud = account()
    solve(phone, { values: { a: '3' } }, ['1a'])
    await sync(phone, cloud)
    solve(pc, {})
    await sync(pc, cloud)
    expect(state(pc).values).toEqual({ a: '3' })
    expect(fromDoc(cloud.docs[ID]).by.buzo.won).toEqual(['1a'])
  })

  it('si los dos tenían cosas distintas, se juntan', async () => {
    const phone = device(), pc = device(), cloud = account()
    solve(phone, { values: { a: '3' }, first: { '1a': true } }, ['1a'])
    solve(pc, { values: { b: '4' }, first: { '1a': false, '1b': true } }, ['1b'])
    await sync(phone, cloud)
    await sync(pc, cloud)
    await sync(phone, cloud) // el celular no cambió: toma lo de la cuenta
    expect(state(phone).values).toEqual({ a: '3', b: '4' })
    expect(state(phone).first).toEqual({ '1a': true, '1b': true }) // vale la primera comprobación subida
    expect([...reward(phone).won].sort()).toEqual(['1a', '1b'])
  })

  it('una corrección hecha en un dispositivo no la revierte el otro, que no cambió nada', async () => {
    const phone = device(), pc = device(), cloud = account()
    solve(phone, { values: { a: '3' } }); await sync(phone, cloud); await sync(pc, cloud)
    solve(pc, { values: { a: '5' } }); await sync(pc, cloud)
    await sync(phone, cloud)
    expect(state(phone).values.a).toBe('5')
  })

  it('«Empezar de nuevo» no deja que reaparezcan las respuestas; el avatar conserva lo ganado', async () => {
    const phone = device(), pc = device(), cloud = account()
    solve(phone, { values: { a: '3' } }, ['1a']); await sync(phone, cloud); await sync(pc, cloud)
    solve(pc, {}) // el otro queda con cambios sin subir, de la ronda vieja
    phone.setItem(`intensificacion:v1:${ID}@u`, JSON.stringify({ values: {}, checked: {}, submitted: false, round: 1 }))
    phone.removeItem(cleanKey('u', ID))
    await sync(phone, cloud)
    await sync(pc, cloud)
    expect(state(pc).values).toEqual({})
    expect(reward(pc).won).toEqual(['1a'])
  })

  it('el reinicio del docente borra respuestas y avatar en todos los dispositivos', async () => {
    const phone = device(), pc = device(), cloud = account()
    solve(phone, { values: { a: '3' } }, ['1a']); await sync(phone, cloud); await sync(pc, cloud)
    await cloud.transact(ID)((now) => wiped('v1', now, null))
    solve(pc, { values: { a: '3' } }) // aunque tuviera cambios pendientes
    await sync(pc, cloud)
    await sync(phone, cloud)
    for (const d of [phone, pc]) {
      expect(state(d).values).toEqual({})
      expect(reward(d)).toMatchObject({ won: [], best: 0 })
    }
  })

  it('no sube actividades vacías ni escribe si no hay cambios', async () => {
    const d = device(), cloud = account()
    solve(d, {}); await sync(d, cloud)
    expect(cloud.writes).toBe(0)
    solve(d, { values: { a: '1' } }); await sync(d, cloud); await sync(d, cloud)
    expect(cloud.writes).toBe(1)
  })

  it('si se sigue escribiendo mientras sube, no se pisa lo nuevo', async () => {
    const d = device(), cloud = account()
    solve(d, { values: { a: '1' } })
    const result = await syncOne(d, 'u', ID, 'v1', async (decide) => { await cloud.transact(ID)(decide); solve(d, { values: { a: '12' } }) })
    expect(result.again).toBe(true)
    await sync(d, cloud)
    expect(fromDoc(cloud.docs[ID]).state.values.a).toBe('12')
  })

  it('sin conexión queda pendiente', async () => {
    const d = device()
    solve(d, { values: { a: '1' } })
    await expect(syncOne(d, 'u', ID, 'v1', async () => { throw new Error('sin red') })).rejects.toThrow()
    expect(d.getItem(cleanKey('u', ID))).toBeNull()
  })

  it('reconoce lo guardado en el navegador de la cuenta, sin la elección del personaje ni otras cuentas', () => {
    const d = device()
    for (const k of ['intensificacion:v1:x@u', 'intensificacion:v2:y@u', 'avatar:x@u', 'avatar:z@u', 'avatar:pref@u', 'avatar:sync@u', 'avatar-pos@u', 'intensificacion:v1:otra@otro']) d.setItem(k, '{}')
    expect(localActivities(d, 'u')).toEqual({ x: 'v1', y: 'v2', z: null })
  })

  it('las reglas aceptan exactamente los campos que se suben', () => {
    const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
    const block = rules.slice(rules.indexOf('match /respaldo/'), rules.indexOf('// Personaje elegido'))
    const allowed = block.match(/hasOnly\(\[([^\]]*)\]/)[1].match(/\w+/g)
    expect(allowed.sort()).toEqual([...Object.keys(toDoc(wiped('v1'))), 'updatedAt'].sort())
    expect(block).toMatch(/isStudent\(uid\)/)
  })
  it('cada personaje lleva su avance: al juntar dos dispositivos no se mezclan', async () => {
    const cloud = account(), phone = device(), pc = device()
    phone.setItem(`avatar:${ID}@u`, JSON.stringify({ by: { buzo: { won: ['1a'], best: 2 } } }))
    pc.setItem(`avatar:${ID}@u`, JSON.stringify({ by: { rulos: { won: ['1b'], best: 1 } } }))
    await sync(phone, cloud)
    await sync(pc, cloud)
    expect(reward(pc, 'buzo')).toEqual({ won: ['1a'], best: 2 })
    expect(reward(pc, 'rulos')).toEqual({ won: ['1b'], best: 1 })
    await sync(phone, cloud)
    expect(reward(phone, 'rulos')).toEqual({ won: ['1b'], best: 1 })
  })
  it('lo ganado antes de existir «by» pasa al personaje elegido, en el navegador y en la cuenta', async () => {
    const cloud = account(), phone = device()
    phone.setItem(`avatar:${ID}@u`, JSON.stringify({ won: ['1a'], best: 3 }))
    phone.setItem('avatar:pref@u', JSON.stringify({ character: 'ondulado' }))
    await sync(phone, cloud)
    expect(reward(phone, 'ondulado')).toEqual({ won: ['1a'], best: 3 })
    expect(fromDoc(cloud.docs[ID]).by).toEqual({ ondulado: { won: ['1a'], best: 3 } })
    // Un documento de la cuenta anterior al cambio (sin «by») también se asigna al personaje elegido.
    const old = { v: 'v1', state: '{}', won: ['1z'], best: 2, epoch: 0 }
    expect(fromDoc(old, 'camisa').by).toEqual({ camisa: { won: ['1z'], best: 2 } })
    // Y lo que se sube sigue cumpliendo lo que piden las reglas (won, best y by como texto).
    const doc = toDoc(fromDoc(cloud.docs[ID]))
    expect(doc.won).toEqual(['1a'])
    expect(doc.best).toBe(3)
    expect(typeof doc.by).toBe('string')
  })
})
