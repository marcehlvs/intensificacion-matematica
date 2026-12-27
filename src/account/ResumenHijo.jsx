// Resumen de un hijo, arriba de su pantalla de familia: faltas del año, faltas nuevas desde la última visita y materias con
// notas visibles. Los números llegan de MisFaltas y del mini boletín (onDatos): no hay lecturas extra.
import Indicadores from '../shared/Indicadores'
import { fraccion } from './faltasLogic'

export default function ResumenHijo({ nombre, faltas, notas: mini }) {
  // Solo se cuenta lo que se pudo leer: cerrado, con error o sin curso no es «0 materias».
  const notas = mini && (mini.status === 'ok' || mini.status === 'empty') ? mini : null
  if (!faltas && !notas) return null
  const items = []
  if (faltas) {
    items.push({ valor: fraccion(faltas.total), rotulo: 'faltas en el año', tono: '' })
    items.push({ valor: faltas.nuevas, rotulo: faltas.nuevas === 1 ? 'día con faltas nuevo' : 'días con faltas nuevos', tono: faltas.nuevas ? 'warn' : 'ok' })
  }
  if (notas) items.push({ valor: notas.materias, rotulo: notas.materias === 1 ? 'materia con notas visibles' : 'materias con notas visibles', tono: notas.materias ? 'ok' : '' })
  return (
    <section aria-label={`Resumen de ${nombre}`}>
      <Indicadores titulo={`Resumen de ${nombre}`} items={items} />
      {faltas?.nuevas > 0 && <p className="qpts">Desde tu última visita preceptoría registró {faltas.nuevas} {faltas.nuevas === 1 ? 'día con faltas' : 'días con faltas'} ({fraccion(faltas.valorNuevas)} en total). Están marcados abajo, en «Faltas del boletín».</p>}
      {notas && notas.materias === 0 && <p className="qpts">Cada docente decide cuándo mostrar las notas de su materia.</p>}
    </section>
  )
}
