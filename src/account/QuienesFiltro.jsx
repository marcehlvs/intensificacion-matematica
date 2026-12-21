// Filtro «Quiénes» (Intensifican / Todo el curso / Sin ingresar) y el resumen de intensificación de un curso.
import { QUIENES, textoPlanillas } from './intensificanLogic'

export function QuienesFiltro({ value, onChange }) {
  return (
    <div className="modes no-print" role="group" aria-label="Quiénes">
      {QUIENES.map((q) => <button key={q.id} type="button" aria-pressed={q.id === value} className={q.id === value ? 'on' : ''} onClick={() => onChange(q.id)}>{q.label}</button>)}
    </div>
  )
}

// «Intensifican» (habilitados o que deben Matemática), cuántos ya ingresaron, avance promedio y estado de las planillas.
export function ResumenIntensificacion({ titulo, total, ingresaron, avance, planillas }) {
  return (
    <p className="qpts resumen-int" role="status">
      <strong>{titulo}</strong> · {total} {total === 1 ? 'intensifica' : 'intensifican'} · {ingresaron} {ingresaron === 1 ? 'ingresó' : 'ingresaron'}
      {avance != null && <> · avance promedio {avance} %</>}
      {planillas && <><br />Planilla: {textoPlanillas(planillas)}</>}
    </p>
  )
}
