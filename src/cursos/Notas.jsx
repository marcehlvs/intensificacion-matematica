// Notas de un curso: el docente las carga por cuatrimestre y las publica; cada alumno ve solo las suyas, ya publicadas.
// Esta pantalla no protege nada por sí sola: el acceso lo controlan las reglas de Firestore.
import { useMemo, useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status, downloadCsv } from '../account/common'
import { taskGroup, byName } from './entregas'
import {
  SUBJECT, TIPOS, VALORACIONES, VALORACION_NAMES, STATUS_LABEL, average, termGrade, finalGrade, status, fmtGrade,
  toForm, fromForm, CSV_HEADER, csvRow, MAX_OBS,
} from './notasLogic'

const Chip = ({ doc }) => { const s = status(doc); return <span className={`nt-chip nt-${s}`}>{STATUS_LABEL[s]}</span> }

// ---------- Alumno ----------
const TermView = ({ title, t }) => (
  <section className="nt-view">
    <h3 className="h3">{title}</h3>
    <p className="qpts">Notas: {t.g.length ? t.g.map(fmtGrade).join(' · ') : '—'}</p>
    <p>Calificación: <b>{fmtGrade(termGrade(t))}</b></p>
    {t.prelim && <p className="qpts">Valoración preliminar: {t.prelim} ({VALORACION_NAMES[t.prelim]})</p>}
    {t.inten && <p className="qpts">Valoración tras la intensificación: {t.inten} ({VALORACION_NAMES[t.inten]})</p>}
  </section>
)

function StudentNotas() {
  const { user } = useAccount()
  const { data, error, reload } = useLoad('listMyGrades', user.uid)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <p className="qpts">Todavía no hay notas publicadas.</p>
  return [...data].sort((a, b) => b.year.localeCompare(a.year)).map((d) => (
    <article key={d.id} className="card question">
      <h2 className="h3">Matemática {d.year} <Chip doc={d} /></h2>
      <TermView title="1.º cuatrimestre" t={d.t1} />
      <TermView title="2.º cuatrimestre" t={d.t2} />
      {d.obs1 && <p className="qpts">Observaciones del 1.º cuatrimestre: {d.obs1}</p>}
      {d.obs2 && <p className="qpts">Observaciones del 2.º cuatrimestre: {d.obs2}</p>}
      {(d.dic != null || d.feb != null) && <p className="qpts">Intensificación · diciembre: {fmtGrade(d.dic)} · febrero: {fmtGrade(d.feb)}</p>}
      <p>Calificación final: <b>{fmtGrade(finalGrade(d))}</b></p>
      <p className="qpts">La calificación de cada cuatrimestre es el promedio de las notas, salvo que el profe la haya cargado a mano.</p>
    </article>
  ))
}

// ---------- Docente ----------
const Select = ({ label, value, onChange }) => (
  <label className="field"><span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Sin cargar</option>
      {VALORACIONES.map((v) => <option key={v} value={v}>{v} · {VALORACION_NAMES[v]}</option>)}
    </select>
  </label>
)

function TermFields({ title, t, onChange, avg, obs, onObs }) {
  const set = (patch) => onChange({ ...t, ...patch })
  return (
    <fieldset className="nt-term">
      <legend>{title}</legend>
      <div className="fields">
        <label className="field"><span>Notas (separadas por espacio)</span>
          <input type="text" autoComplete="off" placeholder="7 8,5 6" value={t.g} onChange={(e) => set({ g: e.target.value })} />
        </label>
        <label className="field"><span>Calificación del cuatrimestre</span>
          <input type="text" autoComplete="off" inputMode="decimal" placeholder={avg != null ? `Promedio: ${fmtGrade(avg)}` : 'Promedio'} value={t.manual} onChange={(e) => set({ manual: e.target.value })} />
        </label>
        <Select label="Valoración preliminar" value={t.prelim} onChange={(prelim) => set({ prelim })} />
        <Select label="Valoración tras la intensificación" value={t.inten} onChange={(inten) => set({ inten })} />
        <label className="field"><span>Observaciones (salen en el boletín)</span>
          <textarea rows={2} maxLength={MAX_OBS} value={obs} onChange={(e) => onObs(e.target.value)} />
        </label>
      </div>
      <p className="qpts">Promedio de las notas: {fmtGrade(avg)}. Si cargás la calificación, esa gana.</p>
    </fieldset>
  )
}

function StudentForm({ s, form, onChange, isSaved, dirty }) {
  const r = fromForm(form)
  const set = (patch) => onChange({ ...form, ...patch })
  const numField = (key, label) => (
    <label className="field"><span>{label}</span>
      <input type="text" autoComplete="off" inputMode="decimal" value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  )
  return (
    <details className="card nt-student">
      <summary>
        <span>{s.name}{dirty ? ' · sin guardar' : ''}</span>
        {r.doc ? <><b>{fmtGrade(finalGrade(r.doc))}</b><Chip doc={r.doc} /></> : <span className="qpts">Revisá las notas</span>}
        {!isSaved && !dirty && <span className="qpts">Sin notas</span>}
      </summary>
      <label className="field nt-tipo"><span>Tipo</span>
        <select value={form.tipo} onChange={(e) => set({ tipo: e.target.value })}>
          <option value="">Sin cargar</option>
          {TIPOS.map((t) => <option key={t} value={t}>{t === 'C' ? 'C · cursa por primera vez' : 'R · recursa'}</option>)}
        </select>
      </label>
      <TermFields title="1.º cuatrimestre" t={form.t1} onChange={(t1) => set({ t1 })} obs={form.obs1} onObs={(obs1) => set({ obs1 })} avg={r.doc ? average(r.doc.t1.g) : null} />
      <TermFields title="2.º cuatrimestre" t={form.t2} onChange={(t2) => set({ t2 })} obs={form.obs2} onObs={(obs2) => set({ obs2 })} avg={r.doc ? average(r.doc.t2.g) : null} />
      <fieldset className="nt-term">
        <legend>Cierre del año</legend>
        <div className="fields">
          {numField('dic', 'Intensificación de diciembre')}
          {numField('feb', 'Intensificación de febrero')}
          {numField('fm', 'Calificación final (opcional)')}
        </div>
        <p className="qpts">Sin calificación final cargada, se promedian los dos cuatrimestres solo si ambos están entre 7 y 10. Si no, queda en blanco para que decidas vos.</p>
      </fieldset>
    </details>
  )
}

function TeacherNotas({ curso }) {
  const students = useLoad('listStudents')
  const grades = useLoad('listGrades', curso.id)
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [forms, setForms] = useState({})
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const list = useMemo(() => (students.data || []).filter((s) => taskGroup(s) === curso.id).sort(byName), [students.data, curso.id])
  const saved = useMemo(() => Object.fromEntries((grades.data || []).filter((g) => g.year === year).map((g) => [g.uid, g])), [grades.data, year])
  if (!students.data || !grades.data) return <Status error={students.error || grades.error} reload={() => { students.reload(); grades.reload() }} />
  if (!list.length) return <p className="qpts">Todavía no hay alumnos registrados en este curso. Los alumnos de prueba no se pueden usar para cargar notas porque no se guardan.</p>

  const published = Object.values(saved).some((g) => g.published)
  const formOf = (uid) => forms[uid] ?? toForm(saved[uid])
  const isDirty = (uid) => !!forms[uid] && JSON.stringify(forms[uid]) !== JSON.stringify(toForm(saved[uid]))
  const dirty = list.filter((s) => isDirty(s.uid))
  const years = [-1, 0, 1].map((d) => String(new Date().getFullYear() + d))

  const changeYear = (value) => {
    if (dirty.length) return setNote({ tone: 'error', text: 'Guardá los cambios antes de cambiar el ciclo lectivo.' })
    setNote(null)
    setYear(value)
  }
  const save = async () => {
    const entries = []
    for (const s of dirty) {
      const r = fromForm(forms[s.uid])
      if (r.error) return setNote({ tone: 'error', text: `${s.name} — ${r.error}` })
      entries.push({ uid: s.uid, name: s.name, published, ...r.doc })
    }
    setBusy(true)
    setNote(null)
    try {
      await (await backend()).saveGrades({ year, group: curso.id, subject: SUBJECT, entries })
      setForms({})
      setNote({ tone: 'success', text: `Se guardaron las notas de ${entries.length} ${entries.length === 1 ? 'alumno' : 'alumnos'}.` })
      grades.reload()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y las reglas.' }) }
    setBusy(false)
  }
  const publish = async () => {
    setConfirm(false)
    try {
      await (await backend()).setGradesPublished(curso.id, year, !published)
      setNote({ tone: 'success', text: published ? 'Las notas dejaron de verse.' : 'Las notas ya se ven en la cuenta de cada alumno.' })
      grades.reload()
    } catch { setNote({ tone: 'error', text: 'No se pudo cambiar. Volvé a intentar.' }) }
  }
  const download = () => downloadCsv(`notas-${curso.id}-${year}.csv`, [CSV_HEADER, ...list.map((s) => csvRow(s.name, saved[s.uid]))])

  return (
    <>
      <div className="card fields">
        <label className="field"><span>Ciclo lectivo</span>
          <select value={year} onChange={(e) => changeYear(e.target.value)}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
        </label>
        <p className="qpts">Los alumnos {published ? 'ya ven' : 'todavía no ven'} sus notas. {Object.keys(saved).length} de {list.length} con notas cargadas.</p>
        <div className="att-actions">
          <button type="button" className="btn small ghost" disabled={!Object.keys(saved).length} onClick={() => setConfirm(true)}>{published ? 'Ocultar las notas' : 'Publicar las notas'}</button>
          <button type="button" className="btn small ghost" onClick={download}>Descargar planilla (CSV)</button>
        </div>
      </div>
      {list.map((s) => <StudentForm key={s.uid} s={s} form={formOf(s.uid)} isSaved={!!saved[s.uid]} dirty={isDirty(s.uid)} onChange={(f) => setForms((all) => ({ ...all, [s.uid]: f }))} />)}
      <div className="att-actions">
        <button type="button" className="btn" disabled={busy || !dirty.length} onClick={save}>{busy ? 'Guardando…' : dirty.length ? `Guardar cambios (${dirty.length})` : 'Guardar cambios'}</button>
      </div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {confirm && (
        <Dialog title={published ? '¿Ocultar las notas?' : '¿Publicar las notas?'} confirmLabel={published ? 'Sí, ocultar' : 'Sí, publicar'} onCancel={() => setConfirm(false)} onConfirm={publish}>
          {published ? 'Los alumnos dejan de ver sus notas hasta que las vuelvas a publicar.' : `Cada alumno de este curso va a ver sus propias notas de ${year}. Después podés ocultarlas.`}
        </Dialog>
      )}
    </>
  )
}

export default function Notas({ curso }) {
  const { teacher } = useAccount()
  return <div className="narrow">{teacher ? <TeacherNotas curso={curso} /> : <StudentNotas />}</div>
}
