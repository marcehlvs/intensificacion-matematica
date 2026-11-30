// Avatar que recupera el color. Lo ven los alumnos en las prácticas. Lo ganado y la elección del personaje
// se guardan en el navegador y en la cuenta (no cambia lo que se registra del progreso de los alumnos).
import { userKey } from '../shared/storage'

export const STAGES = ['Pelo', 'Rostro', 'Capucha', 'Mangas', 'Campera', 'Cierre e insignia', 'Medio fondo', 'Fondo completo']

// Aciertos que hacen falta para la etapa k (de 1 a 8): se reparten según cuántos ítems hay.
export const neededFor = (k, total) => Math.ceil((k * total) / STAGES.length)

export const stageFor = (done, total) => (total > 0
  ? STAGES.filter((_, i) => done >= neededFor(i + 1, total)).length
  : 0)

export const emptyReward = () => ({ won: [], best: 0, glasses: false })

// Las chicas tienen otras etapas: el «accesorio» (gorra o anteojos) toma color en la tercera.
export const GIRL_STAGES = ['Pelo', 'Rostro', 'Accesorio', 'Remera', 'Insignia', 'Un poco de fondo', 'Medio fondo', 'Fondo completo']

// Las versiones «sin accesorios» no tienen gorra ni anteojos: el color de fondo se reparte en cuatro etapas.
export const SIN_STAGES = ['Pelo', 'Rostro', 'Remera', 'Insignia', 'Un cuarto del fondo', 'Medio fondo', 'Casi todo el fondo', 'Fondo completo']

// El chico de camisa a cuadros: igual que las chicas, con «Camisa» en lugar de «Remera».
export const SHIRT_STAGES = GIRL_STAGES.map((s) => (s === 'Remera' ? 'Camisa' : s))
export const SHIRT_SIN_STAGES = SIN_STAGES.map((s) => (s === 'Remera' ? 'Camisa' : s))

// Lo que lleva en la cabeza. Cada opción tiene sus nueve imágenes (e0 a e8) en public/avatar/<carpeta>.
export const HEADS = [
  { id: 'nada', name: 'Sin nada', folder: 'capucha' },
  { id: 'gorra', name: 'Gorra', folder: 'capucha-gorra' },
  { id: 'capucha', name: 'Capucha', folder: 'capucha-puesta' },
]
export const headOf = (id) => HEADS.find((h) => h.id === id) || HEADS[0]

// Personajes. «name» es lo que se ve y se puede cambiar libremente; los «id» no se tocan
// (están en las reglas de Firestore y en las elecciones ya guardadas).
// El chico de buzo se arma con «lo de la cabeza» y los anteojos dibujados encima;
// las chicas tienen versiones ya dibujadas (cada una con sus nueve imágenes en public/avatar/<carpeta>).
export const CHARACTERS = [
  { id: 'buzo', name: 'Leo', stages: STAGES },
  { id: 'ondulado', name: 'Sofía', stages: GIRL_STAGES, looks: [
    { id: 'sin', name: 'Sin accesorios', folder: 'ondulado-sin', stages: SIN_STAGES },
    { id: 'anteojos', name: 'Anteojos', folder: 'ondulado-anteojos' },
    { id: 'gorra', name: 'Gorra', folder: 'ondulado-gorra' },
    { id: 'gorra-anteojos', name: 'Gorra y anteojos', folder: 'ondulado-gorra-anteojos' },
  ] },
  { id: 'rulos', name: 'Ada', stages: GIRL_STAGES, looks: [
    { id: 'sin', name: 'Sin accesorios', folder: 'rulos-sin', stages: SIN_STAGES },
    { id: 'gorra', name: 'Gorra', folder: 'rulos-gorra' },
    { id: 'sol', name: 'Anteojos de sol', folder: 'rulos-sol' },
    { id: 'gorra-anteojos', name: 'Gorra y anteojos', folder: 'rulos-gorra-anteojos' },
  ] },
  { id: 'camisa', name: 'Alan', stages: SHIRT_STAGES, looks: [
    { id: 'sin', name: 'Sin accesorios', folder: 'camisa-sin', stages: SHIRT_SIN_STAGES },
    { id: 'anteojos', name: 'Anteojos', folder: 'camisa-anteojos' },
    { id: 'gorra', name: 'Gorra', folder: 'camisa-gorra' },
  ] },
]
// Ojos que siguen lo que hace el alumno. Se marcan por carpeta de imágenes (la cara cambia entre versiones).
// Coordenadas de la imagen (1200 × 896): centro de cada ojo, semiejes del ojo abierto (rx, ry) y radio del iris.
// Las versiones que no figuran acá miran fijo (la de anteojos de sol no tiene los ojos a la vista).
// angle: inclinación de cada ojo en grados (la chica de rulos tiene la cabeza inclinada).
// white: color del blanco del ojo (más apagado detrás de lentes oscurecidos).
// irisColor/colorFrom: desde esa etapa los ojos del dibujo tienen color.
const BUZO_EYES = { eyes: [{ cx: 530, cy: 281 }, { cx: 654, cy: 281 }], rx: 22, ry: 8, r: 8.5, irisColor: '#4a9a4f', colorFrom: 2 }
const BROWN = { irisColor: '#6b4226', colorFrom: 2 }
const ONDULADO_EYES = { eyes: [{ cx: 399, cy: 282.5 }, { cx: 515, cy: 281.5 }], rx: 19, ry: 7, r: 7.5, ...BROWN }
const rulosEyes = (left, right) => ({ eyes: [{ ...left, angle: 10 }, { ...right, angle: -12 }], rx: 21, ry: 6.5, r: 7, ...BROWN })
const CAMISA_EYES = { eyes: [{ cx: 548.5, cy: 310.5 }, { cx: 665.5, cy: 312.5 }], rx: 18.5, ry: 6, r: 7, ...BROWN }
export const EYES = {
  'camisa-sin': CAMISA_EYES, 'camisa-anteojos': CAMISA_EYES, 'camisa-gorra': CAMISA_EYES,
  capucha: BUZO_EYES, 'capucha-gorra': BUZO_EYES, 'capucha-puesta': BUZO_EYES,
  'ondulado-sin': { ...ONDULADO_EYES, eyes: [{ cx: 393, cy: 281 }, { cx: 517, cy: 281 }] },
  'ondulado-anteojos': ONDULADO_EYES, 'ondulado-gorra': ONDULADO_EYES, 'ondulado-gorra-anteojos': ONDULADO_EYES,
  'rulos-sin': rulosEyes({ cx: 524, cy: 303 }, { cx: 630.5, cy: 295.5 }),
  'rulos-gorra': rulosEyes({ cx: 524, cy: 303 }, { cx: 630, cy: 295 }),
  'rulos-gorra-anteojos': { ...rulosEyes({ cx: 524, cy: 303 }, { cx: 630.5, cy: 295.5 }), white: '#cfc8c2' },
}
export const eyesOf = (folder) => EYES[folder] || null

// Zoom sobre la cara con el avatar cerrado (para que se vea la mirada): centro de la cara como fracción de la imagen.
export const FOCUS = {
  capucha: { fx: 0.49, fy: 0.31 }, 'capucha-gorra': { fx: 0.49, fy: 0.31 }, 'capucha-puesta': { fx: 0.49, fy: 0.31 },
  'ondulado-sin': { fx: 0.38, fy: 0.335 }, 'rulos-sin': { fx: 0.48, fy: 0.33 },
  // Con gorra el encuadre sube un poco, para no cortarla.
  'ondulado-anteojos': { fx: 0.38, fy: 0.32 }, 'ondulado-gorra': { fx: 0.38, fy: 0.29 }, 'ondulado-gorra-anteojos': { fx: 0.38, fy: 0.29 },
  'rulos-gorra': { fx: 0.48, fy: 0.29 }, 'rulos-gorra-anteojos': { fx: 0.48, fy: 0.29 }, 'rulos-sol': { fx: 0.48, fy: 0.29 },
}
Object.assign(FOCUS, {
  'camisa-sin': { fx: 0.505, fy: 0.32 }, 'camisa-anteojos': { fx: 0.505, fy: 0.32 }, 'camisa-gorra': { fx: 0.505, fy: 0.29 },
})
export const focusOf = (folder) => FOCUS[folder] || null

// Hacia dónde mira: de -1 a 1 en cada eje, según dónde está el objetivo respecto del avatar.
// Cerca del avatar mira menos (no «se bizquea»); lejos, llega al tope.
export function gazeOf(from, to, reach = 160) {
  const dx = to.x - from.x, dy = to.y - from.y
  const dist = Math.hypot(dx, dy)
  if (!dist) return { x: 0, y: 0 }
  const k = Math.min(1, dist / reach) / dist
  return { x: dx * k, y: dy * k }
}

export const characterOf = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[0]
export const lookOf = (character, id) => character.looks?.find((l) => l.id === id) || character.looks?.[0] || null
// Carpeta con las nueve imágenes del personaje elegido (con su versión, si la tiene).
export function folderOf(reward) {
  const c = characterOf(reward?.character)
  return c.looks ? lookOf(c, reward?.look).folder : headOf(reward?.head).folder
}

// Nombres de las etapas del personaje y la versión elegidos.
export function stagesOf(reward) {
  const c = characterOf(reward?.character)
  return (c.looks && lookOf(c, reward?.look)?.stages) || c.stages
}

// Ítems que hay para resolver: en los de «elegí», solo los que se piden.
export const requiredCount = (exercises) => exercises.reduce((s, e) => s
  + (e.choose ? e.choose.groups.slice(0, e.choose.k).reduce((n, g) => n + g.length, 0) : e.items.length), 0)

// ids: todos los ítems visibles (incluidas todas las opciones de «elegí»); total: los que se piden.
const doneOf = (won, ids, total) => Math.min(total, ids.filter((id) => won.includes(id)).length)

// Cada ítem suma una sola vez. La etapa alcanzada no se pierde, aunque después cambie el total de ítems.
export function addWin(reward, itemId, ids, total) {
  const won = reward.won.includes(itemId) ? reward.won : [...reward.won, itemId]
  return { ...reward, won, best: Math.max(reward.best, stageFor(doneOf(won, ids, total), total)) }
}

// Cuenta solo si está bien y no abrió el desarrollo en esta ronda (ni antes ni después de la primera comprobación).
export const earns = ({ ok, sawSteps }) => !!ok && !sawSteps

export function progressOf(reward, ids, total) {
  const done = doneOf(reward.won, ids, total)
  const stage = Math.max(reward.best, stageFor(done, total))
  const names = stagesOf(reward)
  const next = stage < names.length ? { name: names[stage], left: Math.max(1, neededFor(stage + 1, total) - done) } : null
  return { done, total, stage, next }
}

// Va aparte de las respuestas: «Empezar de nuevo» en una actividad no borra lo ganado.
// Solo lo borra «Reiniciar todo el progreso (prueba)», que ve únicamente el docente, o el propio navegador.
const key = (activityId) => userKey(`avatar:${activityId}`)

// Lo que el alumno elige (personaje, versión, gorra, anteojos) vale para todas las actividades de su cuenta;
// lo ganado (los aciertos y las etapas) es por actividad.
// Se guarda siempre en el navegador (clave «avatar:pref») y, para los alumnos, también en su cuenta de Firebase.
// «asked» (ya se le ofreció elegir) queda solo en el navegador.
export const CLOUD_PREF_KEYS = ['character', 'look', 'head', 'glasses']
export const PREF_KEYS = [...CLOUD_PREF_KEYS, 'asked']
const prefKey = () => userKey('avatar:pref')
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]))

export function loadPrefs() {
  try { return pick(JSON.parse(localStorage.getItem(prefKey())) || {}, PREF_KEYS) } catch { return {} }
}

// Deja solo valores válidos de la elección (lo que llegue de la cuenta o del navegador no se toma a ciegas).
export function cleanPref(data) {
  const out = {}
  if (!data || typeof data !== 'object') return out
  const c = CHARACTERS.find((x) => x.id === data.character)
  if (!c) return out
  out.character = c.id
  if (c.looks?.some((l) => l.id === data.look)) out.look = data.look
  if (HEADS.some((h) => h.id === data.head)) out.head = data.head
  if (typeof data.glasses === 'boolean') out.glasses = data.glasses
  return out
}

// Elección que se ofrece al principio: la primera versión y sin gorra ni anteojos.
export const defaultPref = (characterId) => {
  const c = characterOf(characterId)
  return cleanPref({ character: c.id, look: c.looks?.[0].id, head: 'nada', glasses: false })
}

// Cambia la elección guardada en el navegador (lo que no se nombra queda como estaba).
export function savePrefs(patch) {
  try { localStorage.setItem(prefKey(), JSON.stringify({ ...loadPrefs(), ...pick(patch, PREF_KEYS) })) } catch { /* sin almacenamiento */ }
}
// La reemplaza entera (por ejemplo, con la que vino de la cuenta).
export function replacePrefs(pref) {
  try { localStorage.setItem(prefKey(), JSON.stringify({ ...pick(loadPrefs(), ['asked']), ...pick(pref, CLOUD_PREF_KEYS) })) } catch { /* sin almacenamiento */ }
}

// Aviso para quien quiera guardar la elección en otro lado (la cuenta) cuando cambia.
let prefListener = null
export const setPrefListener = (fn) => { prefListener = fn }

// Lo ganado se guarda por personaje: { by: { [personaje]: { won, best } }, epoch }. Cada personaje arranca de cero en cada
// actividad. Lo guardado antes (won y best sueltos) pasa al personaje que el alumno tiene elegido.
const readSaved = (activityId) => { try { return JSON.parse(localStorage.getItem(key(activityId))) } catch { return null } }
export const legacyCharacter = (pref) => characterOf(pref?.character).id
export function byOf(saved, legacyId = CHARACTERS[0].id) {
  const by = {}
  if (saved?.by && typeof saved.by === 'object') {
    for (const [id, r] of Object.entries(saved.by)) {
      if (!CHARACTERS.some((c) => c.id === id) || !r || typeof r !== 'object') continue
      by[id] = { won: Array.isArray(r.won) ? r.won.filter((x) => typeof x === 'string') : [], best: Math.min(STAGES.length, Math.max(0, Math.trunc(Number(r.best)) || 0)) }
    }
  } else if ((Array.isArray(saved?.won) && saved.won.length) || saved?.best) {
    by[legacyId] = { won: Array.isArray(saved.won) ? saved.won : [], best: Math.min(STAGES.length, Math.max(0, Math.trunc(Number(saved.best)) || 0)) }
  }
  return by
}
export const hasBy = (by) => Object.values(by || {}).some((r) => r.won.length || r.best)

export function loadReward(activityId) {
  try {
    const prefs = loadPrefs()
    const id = legacyCharacter(prefs)
    const mine = byOf(readSaved(activityId), id)[id]
    return { ...emptyReward(), ...(mine || {}), ...prefs }
  } catch {
    return emptyReward()
  }
}

export function saveReward(activityId, reward) {
  let changed = false
  try {
    const saved = readSaved(activityId) || {}
    const id = characterOf(reward.character).id
    const by = byOf(saved, legacyCharacter(loadPrefs()))
    by[id] = { won: reward.won, best: reward.best }
    const before = JSON.stringify(cleanPref(loadPrefs()))
    localStorage.setItem(key(activityId), JSON.stringify({ ...(saved.epoch ? { epoch: saved.epoch } : {}), by }))
    localStorage.setItem(prefKey(), JSON.stringify(pick(reward, PREF_KEYS)))
    changed = before !== JSON.stringify(cleanPref(loadPrefs()))
  } catch { /* sin almacenamiento */ }
  if (changed) prefListener?.()
}

// Pasar a otro personaje en esta actividad: se guarda lo del actual y se muestra lo que el nuevo ya tenga (si no, de cero).
export function switchCharacter(activityId, reward, characterId) {
  const from = characterOf(reward.character).id
  const by = byOf(readSaved(activityId), legacyCharacter(loadPrefs()))
  by[from] = { won: reward.won, best: reward.best }
  const to = by[characterOf(characterId).id]
  return { ...reward, character: characterId, won: to?.won || [], best: to?.best || 0 }
}

// ---------- Personajes que se pueden usar ----------
// Se empieza con uno (el que se elige al ingresar). Se habilita uno más al completar (todas las mejoras, con cualquier personaje)
// la práctica, el Examen 1 y el Examen 2: hasta tres. La actividad se reconoce por el final de su id.
export const UNLOCK_KINDS = ['practica', 'examen-1', 'examen-2']
export const kindOf = (activityId) => UNLOCK_KINDS.find((k) => activityId === k || activityId.endsWith(`-${k}`)) || null

// Lee lo guardado en este navegador (que ya junta lo de la cuenta al ingresar).
export function unlockInfo() {
  const kinds = new Set(), owned = new Set()
  try {
    const suffix = userKey('')
    const legacy = legacyCharacter(loadPrefs())
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k.startsWith('avatar:') || (suffix ? !k.endsWith(suffix) : k.includes('@'))) continue
      const activityId = k.slice('avatar:'.length, suffix ? -suffix.length : undefined)
      if (['pref', 'sync'].includes(activityId)) continue
      let saved
      try { saved = JSON.parse(localStorage.getItem(k)) } catch { continue }
      const by = byOf(saved, legacy)
      const kind = kindOf(activityId)
      for (const [id, r] of Object.entries(by)) {
        if (r.won.length) owned.add(id)
        if (kind && r.best >= STAGES.length) kinds.add(kind)
      }
    }
  } catch { /* sin almacenamiento */ }
  return { kinds: [...kinds], owned: [...owned], slots: 1 + kinds.size }
}

// Un personaje se puede elegir si es el actual, si ya ganó algo, o si todavía queda lugar para uno nuevo.
export function canPick(info, currentId, id) {
  if (id === currentId || info.owned.includes(id)) return true
  return new Set([...info.owned, currentId, id]).size <= info.slots
}
