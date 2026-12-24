// Avisos de un curso: los generales (de todos los cursos) y los del curso. El docente los publica, edita, oculta y borra;
// el alumno los lee. Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { clean } from './consultasLogic'
import { fmtDay, todayStr } from './asistenciaLogic'
import { taskGroup } from './entregas'
import { ALL, TYPES, MAX, typeLabel, validNotice, arrange, readIds, unreadCount, readersOf, mensajeWhatsApp } from './avisosLogic'

const NEW = { id: null, scope: '', type: 'aviso', title: '', text: '', date: '', active: true }

function NoticeCard({ n, curso, isNew, children }) {
  return (
    <article className={`card av-card av-${n.type}${isNew ? ' av-new' : ''}`}>
      <p className="av-meta">
        <span className={`av-chip av-chip-${n.type}`}>{typeLabel(n.type)}</span>
        {isNew && <span className="av-chip av-chip-new">Nuevo</span>}
        <span className="qpts">{n.scope === ALL ? 'Todos los cursos' : curso.title}{n.active ? '' : ' · oculto'}</span>
      </p>
      <h3 className="h3">{n.title}</h3>
      {n.type === 'calendario' && <p className="av-date">Fecha: <b>{fmtDay(n.date)}</b></p>}
      <p className="av-text">{n.text}</p>
      {n.at && <p className="qpts">Publicado el {fmtDay(`${n.at.getFullYear()}-${String(n.at.getMonth() + 1).padStart(2, '0')}-${String(n.at.getDate()).padStart(2, '0')}`)}</p>}
      {children}
    </article>
  )
}

function List({ list, curso, actions, isNew }) {
  const { upcoming, rest } = arrange(list, todayStr())
  const block = (title, items) => items.length > 0 && (
    <section aria-label={title}>
      <h2 className="h3">{title}</h2>
      {items.map((n) => <NoticeCard key={n.id} n={n} curso={curso} isNew={isNew?.(n)}>{actions?.(n)}</NoticeCard>)}
    </section>
  )
  return <>{block('Próximas fechas', upcoming)}{block('Avisos', rest)}</>
}

// ---------- Alumno ----------
// «Marcar como leído» guarda una lectura por aviso: el docente ve quién leyó. Si no se puede guardar (sin conexión o con el
// candado «lecturas» cerrado), el aviso se sigue leyendo igual y se avisa del error.
function StudentAvisos({ curso }) {
  const { user } = useAccount()
  const { data, error, reload } = useLoad('listMyNotices', curso.id)
  const { data: reads, reload: reloadReads } = useLoad('listMyReads', user?.uid)
  const [busy, setBusy] = useState(null)
  const [note, setNote] = useState(null)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <p className="qpts">No hay avisos por ahora.</p>

  const seen = readIds(reads || [])
  const pending = reads ? unreadCount(data, reads) : 0
  const mark = async (n) => {
    setBusy(n.id)
    setNote(null)
    try { await (await backend()).markNoticeRead(n.id, curso.id); reloadReads() } catch { setNote('No se pudo marcar como leído. Revisá la conexión y probá de nuevo.') } finally { setBusy(null) }
  }
  return (
    <>
      {reads && <p className="qpts" role="status">{pending === 0 ? 'Leíste todos los avisos.' : `${pending} ${pending === 1 ? 'aviso sin leer' : 'avisos sin leer'}.`}</p>}
      {note && <Notice tone="error">{note}</Notice>}
      <List list={data} curso={curso} isNew={(n) => !!reads && !seen.has(n.id)} actions={(n) => reads && (seen.has(n.id)
        ? <p className="av-read"><span aria-hidden="true">✓</span> Leído</p>
        : <div className="att-actions"><button type="button" className="btn small" disabled={busy === n.id} onClick={() => mark(n)}>{busy === n.id ? 'Guardando…' : 'Marcar como leído'}</button></div>)} />
    </>
  )
}

// Docente: quién leyó un aviso y quién no (alumnos aprobados del curso). Si no se pueden leer las lecturas, no se muestra.
function Readers({ n, roster, reads }) {
  if (!roster || !reads) return null
  const { read, pending, total, readReal } = readersOf(n.id, roster, reads)
  const when = (d) => (d ? `${d.toLocaleDateString('es-AR')} ${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}` : '')
  return (
    <details className="att-cov av-readers">
      <summary>Leyeron {readReal} de {total}{n.scope === ALL ? ' (de este curso)' : ''}</summary>
      {read.length > 0 && (<>
        <h4 className="h4">Leyeron ({read.length})</h4>
        <ul className="slist">{read.map((s) => <li key={s.uid}><span>{s.name}{s.prueba ? ' (prueba)' : ''}</span><span className="qpts">{when(s.at)}</span></li>)}</ul>
      </>)}
      {pending.length > 0 && (<>
        <h4 className="h4">Todavía no leyeron ({pending.length})</h4>
        <ul className="slist">{pending.map((s) => <li key={s.uid}><span>{s.name}</span></li>)}</ul>
      </>)}
      {total === 0 && <p className="qpts">Todavía no hay alumnos registrados en este curso.</p>}
    </details>
  )
}

// ---------- Docente ----------
function TeacherAvisos({ curso }) {
  const { data, error, reload } = useLoad('listCourseNotices', curso.id)
  const { data: students } = useLoad('listStudents')
  const { data: reads } = useLoad('listCourseReads', curso.id)
  const roster = students?.filter((s) => taskGroup(s) === curso.id && (s.estado ?? 'aprobado') === 'aprobado')
  const [form, setForm] = useState({ ...NEW, scope: curso.id })
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [remove, setRemove] = useState(null)
  if (!data) return <Status error={error} reload={reload} />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const setType = (e) => setForm((f) => ({ ...f, type: e.target.value, date: e.target.value === 'calendario' ? f.date : '' }))
  const reset = () => setForm({ ...NEW, scope: curso.id })
  const call = async (fn, ok, fail) => {
    setBusy(true)
    setNote(null)
    try {
      await fn(await backend())
      setNote({ tone: 'success', text: ok })
      reload()
      return true
    } catch { setNote({ tone: 'error', text: fail }); return false } finally { setBusy(false) }
  }
  const save = async (e) => {
    e.preventDefault()
    const clear = { ...form, title: clean(form.title), text: form.text.trim() }
    if (!validNotice(clear)) return setNote({ tone: 'error', text: clear.type === 'calendario' && !clear.date ? 'Elegí la fecha del aviso.' : 'Completá el título y el texto.' })
    if (await call((b) => b.saveNotice(clear), form.id ? 'Aviso actualizado.' : 'Aviso publicado.', 'No se pudo guardar. Revisá la conexión y las reglas.')) reset()
  }
  const edit = (n) => { setForm({ id: n.id, scope: n.scope, type: n.type, title: n.title, text: n.text, date: n.date, active: n.active }); setNote(null); window.scrollTo?.({ top: 0 }) }
  const toggle = (n) => call((b) => b.saveNotice({ ...n, active: !n.active }), n.active ? 'El aviso quedó oculto: los alumnos no lo ven.' : 'El aviso ya se ve.', 'No se pudo cambiar. Volvé a intentar.')
  const erase = async () => { const n = remove; setRemove(null); await call((b) => b.deleteNotice(n.id), 'Aviso borrado.', 'No se pudo borrar. Volvé a intentar.') }

  return (
    <>
      <form className="card fields" onSubmit={save}>
        <h2 className="h3">{form.id ? 'Editar aviso' : 'Nuevo aviso'}</h2>
        <label className="field"><span>Para</span>
          <select value={form.scope} onChange={set('scope')}>
            <option value={curso.id}>{curso.title}</option>
            <option value={ALL}>Todos los cursos</option>
          </select>
        </label>
        <label className="field"><span>Tipo</span>
          <select value={form.type} onChange={setType}>{TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
        </label>
        {form.type === 'calendario' && <label className="field"><span>Fecha</span><input type="date" required value={form.date} onChange={set('date')} /></label>}
        <label className="field"><span>Título</span><input type="text" required maxLength={MAX.title} value={form.title} onChange={set('title')} /></label>
        <label className="field"><span>Texto</span><textarea required rows={4} maxLength={MAX.text} value={form.text} onChange={set('text')} /></label>
        <p className="qpts">{form.text.length} de {MAX.text} letras.</p>
        <div className="att-actions">
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Publicar aviso'}</button>
          {form.id && <button type="button" className="link" onClick={reset}>Cancelar edición</button>}
        </div>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </form>
      {data.length === 0 ? <p className="qpts">Todavía no publicaste avisos para este curso.</p> : (
        <List list={data} curso={curso} actions={(n) => (
          <>
            <Readers n={n} roster={roster} reads={reads} />
            <div className="att-actions">
              {n.active && <a className="btn small" target="_blank" rel="noopener noreferrer" href={mensajeWhatsApp(n, `${window.location.origin}${window.location.pathname}${n.scope === ALL ? '' : `#/cursos/${curso.id}/avisos`}`)}>Compartir por WhatsApp</a>}
              <button type="button" className="btn small ghost" onClick={() => edit(n)}>Editar</button>
              <button type="button" className="btn small ghost" disabled={busy} onClick={() => toggle(n)}>{n.active ? 'Ocultar' : 'Mostrar'}</button>
              <button type="button" className="link" onClick={() => setRemove(n)}>Borrar</button>
            </div>
          </>
        )} />
      )}
      {remove && (
        <Dialog title="¿Borrar el aviso?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)} onConfirm={erase}>
          Se borra «{remove.title}»{remove.scope === ALL ? ' de todos los cursos' : ''}. No se puede deshacer. Si solo querés que no se vea, ocultalo.
        </Dialog>
      )}
    </>
  )
}

export default function Avisos({ curso }) {
  const { teacher } = useAccount()
  return <div className="narrow">{teacher ? <TeacherAvisos curso={curso} /> : <StudentAvisos curso={curso} />}</div>
}
