// Calendario escolar: las fechas de cada cuatrimestre y los feriados del ciclo lectivo. Es el mismo para todos los cursos
// y define los días hábiles del boletín. Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import { backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { clean } from './consultasLogic'
import { fmtDay, isDay } from './asistenciaLogic'
import { MAX_NAME, sortHolidays, termDays, validCalendar, weekdayName } from './calendarioLogic'

function CalendarForm({ cal, onSaved }) {
  const [form, setForm] = useState(cal)
  const [draft, setDraft] = useState({ date: '', name: '' })
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const setTerm = (n, key) => (e) => setForm((f) => ({ ...f, [`t${n}`]: { ...f[`t${n}`], [key]: e.target.value } }))

  const add = () => {
    const name = clean(draft.name)
    if (!isDay(draft.date) || !name) return setNote({ tone: 'error', text: 'Elegí la fecha y escribí el nombre del feriado.' })
    if (draft.date.slice(0, 4) !== form.year) return setNote({ tone: 'error', text: `La fecha tiene que ser de ${form.year}.` })
    if (form.holidays.some((h) => h.date === draft.date)) return setNote({ tone: 'error', text: 'Ese día ya está cargado.' })
    setForm((f) => ({ ...f, holidays: sortHolidays([...f.holidays, { date: draft.date, name }]) }))
    setDraft({ date: '', name: '' })
    setNote(null)
  }
  const remove = (date) => setForm((f) => ({ ...f, holidays: f.holidays.filter((h) => h.date !== date) }))
  const save = async (e) => {
    e.preventDefault()
    const error = validCalendar(form)
    if (error) return setNote({ tone: 'error', text: error })
    setBusy(true)
    setNote(null)
    try {
      await (await backend()).saveCalendar(form)
      setNote({ tone: 'success', text: `Calendario ${form.year} guardado.` })
      onSaved()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas.' }) }
    setBusy(false)
  }
  const count = (n) => termDays(form, n)

  return (
    <form onSubmit={save}>
      {[1, 2].map((n) => (
        <fieldset key={n} className="nt-term">
          <legend>{n}.º cuatrimestre</legend>
          <div className="fields">
            <label className="field"><span>Inicio</span><input type="date" value={form[`t${n}`].from} onChange={setTerm(n, 'from')} /></label>
            <label className="field"><span>Fin</span><input type="date" value={form[`t${n}`].to} onChange={setTerm(n, 'to')} /></label>
          </div>
          <p className="qpts">{count(n) == null ? 'Sin fechas: el boletín deja en blanco los días hábiles de este cuatrimestre.' : `${count(n)} días hábiles (lunes a viernes, sin feriados).`}</p>
        </fieldset>
      ))}
      <fieldset className="nt-term">
        <legend>Feriados y puentes de {form.year}</legend>
        <div className="fields">
          <label className="field"><span>Fecha</span><input type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} /></label>
          <label className="field"><span>Nombre</span><input type="text" maxLength={MAX_NAME} placeholder="Por ejemplo: Día de la Memoria" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} /></label>
          <div><button type="button" className="btn small ghost" onClick={add}>Agregar feriado</button></div>
        </div>
        {form.holidays.length === 0
          ? <p className="qpts">Todavía no cargaste feriados. Los puentes se deciden a fin del año anterior: cargalos cuando se publiquen.</p>
          : (
            <ul className="slist att-list">
              {form.holidays.map((h) => (
                <li key={h.date}>
                  <span>{fmtDay(h.date)} · {weekdayName(h.date)}<span className="qpts att-reason">{h.name}</span></span>
                  <button type="button" className="link" aria-label={`Quitar el feriado ${h.name}`} onClick={() => remove(h.date)}>Quitar</button>
                </li>
              ))}
            </ul>
          )}
      </fieldset>
      <div className="att-actions"><button type="submit" className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Guardar calendario'}</button></div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

export default function Calendario() {
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const cal = useLoad('getCalendar', year)
  const years = [-1, 0, 1].map((d) => String(new Date().getFullYear() + d))
  return (
    <div className="narrow">
      <div className="card fields">
        <label className="field"><span>Ciclo lectivo</span>
          <select value={year} onChange={(e) => setYear(e.target.value)}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
        </label>
        <p className="qpts">Es el mismo para todos los cursos. Con estas fechas se cuentan los días hábiles del boletín y la pantalla de Asistencia avisa si elegís un fin de semana o un feriado.</p>
      </div>
      {cal.data && cal.data.year === year
        ? <CalendarForm key={year} cal={cal.data} onSaved={cal.reload} />
        : <Status error={cal.error} reload={cal.reload} />}
    </div>
  )
}
