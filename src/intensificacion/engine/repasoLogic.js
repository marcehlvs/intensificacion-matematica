// Filtra una actividad de práctica dejando únicamente los ítems que costaron al 1.er intento
// (fallados en la primera comprobación o resueltos abriendo el desarrollo antes de comprobar),
// para armar una hoja imprimible personalizada de estudio para la carpeta.
import { countedItems } from './check'

export function actividadDeRepaso(activity, state = {}) {
  if (!activity || activity.mode === 'examen') return null
  const first = state?.first || {}
  const values = state?.values || {}
  let totalRepaso = 0
  const exercises = (activity.exercises || [])
    .map((e) => {
      const items = countedItems(e, values).filter((it) => first[it.id] !== undefined && first[it.id] !== true)
      totalRepaso += items.length
      return items.length ? { ...e, items } : null
    })
    .filter(Boolean)
  if (!totalRepaso) return null
  return {
    ...activity,
    sheet: undefined,
    title: `${activity.title} · Hoja de repaso`,
    exercises,
    totalRepaso,
  }
}
