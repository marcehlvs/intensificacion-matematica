// Pantalla del directivo: faltas del boletín y notas finales con valoraciones (solo lectura) y la Estructura de la escuela
// (cursos, materias, docentes e inscripciones; es lo único que escribe). Esta pantalla no protege nada por sí sola: lo
// controlan las reglas de Firestore.
import { PlanillasDirectivo } from './Planillas'
import { FechasCarga } from './Pedidos'
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, useAccount, anioActivo } from './store'
import { useLoad, Status } from './common'
import EstructuraPanel from './EstructuraPanel'
import FamiliasPorAprobar from './FamiliasPorAprobar'
import CodigosPanel from './CodigosPanel'
import BoletinCurso from './BoletinCurso'
import { ParcialesDirectivo } from './Solicitudes'
import RespaldoPanel from './RespaldoPanel'
import BarraSesion from './BarraSesion'
import Indicadores from '../shared/Indicadores'
import { indicadoresFaltas, indicadoresValoracion } from './indicadoresLogic'
import { courseLabel, currentYear } from './estructuraLogic'
import { fraccion } from './faltasLogic'
import { faltasPorAlumno, resumenFaltas, notasMatriz, conteoValoraciones } from './directivoLogic'
import { riesgoPorAlumno, resumenRiesgo, LIMITE_FALTAS, LIMITE_MATERIAS } from './riesgoLogic'
import { RiesgoTabla } from './Riesgo'

const TABS_CURSO = [['riesgo', 'En riesgo'], ['faltas', 'Faltas'], ['notas', 'Notas finales'], ['parciales', 'Parciales'], ['boletin', 'Boletín']]
const TABS_GESTION = [['estructura', 'Estructura'], ['codigos', 'Códigos de ingreso'], ['familias', 'Aprobar familias'], ['fechas', 'Fechas'], ['planillas', 'Planillas'], ['respaldo', 'Respaldo']]
const BAD = 'No se pudo leer. Revisá la conexión y que las reglas estén publicadas.'

// Carga el plantel y lo que pida «load» (faltas o notas) cada vez que cambia el curso o el año.
function useCourseData(course, anio, load) {
  const [state, setState] = useState({ data: null, error: false })
  useEffect(() => {
    let alive = true
    setState({ data: null, error: false })
    ;(async () => {
      try {
        const b = await backend()
        const [plantel, extra] = await Promise.all([b.getPlantel(anio, course.id), load(b)])
        if (alive) setState({ data: { alumnos: plantel?.alumnos || [], hasPlantel: !!plantel, ...extra }, error: false })
      } catch { if (alive) setState({ data: null, error: true }) }
    })()
    return () => { alive = false }
  }, [course.id, anio]) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}

function Riesgo({ course, anio }) {
  const { data, error } = useCourseData(course, anio, async (b) => {
    const [registros, finals, periods] = await Promise.all([b.listFaltasCurso(course.id), b.listNotasFinalesCurso(course.id), b.listPeriodos()])
    return { registros, finals, periods }
  })
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!data) return <Skeleton rows={4} />
  if (!data.hasPlantel) return <Notice tone="info">Este curso todavía no tiene listado de alumnos para {anio}. Lo arma el docente en Estructura.</Notice>
  const rows = riesgoPorAlumno({ alumnos: data.alumnos, registros: data.registros, finals: data.finals, periods: data.periods, diasEF: course.diasEF || [], anio })
  return <RiesgoTabla rows={rows} resumen={resumenRiesgo(rows)} limites={{ faltas: LIMITE_FALTAS, materias: LIMITE_MATERIAS }} />
}

function Faltas({ course, anio }) {
  const { data, error } = useCourseData(course, anio, async (b) => ({ registros: await b.listFaltasCurso(course.id) }))
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!data) return <Skeleton rows={4} />
  const rows = faltasPorAlumno(data.alumnos, data.registros, course.diasEF || [], anio)
  const sum = resumenFaltas(rows)
  if (!data.hasPlantel) return <Notice tone="info">Este curso todavía no tiene listado de alumnos para {anio}. Lo arma el docente en Estructura.</Notice>
  return (
    <>
      <Indicadores titulo="Resumen de faltas del curso" items={indicadoresFaltas(sum)} />
      <p className="qpts">1.º cuatrimestre: marzo a junio; 2.º: julio a diciembre.</p>
      {(course.diasEF || []).length === 0 && <Notice tone="warn">El curso no tiene cargados los días de Educación Física: se cuenta como si no tuviera.</Notice>}
      {rows.length === 0 ? <p className="qpts">No hay alumnos inscriptos.</p> : (
        <div className="ptable-wrap" tabIndex={0} role="region" aria-label="Tabla">
          <table className="ptable">
            <thead><tr><th scope="col">Alumno</th><th scope="col">1.º cuat.</th><th scope="col">2.º cuat.</th><th scope="col">Total</th><th scope="col">Días</th><th scope="col">Presentismo</th></tr></thead>
            <tbody>
              {rows.map((r) => <tr key={r.uid}><th scope="row">{r.nombre}</th><td>{fraccion(r.t1)}</td><td>{fraccion(r.t2)}</td><td><strong>{fraccion(r.total)}</strong></td><td>{r.dias}</td><td>{r.dias ? `${String(r.presentismo).replace('.', ',')} %` : '—'}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function Notas({ course, anio }) {
  const { data, error } = useCourseData(course, anio, async (b) => {
    const [finals, periods, subjects] = await Promise.all([b.listNotasFinalesCurso(course.id), b.listPeriodos(), b.listAsignaturas()])
    return { finals, periods, subjects }
  })
  if (error) return <Notice tone="error">{BAD}</Notice>
  if (!data) return <Skeleton rows={4} />
  const { columns, rows } = notasMatriz(data.finals, data.periods, data.subjects, data.alumnos, anio)
  if (rows.length === 0) return <Notice tone="info">Todavía no hay notas finales cargadas para este curso en {anio}. Cuando cada docente cargue las suyas, aparecen acá. Las notas parciales siguen siendo del docente: se piden con permiso en la solapa «Notas parciales».</Notice>
  return (
    <>
      <p className="qpts">Calificación de cada cuatrimestre y del año, y valoración preliminar (TEA, TEP o TED). Solo lectura.</p>
      {columns.filter((c) => c.tipo === 'cuatrimestre').map((c) => {
        const n = conteoValoraciones(data.finals.filter((f) => f.cursoId === course.id), c.id)
        return <div key={c.id}><p className="qpts">{c.nombre}</p><Indicadores titulo={`Valoraciones de ${c.nombre}`} items={indicadoresValoracion(n)} /></div>
      })}
      <div className="ptable-wrap" tabIndex={0} role="region" aria-label="Tabla">
        <table className="ptable">
          <thead><tr><th scope="col">Alumno</th><th scope="col">Materia</th>{columns.map((c) => <th scope="col" key={c.id}>{c.nombre}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.uid}|${r.asignaturaId}`}>
                <th scope="row">{r.nombre}</th><td>{r.asignatura}</td>
                {columns.map((c) => {
                  const x = r.cells[c.id]
                  if (!x) return <td key={c.id}>—</td>
                  const extra = [x.valoracion, x.dic != null ? `dic. ${x.dic}` : '', x.feb != null ? `feb. ${x.feb}` : ''].filter(Boolean).join(' · ')
                  return <td key={c.id}><strong>{x.nota ?? '—'}</strong>{extra && <><br /><span className="qpts">{extra}</span></>}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default function Directivo() {
  const { user, role } = useAccount()
  const { data, error, reload } = useLoad('listCursos')
  const [cid, setCid] = useState('')
  const [anio, setAnio] = useState(anioActivo())
  const [tab, setTab] = useState('riesgo')
  if (role !== 'directivo') return <Notice tone="info">Esta pantalla es para directivos habilitados por la escuela.</Notice>
  if (!data) return <Status error={error} reload={reload} />
  const courses = data.filter((c) => c.activo !== false).sort((a, b) => a.nivel.localeCompare(b.nivel) || a.anio - b.anio || a.seccion.localeCompare(b.seccion))
  const course = courses.find((c) => c.id === cid) || courses[0]
  const enCurso = TABS_CURSO.some(([id]) => id === tab)
  const visibleTabs = enCurso ? TABS_CURSO : TABS_GESTION
  const elegirTab = (next) => { if (tab === 'estructura') reload(); setTab(next) }
  return (
    <>
      <header className="hero"><h1>Directivo</h1></header>
      <BarraSesion email={user.email} rol="Directivo" />
      <div className="narrow">
        <div className="nav-stack">
          <div className="modes" role="group" aria-label="Área del panel">
            <button type="button" aria-pressed={enCurso} className={enCurso ? 'on' : ''} onClick={() => elegirTab('riesgo')}>Seguimiento por curso</button>
            <button type="button" aria-pressed={!enCurso} className={!enCurso ? 'on' : ''} onClick={() => elegirTab('estructura')}>Gestión escolar</button>
          </div>
          <div className="tabs" role="group" aria-label="Qué mirar">
            {visibleTabs.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => elegirTab(id)}>{label}</button>)}
          </div>
        </div>
        {tab === 'estructura' ? <EstructuraPanel directivo /> : tab === 'familias' ? <FamiliasPorAprobar /> : tab === 'codigos' ? <CodigosPanel /> : tab === 'fechas' ? <FechasCarga /> : tab === 'planillas' ? <PlanillasDirectivo /> : tab === 'respaldo' ? <RespaldoPanel /> : !course ? <Notice tone="info">Todavía no hay cursos cargados. Se arman en Gestión escolar → Estructura.</Notice> : (
          <>
            <label className="field"><span>Curso</span>
              <select value={course.id} onChange={(e) => setCid(e.target.value)}>{courses.map((c) => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}</select>
            </label>
            {tab !== 'boletin' && (
              <label className="field"><span>Ciclo lectivo</span>
                <input type="number" min="2020" max="2100" value={anio} onChange={(e) => setAnio(e.target.value)} />
              </label>
            )}
            {tab === 'boletin' ? <BoletinCurso key={`b-${course.id}`} course={course} /> : tab === 'parciales' ? (/^20\d{2}$/.test(anio) && <ParcialesDirectivo key={`p-${course.id}-${anio}`} course={course} anio={anio} />) : /^20\d{2}$/.test(anio) && (tab === 'riesgo' ? <Riesgo key={`r-${course.id}-${anio}`} course={course} anio={anio} /> : tab === 'faltas' ? <Faltas key={`f-${course.id}-${anio}`} course={course} anio={anio} /> : <Notas key={`n-${course.id}-${anio}`} course={course} anio={anio} />)}
          </>
        )}
      </div>
    </>
  )
}
