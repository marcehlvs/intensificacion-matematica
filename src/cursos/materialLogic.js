// Material del curso (lógica sin Firebase). Los límites coinciden con firestore.rules.
// Por ahora son enlaces (Drive, etc.): subir archivos a la app necesita el plan Blaze.
import { clean } from './consultasLogic'
import { validLink } from './entregas'

export const TYPES = [
  { id: 'programa', label: 'Programa', title: 'Programa' },
  { id: 'apunte', label: 'Apunte', title: 'Apuntes' },
  { id: 'tp', label: 'Trabajo práctico', title: 'Trabajos prácticos' },
]
export const MAX_M = { title: 100, text: 300 }
export const GROUPS = ['1-A', '2-A', '3-A', '5-A', '5-B', '6-B']

export const validMaterial = ({ groups, type, title, text, link }) => groups.length > 0 && groups.every((g) => GROUPS.includes(g))
  && TYPES.some((t) => t.id === type)
  && !!clean(title) && clean(title).length <= MAX_M.title
  && text.trim().length <= MAX_M.text
  && !!clean(link) && validLink(link)

// «visible» es lo que consulta el alumno: los cursos del material, o ninguno si está oculto.
export const toDocData = ({ groups, type, title, text, link, active }) => {
  const list = GROUPS.filter((g) => groups.includes(g))
  return { groups: list, visible: active ? list : [], type, title: clean(title), text: text.trim(), link: clean(link), active }
}

const time = (m) => m.at?.getTime?.() ?? 0
// Agrupado por tipo; dentro de cada uno, lo más nuevo primero. Los tipos vacíos no aparecen.
export const byType = (list) => TYPES.map((t) => ({ ...t, items: list.filter((m) => m.type === t.id).sort((a, b) => time(b) - time(a)) }))
  .filter((t) => t.items.length)
