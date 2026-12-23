// Faltas del boletín día por día, para el alumno y su familia. Las justificadas suman igual y muestran el motivo.
// Se ve con el candado «faltas» abierto (lo controlan las reglas de Firestore).
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { fmtDay } from '../cursos/asistenciaLogic'
import { backend, anioActivo } from './store'
import { ESTADOS, detalleFaltas, fraccion } from './faltasLogic'

const nombre = (e) => ESTADOS.find(([id]) => id === e)?.[1]

export default function MisFaltas({ uid }) {
  const [state, setState] = useState({ status: 'loading', dias: [] })
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', dias: [] })
    backend().then((b) => b.getMisFaltas(uid))
      .then(({ registros, diasEF }) => alive && setState({ status: 'ok', dias: detalleFaltas(registros.filter((r) => r.fecha.startsWith(`${anioActivo()}-`)), diasEF) }))
      .catch((e) => alive && setState({ status: e?.code === 'permission-denied' ? 'cerrado' : 'error', dias: [] }))
    return () => { alive = false }
  }, [uid])
  const total = state.dias.reduce((s, d) => s + d.valor, 0)
  return (
    <section aria-label="Faltas del boletín">
      <h2 className="h2">Faltas del boletín {anioActivo()}</h2>
      <p className="qpts">Las registra preceptoría, día por día. Se cuentan aparte de las inasistencias de cada materia.</p>
      {state.status === 'loading' && <Skeleton rows={2} />}
      {state.status === 'error' && <Notice tone="error">No se pudieron leer las faltas. Revisá la conexión.</Notice>}
      {state.status === 'cerrado' && <Notice tone="info">El detalle de faltas todavía no está disponible.</Notice>}
      {state.status === 'ok' && (!state.dias.length ? <p>Preceptoría todavía no registró faltas.</p> : (
        <article className="card">
          <p><strong>Total: {fraccion(total)}</strong></p>
          <ul>
            {state.dias.map((d) => (
              <li key={`${d.cursoId}_${d.fecha}`}>
                <strong>{fmtDay(d.fecha)}</strong> · Clase: {nombre(d.clase)}{d.ef ? ` · Ed. Física: ${nombre(d.ef)}` : ''} ({fraccion(d.valor)})
                {d.reason ? <div>Motivo: {d.reason}</div> : null}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  )
}
