// Pantalla de copia de seguridad al cierre de cada cuatrimestre o ciclo lectivo (administrador y directivo).
// Solo lectura: junta notas y faltas del circuito oficial y permite descargarlas en CSV (para Excel) y en JSON completo.
import { useEffect, useMemo, useState } from 'react'
import Notice from '../shared/Notice'
import { backend, anioActivo } from './store'
import { downloadCsv, downloadJson } from './common'
import { courseLabel, currentYear } from './estructuraLogic'
import {
  filtrarRespaldo, resumenRespaldo, planillaNotasCsv, planillaFaltasResumenCsv,
  planillaFaltasDetalleCsv, armarJsonRespaldo, nombreArchivoRespaldo,
} from './respaldoEscolarLogic'

export default function RespaldoPanel({ admin = false }) {
  const [anio, setAnio] = useState(anioActivo())
  const [cursoId, setCursoId] = useState('')
  const [state, setState] = useState({ raw: null, loading: false, error: false })
  const [note, setNote] = useState(null)
  const validYear = /^20\d{2}$/.test(anio)

  const cargar = async () => {
    if (!validYear) return
    setState({ raw: null, loading: true, error: false })
    setNote(null)
    try {
      const raw = await (await backend()).exportarRespaldoEscolar(anio, { incluirParciales: admin })
      setState({ raw, loading: false, error: false })
    } catch {
      setState({ raw: null, loading: false, error: true })
    }
  }

  useEffect(() => { setState({ raw: null, loading: false, error: false }); setCursoId(''); setNote(null) }, [anio])

  const pack = useMemo(() => (state.raw ? filtrarRespaldo(state.raw, cursoId) : null), [state.raw, cursoId])
  const sum = useMemo(() => (pack ? resumenRespaldo(pack) : null), [pack])
  const cursos = useMemo(() => (state.raw ? filtrarRespaldo(state.raw, '').cursos : []), [state.raw])

  const bajar = (tipo) => {
    if (!pack) return
    if (tipo === 'notas') {
      const rows = planillaNotasCsv(pack)
      downloadCsv(nombreArchivoRespaldo('notas', anio, cursoId, 'csv'), rows)
      setNote({ tone: 'success', text: `Descargada la planilla de notas (${rows.length - 1} filas).` })
    } else if (tipo === 'faltas') {
      const rows = planillaFaltasResumenCsv(pack)
      downloadCsv(nombreArchivoRespaldo('asistencia-resumen', anio, cursoId, 'csv'), rows)
      setNote({ tone: 'success', text: `Descargado el resumen de asistencia (${rows.length - 1} alumnos).` })
    } else if (tipo === 'detalle') {
      const rows = planillaFaltasDetalleCsv(pack)
      downloadCsv(nombreArchivoRespaldo('asistencia-diaria', anio, cursoId, 'csv'), rows)
      setNote({ tone: 'success', text: `Descargado el detalle diario de asistencia (${rows.length - 1} registros).` })
    } else {
      downloadJson(nombreArchivoRespaldo('respaldo-escolar', anio, cursoId, 'json'), armarJsonRespaldo(pack))
      setNote({ tone: 'success', text: 'Descargada la copia de seguridad completa (JSON).' })
    }
  }

  return (
    <section aria-label="Copia de seguridad de notas y faltas">
      <p className="qpts">Guardá una copia de seguridad al cerrar cada cuatrimestre o el año: descargás las planillas CSV (se abren en Excel) y un archivo JSON completo con notas, faltas, boletines publicados y planillas de intensificación.{admin ? ' Como administrador, incluye también las notas parciales cargadas por cada docente.' : ' Incluye las notas finales, valoraciones y asistencias oficiales de la escuela.'}</p>
      <div className="card fields">
        <label className="field"><span>Ciclo lectivo</span>
          <input type="number" min="2020" max="2100" value={anio} onChange={(e) => setAnio(e.target.value)} />
        </label>
        {!validYear && <Notice tone="error">Escribí un año de cuatro cifras (por ejemplo {currentYear()}).</Notice>}
        <div>
          <button type="button" className="btn small" disabled={!validYear || state.loading} onClick={cargar}>
            {state.loading ? 'Reuniendo datos…' : state.raw ? `Volver a leer datos de ${anio}` : `Preparar copia de ${anio}`}
          </button>
        </div>
      </div>

      {state.error && <Notice tone="error">No se pudieron reunir los datos. Revisá la conexión y que las reglas estén publicadas.</Notice>}

      {pack && sum && (
        <div className="card fields">
          <label className="field"><span>Alcance de la descarga</span>
            <select value={cursoId} onChange={(e) => { setCursoId(e.target.value); setNote(null) }}>
              <option value="">Toda la escuela ({cursos.length} {cursos.length === 1 ? 'curso' : 'cursos'})</option>
              {cursos.map((c) => <option key={c.id} value={c.id}>{courseLabel(c)}</option>)}
            </select>
          </label>
          <p className="qpts" role="status">
            <strong>{sum.cursos}</strong> {sum.cursos === 1 ? 'curso' : 'cursos'} · <strong>{sum.alumnos}</strong> {sum.alumnos === 1 ? 'alumno' : 'alumnos'} en plantel · <strong>{sum.notasFinales}</strong> notas finales ({sum.notasAprobadas} aprobadas){admin ? ` · ${sum.parciales} registros con parciales` : ''} · <strong>{sum.faltasBoletin}</strong> registros de asistencia del boletín · <strong>{sum.faltasMateria}</strong> faltas por materia · <strong>{sum.boletinesPublicados}</strong> copias de boletín publicadas · <strong>{sum.planillas}</strong> planillas de intensificación.
          </p>
          <div className="row-actions">
            <button type="button" className="btn small" onClick={() => bajar('json')}>Descargar copia completa (JSON)</button>
            <button type="button" className="btn small ghost" disabled={!sum.alumnos} onClick={() => bajar('notas')}>Planilla de notas (CSV)</button>
            <button type="button" className="btn small ghost" disabled={!sum.alumnos} onClick={() => bajar('faltas')}>Resumen de asistencia (CSV)</button>
            <button type="button" className="btn small ghost" disabled={!sum.faltasBoletin} onClick={() => bajar('detalle')}>Asistencia día por día (CSV)</button>
          </div>
          {note && <Notice tone={note.tone}>{note.text}</Notice>}
        </div>
      )}
    </section>
  )
}
