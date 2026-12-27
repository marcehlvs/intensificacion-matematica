// «Mis notas»: el mini boletín del alumno (y, con otro uid, de cada hijo de una familia). Muestra, de cada materia, lo
// que el docente marcó: nota final y valoración, parciales y faltas, cada cosa por separado. Es informativo: no reemplaza al boletín oficial.
// Esta pantalla solo refleja lo que dejan leer las reglas de Firestore (candado «miniBoletin» + autorización del docente).
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Empty from '../shared/Empty'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount, anioActivo } from './store'
import { currentYear, isPartial, cursaMateria } from './estructuraLogic'
import { idsNotasFinales, idsParciales, resumenId, miniRows, rowHasData, flagsMini, resumenFila } from './miniBoletinLogic'
import BoletinPublicado from './BoletinPublicado'
import MisFaltas from './MisFaltas'

const denied = (e) => e?.code === 'permission-denied'

// Carga y arma las filas. Estados: loading | closed (candado cerrado) | nocurso | empty | ok | error.
export function useMini(uid, anio) {
  const [state, setState] = useState({ status: 'loading', rows: [] })
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', rows: [] })
    ;(async () => {
      try {
        const b = await backend()
        const insc = await b.getMisInscripciones(uid, anio)
        if (!insc.length) return alive && setState({ status: 'nocurso', rows: [] })
        const ordenadas = [...insc].sort((a, x) => Number(isPartial(a)) - Number(isPartial(x)))
        let porCurso
        try {
          porCurso = await Promise.all(ordenadas.map(async (e) => {
            const all = await b.listMinisVisibles(anio, e.cursoId)
            return { insc: e, minis: all.filter((m) => cursaMateria(e, m.asignaturaId)) }
          }))
        } catch (e) { if (denied(e)) return alive && setState({ status: 'closed', rows: [] }); throw e }
        const activos = porCurso.filter((x) => x.minis.length > 0)
        if (!activos.length) return alive && setState({ status: 'empty', rows: [] })
        const subjects = await b.listAsignaturas()
        const nombres = Object.fromEntries(subjects.map((s) => [s.id, s.nombre]))
        const bloques = await Promise.all(activos.map(async ({ insc: e, minis }) => {
          const asig = minis.map((m) => m.asignaturaId)
          const con = (campo) => minis.filter((m) => flagsMini(m)[campo]).map((m) => m.asignaturaId)
          const idsEval = idsParciales(anio, e.cursoId, con('parciales'), '').map((id) => id.slice(0, -1))
          const [finals, resumenes, parciales, preliminares, evaluaciones] = await Promise.all([
            b.getNotasFinalesSeguras(idsNotasFinales(anio, e.cursoId, con('final'), uid)),
            b.getResumenesSeguros(con('asistencia').map((a) => resumenId(anio, e.cursoId, a, uid))),
            b.getParcialesSeguras(idsParciales(anio, e.cursoId, con('parciales'), uid)),
            b.getPreliminaresSeguras(idsParciales(anio, e.cursoId, con('valoracion'), uid)),
            b.getEvaluacionesSeguras(idsEval),
          ])
          return miniRows({ anio, cursoId: e.cursoId, uid, minis, nombres, finals, resumenes, parciales, preliminares, evaluaciones })
            .map((r) => ({ ...r, key: `${e.cursoId}_${r.asignaturaId}`, nombre: isPartial(e) ? `${r.nombre} (recursada)` : r.nombre }))
        }))
        if (alive) setState({ status: 'ok', rows: bloques.flat() })
      } catch { if (alive) setState({ status: 'error', rows: [] }) }
    })()
    return () => { alive = false }
  }, [uid, anio])
  return state
}

// Una materia de la lista: cerrada muestra el resumen; al tocarla, el detalle. Sin nada cargado no se despliega.
export function Materia({ r, abierta }) {
  if (!rowHasData(r)) return <li className="materia"><div className="materia-fila"><h3>{r.nombre}</h3><p>Todavía no hay nada cargado.</p></div></li>
  return (
    <li className="materia">
      <details open={abierta}>
        <summary className="materia-fila">
          <h3>{r.nombre}</h3>
          <span className="materia-datos">
            {resumenFila(r).map((d) => <span key={d.rotulo}><small>{d.rotulo}</small> <strong className={`boletin-val ${d.tono}`}>{d.valor}</strong></span>)}
          </span>
        </summary>
        <div className="boletin">
          {(r.verValoracion || r.verFinal || r.verParciales) && r.cuatrimestres.map((t) => (
            <section key={t.nombre} aria-label={`${r.nombre}, ${t.nombre}`}>
              <div className="boletin-head">
                <h4>{t.nombre}</h4>
                {r.verValoracion && (
                  <span className={`boletin-val ${t.valoracion.slice(0, 3).toLowerCase()}`}>
                    Valoración preliminar: <strong>{t.valoracion || 'sin cargar'}</strong>
                  </span>
                )}
              </div>
              {r.verParciales && (t.detalle.length ? (
                <ul className="boletin-notas">
                  {t.detalle.map((d) => <li key={d.col}><span>{d.rotulo}</span> <strong>{d.nota}</strong></li>)}
                </ul>
              ) : <p className="boletin-vacio">Parciales: sin cargar</p>)}
              {r.verFinal && (
                <p className="boletin-final">
                  <span>Nota final</span> {t.nota ? <strong>{t.nota}</strong> : <em>Sin cargar</em>}
                  {t.aprobada ? <span className="status-chip ok">Revisada</span> : null}
                </p>
              )}
            </section>
          ))}
          {r.anual && <p className="boletin-final"><span>Año</span> <strong>{r.anual}</strong></p>}
          {r.verAsistencia && (
            <section aria-label={`Asistencia a ${r.nombre}`}>
              <div className="boletin-head"><h4>Inasistencias a clases de esta materia</h4></div>
              <p className="boletin-vacio">Las registra el docente. No son las faltas del boletín.</p>
              {r.faltas ? (
                <ul className="boletin-notas faltas">
                  <li><span>1.º cuatrim.</span> <strong>{r.faltas.c1}</strong></li>
                  <li><span>2.º cuatrim.</span> <strong>{r.faltas.c2}</strong></li>
                  <li><span>Total</span> <strong>{r.faltas.total}</strong></li>
                </ul>
              ) : <p className="boletin-vacio">Sin registro</p>}
            </section>
          )}
        </div>
      </details>
    </li>
  )
}

// «nombre» llega desde la pantalla de la familia: los avisos hablan del hijo o la hija, no de quien lee.
export function MiniBoletinView({ uid, nombre, anio = anioActivo(), onDatos }) {
  const { status, rows } = useMini(uid, anio)
  // Avisa cuántas materias ya muestran notas (lo usa el resumen de la familia); no vuelve a leer nada.
  useEffect(() => { if (status !== 'loading') onDatos?.({ status, materias: rows.length }) }, [status, rows.length]) // eslint-disable-line react-hooks/exhaustive-deps
  if (status === 'loading') return <Skeleton rows={3} />
  if (status === 'error') return <Notice tone="error">No se pudo leer. Revisá la conexión e intentá de nuevo.</Notice>
  if (status === 'closed') return <Notice tone="info">El mini boletín todavía no está disponible.</Notice>
  if (status === 'nocurso') return <Notice tone="info">{nombre ? `${nombre} todavía no figura` : 'Todavía no figurás'} en ningún curso de {anio}. Si ya empezaron las clases, avisale a la escuela.</Notice>
  if (status === 'empty') return <Empty title="Todavía no hay notas para ver">Cada docente decide cuándo mostrar las notas de su materia. Cuando lo haga, van a aparecer acá.</Empty>
  return (
    <>
      <p className="qpts">Es un resumen informativo de cada materia: no reemplaza al boletín oficial de la escuela. Las notas pueden cambiar hasta que el preceptor las revise.</p>
      <ul className="card materias">
        {rows.map((r) => <Materia key={r.key || r.asignaturaId} r={r} abierta={rows.length === 1} />)}
      </ul>
    </>
  )
}

export default function MisNotas() {
  const { user } = useAccount()
  if (!user) return <Notice tone="info">Ingresá con tu cuenta para ver tus notas.</Notice>
  return (
    <>
      <header className="hero"><h1>Mis notas</h1></header>
      <MiniBoletinView uid={user.uid} />
      <MisFaltas uid={user.uid} />
      <BoletinPublicado uid={user.uid} />
    </>
  )
}
