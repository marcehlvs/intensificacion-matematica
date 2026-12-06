// Grilla del mes: un alumno por fila y un día hábil por columna. Se carga tocando los casilleros y se guarda todo junto.
import { useEffect, useMemo, useState } from 'react'
import Notice from '../shared/Notice'
import { backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { clean } from './consultasLogic'
import { taskGroup, byName } from './entregas'
import { schoolDayList, weekdayName, dayKind } from './calendarioLogic'
import { MAX_REASON, stateOf, todayStr, fmtDay, takesReason, validEntry, cellKey, shiftMonth, monthEnd, gridDays, tapCell, openDay, put } from './asistenciaLogic'

const monthName = (m) => new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })

export default function AsistenciaGrilla({ curso, onDirty }) {
  const students = useLoad('listStudents')
  const records = useLoad('listAttendance', curso.id)
  const [month, setMonth] = useState(todayStr().slice(0, 7))
  const calendar = useLoad('getCalendar', month.slice(0, 4))
  const [edits, setEdits] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const dirty = Object.keys(edits).length > 0

  useEffect(() => {
    onDirty(dirty)
    if (!dirty) return undefined
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, onDirty])

  const list = useMemo(() => (students.data || []).filter((s) => taskGroup(s) === curso.id).sort(byName), [students.data, curso.id])
  const saved = useMemo(() => Object.fromEntries((records.data || []).map((r) => [cellKey(r.date, r.uid), { status: r.status, reason: r.reason || '' }])), [records.data])
  if (!students.data || !records.data) return <Status error={students.error || records.error} reload={() => { students.reload(); records.reload() }} />
  if (!list.length) return <p className="qpts">Todavía no hay alumnos registrados en este curso. Los alumnos de prueba no se pueden usar para tomar asistencia porque no se guardan.</p>

  const holidays = calendar.data?.year === month.slice(0, 4) ? calendar.data.holidays : []
  const days = gridDays(month, schoolDayList(`${month}-01`, monthEnd(month), holidays), records.data.map((r) => r.date))
  const uids = list.map((s) => s.uid)
  const nameOf = Object.fromEntries(list.map((s) => [s.uid, s.name]))
  const valueOf = (k) => edits[k] ?? saved[k]
  const change = (fn) => { setNote(null); setEdits(fn) }
  // En el encabezado: completa el día con presentes; si el día es nuevo y no se guardó, lo vuelve a vaciar.
  const tapDay = (date) => change((e) => {
    const keys = uids.map((u) => cellKey(date, u))
    const fresh = keys.every((k) => !saved[k]) && keys.some((k) => e[k])
    return fresh ? Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith(`${date}|`))) : openDay(e, saved, date, uids)
  })

  // Los ausentes y justificados del mes a la vista (y de otros meses con cambios), para anotar el motivo.
  const reasons = [...new Set([...Object.keys(saved), ...Object.keys(edits)])]
    .filter((k) => (k.startsWith(month) || edits[k]) && takesReason(valueOf(k).status) && nameOf[k.split('|')[1]])
    .sort((a, b) => a.localeCompare(b))

  const save = async (e) => {
    e.preventDefault()
    const entries = Object.entries(edits).map(([k, v]) => { const [date, uid] = k.split('|'); return { date, uid, name: nameOf[uid], status: v.status, reason: clean(v.reason) } }).filter((x) => x.name)
    const bad = entries.filter((x) => !validEntry(x))
    if (bad.length) return setNote({ tone: 'error', text: `Falta el motivo de la justificación: ${bad.map((x) => `${x.name} (${fmtDay(x.date)})`).join(', ')}.` })
    setBusy(true)
    setNote(null)
    try {
      await (await backend()).saveAttendanceCells(curso.id, entries)
      setEdits({})
      setNote({ tone: 'success', text: 'Asistencia guardada.' })
      records.reload()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas.' }) }
    setBusy(false)
  }

  return (
    <form onSubmit={save}>
      <div className="gr-month">
        <button type="button" className="btn small ghost" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mes anterior">←</button>
        <h2 className="h3" aria-live="polite">{monthName(month)}</h2>
        <button type="button" className="btn small ghost" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mes siguiente">→</button>
      </div>
      <p className="qpts">Tocá el número de un día para ponerlos a todos presentes. Después tocá un casillero para cambiarlo: P → A → T → J. Los días que dejes vacíos no se guardan.</p>
      {!days.length ? <p className="qpts">Este mes no tiene días hábiles.</p> : (
        <div className="gr-wrap">
          <table className="gr" style={{ '--dias': days.length }}>
            <thead>
              <tr>
                <th scope="col" className="gr-name">Alumno</th>
                {days.map((d) => (
                  <th scope="col" key={d}>
                    <button type="button" className="gr-day" onClick={() => tapDay(d)} aria-label={`${weekdayName(d)} ${fmtDay(d)}: todos presentes`} title={dayKind(d, { holidays }).text}>
                      <small>{weekdayName(d).slice(0, 2)}</small>{+d.slice(8)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.uid}>
                  <th scope="row" className="gr-name">{s.name}</th>
                  {days.map((d) => {
                    const k = cellKey(d, s.uid)
                    const v = valueOf(k)
                    return (
                      <td key={d}>
                        <button type="button" className={`gr-cell${v ? ` att-${v.status}` : ''}${edits[k] ? ' gr-new' : ''}`}
                          onClick={() => change((e) => tapCell(e, saved, d, s.uid, uids))}
                          aria-label={`${s.name}, ${fmtDay(d)}: ${v ? stateOf(v.status)?.label : 'sin cargar'}${edits[k] ? ', sin guardar' : ''}`}>
                          {v?.status || '·'}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {reasons.length > 0 && (
        <section className="card fields" aria-label="Motivos">
          <h3 className="h3">Motivos</h3>
          {reasons.map((k) => {
            const [date, uid] = k.split('|')
            const v = valueOf(k)
            return (
              <label className="field" key={k}>
                <span>{nameOf[uid]} · {fmtDay(date)} · {stateOf(v.status).label} {v.status === 'J' ? '(obligatorio)' : '(opcional)'}</span>
                <input type="text" maxLength={MAX_REASON} required={v.status === 'J'} value={v.reason} onChange={(e) => change((x) => put(x, saved, k, { status: v.status, reason: e.target.value }))} />
              </label>
            )
          })}
        </section>
      )}
      <div className="att-actions gr-save">
        <button type="submit" className="btn" disabled={busy || !dirty}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
        {dirty && <button type="button" className="link" onClick={() => change({})}>Descartar</button>}
        {dirty && <span className="qpts">{Object.keys(edits).length} sin guardar</span>}
      </div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}
