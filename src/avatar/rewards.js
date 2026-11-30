// Avatar que recupera el color. Lo ven los alumnos en las prácticas y se guarda en este navegador
// (todavía no usa Firebase ni cambia lo que se registra de los alumnos).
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

// Lo que lleva en la cabeza. Cada opción tiene sus nueve imágenes (e0 a e8) en public/avatar/<carpeta>.
export const HEADS = [
  { id: 'nada', name: 'Sin nada', folder: 'capucha' },
  { id: 'gorra', name: 'Gorra', folder: 'capucha-gorra' },
  { id: 'capucha', name: 'Capucha', folder: 'capucha-puesta' },
]
export const headOf = (id) => HEADS.find((h) => h.id === id) || HEADS[0]

// Personajes. El chico de buzo se arma con «lo de la cabeza» y los anteojos dibujados encima;
// las chicas tienen versiones ya dibujadas (cada una con sus nueve imágenes en public/avatar/<carpeta>).
export const CHARACTERS = [
  { id: 'buzo', name: 'Chico de buzo', stages: STAGES },
  { id: 'ondulado', name: 'Pelo ondulado', stages: GIRL_STAGES, looks: [
    { id: 'anteojos', name: 'Anteojos', folder: 'ondulado-anteojos' },
    { id: 'gorra', name: 'Gorra', folder: 'ondulado-gorra' },
    { id: 'gorra-anteojos', name: 'Gorra y anteojos', folder: 'ondulado-gorra-anteojos' },
  ] },
  { id: 'rulos', name: 'Rulos', stages: GIRL_STAGES, looks: [
    { id: 'gorra', name: 'Gorra', folder: 'rulos-gorra' },
    { id: 'sol', name: 'Anteojos de sol', folder: 'rulos-sol' },
    { id: 'gorra-anteojos', name: 'Gorra y anteojos', folder: 'rulos-gorra-anteojos' },
  ] },
]
// Ojos que siguen lo que hace el alumno. Coordenadas de la imagen (1200 × 896): centro de cada ojo,
// semiejes del ojo abierto (rx, ry) y radio del iris. Los personajes que no figuran acá miran fijo.
export const EYES = {
  buzo: { eyes: [{ cx: 530, cy: 281 }, { cx: 654, cy: 281 }], rx: 22, ry: 8, r: 8.5 },
}
export const eyesOf = (characterId) => EYES[characterId] || null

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
  const names = characterOf(reward.character).stages
  const next = stage < names.length ? { name: names[stage], left: Math.max(1, neededFor(stage + 1, total) - done) } : null
  return { done, total, stage, next }
}

// Va aparte de las respuestas: «Empezar de nuevo» en una actividad no borra lo ganado.
// Solo lo borra «Reiniciar todo el progreso (prueba)», que ve únicamente el docente, o el propio navegador.
const key = (activityId) => userKey(`avatar:${activityId}`)

export function loadReward(activityId) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(activityId)))
    return Array.isArray(saved?.won) ? { ...emptyReward(), ...saved } : emptyReward()
  } catch {
    return emptyReward()
  }
}

export function saveReward(activityId, reward) {
  try { localStorage.setItem(key(activityId), JSON.stringify(reward)) } catch { /* sin almacenamiento */ }
}
