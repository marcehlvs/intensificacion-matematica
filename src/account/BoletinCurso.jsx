// Boletín oficial del curso (preceptor y directivo): vista previa de la hoja de cada alumno con todas sus materias,
// impresión y publicación por curso y año (publicación del boletín). Solo entra lo que el preceptor aprobó. Esta pantalla no
// protege nada por sí sola: lo controlan las reglas de Firestore. Al publicar se guarda una copia por alumno (`boletinesPublicados`): la leen el alumno y su familia
// cuando el candado «boletinEscuela» está abierto, y quedan congeladas hasta que se publique de nuevo.
import { useEffect, useMemo, useState } from 'react'
import Notice from '../shared/Notice'
import Skeleton from '../shared/Skeleton'
import { backend, anioActivo } from './store'
import { registrar } from './historial'
import { BoletinSheet, usePrint } from '../cursos/Boletin'
import { courseLabel, currentYear } from './estructuraLogic'
import { boletinCurso, idsBoletin, avisoPublicar, hojasBoletin, copiasPublicables, seleccionInicial } from './boletinOficialLogic'

const BAD = 'No se pudo leer. Revisá la conexión y que las reglas estén publicadas.'

export default function BoletinCurso({ course }) {
  const [anio, setAnio] = useState(anioActivo())
  const [state, setState] = useState({ data: undefined, error: false })
  const [version, setVersion] = useState(0)
  const [open, setOpen] = useState(null)
  const [marcados, setMarcados] = useState(null) // null = la selección inicial
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [print, portal] = usePrint()
  const valid = /^20\d{2}$/.test(anio)

  useEffect(() => {
    let alive = true
    setState({ data: undefined, error: false }); setOpen(null); setMarcados(null)
    if (!valid) return undefined
    ;(async () => {
      try {
        const b = await backend()
        const plantel = await b.getPlantel(anio, course.id)
        const alumnos = plantel?.alumnos || []
        const materias = plantel?.materias || []
        const ids = alumnos.length && materias.length ? idsBoletin({ anio, cursoId: course.id, materias, alumnos }) : []
        const [finals, faltas, school, calendar, publicacion] = await Promise.all([
          ids.length ? b.getNotasFinalesSeguras(ids) : {},
          b.listFaltasCurso(course.id), b.getSchool(), b.getCalendar(anio), b.getBoletinPublicacion(anio, course.id),
        ])
        const copiados = alumnos.length ? await b.getCopiasBoletin(anio, course.id, alumnos.map((a) => a.uid)) : []
        if (alive) setState({ data: { plantel, alumnos, materias, finals, faltas, school, calendar, publicacion, copiados }, error: false })
      } catch { if (alive) setState({ data: undefined, error: true }) }
    })()
    return () => { alive = false }
  }, [course.id, anio, version]) // eslint-disable-line react-hooks/exhaustive-deps

  const boletin = useMemo(() => {
    const d = state.data
    return d ? boletinCurso({ anio, cursoId: course.id, alumnos: d.alumnos, materias: d.materias, finals: d.finals, faltas: d.faltas, diasEF: course.diasEF || [], calendar: d.calendar }) : null
  }, [state.data, anio, course.id, course.diasEF])
  const hojas = useMemo(() => (boletin ? hojasBoletin({ boletin, curso: course, school: state.data.school }) : []), [boletin, course, state.data])

  const publish = async (value) => {
    setBusy(true); setNote(null)
    try {
      const b = await backend()
      const elegidas = copiasPublicables({ boletin, curso: course, school: state.data.school }).filter((c) => seleccion.includes(c.uid))
      if (value) await b.publicarBoletinCurso(anio, course.id, elegidas, state.data.copiados.filter((uid) => !seleccion.includes(uid)))
      else await b.setBoletinPublicacion(anio, course.id, false)
      registrar(value ? 'boletin.publicado' : 'boletin.despublicado', `${courseLabel(course)} · ${anio}`, value ? `${elegidas.length} copias` : '')
      setNote({ tone: 'success', text: value ? `Boletines publicados: ${elegidas.length} de ${boletin.alumnos.length}.` : 'Boletín despublicado: alumnos y familias dejan de verlo.' })
      setVersion((v) => v + 1)
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas publicadas.' }) }
    setBusy(false)
  }

  const field = (
    <label className="field"><span>Ciclo lectivo</span>
      <input type="number" min="2020" max="2100" value={anio} onChange={(e) => setAnio(e.target.value)} />
    </label>
  )
  if (state.error) return <>{field}<Notice tone="error">{BAD}</Notice></>
  if (!valid) return field
  if (!state.data) return <>{field}<Skeleton rows={4} /></>
  const { plantel, publicacion, copiados } = state.data
  if (!plantel) return <>{field}<Notice tone="info">Este curso todavía no tiene listado de alumnos para {anio}. Lo arma el docente en Estructura.</Notice></>
  const aviso = avisoPublicar(boletin)
  const publicado = !!publicacion?.publicado
  const seleccion = marcados ?? seleccionInicial(boletin.alumnos, copiados)
  const marcar = (uid, si) => setMarcados(si ? [...seleccion, uid] : seleccion.filter((u) => u !== uid))
  const todos = boletin.alumnos.length > 0 && boletin.alumnos.every((a) => seleccion.includes(a.uid))

  return (
    <>
      {field}
      <p className="qpts">{courseLabel(course)} · {boletin.alumnos.length} alumnos · {boletin.materias} materias. Solo entra al boletín lo que aprobó el preceptor. Al publicar, cada alumno y su familia ven su copia (cuando el candado «boletinEscuela» esté abierto); si cambian notas, publicá de nuevo para actualizarla.</p>
      <p className="qpts">Estado: <strong>{publicado ? 'Publicado' : 'No publicado'}</strong>. Notas aprobadas: {boletin.resumen.aprobadas}.</p>
      {aviso && <Notice tone="warn">{aviso}</Notice>}
      {!state.data.school?.school && <Notice tone="info">Falta completar el nombre de la escuela y el distrito en Estructura («Datos de la escuela para el boletín»).</Notice>}
      {(course.diasEF || []).length === 0 && <Notice tone="warn">El curso no tiene cargados los días de Educación Física: se cuenta como si no tuviera.</Notice>}
      <div className="att-actions">
        <button type="button" className="btn small" disabled={busy || !seleccion.length || !boletin.materias} onClick={() => publish(true)}>{busy ? 'Guardando…' : `Publicar ${course.anio}.º año «${course.seccion}» (${seleccion.length})`}</button>{' '}
        {publicado && <><button type="button" className="btn small ghost" disabled={busy} onClick={() => publish(false)}>Despublicar</button>{' '}</>}
        <button type="button" className="btn small ghost" disabled={!hojas.length || !boletin.materias} onClick={() => print(`Boletines ${courseLabel(course)} ${anio}`, hojas)}>Imprimir todos ({hojas.length})</button>
      </div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {hojas.length > 0 && (
        <label className="bol-check"><input type="checkbox" checked={todos} onChange={(e) => setMarcados(e.target.checked ? boletin.alumnos.map((x) => x.uid) : [])} /> Marcar todos</label>
      )}
      <p className="qpts">Se publican solo los tildados. Si destildás uno ya publicado y volvés a publicar, ese alumno deja de verlo.</p>
      <ul className="slist att-list">
        {hojas.map((h, i) => {
          const a = boletin.alumnos[i]
          return (
            <li key={a.uid} className="bol-item">
              <div className="bol-item-head">
                <label className="bol-check"><input type="checkbox" checked={seleccion.includes(a.uid)} onChange={(e) => marcar(a.uid, e.target.checked)} /> {a.nombre}</label>
                {publicado && copiados.includes(a.uid) && <span className="status-chip ok">Publicado</span>}
                <span className="qpts">{a.conteo.aprobadas} aprobadas{a.conteo.pendientes ? ` · ${a.conteo.pendientes} sin aprobar` : ''}</span>
                <button type="button" className="btn small ghost" aria-expanded={open === a.uid} onClick={() => setOpen(open === a.uid ? null : a.uid)}>{open === a.uid ? 'Ocultar' : 'Ver boletín'}</button>
              </div>
              {open === a.uid && (
                <>
                  <div className="bol-scroll" role="region" aria-label={`Boletín de ${a.nombre}`} tabIndex={0}><BoletinSheet b={h} /></div>
                  <div className="att-actions"><button type="button" className="btn small" onClick={() => print(`Boletín ${a.nombre} ${anio}`, [h])}>Imprimir o guardar como PDF</button></div>
                </>
              )}
            </li>
          )
        })}
      </ul>
      {portal}
    </>
  )
}
