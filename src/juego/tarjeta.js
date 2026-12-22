// Estado de la tarjeta «Modo aventura» (sin React): cuenta puertas igual que el mapa, no los ítems de la práctica.
import { exerciseCount, MIN_APROBADO } from './mapa'

export function estadoAventura(practica, statePractica = {}, examen = null) {
  const hechas = practica.exercises.map((e) => { const c = exerciseCount(e, statePractica); return c.total > 0 && c.ok === c.total })
  if (examen) hechas.push(examen.status === 'done')
  const total = hechas.length, abiertas = hechas.filter(Boolean).length
  const puertas = `${abiertas} de ${total} puertas`
  const res = (tono, chip, texto = puertas) => ({ tono, chip, texto, abiertas, total })
  const tocada = Object.values(statePractica.checked || {}).some(Boolean) || (examen && examen.status !== 'none')
  if (!tocada) return res('none', 'Sin empezar', '')
  if (examen?.status === 'done') {
    if (examen.hidden) return res('progress', 'En curso', 'Falta ver el resultado')
    if (examen.pct < MIN_APROBADO) return res('progress', 'El jefe resistió')
    return abiertas === total ? res('done', 'Completa') : res('progress', 'Jefe vencido')
  }
  if (abiertas === total) return res('done', 'Completa')
  return res('progress', examen && abiertas === total - 1 ? 'Falta el jefe' : 'En curso')
}
