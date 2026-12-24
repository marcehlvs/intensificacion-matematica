// Trabajos de un curso: el docente publica la consigna y devuelve; el alumno entrega con texto o enlace.
// Esta pantalla no protege nada por sí sola: el acceso lo controlan las reglas de Firestore.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { fmtDate } from '../account/logic'
import { clean } from './consultasLogic'
import { claveEntrega } from './novedadesLogic'
import { marcarVistas } from './vistas'
import { MAX, taskGroup, dueDate, isLate, validLink, validWork, validTask, byName } from './entregas'

const WorkBody = ({ work }) => (
  <>
    {work.text && <p className="usertext">{work.text}</p>}
    {work.link && validLink(work.link) && <p className="usertext"><a href={work.link} target="_blank" rel="noopener noreferrer">{work.link}</a></p>}
  </>
)

// ---------- Alumno ----------
function MyWork({ task, work, uid, name, onSaved }) {
  const [text, setText] = useState(work?.text || '')
  const [link, setLink] = useState(work?.link || '')
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const send = async (e) => {
    e.preventDefault()
    if (!validWork({ text, link })) {
      return setNote({ tone: 'error', text: validLink(link) ? 'Escribí tu respuesta o pegá un enlace.' : 'El enlace tiene que empezar con https://' })
    }
    setBusy(true)
    setNote(null)
    try {
      await (await backend()).submitWork({ task: task.id, group: task.group, uid, name, text: clean(text), link: clean(link) }, !!work)
      setEditing(false)
      onSaved()
    } catch { setNote({ tone: 'error', text: 'No se pudo entregar. Revisá la conexión y volvé a intentar.' }) }
    setBusy(false)
  }
  if (work && !editing) {
    return (
      <div className="answer">
        <b>Tu entrega</b>
        <p className="qpts">{fmtDate(work.at)}{isLate(work, task) ? ' · Fuera de término' : ''}</p>
        <WorkBody work={work} />
        {work.feedback ? <><b>Devolución del profe</b><p className="usertext">{work.feedback}</p></>
          : <button type="button" className="link" onClick={() => setEditing(true)}>Cambiar mi entrega</button>}
      </div>
    )
  }
  return (
    <form className="fields" onSubmit={send}>
      <label className="field"><span>Tu respuesta</span><textarea rows={5} maxLength={MAX.text} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <label className="field"><span>Enlace (opcional)</span><input type="url" maxLength={MAX.link} placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} /></label>
      <p className="qpts">Si pegás un enlace de Drive, compartilo para que el profe lo pueda abrir.</p>
      <button type="submit" className="btn small" disabled={busy}>{busy ? 'Enviando…' : 'Entregar'}</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

function StudentTasks() {
  const { user, profile } = useAccount()
  const tasks = useLoad('listTasks', taskGroup(profile))
  const works = useLoad('listMyWorks', user.uid)
  useEffect(() => { marcarVistas((works.data || []).filter((w) => w.feedback).map(claveEntrega)) }, [works.data])
  if (!tasks.data || !works.data) return <Status error={tasks.error || works.error} reload={() => { tasks.reload(); works.reload() }} />
  if (!tasks.data.length) return <p className="qpts">Todavía no hay trabajos publicados.</p>
  return tasks.data.map((task) => {
    const work = works.data.find((w) => w.task === task.id)
    return (
      <article key={task.id} className="card question">
        <h2 className="h3">{task.title}</h2>
        <p className="qpts">Entregar hasta el {fmtDate(task.due)} · {work ? 'Entregado' : 'Pendiente'}</p>
        <p className="usertext">{task.text}</p>
        <MyWork key={work ? 'si' : 'no'} task={task} work={work} uid={user.uid} name={profile.name} onSaved={works.reload} />
      </article>
    )
  })
}

// ---------- Docente ----------
function Feedback({ work, onSaved }) {
  const [text, setText] = useState(work.feedback || '')
  const [note, setNote] = useState(null)
  const save = async (e) => {
    e.preventDefault()
    try {
      await (await backend()).giveFeedback(work.id, clean(text))
      setNote({ tone: 'success', text: 'Devolución guardada.' })
      onSaved()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión.' }) }
  }
  return (
    <form className="fields" onSubmit={save}>
      <label className="field"><span>Devolución</span><textarea rows={2} required maxLength={MAX.feedback} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button type="submit" className="btn small ghost" disabled={!clean(text)}>Guardar devolución</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

function Works({ task }) {
  const works = useLoad('listTaskWorks', task.id)
  const students = useLoad('listStudents')
  if (!works.data || !students.data) return <Status error={works.error || students.error} reload={() => { works.reload(); students.reload() }} />
  const done = new Set(works.data.map((w) => w.uid))
  const missing = students.data.filter((s) => taskGroup(s) === task.group && !done.has(s.uid)).sort(byName)
  return (
    <>
      {[...works.data].sort(byName).map((w) => (
        <div key={w.id} className="answer">
          <b>{w.name}</b>
          <p className="qpts">{fmtDate(w.at)}{isLate(w, task) ? ' · Fuera de término' : ''}</p>
          <WorkBody work={w} />
          <Feedback work={w} onSaved={works.reload} />
        </div>
      ))}
      <p className="qpts">{missing.length ? `Sin entregar (${missing.length}): ${missing.map((s) => s.name).join(', ')}.` : 'Entregaron todos los registrados.'}</p>
    </>
  )
}

function NewTask({ group, onSaved }) {
  const empty = { title: '', text: '', due: '' }
  const [form, setForm] = useState(empty)
  const [note, setNote] = useState(null)
  const field = (name) => ({ value: form[name], onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })), required: true })
  const save = async (e) => {
    e.preventDefault()
    if (!validTask(form)) return setNote({ tone: 'error', text: 'Completá el título, la consigna y la fecha.' })
    try {
      await (await backend()).createTask({ group, title: clean(form.title), text: clean(form.text), due: dueDate(form.due) })
      setForm(empty)
      setNote({ tone: 'success', text: 'Trabajo publicado.' })
      onSaved()
    } catch { setNote({ tone: 'error', text: 'No se pudo publicar. Revisá la conexión y las reglas.' }) }
  }
  return (
    <form className="card fields" onSubmit={save}>
      <label className="field"><span>Título</span><input type="text" maxLength={MAX.title} {...field('title')} /></label>
      <label className="field"><span>Consigna</span><textarea rows={4} maxLength={MAX.task} {...field('text')} /></label>
      <label className="field"><span>Fecha límite</span><input type="date" {...field('due')} /></label>
      <button type="submit" className="btn">Publicar trabajo</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

function TeacherTasks({ group }) {
  const { data, error, reload } = useLoad('listTasks', group)
  const [open, setOpen] = useState(null)
  const [remove, setRemove] = useState(null)
  const [failed, setFailed] = useState(false)
  const erase = async () => {
    const { id } = remove
    setRemove(null)
    setFailed(false)
    try { await (await backend()).deleteTask(id); reload() } catch { setFailed(true) }
  }
  return (
    <>
      <NewTask group={group} onSaved={reload} />
      {failed && <Notice tone="error">No se pudo borrar. Volvé a intentar.</Notice>}
      {!data ? <Status error={error} reload={reload} /> : data.map((task) => (
        <article key={task.id} className="card question">
          <h2 className="h3">{task.title}</h2>
          <p className="qpts">Hasta el {fmtDate(task.due)}</p>
          <p className="usertext">{task.text}</p>
          <button type="button" className="link" aria-expanded={open === task.id} onClick={() => setOpen(open === task.id ? null : task.id)}>{open === task.id ? 'Ocultar entregas' : 'Ver entregas'}</button>
          <button type="button" className="link" onClick={() => setRemove(task)}>Borrar trabajo</button>
          {open === task.id && <Works task={task} />}
        </article>
      ))}
      {remove && (
        <Dialog title="¿Borrar el trabajo?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)} onConfirm={erase}>
          Se borra «{remove.title}» con todas sus entregas y devoluciones. No se puede deshacer.
        </Dialog>
      )}
    </>
  )
}

export default function Trabajos({ curso }) {
  const { teacher } = useAccount()
  return <div className="narrow">{teacher ? <TeacherTasks group={curso.id} /> : <StudentTasks />}</div>
}
