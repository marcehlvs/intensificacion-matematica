// Ejercicios ocultos. Los elige el docente en el panel («Ejercicios») y se guardan en Firestore (config/ocultos).
// Un ejercicio oculto no se muestra (pantalla ni PDF) y no cuenta en el avance ni en las métricas, en la Práctica,
// el Examen 1 y el Examen 2 a la vez. Los resultados ya guardados no se pierden: vuelven a contar si se lo muestra de nuevo.
// Clave: `${cuatrimestre}:${número de ejercicio}`, por ejemplo '5A-c2:4' (5.º A y B comparten material).

// Lista que rige mientras el docente no guarde cambios en el panel.
export const DEFAULT_HIDDEN = ['5A-c2:4'] // 5.º A y B, 2.º cuatrimestre: producto de funciones

let hidden = new Set(DEFAULT_HIDDEN)
let cache = new WeakMap()

export const hiddenKey = (termId, n) => `${termId}:${n}`
export const termIdOf = (activityId) => String(activityId).replace(/-(practica|examen-\d+)$/, '')
export const hiddenKeys = () => [...hidden]
export const isHidden = (termId, n) => hidden.has(hiddenKey(termId, n))
export function setHiddenKeys(list) {
  hidden = new Set((Array.isArray(list) ? list : []).filter((k) => typeof k === 'string'))
  cache = new WeakMap()
}

// La actividad sin sus ejercicios ocultos. Nunca la deja vacía: si todo estuviera oculto, se muestra completa.
export function applyHidden(activity) {
  if (!activity?.id || !Array.isArray(activity.exercises)) return activity
  const known = cache.get(activity)
  if (known) return known
  const term = termIdOf(activity.id)
  const keep = (list) => list.filter((e) => !isHidden(term, e.n))
  const exercises = keep(activity.exercises)
  const out = !exercises.length || exercises.length === activity.exercises.length
    ? activity
    : { ...activity, exercises, ...(activity.sheet ? { sheet: keep(activity.sheet) } : {}) }
  cache.set(activity, out)
  return out
}
