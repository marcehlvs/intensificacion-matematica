// Boletín oficial publicado, para el alumno (Mis notas) y la familia (de cada hijo): la copia que guardó el preceptor al
// publicar, con la hoja del curso. No hay nada que ver hasta que el preceptor publica y la escuela abre el candado
// «boletinEscuela»; las reglas de Firestore lo controlan, esta pantalla solo lo explica.
import Skeleton from '../shared/Skeleton'
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import { BoletinSheet, usePrint } from '../cursos/Boletin'
import { backend, anioActivo } from './store'
import { currentYear } from './estructuraLogic'

export default function BoletinPublicado({ uid, nombre }) {
  const [anio, setAnio] = useState(anioActivo())
  const [state, setState] = useState({ status: 'loading', hoja: null })
  const [version, setVersion] = useState(0)
  const [print, portal] = usePrint()
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', hoja: null })
    backend().then((b) => b.getBoletinPublicado(uid, anio))
      .then((hoja) => alive && setState({ status: hoja ? 'ok' : 'vacio', hoja }))
      // Sin publicar (o con el candado cerrado) las reglas responden «permiso denegado»: no es un error de conexión.
      .catch((e) => alive && setState({ status: e?.code === 'permission-denied' ? 'vacio' : 'error', hoja: null }))
    return () => { alive = false }
  }, [uid, anio, version])
  const years = [anioActivo(), String(Number(anioActivo()) - 1)]
  return (
    <section aria-label="Boletín oficial">
      <h2 className="h2">Boletín oficial</h2>
      <label className="field"><span>Ciclo lectivo</span>
        <select value={anio} onChange={(e) => setAnio(e.target.value)}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
      </label>
      {state.status === 'loading' && <Skeleton rows={4} />}
      {state.status === 'error' && (
        <Notice tone="error">No se pudo leer el boletín. Revisá la conexión. <button type="button" className="link" onClick={() => setVersion((v) => v + 1)}>Reintentar</button></Notice>
      )}
      {state.status === 'vacio' && <Notice tone="info">El boletín de {anio} todavía no está publicado. Cuando la escuela lo publique, lo vas a ver acá.</Notice>}
      {state.status === 'ok' && (
        <>
          <div className="bol-scroll" role="region" aria-label={`Boletín de ${nombre || 'alumno'} ${anio}`} tabIndex={0}><BoletinSheet b={state.hoja} /></div>
          <button type="button" className="btn small" onClick={() => print(`Boletín ${nombre || ''} ${anio}`.trim(), [state.hoja])}>Imprimir o guardar como PDF</button>
        </>
      )}
      {portal}
    </section>
  )
}
