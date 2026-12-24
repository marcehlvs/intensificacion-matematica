// ¿Este alumno puede mandar consultas? (para mostrar «No entiendo esto» en los ejercicios)
import { toolsFor } from './data'
import { taskGroup } from './entregas'
import { SOLO_INTENSIFICACION } from '../sections'
import { MAX } from './consultasLogic'

export function enlaceConsulta({ teacher, tester, profile }, tema) {
  if (teacher || !profile?.course || !profile?.section) return null
  if (!tester && SOLO_INTENSIFICACION) return null
  if (!toolsFor(false, tester).some((h) => h.id === 'consultas')) return null
  return `#/cursos/${taskGroup(profile)}/consultas/${encodeURIComponent(tema.slice(0, MAX.subject))}`
}
