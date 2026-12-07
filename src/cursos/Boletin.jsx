// Boletín de un curso en el formato del RITE. El docente completa los datos de la escuela, ve la hoja de cada alumno e
// imprime una o todas («Guardar como PDF»). El alumno ve la suya cuando el docente publica las notas.
// Esta pantalla no protege nada por sí sola: el acceso lo controlan las reglas de Firestore.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Notice from '../shared/Notice'
import { useAccount, backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { clean } from './consultasLogic'
import { taskGroup, byName } from './entregas'
import { status, STATUS_LABEL } from './notasLogic'
import { boletinOf } from './boletinLogic'
import { termRange } from './calendarioLogic'
import { printBoletin } from './printBoletin'

const Field = ({ label, value }) => <p><b>{label}:</b> {value || <span className="bol-blank" />}</p>

export function BoletinSheet({ b }) {
  // «rows» trae una fila por materia (boletín oficial del curso); «row» es la de Matemática del boletín de una materia.
  const rows = b.rows || [{ ...b.row, subject: b.row.subject }]
  const cell = (v) => <td>{v}</td>
  return (
    <section className="bol bol-page" aria-label={`Boletín de ${b.name}, ciclo lectivo ${b.year}`}>
      <h1>REGISTRO INSTITUCIONAL DE TRAYECTORIAS EDUCATIVAS</h1>
      <h2>NIVEL DE EDUCACIÓN SECUNDARIA</h2>
      <div className="bol-row"><div className="bol-2"><Field label="ESCUELA" value={b.school} /></div><div><Field label="DISTRITO" value={b.district} /></div></div>
      <div className="bol-row"><div><Field label="CICLO LECTIVO" value={b.year} /></div><div><Field label="AÑO" value={b.level} /></div><div><Field label="SECCIÓN" value={b.section} /></div></div>
      <div className="bol-row"><div className="bol-2"><Field label="ESTUDIANTE" value={b.name} /></div><div><Field label="DNI" value="" /></div><div><Field label="TURNO" value={b.shift} /></div></div>
      <hr />
      <table>
        <colgroup>{[5, 18, 5, 8, 8, 8, 8, 8, 8, 8, 16].map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>
        <thead>
          <tr>
            <th scope="col">TIPO<br />(C-R)</th><th scope="col" className="l">MATERIAS</th><th scope="col">AÑO</th>
            <th scope="col">1º VALORACIÓN<br />PRELIMINAR</th><th scope="col">CALIF.<br />1º CUATR.</th>
            <th scope="col">2º VALORACIÓN<br />PRELIMINAR</th><th scope="col">CALIF.<br />2º CUATR.</th>
            <th scope="col">INTENSIF.<br />DICIEMBRE</th><th scope="col">INTENSIF.<br />FEBRERO</th>
            <th scope="col">CALIF.<br />FINAL</th><th scope="col" className="l">OBSERVACIONES</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.subject}>
              {cell(r.tipo)}<td className="l">{r.subject}</td>{cell(b.level.replace('°', ''))}
              {cell(r.val1)}{cell(r.cal1)}{cell(r.val2)}{cell(r.cal2)}{cell(r.dic)}{cell(r.feb)}{cell(r.final)}
              <td className="l obs">{(r.obs1 || r.obs2 || !b.rows) && <>1°C: {r.obs1}<br />2°C: {r.obs2}</>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="bol-note">NOTAS: 1) TIPO indica «C» (primera vez) o «R» (recursada). 2) VALORACIÓN PRELIMINAR: TEA/TEP/TED. 3) CALIFICACIÓN FINAL: promedio de ambos cuatrimestres cuando los dos son de 7 a 10.</p>
      {b.pending.length > 0 && (
        <>
          <h3>MATERIAS PENDIENTES DE APROBACIÓN</h3>
          <table className="bol-pend">
            <colgroup>{[28, 15, 17, 40].map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}</colgroup>
            <thead><tr><th scope="col" className="l">MATERIA</th><th scope="col">ESTADO</th><th scope="col">FECHA DE APROBACIÓN</th><th scope="col" className="l">OBSERVACIÓN</th></tr></thead>
            <tbody>{b.pending.map((p) => <tr key={p.subject}><td className="l">{p.subject}</td><td>{p.state}</td><td>{p.date}</td><td className="l obs">{p.note}</td></tr>)}</tbody>
          </table>
        </>
      )}
      <table className="bol-att">
        <colgroup><col style={{ width: '40%' }} /><col style={{ width: '20%' }} /><col style={{ width: '20%' }} /><col style={{ width: '20%' }} /></colgroup>
        <thead><tr><td /><th scope="col">1º CUATRIMESTRE</th><th scope="col">2º CUATRIMESTRE</th><th scope="col">TOTAL</th></tr></thead>
        <tbody>
          <tr><th scope="row" className="l">DÍAS HÁBILES</th>{cell(b.days.t1)}{cell(b.days.t2)}{cell(b.days.total)}</tr>
          <tr><th scope="row" className="l">INASISTENCIAS</th>{cell(b.absences.t1)}{cell(b.absences.t2)}{cell(b.absences.total)}</tr>
        </tbody>
      </table>
      <div className="bol-sign"><div>DIRECTORA / DIRECTOR</div><div>ADULTO/A RESPONSABLE</div><div>ESTUDIANTE</div></div>
      <p className="bol-foot">Generado el {new Date().toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}</p>
    </section>
  )
}

// Dibuja las hojas fuera de la app y abre el diálogo de impresión; se ven solo al imprimir.
export function usePrint() {
  const [job, setJob] = useState(null)
  const ran = useRef(null)
  useEffect(() => {
    if (!job || ran.current === job) return
    ran.current = job
    printBoletin(job.title, () => setJob(null))
  }, [job])
  const portal = job && createPortal(<div className="boletin-print">{job.items.map((b, i) => <BoletinSheet key={i} b={b} />)}</div>, document.body)
  return [(title, items) => setJob({ title, items }), portal]
}

// ---------- Alumno ----------
function StudentBoletin({ curso }) {
  const { user, profile } = useAccount()
  const grades = useLoad('listMyGrades', user.uid)
  const records = useLoad('listMyAttendance', user.uid)
  const school = useLoad('getSchool')
  const pending = useLoad('listMyPending', user.uid)
  const doc = grades.data ? [...grades.data].sort((a, b) => b.year.localeCompare(a.year))[0] : null
  const calendar = useLoad('getCalendar', doc?.year || String(new Date().getFullYear()))
  const [print, portal] = usePrint()
  const loading = !grades.data || !records.data || !school.data || !pending.data || !calendar.data || (doc && calendar.data.year !== doc.year)
  if (loading) return <Status error={grades.error || records.error || school.error || pending.error || calendar.error} reload={() => { grades.reload(); records.reload(); school.reload(); pending.reload(); calendar.reload() }} />
  if (!doc) return <p className="qpts">Todavía no hay boletín publicado.</p>
  const b = boletinOf({ year: doc.year, student: { name: profile.name }, curso, doc, records: records.data, school: school.data, calendar: calendar.data, pending: pending.data })
  return (
    <>
      <div className="bol-scroll" role="region" aria-label="Mi boletín" tabIndex={0}><BoletinSheet b={b} /></div>
      <div className="att-actions"><button type="button" className="btn" onClick={() => print(`Boletín ${profile.name} ${doc.year}`, [b])}>Descargar PDF</button></div>
      {portal}
    </>
  )
}

// ---------- Docente ----------
function SchoolData({ school, onSaved }) {
  const [form, setForm] = useState(school)
  const [note, setNote] = useState(null)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const save = async (e) => {
    e.preventDefault()
    try {
      await (await backend()).saveSchool({ school: clean(form.school), district: clean(form.district), shift: clean(form.shift) })
      setNote({ tone: 'success', text: 'Datos de la escuela guardados.' })
      onSaved()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas.' }) }
  }
  return (
    <form className="card fields" onSubmit={save}>
      <label className="field"><span>Escuela</span><input type="text" maxLength={80} value={form.school} onChange={set('school')} /></label>
      <label className="field"><span>Distrito</span><input type="text" maxLength={80} value={form.district} onChange={set('district')} /></label>
      <label className="field"><span>Turno</span><input type="text" maxLength={80} value={form.shift} onChange={set('shift')} /></label>
      <p className="qpts">Salen en el encabezado de todos los boletines. El DNI no se guarda: queda una línea para completar a mano.</p>
      <button type="submit" className="btn small">Guardar datos de la escuela</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

function TeacherBoletin({ curso }) {
  const students = useLoad('listStudents')
  const grades = useLoad('listGrades', curso.id)
  const records = useLoad('listAttendance', curso.id)
  const school = useLoad('getSchool')
  const pending = useLoad('listPending')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const calendar = useLoad('getCalendar', year)
  const [open, setOpen] = useState(null)
  const [print, portal] = usePrint()
  const list = useMemo(() => (students.data || []).filter((s) => taskGroup(s) === curso.id).sort(byName), [students.data, curso.id])
  const saved = useMemo(() => Object.fromEntries((grades.data || []).filter((g) => g.year === year).map((g) => [g.uid, g])), [grades.data, year])
  if (!students.data || !grades.data || !records.data || !school.data || !pending.data || !calendar.data || calendar.data.year !== year) {
    return <Status error={students.error || grades.error || records.error || school.error || pending.error || calendar.error} reload={() => { students.reload(); grades.reload(); records.reload(); school.reload(); pending.reload(); calendar.reload() }} />
  }
  if (!list.length) return <p className="qpts">Todavía no hay alumnos registrados en este curso. Los alumnos de prueba no se pueden usar para el boletín porque no se guardan.</p>

  const sheetOf = (s) => boletinOf({ year, student: s, curso, doc: saved[s.uid], records: records.data.filter((r) => r.uid === s.uid), school: school.data, calendar: calendar.data, pending: pending.data.filter((p) => p.uid === s.uid) })
  const withNotes = list.filter((s) => saved[s.uid])
  const published = Object.values(saved).some((g) => g.published)
  const years = [-1, 0, 1].map((d) => String(new Date().getFullYear() + d))
  return (
    <>
      <SchoolData school={school.data} onSaved={school.reload} />
      <div className="card fields">
        <label className="field"><span>Ciclo lectivo</span>
          <select value={year} onChange={(e) => { setOpen(null); setYear(e.target.value) }}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
        </label>
        <p className="qpts">{withNotes.length} de {list.length} con notas cargadas. Los alumnos {published ? 'ya ven' : 'todavía no ven'} su boletín: se publica junto con las notas, desde la herramienta Notas.</p>
        {!termRange(calendar.data, 1) && !termRange(calendar.data, 2) && <p className="qpts"><b>Faltan las fechas de los cuatrimestres de {year}:</b> cargalas en Calendario escolar para completar los días hábiles.</p>}
        <div><button type="button" className="btn small" disabled={!withNotes.length} onClick={() => print(`Boletines ${curso.title} ${year}`, withNotes.map(sheetOf))}>Imprimir todos ({withNotes.length})</button></div>
      </div>
      <ul className="slist att-list">
        {list.map((s) => (
          <li key={s.uid} className="bol-item">
            <div className="bol-item-head">
              <span>{s.name}</span>
              {saved[s.uid] ? <span className={`nt-chip nt-${status(saved[s.uid])}`}>{STATUS_LABEL[status(saved[s.uid])]}</span> : <span className="qpts">Sin notas</span>}
              <button type="button" className="btn small ghost" disabled={!saved[s.uid]} aria-expanded={open === s.uid} onClick={() => setOpen(open === s.uid ? null : s.uid)}>{open === s.uid ? 'Ocultar' : 'Ver boletín'}</button>
            </div>
            {open === s.uid && saved[s.uid] && (
              <>
                <div className="bol-scroll" role="region" aria-label={`Boletín de ${s.name}`} tabIndex={0}><BoletinSheet b={sheetOf(s)} /></div>
                <div className="att-actions"><button type="button" className="btn small" onClick={() => print(`Boletín ${s.name} ${year}`, [sheetOf(s)])}>Imprimir o guardar como PDF</button></div>
              </>
            )}
          </li>
        ))}
      </ul>
      {portal}
    </>
  )
}

export default function Boletin({ curso }) {
  const { teacher } = useAccount()
  return <div className="narrow">{teacher ? <TeacherBoletin curso={curso} /> : <StudentBoletin curso={curso} />}</div>
}
