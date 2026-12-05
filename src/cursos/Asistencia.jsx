// Asistencia de un curso: el docente la toma por fecha; cada alumno ve la suya.
// Esta pantalla no protege nada por sí sola: el acceso lo controlan las reglas de Firestore.
import { useEffect, useMemo, useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status, downloadCsv } from '../account/common'
import { clean } from './consultasLogic'
import { taskGroup, byName } from './entregas'
import { dayKind, termRange, schoolDayList } from './calendarioLogic'
import AsistenciaGrilla from './AsistenciaGrilla'
import { STATES, MAX_REASON, stateOf, isDay, todayStr, fmtDay, takesReason, validEntry, summarize, fmtAbs, byDateDesc } from './asistenciaLogic'

const Chip = ({ status }) => <span className={`att-chip att-${status}`}>{stateOf(status)?.label}</span>

// Resumen en una línea: cuántas inasistencias lleva y de qué estados salen.
function Totals({ records }) {
  const { counts, t1, t2, total } = summarize(records)
  return (
    <>
      <p className="att-total"><b>{fmtAbs(total)}</b> {total === 1 ? 'inasistencia' : 'inasistencias'}</p>
      <p className="qpts">1.º cuatrimestre: {fmtAbs(t1)} · 2.º cuatrimestre: {fmtAbs(t2)}</p>
      <p className="qpts">{counts.P} presentes · {counts.A} ausentes · {counts.T} tardes · {counts.J} justificadas</p>
      <p className="qpts">Ausente y justificado valen 1 falta; tarde vale 1/4.</p>
    </>
  )
}

// ---------- Alumno ----------
function StudentAttendance() {
  const { user } = useAccount()
  const { data, error, reload } = useLoad('listMyAttendance', user.uid)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <p className="qpts">Todavía no hay asistencia cargada.</p>
  return (
    <>
      <section className="card" aria-label="Resumen"><Totals records={data} /></section>
      <ul className="slist att-list">
        {[...data].sort(byDateDesc).map((r) => (
          <li key={r.id}>
            <span>{fmtDay(r.date)}{r.reason ? <span className="qpts att-reason">Motivo: {r.reason}</span> : null}</span>
            <Chip status={r.status} />
          </li>
        ))}
      </ul>
    </>
  )
}

// ---------- Docente: tomar asistencia ----------
function Take({ curso }) {
  const students = useLoad('listStudents')
  const records = useLoad('listAttendance', curso.id)
  const [date, setDate] = useState(todayStr())
  const [edits, setEdits] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [remove, setRemove] = useState(false)
  const calendar = useLoad('getCalendar', isDay(date) ? date.slice(0, 4) : String(new Date().getFullYear()))
  useEffect(() => { setEdits({}); setNote(null) }, [date])

  const list = useMemo(() => (students.data || []).filter((s) => taskGroup(s) === curso.id).sort(byName), [students.data, curso.id])
  const saved = useMemo(() => Object.fromEntries((records.data || []).filter((r) => r.date === date).map((r) => [r.uid, r])), [records.data, date])
  if (!students.data || !records.data) return <Status error={students.error || records.error} reload={() => { students.reload(); records.reload() }} />
  if (!list.length) return <p className="qpts">Todavía no hay alumnos registrados en este curso. Los alumnos de prueba no se pueden usar para tomar asistencia porque no se guardan.</p>

  const valueOf = (uid) => edits[uid] ?? (saved[uid] ? { status: saved[uid].status, reason: saved[uid].reason } : { status: 'P', reason: '' })
  const set = (uid, patch) => setEdits((e) => ({ ...e, [uid]: { ...valueOf(uid), ...patch } }))
  const setStatus = (uid, status) => set(uid, { status, reason: takesReason(status) ? valueOf(uid).reason : '' })
  const hasSaved = Object.keys(saved).length > 0

  const save = async (e) => {
    e.preventDefault()
    if (!isDay(date)) return setNote({ tone: 'error', text: 'Elegí una fecha.' })
    const entries = list.map((s) => ({ uid: s.uid, name: s.name, status: valueOf(s.uid).status, reason: clean(valueOf(s.uid).reason) }))
    const bad = entries.filter((x) => !validEntry(x))
    if (bad.length) return setNote({ tone: 'error', text: `Falta el motivo de la justificación: ${bad.map((x) => x.name).join(', ')}.` })
    setBusy(true)
    setNote(null)
    try {
      await (await backend()).saveAttendance({ group: curso.id, date, entries })
      setEdits({})
      setNote({ tone: 'success', text: `Asistencia del ${fmtDay(date)} guardada.` })
      records.reload()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas.' }) }
    setBusy(false)
  }
  const erase = async () => {
    setRemove(false)
    try {
      await (await backend()).deleteAttendanceDay(curso.id, date)
      setEdits({})
      setNote({ tone: 'success', text: `Se borró la asistencia del ${fmtDay(date)}.` })
      records.reload()
    } catch { setNote({ tone: 'error', text: 'No se pudo borrar. Volvé a intentar.' }) }
  }

  return (
    <form onSubmit={save}>
      <div className="card fields">
        <label className="field"><span>Fecha de la clase</span><input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {calendar.data && isDay(date) && calendar.data.year === date.slice(0, 4) && dayKind(date, calendar.data).kind !== 'ok' && <Notice tone="warn">{dayKind(date, calendar.data).text} Podés cargarla igual si hubo clase.</Notice>}
        <p className="qpts">{hasSaved ? 'Ya hay asistencia cargada para este día: podés corregirla.' : 'Todavía no se cargó este día. Están todos como presentes: cambiá solo a quien falta o llegó tarde.'}</p>
        <div>
          <button type="button" className="btn small ghost" onClick={() => setEdits(Object.fromEntries(list.map((s) => [s.uid, { status: 'P', reason: '' }])))}>Todos presentes</button>
        </div>
      </div>
      {list.map((s) => {
        const v = valueOf(s.uid)
        return (
          <fieldset key={s.uid} className="att-row">
            <legend>{s.name}</legend>
            <div className="seg">
              {STATES.map((st) => (
                <label key={st.id}>
                  <input type="radio" name={`att-${s.uid}`} value={st.id} checked={v.status === st.id} onChange={() => setStatus(s.uid, st.id)} />
                  <span>{st.label}</span>
                </label>
              ))}
            </div>
            {takesReason(v.status) && (
              <div className="fields att-why">
                <label className="field">
                  <span>{v.status === 'J' ? 'Motivo (obligatorio)' : 'Motivo (opcional)'}</span>
                  <input type="text" maxLength={MAX_REASON} required={v.status === 'J'} value={v.reason} onChange={(e) => set(s.uid, { reason: e.target.value })} />
                </label>
              </div>
            )}
          </fieldset>
        )
      })}
      <div className="att-actions">
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Guardar asistencia'}</button>
        {hasSaved && <button type="button" className="link" onClick={() => setRemove(true)}>Borrar este día</button>}
      </div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {remove && (
        <Dialog title="¿Borrar la asistencia del día?" confirmLabel="Sí, borrar" onCancel={() => setRemove(false)} onConfirm={erase}>
          Se borra la asistencia del {fmtDay(date)} de todo el curso. No se puede deshacer.
        </Dialog>
      )}
    </form>
  )
}

// ---------- Docente: resumen del curso ----------
function Summary({ curso }) {
  const students = useLoad('listStudents')
  const records = useLoad('listAttendance', curso.id)
  const calendar = useLoad('getCalendar', String(new Date().getFullYear()))
  if (!students.data || !records.data) return <Status error={students.error || records.error} reload={() => { students.reload(); records.reload() }} />
  const list = students.data.filter((s) => taskGroup(s) === curso.id).sort(byName)
  const of = (uid) => records.data.filter((r) => r.uid === uid)
  const days = new Set(records.data.map((r) => r.date)).size
  const loaded = new Set(records.data.map((r) => r.date))
  // Por cuatrimestre: días hábiles del calendario (hasta hoy) que ya tienen asistencia y cuáles faltan cargar.
  const coverage = calendar.data ? [1, 2].map((n) => {
    const r = termRange(calendar.data, n)
    if (!r) return null
    const due = schoolDayList(r.from, r.to < todayStr() ? r.to : todayStr(), calendar.data.holidays)
    return { n, due: due.length, missing: due.filter((d) => !loaded.has(d)) }
  }).filter(Boolean) : []
  if (!records.data.length) return <p className="qpts">Todavía no cargaste asistencia en este curso.</p>
  const rows = list.map((s) => ({ s, sum: summarize(of(s.uid)), mine: of(s.uid) }))
  const resumen = () => downloadCsv(`asistencia-${curso.id}.csv`, [
    ['Alumno', 'Presentes', 'Ausentes', 'Tardes', 'Justificadas', 'Inasistencias 1° cuatrimestre', 'Inasistencias 2° cuatrimestre', 'Total'],
    ...rows.map(({ s, sum }) => [s.name, sum.counts.P, sum.counts.A, sum.counts.T, sum.counts.J, fmtAbs(sum.t1), fmtAbs(sum.t2), fmtAbs(sum.total)]),
  ])
  const detalle = () => downloadCsv(`asistencia-detalle-${curso.id}.csv`, [
    ['Fecha', 'Alumno', 'Estado', 'Motivo'],
    ...[...records.data].sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name, 'es')).map((r) => [fmtDay(r.date), r.name, stateOf(r.status)?.label, r.reason]),
  ])
  return (
    <>
      <p className="qpts">{days} {days === 1 ? 'día cargado' : 'días cargados'}. Ausente y justificado valen 1 falta; tarde vale 1/4. 1.º cuatrimestre: marzo a junio; 2.º: julio a diciembre.</p>
      {coverage.map(({ n, due, missing }) => (
        <details key={n} className="card att-cov">
          <summary>{n}.º cuatrimestre: {due - missing.length} de {due} días hábiles con asistencia{missing.length ? ` · faltan ${missing.length}` : ''}</summary>
          {missing.length
            ? <p className="qpts">Sin asistencia: {missing.map(fmtDay).join(' · ')}. Si ese día no hubo clase de Matemática, no hace falta cargarlo.</p>
            : <p className="qpts">Todos los días hábiles hasta hoy tienen asistencia.</p>}
        </details>
      ))}
      <ul className="slist">
        {rows.map(({ s, sum, mine }) => (
          <li key={s.uid} className="att-sum">
            <details>
              <summary><span>{s.name}</span><b>{fmtAbs(sum.total)}</b></summary>
              <p className="qpts">1.º cuat.: {fmtAbs(sum.t1)} · 2.º cuat.: {fmtAbs(sum.t2)} · {sum.counts.A} ausentes · {sum.counts.T} tardes · {sum.counts.J} justificadas</p>
              <ul className="slist">
                {mine.filter((r) => r.status !== 'P').sort(byDateDesc).map((r) => (
                  <li key={r.id}><span>{fmtDay(r.date)}{r.reason ? <span className="qpts att-reason">Motivo: {r.reason}</span> : null}</span><Chip status={r.status} /></li>
                ))}
                {!mine.some((r) => r.status !== 'P') && <li className="qpts">Sin faltas ni tardes.</li>}
              </ul>
            </details>
          </li>
        ))}
      </ul>
      <div className="att-actions">
        <button type="button" className="btn ghost" onClick={resumen}>Descargar resumen (CSV)</button>
        <button type="button" className="btn ghost" onClick={detalle}>Descargar detalle con motivos (CSV)</button>
      </div>
    </>
  )
}

function TeacherAttendance({ curso }) {
  const [tab, setTab] = useState('grid')
  const [dirty, setDirty] = useState(false)
  const [leave, setLeave] = useState(null)
  const tabs = [['grid', 'Grilla del mes'], ['take', 'Un día'], ['sum', 'Resumen del curso']]
  const go = (id) => (id !== tab && dirty ? setLeave(id) : setTab(id))
  return (
    <div className={tab === 'grid' ? 'gr-page' : 'narrow'}>
      <div className="att-tabs" role="group" aria-label="Vista">
        {tabs.map(([id, label]) => <button key={id} type="button" className={`btn small${tab === id ? '' : ' ghost'}`} aria-pressed={tab === id} onClick={() => go(id)}>{label}</button>)}
      </div>
      {tab === 'grid' && <AsistenciaGrilla curso={curso} onDirty={setDirty} />}
      {tab === 'take' && <Take curso={curso} />}
      {tab === 'sum' && <Summary curso={curso} />}
      {leave && (
        <Dialog title="¿Salir sin guardar?" confirmLabel="Sí, salir" onCancel={() => setLeave(null)} onConfirm={() => { setTab(leave); setLeave(null); setDirty(false) }}>
          Hay cambios en la grilla sin guardar. Si salís, se pierden.
        </Dialog>
      )}
    </div>
  )
}

export default function Asistencia({ curso }) {
  const { teacher } = useAccount()
  return teacher ? <TeacherAttendance curso={curso} /> : <div className="narrow"><StudentAttendance /></div>
}
