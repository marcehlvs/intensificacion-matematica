// Consultas de un curso: el alumno pregunta y ve solo las suyas; el docente ve las del curso y responde. Cada consulta
// admite una repregunta y «Me quedó claro». El docente puede pasar una respuesta a «Dudas frecuentes», sin datos del alumno.
// Esta pantalla no protege nada por sí sola: el acceso lo controlan las reglas de Firestore.
import { useEffect, useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { fmtDate } from '../account/logic'
import { groupId } from '../account/access'
import { MAX, clean, validQuestion, validAnswer, ofGroup, waiting, temaDesdeRuta } from './consultasLogic'
import { taskGroup } from './entregas'
import { claveConsulta } from './novedadesLogic'
import { marcarVistas } from './vistas'

function NewQuestion({ uid, profile, tema, onSent }) {
  const [subject, setSubject] = useState(tema)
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
      <label className="field"><span>Tu consulta</span><textarea required rows={4} maxLength={MAX.text} autoFocus={!!tema} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p className="qpts">La ven solo vos y el profe.</p>
      <button type="submit" className="btn" disabled={busy}>{busy ? 'Enviando…' : 'Enviar consulta'}</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

// Un casillero de texto con su botón: responder, responder la repregunta o repreguntar.
function Reply({ label, button, initial = '', max, send, onSaved }) {
  const [text, setText] = useState(initial)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const valid = validAnswer(text) && clean(text).length <= max
  const save = async (e) => {
    e.preventDefault()
    if (!valid) return
    setBusy(true)
    setFailed(false)
    try {
      await send(await backend(), clean(text))
      onSaved()
    } catch { setFailed(true) }
    setBusy(false)
  }
  return (
    <form className="fields" onSubmit={save}>
      <label className="field"><span>{label}</span><textarea required rows={3} maxLength={max} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button type="submit" className="btn small" disabled={!valid || busy}>{busy ? 'Enviando…' : button}</button>
      {failed && <Notice tone="error">No se pudo guardar. Revisá la conexión.</Notice>}
    </form>
  )
}

function StudentActions({ item, onSaved }) {
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState(false)
  if (item.clear) return <p className="av-read"><span aria-hidden="true">✓</span> Te quedó claro</p>
  const done = async () => {
    setFailed(false)
    try { await (await backend()).markClear(item.id); onSaved() } catch { setFailed(true) }
  }
  return (
    <>
      <div className="att-actions">
        <button type="button" className="btn small" onClick={done}>Me quedó claro</button>
        {!item.followUp && <button type="button" className="btn small ghost" aria-expanded={asking} onClick={() => setAsking(!asking)}>Tengo otra duda</button>}
      </div>
      {asking && !item.followUp && <Reply label="¿Qué parte no entendiste?" button="Repreguntar" max={MAX.text} send={(b, t) => b.askFollowUp(item.id, t)} onSaved={onSaved} />}
      {failed && <Notice tone="error">No se pudo guardar. Revisá la conexión.</Notice>}
    </>
  )
}

// El docente copia la duda y la respuesta, las edita y las publica para el curso. No se copia el nombre.
function ToFaq({ item, group, onSaved }) {
  const [open, setOpen] = useState(false)
  const [question, setQuestion] = useState(item.text)
  const [answer, setAnswer] = useState([item.answer, item.followAnswer].filter(Boolean).join('\n\n').slice(0, MAX.answer))
  const [note, setNote] = useState(null)
  if (!open) return <button type="button" className="link" onClick={() => setOpen(true)}>Publicar como duda frecuente</button>
  const save = async (e) => {
    e.preventDefault()
    try {
      await (await backend()).saveFaq({ group, question: clean(question), answer: clean(answer) })
      setNote({ tone: 'success', text: 'Publicada para el curso.' })
      onSaved()
    } catch { setNote({ tone: 'error', text: 'No se pudo publicar. Revisá la conexión y las reglas.' }) }
  }
  return (
    <form className="fields" onSubmit={save}>
      <p className="qpts">La va a ver todo el curso: sacá cualquier dato que identifique al alumno.</p>
      <label className="field"><span>Duda</span><textarea required rows={3} maxLength={MAX.text} value={question} onChange={(e) => setQuestion(e.target.value)} /></label>
      <label className="field"><span>Respuesta</span><textarea required rows={4} maxLength={MAX.answer} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
      <button type="submit" className="btn small" disabled={note?.tone === 'success'}>Publicar</button>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </form>
  )
}

function Faqs({ faqs, teacher }) {
  const [remove, setRemove] = useState(null)
  const [failed, setFailed] = useState(false)
  if (!faqs.data?.length) return null
  const erase = async () => {
    const { id } = remove
    setRemove(null)
    setFailed(false)
    try { await (await backend()).deleteFaq(id); faqs.reload() } catch { setFailed(true) }
  }
  return (
    <section aria-label="Dudas frecuentes">
      <h2 className="h3">Dudas frecuentes del curso</h2>
      {failed && <Notice tone="error">No se pudo borrar. Volvé a intentar.</Notice>}
      {faqs.data.map((f) => (
        <details key={f.id} className="card">
          <summary>{f.question}</summary>
          <p className="usertext">{f.answer}</p>
          {teacher && <button type="button" className="link" onClick={() => setRemove(f)}>Borrar</button>}
        </details>
      ))}
      {remove && <Dialog title="¿Borrar la duda frecuente?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)} onConfirm={erase}>El curso deja de verla.</Dialog>}
    </section>
  )
}

export default function Consultas({ curso, extra }) {
  const { user, teacher, profile } = useAccount()
  // El docente las lee todas; el alumno, solo las propias.
  const { data, error, reload } = useLoad('listQuestions', teacher ? '' : user.uid)
  const faqs = useLoad('listFaqs', teacher ? curso.id : taskGroup(profile))
  const [remove, setRemove] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { if (!teacher) marcarVistas((data || []).filter((c) => c.answer).map(claveConsulta)) }, [data, teacher])
  // El alumno ve todas las suyas, aunque haya cambiado de curso.
  const list = data && (teacher ? ofGroup(data, curso.id) : [...data].sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0)))
  const erase = async () => {
    const { id } = remove
    setRemove(null)
    setFailed(false)
    try { await (await backend()).deleteQuestion(id); reload() } catch { setFailed(true) }
  }
  const estado = (c) => (c.clear ? 'Entendida' : !waiting(c) ? 'Respondida' : c.followUp ? 'Repregunta sin responder' : 'Sin responder')
  return (
    <div className="narrow">
      {!teacher && <NewQuestion uid={user.uid} profile={profile} tema={temaDesdeRuta(extra)} onSent={reload} />}
      {failed && <Notice tone="error">No se pudo borrar. Volvé a intentar.</Notice>}
      {!list ? <Status error={error} reload={reload} /> : (
        <>
          {!list.length && <p className="qpts">{teacher ? 'Todavía no hay consultas en este curso.' : 'Todavía no hiciste consultas.'}</p>}
          {list.map((c) => (
            <article key={c.id} className="card question">
              <h2 className="h3">{c.subject}</h2>
              <p className="qpts">{teacher && `${c.name} · `}{c.at ? fmtDate(c.at) : ''} · {estado(c)}</p>
              <p className="usertext">{c.text}</p>
              {c.answer && <div className="answer"><b>Respuesta del profe</b><p className="usertext">{c.answer}</p></div>}
              {c.followUp && <><b>{teacher ? 'Repregunta' : 'Tu repregunta'}</b><p className="usertext">{c.followUp}</p></>}
              {c.followAnswer && <div className="answer"><b>Respuesta del profe</b><p className="usertext">{c.followAnswer}</p></div>}
              {teacher && !c.followUp && <Reply key={c.answer || ''} label="Tu respuesta" button={c.answer ? 'Guardar cambios' : 'Responder'} initial={c.answer || ''} max={MAX.answer} send={(b, t) => b.answerQuestion(c.id, t)} onSaved={reload} />}
              {teacher && c.followUp && <Reply key={c.followAnswer || ''} label="Respuesta a la repregunta" button={c.followAnswer ? 'Guardar cambios' : 'Responder'} initial={c.followAnswer || ''} max={MAX.answer} send={(b, t) => b.answerFollowUp(c.id, t)} onSaved={reload} />}
              {teacher && c.answer && <ToFaq item={c} group={curso.id} onSaved={faqs.reload} />}
              {!teacher && c.answer && <StudentActions item={c} onSaved={reload} />}
              {(teacher || !c.answer) && <button type="button" className="link" onClick={() => setRemove(c)}>Borrar consulta</button>}
            </article>
          ))}
          <p><button type="button" className="btn ghost small" onClick={() => { reload(); faqs.reload() }}>Actualizar</button></p>
        </>
      )}
      <Faqs faqs={faqs} teacher={teacher} />
      {remove && (
        <Dialog title="¿Borrar la consulta?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)} onConfirm={erase}>
          Se borra «{remove.subject}»{remove.answer ? ' con su respuesta' : ''}. No se puede deshacer.
        </Dialog>
      )}
    </div>
  )
}
