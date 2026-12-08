// «Mis notas»: el mini boletín del alumno (y, con otro uid, de cada hijo de una familia). Muestra la nota final y la
// valoración de cada materia que el docente autorizó y, si lo marcó, las parciales y las faltas. Es informativo: no reemplaza al boletín oficial.
// Esta pantalla solo refleja lo que dejan leer las reglas de Firestore (candado «miniBoletin» + autorización del docente).
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Empty from '../shared/Empty'
import { backend, useAccount } from './store'
import { currentYear } from './estructuraLogic'
import { idsNotasFinales, idsParciales, resumenId, miniRows, rowHasData } from './miniBoletinLogic'
import BoletinPublicado from './BoletinPublicado'

const denied = (e) => e?.code === 'permission-denied'

// Carga y arma las filas. Estados: loading | closed (candado cerrado) | nocurso | empty | ok | error.
function useMini(uid, anio) {
  const [state, setState] = useState({ status: 'loading', rows: [] })
  useEffect(() => {
    let alive = true
    setState({ status: 'loading', rows: [] })
    ;(async () => {
      try {
        const b = await backend()
        const insc = await b.getMisInscripciones(uid, anio)
        if (!insc.length) return alive && setState({ status: 'nocurso', rows: [] })
        const cursoId = insc[0].cursoId
        let minis
        try { minis = await b.listMinisVisibles(anio, cursoId) } catch (e) { if (denied(e)) return alive && setState({ status: 'closed', rows: [] }); throw e }
        if (!minis.length) return alive && setState({ status: 'empty', rows: [] })
        const asig = minis.map((m) => m.asignaturaId)
        const con = (campo) => minis.filter((m) => m[campo]).map((m) => m.asignaturaId)
        const [finals, resumenes, parciales, subjects] = await Promise.all([
          b.getNotasFinalesSeguras(idsNotasFinales(anio, cursoId, asig, uid)),
          b.getResumenesSeguros(con('asistencia').map((a) => resumenId(anio, cursoId, a, uid))),
          b.getParcialesSeguras(idsParciales(anio, cursoId, con('parciales'), uid)),
          b.listAsignaturas(),
        ])
        const nombres = Object.fromEntries(subjects.map((s) => [s.id, s.nombre]))
        const rows = miniRows({ anio, cursoId, uid, minis, nombres, finals, resumenes, parciales })
        if (alive) setState({ status: 'ok', rows })
      } catch { if (alive) setState({ status: 'error', rows: [] }) }
    })()
    return () => { alive = false }
  }, [uid, anio])
  return state
}

export function MiniBoletinView({ uid, anio = currentYear() }) {
  const { status, rows } = useMini(uid, anio)
  if (status === 'loading') return <p role="status">Cargando…</p>
  if (status === 'error') return <Notice tone="error">No se pudo leer. Revisá la conexión e intentá de nuevo.</Notice>
  if (status === 'closed') return <Notice tone="info">El mini boletín todavía no está disponible.</Notice>
  if (status === 'nocurso') return <Notice tone="info">Todavía no figurás inscripto en un curso de {anio}. Si ya empezaron las clases, avisale a la escuela.</Notice>
  if (status === 'empty') return <Empty title="Todavía no hay notas para ver">Cada docente decide cuándo mostrar las notas de su materia. Cuando lo haga, van a aparecer acá.</Empty>
  return (
    <>
      <p className="qpts">Es un resumen informativo de cada materia: no reemplaza al boletín oficial de la escuela. Las notas pueden cambiar hasta que el preceptor las revise.</p>
      {rows.map((r) => (
        <article key={r.asignaturaId} className="card">
          <h3 className="h3">{r.nombre}</h3>
          {!rowHasData(r) ? <p>Todavía no hay nada cargado en esta materia.</p> : (
            <dl className="mini-grid">
              {r.cuatrimestres.map((t) => (
                <div key={t.nombre}>
                  <dt>{t.nombre}</dt>
                  <dd>{t.cargada ? <>{t.nota ? <strong>{t.nota}</strong> : 'Sin nota'}{t.valoracion ? ` · ${t.valoracion}` : ''}{t.aprobada ? <span className="status-chip"> Revisada</span> : null}</> : 'Sin cargar'}{t.parciales ? <div>Parciales: {t.parciales}</div> : null}</dd>
                </div>
              ))}
              {r.anual && <div><dt>Año</dt><dd><strong>{r.anual}</strong></dd></div>}
              {r.verAsistencia && (
                <div>
                  <dt>Faltas de esta materia</dt>
                  <dd>{r.faltas ? `1.º cuatrimestre: ${r.faltas.c1} · 2.º cuatrimestre: ${r.faltas.c2} · Total: ${r.faltas.total}` : 'Sin registro'}</dd>
                </div>
              )}
            </dl>
          )}
        </article>
      ))}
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
      <BoletinPublicado uid={user.uid} />
    </>
  )
}
