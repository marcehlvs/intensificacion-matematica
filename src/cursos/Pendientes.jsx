// Materias pendientes: el docente las carga por alumno y las marca aprobadas; el alumno ve las suyas.
// Esta pantalla no protege nada por sí sola: el acceso lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status, downloadCsv } from '../account/common'
import { clean } from './consultasLogic'
import { taskGroup, byName } from './entregas'
import { todayStr, fmtDay } from './asistenciaLogic'
import { YEARS, MAX_NOTE, label, validPending, sortPending, owed, pendingId } from './pendientesLogic'

const State = ({ p }) => <span className={`att-chip ${p.approvedOn ? 'att-P' : 'att-T'}`}>{p.approvedOn ? `Aprobada ${fmtDay(p.approvedOn)}` : 'Pendiente'}</span>

// ---------- Alumno ----------
function StudentPending() {
  const { user } = useAccount()
  const { data, error, reload } = useLoad('listMyPending', user.uid)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <p className="qpts">No tenés materias pendientes cargadas.</p>
  return sortPending(data).map((p) => (
    <article key={p.id} className="card">
      <h2 className="h3">{label(p)}</h2>
      <State p={p} />
      {p.note && <p className="av-text">{p.note}</p>}
    </article>
  ))
}

// ---------- Docente ----------
function Item({ p, busy, onSave, onRemove }) {
  const [date, setDate] = useState(p.approvedOn || todayStr())
  const [note, setNote] = useState(p.note)
  return (
    <div className="pend-item">
      <p className="bol-item-head"><span>{label(p)}</span><State p={p} /></p>
      <div className="fields">
        <label className="field"><span>Observación</span><input type="text" maxLength={MAX_NOTE} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {!p.approvedOn && <label className="field"><span>Fecha de aprobación</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>}
      </div>
      <div className="att-actions">
        {p.approvedOn
          ? <button type="button" className="btn small ghost" disabled={busy} onClick={() => onSave({ ...p, note, approvedOn: '' })}>Volver a pendiente</button>
          : <button type="button" className="btn small" disabled={busy || !date} onClick={() => onSave({ ...p, note, approvedOn: date })}>Marcar aprobada</button>}
        {clean(note) !== p.note && <button type="button" className="btn small ghost" disabled={busy} onClick={() => onSave({ ...p, note })}>Guardar observación</button>}
        <button type="button" className="link" onClick={() => onRemove(p)}>Borrar</button>
      </div>
    </div>
  )
}

function TeacherPending({ curso }) {
  const students = useLoad('listStudents')
  const pending = useLoad('listPending')
  const [form, setForm] = useState({ uid: '', year: String(Math.max(1, Number(curso.course) - 1)), note: '' })
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [remove, setRemove] = useState(null)
  if (!students.data || !pending.data) return <Status error={students.error || pending.error} reload={() => { students.reload(); pending.reload() }} />
  const list = students.data.filter((s) => taskGroup(s) === curso.id).sort(byName)
  if (!list.length) return <p className="qpts">Todavía no hay alumnos registrados en este curso. Los alumnos de prueba no se pueden usar porque no se guardan.</p>

  const of = (uid) => sortPending(pending.data.filter((p) => p.uid === uid))
  const withPending = list.filter((s) => of(s.uid).length)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const call = async (fn, ok) => {
    setBusy(true)
    setNote(null)
    try {
      await fn(await backend())
      setNote({ tone: 'success', text: ok })
      pending.reload()
      return true
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas.' }); return false } finally { setBusy(false) }
  }
  const save = (p) => {
    const data = { uid: p.uid, name: p.name, year: p.year, approvedOn: p.approvedOn, note: clean(p.note) }
    if (!validPending(data)) return setNote({ tone: 'error', text: 'Revisá la fecha y la observación.' })
    return call((b) => b.savePending(data), 'Guardado.')
  }
  const add = async (e) => {
    e.preventDefault()
    const s = list.find((x) => x.uid === form.uid)
    if (!s) return setNote({ tone: 'error', text: 'Elegí un alumno.' })
    if (pending.data.some((p) => p.id === pendingId({ uid: s.uid, year: form.year }))) return setNote({ tone: 'error', text: `${s.name} ya tiene cargada Matemática ${form.year}°.` })
    await save({ uid: s.uid, name: s.name, year: form.year, approvedOn: '', note: form.note })
    setForm((f) => ({ ...f, uid: '', note: '' }))
  }
  const erase = async () => { const p = remove; setRemove(null); await call((b) => b.deletePending(p.id), 'Borrada.') }
  const csv = () => downloadCsv(`pendientes-${curso.id}.csv`, [
    ['Alumno', 'Materia', 'Estado', 'Fecha de aprobación', 'Observación'],
    ...withPending.flatMap((s) => of(s.uid).map((p) => [s.name, label(p), p.approvedOn ? 'Aprobada' : 'Pendiente', p.approvedOn ? fmtDay(p.approvedOn) : '', p.note])),
  ])

  return (
    <>
      <form className="card fields" onSubmit={add}>
        <h2 className="h3">Agregar materia pendiente</h2>
        <label className="field"><span>Alumno</span>
          <select required value={form.uid} onChange={set('uid')}>
            <option value="">Elegir…</option>
            {list.map((s) => <option key={s.uid} value={s.uid}>{s.name}</option>)}
          </select>
        </label>
        <label className="field"><span>Año que adeuda</span>
          <select value={form.year} onChange={set('year')}>{YEARS.map((y) => <option key={y} value={y}>Matemática {y}°</option>)}</select>
        </label>
        <label className="field"><span>Observación (opcional)</span><input type="text" maxLength={MAX_NOTE} value={form.note} onChange={set('note')} /></label>
        <div><button type="submit" className="btn" disabled={busy}>Agregar</button></div>
        <p className="qpts">El alumno puede ver sus materias pendientes y la observación cuando se abre la herramienta o en su boletín.</p>
      </form>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {!withPending.length && <p className="qpts">Nadie de este curso tiene materias pendientes cargadas.</p>}
      {withPending.map((s) => (
        <section key={s.uid} className="card" aria-label={s.name}>
          <h2 className="h3">{s.name} <span className="qpts">{owed(of(s.uid)) ? `debe ${owed(of(s.uid))}` : 'al día'}</span></h2>
          {of(s.uid).map((p) => <Item key={`${p.id}-${p.approvedOn}`} p={p} busy={busy} onSave={save} onRemove={setRemove} />)}
        </section>
      ))}
      {withPending.length > 0 && <div className="att-actions"><button type="button" className="btn ghost" onClick={csv}>Descargar (CSV)</button></div>}
      {remove && (
        <Dialog title="¿Borrar la materia pendiente?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)} onConfirm={erase}>
          Se borra {label(remove)} de {remove.name}. Si la aprobó, conviene marcarla aprobada en vez de borrarla.
        </Dialog>
      )}
    </>
  )
}

export default function Pendientes({ curso }) {
  const { teacher } = useAccount()
  return <div className="narrow">{teacher ? <TeacherPending curso={curso} /> : <StudentPending />}</div>
}
