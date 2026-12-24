// Lo nuevo para el alumno (sin Firebase). «Visto» se guarda en este dispositivo: es un aviso de comodidad, no un registro.
const ms = (d) => d?.getTime?.() ?? d?.toMillis?.() ?? 0
export const SEMANA = 7 * 24 * 3600 * 1000

// Una clave por respuesta o devolución: si el docente la cambia, vuelve a ser nueva.
export const claveConsulta = (c) => `c:${c.id}:${ms(c.answeredAt)}:${ms(c.followAnswerAt)}`
export const claveEntrega = (w) => `e:${w.id}:${ms(w.feedbackAt)}`

export const respuestasNuevas = (list, vistas) => list.filter((c) => c.answer && !vistas.has(claveConsulta(c)))
export const devolucionesNuevas = (works, vistas) => works.filter((w) => w.feedback && !vistas.has(claveEntrega(w)))

// Trabajos sin entregar que vencen dentro de la semana, el más urgente primero.
export function porVencer(tasks, works, now = Date.now()) {
  const hechos = new Set(works.map((w) => w.task))
  return tasks.filter((t) => !hechos.has(t.id) && ms(t.due) >= now && ms(t.due) - now <= SEMANA)
    .sort((a, b) => ms(a.due) - ms(b.due))
}
