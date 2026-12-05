// Material del curso: programa, apuntes y trabajos prácticos como enlaces. El docente publica; el alumno abre.
// Esta pantalla no protege nada por sí sola: lo controlan las reglas de Firestore.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useAccount, backend } from '../account/store'
import { useLoad, Status } from '../account/common'
import { CURSOS } from './data'
import { validLink } from './entregas'
import { TYPES, MAX_M, validMaterial, byType } from './materialLogic'

const NEW = { id: null, groups: [], type: 'apunte', title: '', text: '', link: '', active: true }
const shortName = (id) => id.replace('-', '.º ')

function List({ list, teacher, actions }) {
  return byType(list).map((t) => (
    <section key={t.id} aria-label={t.title}>
      <h2 className="h3">{t.title}</h2>
      {t.items.map((m) => (
        <article key={m.id} className="card">
          {teacher && <p className="qpts">{m.groups.map(shortName).join(' · ')}{m.active ? '' : ' · oculto'}</p>}
          <h3 className="h3">{m.title}</h3>
          {m.text && <p className="av-text">{m.text}</p>}
          {validLink(m.link) && <p><a className="btn small" href={m.link} target="_blank" rel="noopener noreferrer">Abrir<span className="sr-only"> {m.title} (pestaña nueva)</span></a></p>}
          {actions?.(m)}
        </article>
      ))}
    </section>
  ))
}

// ---------- Alumno ----------
function StudentMaterial({ curso }) {
  const { data, error, reload } = useLoad('listMyMaterial', curso.id)
  if (!data) return <Status error={error} reload={reload} />
  if (!data.length) return <p className="qpts">Todavía no hay material cargado.</p>
  return <List list={data} />
}

// ---------- Docente ----------
function TeacherMaterial({ curso }) {
  const { data, error, reload } = useLoad('listCourseMaterial', curso.id)
  const blank = { ...NEW, groups: [curso.id] }
  const [form, setForm] = useState(blank)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const [remove, setRemove] = useState(null)
  if (!data) return <Status error={error} reload={reload} />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const toggleGroup = (g) => setForm((f) => ({ ...f, groups: f.groups.includes(g) ? f.groups.filter((x) => x !== g) : [...f.groups, g] }))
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
    if (!form.groups.length) return setNote({ tone: 'error', text: 'Elegí al menos un curso.' })
    if (!validMaterial(form)) return setNote({ tone: 'error', text: 'Completá el título y un enlace que empiece con https://' })
    if (await call((b) => b.saveMaterial(form), form.id ? 'Material actualizado.' : 'Material publicado.', 'No se pudo guardar. Revisá la conexión y las reglas.')) setForm(blank)
  }
  const edit = (m) => { setForm({ id: m.id, groups: m.groups, type: m.type, title: m.title, text: m.text, link: m.link, active: m.active }); setNote(null); window.scrollTo?.({ top: 0 }) }
  const toggle = (m) => call((b) => b.saveMaterial({ ...m, active: !m.active }), m.active ? 'Quedó oculto: los alumnos no lo ven.' : 'Ya se ve.', 'No se pudo cambiar. Volvé a intentar.')
  const erase = async () => { const m = remove; setRemove(null); await call((b) => b.deleteMaterial(m.id), 'Material borrado.', 'No se pudo borrar. Volvé a intentar.') }

  return (
    <>
      <form className="card fields" onSubmit={save}>
        <h2 className="h3">{form.id ? 'Editar material' : 'Nuevo material'}</h2>
        <fieldset className="att-row">
          <legend>Para qué cursos</legend>
          <div className="seg">
            {CURSOS.map((c) => (
              <label key={c.id}><input type="checkbox" checked={form.groups.includes(c.id)} onChange={() => toggleGroup(c.id)} /><span>{shortName(c.id)}</span></label>
            ))}
          </div>
        </fieldset>
        <label className="field"><span>Tipo</span>
          <select value={form.type} onChange={set('type')}>{TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
        </label>
        <label className="field"><span>Título</span><input type="text" required maxLength={MAX_M.title} value={form.title} onChange={set('title')} /></label>
        <label className="field"><span>Enlace (https://)</span><input type="url" required placeholder="https://drive.google.com/…" value={form.link} onChange={set('link')} /></label>
        <label className="field"><span>Descripción (opcional)</span><textarea rows={3} maxLength={MAX_M.text} value={form.text} onChange={set('text')} /></label>
        <p className="qpts">Si es de Drive, compartilo como «Cualquiera con el enlace: lector». Quien tenga el enlace lo puede abrir y reenviar: no cargues exámenes ni respuestas.</p>
        <div className="att-actions">
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Guardando…' : form.id ? 'Guardar cambios' : 'Publicar material'}</button>
          {form.id && <button type="button" className="link" onClick={() => setForm(blank)}>Cancelar edición</button>}
        </div>
        {note && <Notice tone={note.tone}>{note.text}</Notice>}
      </form>
      {data.length === 0 ? <p className="qpts">Todavía no cargaste material en este curso.</p> : (
        <List list={data} teacher actions={(m) => (
          <div className="att-actions">
            <button type="button" className="btn small ghost" onClick={() => edit(m)}>Editar</button>
            <button type="button" className="btn small ghost" disabled={busy} onClick={() => toggle(m)}>{m.active ? 'Ocultar' : 'Mostrar'}</button>
            <button type="button" className="link" onClick={() => setRemove(m)}>Borrar</button>
          </div>
        )} />
      )}
      {remove && (
        <Dialog title="¿Borrar el material?" confirmLabel="Sí, borrar" onCancel={() => setRemove(null)} onConfirm={erase}>
          Se borra «{remove.title}»{remove.groups.length > 1 ? ' de todos sus cursos' : ''}. El archivo del enlace no se borra.
        </Dialog>
      )}
    </>
  )
}

export default function Material({ curso }) {
  const { teacher } = useAccount()
  return <div className="narrow">{teacher ? <TeacherMaterial curso={curso} /> : <StudentMaterial curso={curso} />}</div>
}
