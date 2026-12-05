// Qué actividades ve cada curso (lógica sin Firebase).
import { ACTIVIDADES } from './actividadesData'

// «saved» es { curso: [ids] }. Un curso sin nada guardado usa el reparto inicial; una lista vacía vale (ninguna).
export const idsFor = (saved, group) => saved?.[group] ?? ACTIVIDADES.filter((a) => a.groups.includes(group)).map((a) => a.id)
export const activitiesFor = (saved, group) => {
  const ids = new Set(idsFor(saved, group))
  return ACTIVIDADES.filter((a) => ids.has(a.id))
}
// La lista nueva de un curso al mostrar u ocultar una actividad, en el orden del catálogo.
export function toggleActivity(saved, group, id) {
  const ids = new Set(idsFor(saved, group))
  if (!ids.delete(id)) ids.add(id)
  return ACTIVIDADES.filter((a) => ids.has(a.id)).map((a) => a.id)
}
