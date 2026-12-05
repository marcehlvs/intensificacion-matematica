// Actividades del curso: enlaces a las otras apps. El docente elige cuáles se muestran en cada curso.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { useAccount, backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { ACTIVIDADES } from './actividadesData'
import { activitiesFor, idsFor, toggleActivity } from './actividadesLogic'

const Card = ({ a, children }) => (
  <article className="card">
    <h3 className="h3">{a.title}</h3>
    <p>{a.text}</p>
    <div className="att-actions">
      <a className="btn small" href={a.url} target="_blank" rel="noopener noreferrer">Abrir<span className="sr-only"> {a.title} (pestaña nueva)</span></a>
      {children}
    </div>
  </article>
)

export default function Actividades({ curso }) {
  const { teacher } = useAccount()
  const { data, error, reload } = useLoad('getActivities')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!data) return <div className="narrow"><Status error={error} reload={reload} /></div>

  const shown = activitiesFor(data, curso.id)
  const others = ACTIVIDADES.filter((a) => !shown.includes(a))
  const toggle = async (id) => {
    setBusy(true)
    setFailed(false)
    try {
      await (await backend()).saveActivities({ ...data, [curso.id]: toggleActivity(data, curso.id, id) })
      reload()
    } catch { setFailed(true) }
    setBusy(false)
  }
  const button = (a) => teacher && (
    <button type="button" className="btn small ghost" disabled={busy} onClick={() => toggle(a.id)}>
      {idsFor(data, curso.id).includes(a.id) ? 'Quitar del curso' : 'Agregar al curso'}
    </button>
  )
  return (
    <div className="narrow">
      <p className="qpts">Se abren en otra pestaña. Lo que se resuelve ahí no queda registrado en este sitio.</p>
      {failed && <Notice tone="error">No se pudo guardar. Revisá la conexión y las reglas.</Notice>}
      {shown.length === 0 && <p className="qpts">Todavía no hay actividades para este curso.</p>}
      {shown.map((a) => <Card key={a.id} a={a}>{button(a)}</Card>)}
      {teacher && others.length > 0 && (
        <details className="card att-cov">
          <summary>Otras actividades ({others.length})</summary>
          {others.map((a) => <Card key={a.id} a={a}>{button(a)}</Card>)}
        </details>
      )}
    </div>
  )
}
