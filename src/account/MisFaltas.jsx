// Faltas del boletín día por día, para el alumno y su familia. Las justificadas suman igual y muestran el motivo.
// Se ve con el candado «faltas» abierto (lo controlan las reglas de Firestore).
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { fmtDay } from '../cursos/asistenciaLogic'
import { backend, anioActivo } from './store'
import { ESTADOS, detalleFaltas, fraccion } from './faltasLogic'
import { leerMarca, guardarMarca, faltasNuevas, sumaValor } from './resumenHijoLogic'

const nombre = (e) => ESTADOS.find(([id]) => id === e)?.[1]

export default function MisFaltas({ uid, onDatos }) {
  const [state, setState] = useState({ status: 'loading', dias: [], nuevas: new Set() })
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', dias: [], nuevas: new Set() })
    backend().then((b) => b.getMisFaltas(uid))
      .then(({ registros, diasEF }) => {
        if (!alive) return
        const delAnio = registros.filter((r) => r.fecha.startsWith(`${anioActivo()}-`))
        const dias = detalleFaltas(delAnio, diasEF)
        const marca = onDatos ? leerMarca(uid) : null
        const { nuevas, ultima } = onDatos ? faltasNuevas(delAnio, marca) : { nuevas: [], ultima: 0 }
        const nuevasDias = detalleFaltas(nuevas, diasEF)
        setState({ status: 'ok', dias, nuevas: new Set(nuevasDias.map((d) => `${d.cursoId}_${d.fecha}`)) })
        if (onDatos) {
          // Lo «nuevo» se calcula con la marca de la visita anterior y recién después se actualiza.
          guardarMarca(uid, Math.max(marca ?? 0, ultima))
          onDatos({ total: sumaValor(dias), dias: dias.length, nuevas: nuevasDias.length, valorNuevas: sumaValor(nuevasDias) })
        }
      })
      .catch((e) => alive && setState({ status: e?.code === 'permission-denied' ? 'cerrado' : 'error', dias: [] }))
    return () => { alive = false }
  // onDatos solo avisa: no tiene que volver a cargar las faltas.
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
                <strong>{fmtDay(d.fecha)}</strong>{state.nuevas.has(`${d.cursoId}_${d.fecha}`) && <> <span className="status-chip warn">! Nueva</span></>} · Clase: {nombre(d.clase)}{d.ef ? ` · Ed. Física: ${nombre(d.ef)}` : ''} ({fraccion(d.valor)})
                {d.reason ? <div>Motivo: {d.reason}</div> : null}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  )
}
