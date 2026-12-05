// Consultas de un curso: el alumno pregunta y ve solo las suyas; el docente ve las del curso y responde.
// Esta pantalla no protege nada por sí sola: el acceso lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { fmtDate } from '../account/logic'
import { groupId } from '../account/access'
import { MAX, clean, validQuestion, validAnswer, ofGroup } from './consultasLogic'

function NewQuestion({ uid, profile, onSent }) {
  const [subject, setSubject] = useState('')
  const [text, setText] = useState('')
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const send = async (e) => {
    e.preventDefault()
    if (!validQuestion({ subject, text })) return setNote({ tone: 'error', text: 'Completá el tema y tu consulta.' })
    setBusy(true)
    setNote(null)
    try {
      await (await backend()).createQuestion({ uid, name: profile.name, group: groupId(profile), subject: clean(subject), text: clean(text) })
      setSubject('')
      setText('')
      setNote({ tone: 'success', text: 'Consulta enviada. Cuando el profe responda, la vas a ver acá.' })
      onSent()
    } catch {
      setNote({ tone: 'error', text: 'No se pudo enviar. Revisá la conexión y volvé a intentar.' })
    }
    setBusy(false)
  }
  return (
    <form className="card fields" onSubmit={send}>
      <label className="field"><span>Tema</span><input type="text" required maxLength={MAX.subject} placeholder="Por ejemplo: límites, ejercicio 2" value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
      <label className="field"><span>Tu consulta</span><textarea required rows={4} maxLength={MAX.text} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p className="qpts">La ven solo vos y el profe.</p>
      <button type="submit" className="btn" disabled={busy}>{busy ? 'Enviando…' : 'Enviar consulta'}</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

function Answer({ item, onSaved }) {
  const [text, setText] = useState(item.answer || '')
  const [editing, setEditing] = useState(!item.answer)
  const [failed, setFailed] = useState(false)
  const save = async (e) => {
    e.preventDefault()
    if (!validAnswer(text)) return
    setFailed(false)
    try {
      await (await backend()).answerQuestion(item.id, clean(text))
      setEditing(false)
      onSaved()
    } catch { setFailed(true) }
  }
  if (!editing) return <button type="button" className="link" onClick={() => setEditing(true)}>Editar respuesta</button>
  return (
    <form className="fields" onSubmit={save}>
      <label className="field"><span>Tu respuesta</span><textarea required rows={3} maxLength={MAX.answer} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button type="submit" className="btn small" disabled={!validAnswer(text)}>Responder</button>
      {failed && <Notice tone="error">No se pudo guardar la respuesta. Revisá la conexión.</Notice>}
    </form>
  )
}

export default function Consultas({ curso }) {
  const { user, teacher, profile } = useAccount()
  // El docente las lee todas; el alumno, solo las propias.
  const { data, error, reload } = useLoad('listQuestions', teacher ? '' : user.uid)
  const [remove, setRemove] = useState(null)
  const [failed, setFailed] = useState(false)
  // El alumno ve todas las suyas, aunque haya cambiado de curso.
  const list = data && (teacher ? ofGroup(data, curso.id) : [...data].sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0)))
  const erase = async () => {
    const { id } = remove
    setRemove(null)
    setFailed(false)
    try { await (await backend()).deleteQuestion(id); reload() } catch { setFailed(true) }
  }
  return (
    <div className="narrow">
      {!teacher && <NewQuestion uid={user.uid} profile={profile} onSent={reload} />}
      {failed && <Notice tone="error">No se pudo borrar. Volvé a intentar.</Notice>}
      {!list ? <Status error={error} reload={reload} /> : (
        <>
          {!list.length && <p className="qpts">{teacher ? 'Todavía no hay consultas en este curso.' : 'Todavía no hiciste consultas.'}</p>}
          {list.map((c) => (
            <article key={c.id} className="card question">
              <h2 className="h3">{c.subject}</h2>
              <p className="qpts">{teacher && `${c.name} · `}{c.at ? fmtDate(c.at) : ''} · {c.answer ? 'Respondida' : 'Sin responder'}</p>
              <p className="usertext">{c.text}</p>
              {c.answer && <div className="answer"><b>Respuesta del profe</b><p className="usertext">{c.answer}</p></div>}
              {teacher && <Answer item={c} onSaved={reload} />}
              {(teacher || !c.answer) && <button type="button" className="link" onClick={() => setRemove(c)}>Borrar consulta</button>}
            </article>
          ))}
          <p><button type="button" className="btn ghost small" onClick={reload}>Actualizar</button></p>
        </>
      )}
      {remove && (
        <Dialog title="¿Borrar la consulta?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)} onConfirm={erase}>
          Se borra «{remove.subject}»{remove.answer ? ' con su respuesta' : ''}. No se puede deshacer.
        </Dialog>
      )}
    </div>
  )
}
