// Respaldo en la cuenta de lo resuelto en cada actividad (respuestas) y de lo ganado por el avatar,
// para seguir en otro dispositivo. El navegador sigue siendo la copia de trabajo: acá se combinan las dos.
// No usa Firebase directamente (se le pasa cómo leer y escribir), así se puede probar.
//
// Registro: { v: 'v1' | 'v2', state, by: { [personaje]: { won: [], best: 0 } }, epoch: 0 }
//  - state: lo que guarda Activity.jsx. state.round sube con «Empezar de nuevo».
//  - by: lo ganado por el avatar, por personaje (cada uno arranca de cero en cada actividad).
//  - epoch: sube cuando el docente reinicia todo; borra lo ganado por el avatar.

import { byOf, hasBy, legacyCharacter } from '../avatar/rewards'

const stateKey = (uid, id, v) => `intensificacion:${v}:${id}@${uid}`
const rewardKey = (uid, id) => `avatar:${id}@${uid}`
// Personaje elegido en este navegador: lo ganado antes de existir «by» se le asigna a él.
export const legacyOf = (storage, uid) => { try { return legacyCharacter(JSON.parse(storage.getItem(`avatar:pref@${uid}`))) } catch { return legacyCharacter(null) } }
// Presente: lo de este navegador ya está en la cuenta y no cambió desde entonces.
export const cleanKey = (uid, id) => `respaldo:${id}@${uid}`

// Texto con las claves ordenadas: dos datos iguales dan el mismo texto.
export const stable = (x) => {
  if (Array.isArray(x)) return `[${x.map(stable).join(',')}]`
  if (x && typeof x === 'object') return `{${Object.keys(x).sort().filter((k) => x[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stable(x[k])}`).join(',')}}`
  return JSON.stringify(x) ?? 'null'
}

const parse = (text) => { try { return JSON.parse(text) } catch { return null } }
const any = (o) => !!o && Object.keys(o).length > 0

// Sin nada que valga la pena subir.
export const isBlank = (r) => !r || (!(r.state?.round) && !any(r.state?.values) && !any(r.state?.checked) && !any(r.state?.first)
  && !any(r.state?.helped) && !any(r.state?.seen) && !r.state?.submitted && !hasBy(r.by) && !r.epoch)

export function readLocal(storage, uid, id, v) {
  const state = parse(storage.getItem(stateKey(uid, id, v)))
  const reward = parse(storage.getItem(rewardKey(uid, id)))
  if (!state && !reward) return null
  return { v, state, by: byOf(reward, legacyOf(storage, uid)), epoch: reward?.epoch || 0 }
}

function writeLocal(storage, uid, id, r) {
  if (r.state) storage.setItem(stateKey(uid, id, r.v), JSON.stringify(r.state))
  if (hasBy(r.by) || r.epoch) storage.setItem(rewardKey(uid, id), JSON.stringify({ epoch: r.epoch, by: r.by }))
}

// Documento de la cuenta <-> registro. Las respuestas viajan como texto.
// «won» y «best» se siguen escribiendo (todos los personajes juntos) porque las reglas los piden; lo que vale es «by».
export const toDoc = (r) => ({
  v: r.v, state: JSON.stringify(r.state || {}), epoch: r.epoch, by: JSON.stringify(r.by || {}),
  won: [...new Set(Object.values(r.by || {}).flatMap((x) => x.won))].slice(0, 100),
  best: Math.max(0, ...Object.values(r.by || {}).map((x) => x.best)),
})
// Un documento sin «by» es de antes: lo ganado pasa al personaje elegido (legacyId).
export const fromDoc = (d, legacyId) => (d ? {
  v: d.v, state: parse(d.state) || {}, epoch: d.epoch || 0,
  by: byOf(typeof d.by === 'string' ? { by: parse(d.by) } : d, legacyId),
} : null)

function mergeBy(a, b) {
  const out = {}
  for (const id of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    out[id] = { won: [...new Set([...(a?.[id]?.won || []), ...(b?.[id]?.won || [])])], best: Math.max(a?.[id]?.best || 0, b?.[id]?.best || 0) }
  }
  return out
}

function mergeState(cloud, local, clean) {
  if (!local) return cloud
  if (!cloud) return local
  const a = cloud.round || 0, b = local.round || 0
  if (a !== b) return a > b ? cloud : local // gana la ronda más nueva: lo borrado no vuelve
  if (clean) return cloud // acá no cambió nada: vale lo de la cuenta
  // Cambió en los dos lados (o es la primera vez): se juntan. En un mismo casillero gana este dispositivo.
  const join = (k) => ({ ...cloud[k], ...local[k] })
  const out = { ...cloud, ...local, values: join('values'), checked: join('checked'), submitted: !!(cloud.submitted || local.submitted) }
  for (const k of ['helped', 'seen']) if (cloud[k] || local[k]) out[k] = join(k)
  // La primera comprobación es la que ya figura en la cuenta.
  if (cloud.first || local.first) out.first = { ...local.first, ...cloud.first }
  return out
}

export function merge(cloud, local, clean) {
  if (!cloud) return local
  if (!local) return cloud
  const reward = cloud.epoch !== local.epoch
    ? (cloud.epoch > local.epoch ? cloud : local)
    : { by: mergeBy(cloud.by, local.by), epoch: cloud.epoch }
  return { v: cloud.v, state: mergeState(cloud.state, local.state, clean), by: reward.by, epoch: reward.epoch }
}

// Sincroniza una actividad. «transact(decidir)» lee lo de la cuenta, llama a decidir(nube) y escribe
// lo que devuelva (null: no escribe). Devuelve { changed: cambió lo del navegador, again: hubo cambios mientras tanto }.
export async function syncOne(storage, uid, id, v, transact) {
  const snapshot = () => stable(readLocal(storage, uid, id, v))
  const before = snapshot()
  const local = readLocal(storage, uid, id, v)
  const clean = !!storage.getItem(cleanKey(uid, id))
  let merged = null
  await transact((cloud) => {
    merged = merge(cloud, local, clean)
    if (!cloud && isBlank(merged)) return null
    return cloud && stable(cloud) === stable(merged) ? null : merged
  })
  // Si se siguió escribiendo mientras tanto, no se pisa: se vuelve a intentar.
  if (snapshot() !== before) return { changed: false, again: true }
  if (!merged || (!local && isBlank(merged))) return { changed: false, again: false }
  writeLocal(storage, uid, id, merged)
  storage.setItem(cleanKey(uid, id), '1')
  const shown = (r) => (isBlank(r) ? 'vacío' : stable(r))
  return { changed: shown(local) !== shown(merged), again: false }
}

// Actividades que tienen algo en este navegador: { id: 'v1' | 'v2' | null }.
export function localActivities(storage, uid) {
  const out = {}
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (!k?.endsWith(`@${uid}`)) continue
    const name = k.slice(0, -(uid.length + 1))
    const answers = name.match(/^intensificacion:(v1|v2):(.+)$/)
    if (answers) out[answers[2]] = answers[1]
    const reward = name.match(/^avatar:(.+)$/)
    if (reward && !['pref', 'sync'].includes(reward[1])) out[reward[1]] ??= null
  }
  return out
}

// El avatar existe solo en las prácticas; sin respuestas guardadas, es «v1».
export const versionOf = (local, cloud, id) => local[id] || cloud[id]?.v || 'v1'

// Registro vacío que reemplaza a todo lo anterior (reinicio de prueba del docente).
export const wiped = (v, cloud, local) => ({
  v,
  state: { values: {}, checked: {}, submitted: false, round: Math.max(cloud?.state?.round || 0, local?.state?.round || 0) + 1 },
  by: {}, epoch: Math.max(cloud?.epoch || 0, local?.epoch || 0) + 1,
})
