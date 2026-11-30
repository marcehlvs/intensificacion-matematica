import { existsSync, readFileSync } from 'node:fs'
import { courseHash } from '../src/account/logic'
import { clamp, sideWidth, sidePosition, MARGIN, FLOOR } from '../src/avatar/position'
import { describe, it, expect } from 'vitest'
import { STAGES, GIRL_STAGES, stageFor, neededFor, emptyReward, addWin, earns, progressOf, requiredCount, HEADS, headOf, CHARACTERS, characterOf, lookOf, folderOf, gazeOf, eyesOf, stagesOf, SIN_STAGES, cleanPref, defaultPref, CLOUD_PREF_KEYS, kindOf, canPick, unlockInfo, switchCharacter, saveReward, loadReward } from '../src/avatar/rewards'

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

describe('Personajes', () => {
  it('cada versión de cada personaje tiene sus nueve imágenes', () => {
    for (const c of CHARACTERS.filter((x) => x.looks)) {
      for (const l of c.looks) for (let n = 0; n <= c.stages.length; n++) expect(existsSync(`public/avatar/${l.folder}/e${n}.jpg`), `${l.folder} e${n}`).toBe(true)
    }
  })
  it('todos los personajes tienen la misma cantidad de etapas', () => {
    for (const c of CHARACTERS) expect(c.stages).toHaveLength(STAGES.length)
    expect(GIRL_STAGES).toHaveLength(8)
  })
  it('sin elección guardada (o desconocida) va el chico de buzo', () => {
    expect(characterOf(undefined).id).toBe('buzo')
    expect(characterOf('otro').id).toBe('buzo')
    expect(folderOf(emptyReward())).toBe('capucha')
    expect(folderOf({ ...emptyReward(), head: 'gorra' })).toBe('capucha-gorra')
  })
  it('las chicas usan su versión elegida, o la primera si no hay o no existe', () => {
    expect(folderOf({ character: 'rulos', look: 'sol' })).toBe('rulos-sol')
    expect(folderOf({ character: 'rulos' })).toBe('rulos-sin')
    expect(folderOf({ character: 'ondulado', look: 'no-existe' })).toBe('ondulado-sin')
    expect(lookOf(characterOf('buzo'), 'sol')).toBeNull()
  })
  it('el próximo paso usa los nombres de etapa del personaje', () => {
    const girl = { ...emptyReward(), character: 'rulos', look: 'gorra' } // con accesorio: la tercera etapa es «Accesorio»
    expect(progressOf(girl, ids(8), 8).next.name).toBe('Pelo')
    expect(progressOf(emptyReward(), ids(8), 8).next.name).toBe('Pelo')
    const r = addWin(addWin(addWin(girl, 'i0', ids(8), 8), 'i1', ids(8), 8), 'i2', ids(8), 8)
    expect(progressOf(r, ids(8), 8).next.name).toBe('Remera')
    expect(progressOf({ ...r, look: 'sin' }, ids(8), 8).next.name).toBe('Insignia') // sin accesorios: Pelo, Rostro, Remera, Insignia
    expect(progressOf({ ...r, character: 'buzo' }, ids(8), 8).next.name).toBe('Mangas')
  })
  it('cambiar de personaje o de versión no toca lo ganado', () => {
    const r = addWin(emptyReward(), 'i0', ids(8), 8)
    expect(progressOf({ ...r, character: 'ondulado', look: 'gorra' }, ids(8), 8).done).toBe(1)
  })
})

describe('cuarto personaje', () => {
  it('son cuatro, y el de camisa tiene tres versiones con «Camisa» entre sus etapas', () => {
    expect(CHARACTERS.map((c) => c.id)).toEqual(['buzo', 'ondulado', 'rulos', 'camisa'])
    expect(characterOf('camisa').looks.map((l) => l.id)).toEqual(['sin', 'anteojos', 'gorra'])
    for (const look of ['sin', 'anteojos', 'gorra']) {
      const stages = stagesOf({ character: 'camisa', look })
      expect(stages).toHaveLength(8)
      expect(stages).toContain('Camisa')
      expect(stages).not.toContain('Remera')
    }
  })
})

describe('ojos que siguen lo que hace el alumno', () => {
  it('mira hacia donde está el objetivo, con tope en 1', () => {
    expect(gazeOf({ x: 0, y: 0 }, { x: 1000, y: 0 })).toEqual({ x: 1, y: 0 })
    const g = gazeOf({ x: 0, y: 0 }, { x: 0, y: -500 })
    expect(g.x).toBeCloseTo(0); expect(g.y).toBeCloseTo(-1)
  })
  it('cerca del avatar mira menos y sin objetivo mira al frente', () => {
    expect(Math.hypot(...Object.values(gazeOf({ x: 0, y: 0 }, { x: 40, y: 0 })))).toBeLessThan(0.3)
    expect(gazeOf({ x: 5, y: 5 }, { x: 5, y: 5 })).toEqual({ x: 0, y: 0 })
  })
  it('todas las versiones tienen ojos que siguen, menos la de anteojos de sol', () => {
    const folders = [...HEADS.map((h) => h.folder), ...CHARACTERS.flatMap((c) => (c.looks || []).map((l) => l.folder))]
    expect(folders.filter((f) => !eyesOf(f))).toEqual(['rulos-sol'])
    folders.filter(eyesOf).forEach((f) => expect(eyesOf(f).eyes, f).toHaveLength(2))
  })
})

describe('después de elegir el personaje', () => {
  it('lleva al curso y sección del perfil', () => {
    expect(courseHash({ course: '6', section: 'B' })).toBe('#/intensificacion/6/B')
    expect(courseHash({ course: '5', section: 'A' })).toBe('#/intensificacion/5/A')
  })
  it('sin perfil o sin material va a la lista de cursos', () => {
    for (const p of [null, { course: '4', section: 'A' }, { course: '1', section: 'B' }]) expect(courseHash(p)).toBe('#/intensificacion')
  })
})

describe('versiones sin accesorios', () => {
  it('son la primera versión de cada chica y tienen ocho etapas con su propio nombre', () => {
    for (const id of ['ondulado', 'rulos']) {
      const r = { character: id }
      expect(folderOf(r)).toBe(`${id}-sin`)
      expect(stagesOf(r)).toEqual(SIN_STAGES)
      expect(stagesOf(r)).toHaveLength(8)
    }
  })
  it('las versiones con accesorios conservan sus etapas', () => {
    expect(stagesOf({ character: 'rulos', look: 'sol' })).toEqual(GIRL_STAGES)
    expect(stagesOf({})).toEqual(STAGES)
  })
})

describe('lugar automático del avatar', () => {
  it('va en el margen izquierdo solo si entra sin tapar los ejercicios', () => {
    expect(sideWidth(100)).toBeNull() // celular, tablet
    expect(sideWidth(147)).toBe(127) // notebook de 1366 px
    expect(sideWidth(424)).toBe(210) // monitor grande: con tope
  })
  it('queda pegado al contenido y no se sale de la pantalla', () => {
    const left = (g, w, v) => v - sidePosition(g, w, v).right - w
    expect(left(424, 210, 1920)).toBe(202) // termina 12 px antes del contenido
    expect(left(147, 260, 1366)).toBe(8) // abierto, más ancho que el margen
  })
})

describe('elección del personaje (se guarda en la cuenta)', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const listIn = (field) => [...rules.match(new RegExp(`data\\.${field} in \\[([^\\]]*)\\]`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1])

  it('deja solo valores válidos', () => {
    expect(cleanPref(null)).toEqual({})
    expect(cleanPref({ character: 'otro', look: 'gorra' })).toEqual({})
    expect(cleanPref({ character: 'rulos', look: 'sol', head: 'capucha', glasses: true, asked: true, extra: 1 }))
      .toEqual({ character: 'rulos', look: 'sol', head: 'capucha', glasses: true })
    expect(cleanPref({ character: 'buzo', look: 'sol', head: 'gorro', glasses: 'si' })).toEqual({ character: 'buzo' })
  })
  it('lo que se ofrece al principio es válido y solo lleva los cuatro campos', () => {
    CHARACTERS.forEach((c) => {
      const d = defaultPref(c.id)
      expect(d).toEqual(cleanPref(d))
      expect(Object.keys(d).every((k) => CLOUD_PREF_KEYS.includes(k))).toBe(true)
      expect(d.look).toBe(c.looks?.[0].id)
    })
  })
  it('las reglas de Firestore aceptan exactamente los personajes, versiones y cabezas de la app', () => {
    expect(listIn('character').sort()).toEqual(CHARACTERS.map((c) => c.id).sort())
    expect(listIn('look').sort()).toEqual([...new Set(CHARACTERS.flatMap((c) => (c.looks || []).map((l) => l.id)))].sort())
    expect(listIn('head').sort()).toEqual(HEADS.map((h) => h.id).sort())
  })
  it('las reglas solo dejan escribir esos campos en el documento «avatar» de la propia cuenta', () => {
    expect(rules).toMatch(/hasOnly\(\['character', 'look', 'head', 'glasses', 'updatedAt'\]\)/)
    expect(rules).toMatch(/docId == 'avatar'/)
    const block = rules.slice(rules.indexOf('match /ajustes/'), rules.indexOf('// Lectura de todo el progreso'))
    expect(block).toMatch(/isStudent\(uid\)/)
  })
})

// Un navegador de mentira para probar lo guardado por personaje.
const shim = () => {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } }
}

describe('avatar: cada personaje por su cuenta y desbloqueos', () => {
  const ids2 = ['a', 'b']
  const full = (character) => ['a', 'b'].reduce((r, id) => addWin(r, id, ids2, 2), { ...emptyReward(), character })

  it('reconoce la práctica, el Examen 1 y el Examen 2 por el final del id', () => {
    expect(kindOf('1A-c1-practica')).toBe('practica')
    expect(kindOf('5A-c2-examen-1')).toBe('examen-1')
    expect(kindOf('6A-c1-examen-2')).toBe('examen-2')
    expect(kindOf('1A-c1-otra')).toBe(null)
  })
  it('cada personaje arranca de cero en cada actividad y conserva lo suyo al volver', () => {
    globalThis.localStorage = shim()
    const leo = full('buzo')
    saveReward('1A-c1-practica', leo)
    const sofia = switchCharacter('1A-c1-practica', leo, 'ondulado')
    expect(sofia).toMatchObject({ character: 'ondulado', won: [], best: 0 })
    saveReward('1A-c1-practica', sofia)
    expect(switchCharacter('1A-c1-practica', sofia, 'buzo')).toMatchObject({ character: 'buzo', best: 8 })
    // En otra actividad, Leo también arranca de cero.
    expect(loadReward('1A-c1-examen-1')).toMatchObject({ won: [], best: 0 })
  })
  it('lo ganado antes (sin personaje) pasa al personaje elegido', () => {
    globalThis.localStorage = shim()
    localStorage.setItem('avatar:pref', JSON.stringify({ character: 'rulos' }))
    localStorage.setItem('avatar:1A-c1-practica', JSON.stringify({ won: ['a'], best: 3 }))
    expect(loadReward('1A-c1-practica')).toMatchObject({ character: 'rulos', won: ['a'], best: 3 })
    expect(unlockInfo().owned).toEqual(['rulos'])
  })
  it('se habilita un personaje más por cada actividad completada (hasta tres)', () => {
    globalThis.localStorage = shim()
    saveReward('1A-c1-practica', { ...emptyReward(), character: 'buzo', won: ['a'], best: 3 })
    let info = unlockInfo()
    expect(info.slots).toBe(1)
    expect(canPick(info, 'buzo', 'buzo')).toBe(true)
    expect(canPick(info, 'buzo', 'ondulado')).toBe(false)

    saveReward('1A-c1-practica', full('buzo'))
    info = unlockInfo()
    expect(info).toMatchObject({ kinds: ['practica'], slots: 2 })
    expect(canPick(info, 'buzo', 'ondulado')).toBe(true) // elige cualquiera

    // Gana algo con Sofía: ya son dos en uso, no entra un tercero hasta completar el Examen 1.
    saveReward('1A-c1-practica', switchCharacter('1A-c1-practica', full('buzo'), 'ondulado'))
    saveReward('1A-c1-practica', { ...emptyReward(), character: 'ondulado', won: ['a'], best: 3 })
    info = unlockInfo()
    expect(canPick(info, 'ondulado', 'buzo')).toBe(true)
    expect(canPick(info, 'ondulado', 'rulos')).toBe(false)

    // Completar un examen (con cualquier personaje) habilita otro; los tres exámenes dan los cuatro.
    saveReward('1A-c1-examen-1', full('ondulado'))
    saveReward('1A-c1-examen-2', full('buzo'))
    info = unlockInfo()
    expect(info.slots).toBe(4)
    expect(canPick(info, 'ondulado', 'rulos')).toBe(true)
    expect(canPick(info, 'ondulado', 'camisa')).toBe(true)
  })
})
