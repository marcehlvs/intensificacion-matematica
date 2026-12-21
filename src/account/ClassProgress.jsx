// Panel docente: tabla de rendimiento por tema de cada curso, y padrón para saber quién no ingresó.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { useLoad, Status, downloadCsv, groupName } from './common'
import { GROUPS } from './groups'
import { termReport, hasActivity, summarize, parseRoster, missingFrom, releasedExtras, extraText, FILTERS, MIN_ITEMS, WEAK_BELOW } from './progressData'
import { unpack } from '../firebase/privateMaterial'
import { fmtDate } from './logic'
import GroupCharts from './GroupCharts'
import { printPanel } from './printPanel'
import { backend } from './store'
import { intensifies } from './access'
import { useIntensifican } from './useIntensifican'
import { ResumenIntensificacion } from './QuienesFiltro'
import { filtrarAlumnos, promedioAvance, estadoPlanillas, textoDeuda, QUIENES, QUIENES_POR_DEFECTO } from './intensificanLogic'

const LABEL = { bien: 'Bien', reforzar: 'Reforzar', pocos: 'Pocos datos' }

function Cell({ value }) {
  const extra = extraText(value)
  if (!value.done) return <td className="pcell none">—{extra && <small>{extra}</small>}</td>
  return <td className={`pcell ${value.level}`}><strong>{value.pct}%</strong><span>{LABEL[value.level]}</span><small>{value.ok}/{value.done}</small>{extra && <small>{extra}</small>}</td>
}

export function ClassProgress() {
  const students = useLoad('listStudents')
  const progress = useLoad('listProgress')
  const roster = useLoad('listRoster')
  const material = useLoad('listPrivate')
  const intens = useIntensifican()
  const [quienes, setQuienes] = useState(QUIENES_POR_DEFECTO)
  const [groupId, setGroupId] = useState(GROUPS[0].id)
  const [termId, setTermId] = useState('1')
  const [view, setView] = useState('tabla')
  const [filter, setFilter] = useState('todo')
  const failed = [students, progress, roster, material].find((r) => !r.data)
  const reload = () => { [students, progress, roster, material].forEach((r) => r.reload()); intens.reload() }
  if (failed) return <Status error={failed.error} reload={reload} />
  if (intens.loading) return <Status rows={3} />

  const group = GROUPS.find((g) => g.id === groupId)
  const term = group.terms.find((t) => t.id === termId) || group.terms[0]
  // El Examen 2 cuenta en la tabla solo mientras está habilitado para los alumnos.
  const extras = releasedExtras(material.data, term, unpack)
  const inGroup = (s) => s.course === group.course && s.section === group.section
  // Los del curso, más quienes lo intensifican (los habilitaste vos) y quienes ya practicaron este material
  // desde otro curso. 5.º A y B comparten material: no se mezclan entre sí.
  const visitors = (s) => !inGroup(s) && (intensifies(s, group.id) || (s.course !== group.course && hasActivity(term, progress.data[s.uid], extras)))
  // La cuenta de prueba no entra en las estadísticas del curso.
  const deudaGrupo = intens.deudas[group.id] || {}
  const reales = students.data.filter((s) => !s.prueba)
  const conReporte = (lista) => lista.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map((s) => ({ s, report: termReport(term, progress.data[s.uid], extras) }))
  const rows = conReporte(filtrarAlumnos(quienes, { alumnos: reales, grupoId: group.id, deudaGrupo, enCurso: (s) => inGroup(s) || visitors(s) }))
  // El resumen cuenta siempre a quienes intensifican, sea cual sea el filtro.
  const intensRows = quienes === 'intensifican' ? rows : conReporte(filtrarAlumnos('intensifican', { alumnos: reales, grupoId: group.id, deudaGrupo, enCurso: () => true }))
  const planillasGrupo = estadoPlanillas(intens.planillas, { anio: intens.anio, cursoIds: intens.cursosPorGrupo[group.id] || [] })
  const missing = quienes === 'intensifican' ? [] : missingFrom(roster.data.filter(inGroup), students.data)
  const { topics, pdfs: pdfCols } = termReport(term, {}, extras)
  const add = (i, key) => rows.reduce((n, r) => n + r.report.topics[i][key], 0)
  const course = topics.map((_, i) => ({ ...summarize(add(i, 'ok'), add(i, 'done')), helped: add(i, 'helped'), blank: add(i, 'blank') }))
  const courseTotal = (key) => course.reduce((n, c) => n + c[key], 0)
  const chartReports = rows.map(({ s }) => termReport(term, progress.data[s.uid], extras, filter))
  const filterLabel = FILTERS.find((f) => f.id === filter).label

  const download = () => downloadCsv(`progreso-${group.id}-cuatrimestre-${term.id}-${quienes}.csv`, [
    ['Alumno', 'Email', 'Curso', 'Avance %', 'General %', ...topics.map((t) => `${t.title} %`), ...topics.map((t) => `Reforzar: ${t.title}`), ...pdfCols.map((p) => `PDF ${p.title}`), 'Ítems con ayuda', 'Ítems sin responder'],
    ...rows.map(({ s, report }) => [s.name, s.email, groupName(s), report.advance, report.total.pct ?? '', ...report.topics.map((t) => t.pct ?? ''),
      ...report.topics.map((t) => (t.level === 'pocos' ? '' : t.level === 'reforzar' ? 'sí' : 'no')), ...report.pdfs.map((p) => p.count), report.total.helped, report.total.blank]),
    ...missing.map((r) => [r.name, r.email, groupName(r), 'Nunca ingresó']),
  ])

  return (
    <>
      {/* Una sola barra de filtros (antes eran cuatro filas de botones apiladas). */}
      <div className="pbar no-print" role="group" aria-label="Filtros del progreso">
        <label className="pbar-campo"><span>Curso</span>
          <select value={group.id} onChange={(e) => setGroupId(e.target.value)}>
            {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
        </label>
        <div className="pbar-campo ancho"><span id="pbar-term">Cuatrimestre</span>
          <div className="modes" role="group" aria-labelledby="pbar-term">
            {group.terms.map((t) => <button key={t.id} type="button" aria-pressed={t.id === term.id} className={t.id === term.id ? 'on' : ''} onClick={() => setTermId(t.id)}>{t.title}</button>)}
          </div>
        </div>
        <label className="pbar-campo"><span>Quiénes</span>
          <select value={quienes} onChange={(e) => setQuienes(e.target.value)}>
            {QUIENES.map((q) => <option key={q.id} value={q.id}>{q.label}</option>)}
          </select>
        </label>
        <div className="pbar-campo"><span id="pbar-view">Ver como</span>
          <div className="modes" role="group" aria-labelledby="pbar-view">
            {[['tabla', 'Tabla'], ['graficos', 'Gráficos']].map(([id, label]) => <button key={id} type="button" aria-pressed={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>{label}</button>)}
          </div>
        </div>
      </div>
      <h2 className="h3">{group.label} · {term.title}</h2>
      <ResumenIntensificacion titulo={group.short} total={intensRows.length} ingresaron={intensRows.filter(({ s }) => s.lastVisitAt).length}
        avance={promedioAvance(intensRows)} planillas={planillasGrupo} />
      {intens.parcial && <Notice tone="warn">No pude leer todas las notas del boletín: la lista de «Intensifican» muestra solo a los que habilitaste.</Notice>}
      {view === 'graficos' && rows.length > 0 && (
        <>
          <div className="modes no-print" role="group" aria-label="Qué actividades incluir">
            {FILTERS.map((f) => <button key={f.id} type="button" aria-pressed={f.id === filter} className={f.id === filter ? 'on' : ''} onClick={() => setFilter(f.id)}>{f.label}</button>)}
          </div>
          <div className="no-print"><button type="button" className="btn small ghost" onClick={() => printPanel(`Gráficos ${group.short} cuatrimestre ${term.id} ${filterLabel}`)}>Guardar en PDF</button></div>
          <p className="qpts">Incluye: {filterLabel === 'Todo' ? 'práctica y exámenes' : filterLabel.toLowerCase()}.<span className="only-print"> Generado el {new Date().toLocaleDateString('es-AR')}. Prof. Juan Marcelo Bejarano.</span></p>
        </>
      )}
      {view === 'tabla' && <p className="qpts">«Reforzar»: menos de {WEAK_BELOW}% de aciertos con al menos {MIN_ITEMS} ítems resueltos. Deslizá la tabla para ver todos los temas.</p>}

      {rows.length === 0 ? <Notice tone="info">{quienes === 'curso' ? `Todavía no ingresó nadie de ${group.label}.` : quienes === 'sin' ? 'Todos los que intensifican ya ingresaron.' : `Nadie intensifica en ${group.label} por ahora: no hay alumnos habilitados ni con Matemática adeudada en el boletín. Mirá «Todo el curso» para ver a los demás.`}</Notice> : view === 'graficos' ? (
        <GroupCharts topics={topics} reports={chartReports} />
      ) : (
        <div className="ptable-wrap" tabIndex={0} role="region" aria-label={`Progreso de ${group.label}`}>
          <table className="ptable">
            <thead><tr><th scope="col">Alumno</th><th scope="col">General</th>{topics.map((t) => <th key={t.n} scope="col">{t.title}</th>)}<th scope="col">PDF</th></tr></thead>
            <tbody>
              {rows.map(({ s, report }) => (
                <tr key={s.uid}>
                  <th scope="row">{s.name}{!inGroup(s) && <small>De {groupName(s)}</small>}{textoDeuda(deudaGrupo[s.uid]) && <small>{textoDeuda(deudaGrupo[s.uid])}</small>}<small>Avance {report.advance}%</small><small>Últ. ingreso {fmtDate(s.lastVisitAt)}</small></th>
                  <Cell value={report.total} />
                  {report.topics.map((t) => <Cell key={t.n} value={t} />)}
                  <td className="pdfcell">{report.pdfs.map((p) => <span key={p.id} className={p.count ? 'yes' : ''}>{p.count ? '✓' : '✗'} {p.title}{p.count > 1 ? ` (${p.count})` : ''}</span>)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr><th scope="row">{quienes === 'curso' ? 'Todo el grupo' : QUIENES.find((q) => q.id === quienes).label}</th><Cell value={{ ...summarize(courseTotal('ok'), courseTotal('done')), helped: courseTotal('helped'), blank: courseTotal('blank') }} />{course.map((c, i) => <Cell key={i} value={c} />)}<td /></tr></tfoot>
          </table>
        </div>
      )}

      {missing.length > 0 && (
        <div className="card no-print">
          <h3 className="h3">Nunca ingresaron ({missing.length})</h3>
          <ul className="slist">{missing.map((r) => <li key={r.email}><span>{r.name || r.email}</span><span className="qpts">{r.email}</span></li>)}</ul>
        </div>
      )}
      {quienes !== 'intensifican' && !roster.data.some(inGroup) && <div className="no-print"><Notice tone="info">Para saber quién no ingresó, cargá la lista de este curso en la pestaña «Alumnos».</Notice></div>}
      <div className="footer no-print">
        <button type="button" className="btn" disabled={!rows.length && !missing.length} onClick={download}>Descargar planilla (CSV)</button>
        <button type="button" className="btn ghost" onClick={reload}>Actualizar</button>
      </div>
    </>
  )
}

export function Roster() {
  const roster = useLoad('listRoster')
  const [groupId, setGroupId] = useState(GROUPS[0].id)
  const [text, setText] = useState('')
  const [note, setNote] = useState(null)
  const group = GROUPS.find((g) => g.id === groupId)
  const list = (roster.data || []).filter((r) => r.course === group.course && r.section === group.section).sort((a, b) => a.email.localeCompare(b.email))
  const run = async (fn, done) => {
    try { await fn(await backend()); setNote({ tone: 'success', text: done }); roster.reload() } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Volvé a intentar.' }) }
  }
  const save = () => {
    const { entries, skipped } = parseRoster(text, group.course, group.section)
    if (!entries.length) return setNote({ tone: 'error', text: 'No encontré ningún email.' })
    run(async (b) => { await b.saveRoster(entries); setText(skipped.join('\n')) },
      `Se guardaron ${entries.length}.${skipped.length ? ` Quedaron ${skipped.length} líneas sin email en el cuadro.` : ''}`)
  }
  return (
    <details className="card roster">
      <summary>Lista de alumnos esperados</summary>
      <div className="fields">
        <label className="field"><span>Curso</span>
          <select value={groupId} onChange={(e) => { setGroupId(e.target.value); setNote(null) }}>{GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
        </label>
        <label className="field"><span>Pegá una línea por alumno: nombre y email</span>
          <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Apellido Nombre, alumno@gmail.com" />
        </label>
        <button type="button" className="btn" disabled={!text.trim()} onClick={save}>Agregar a la lista</button>
      </div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {!roster.data ? <Status error={roster.error} reload={roster.reload} /> : (
        <ul className="slist">
          {list.map((r) => <li key={r.email}><span>{r.name || r.email}<br /><span className="qpts">{r.email}</span></span><button type="button" className="link" aria-label={`Quitar ${r.email}`} onClick={() => run((b) => b.deleteRoster(r.email), 'Se quitó de la lista.')}>Quitar</button></li>)}
        </ul>
      )}
    </details>
  )
}
