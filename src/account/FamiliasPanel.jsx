// Solapa «Familias» del panel docente (paso 3 de docs/ROLES.md): invitaciones por email para familias, directivos,
// preceptores y docentes, con el vínculo familia–hijos y carga por CSV. Nadie se asigna un rol: la persona lo reclama
// al ingresar con el email verificado que el docente cargó antes. Mientras el rol esté apagado, no da ningún acceso.
import { useState } from 'react'
import Notice from '../shared/Notice'
import Dialog from '../shared/Dialog'
import { useLoad, Status, downloadCsv } from './common'
import { backend } from './store'
import { ROLES } from './roles'
import { parseInvites, planInvites, childNames, inviteStatus, INVITE_LABELS, CSV_EXAMPLE } from './familiasLogic'

const STATUS_TEXT = { nueva: 'Nueva', reemplaza: 'Reemplaza la pendiente', usada: 'Ya reclamada: se omite' }

function Load({ accounts, invitations, onDone }) {
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState(null)
  const [note, setNote] = useState(null)
  const [busy, setBusy] = useState(false)
  const review = (value = text) => { setNote(null); setParsed(parseInvites(value, accounts)) }
  const readFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const value = await file.text()
    setText(value)
    review(value)
    e.target.value = ''
  }
  const plan = parsed ? planInvites(parsed.invites, invitations) : []
  const toSave = plan.filter((p) => p.status !== 'usada')
  const save = async () => {
    setBusy(true)
    try {
      const b = await backend()
      for (const i of toSave) await b.saveInvitacion(i.email, i)
      setNote({ tone: 'success', text: `${toSave.length} ${toSave.length === 1 ? 'invitación guardada' : 'invitaciones guardadas'}.` })
      setText('')
      setParsed(null)
      onDone()
    } catch { setNote({ tone: 'error', text: 'No se pudo guardar. Revisá la conexión y que las reglas estén publicadas (npm run deploy).' }) }
    setBusy(false)
  }
  return (
    <fieldset className="card">
      <legend>Cargar invitaciones</legend>
      <p className="qpts">Una línea por persona: su email, su nombre, el rol (familia si no lo escribís) y, para una familia, el email con que se registró cada hijo. Los hijos tienen que estar registrados como alumnos.</p>
      <label className="field"><span>Pegá la lista o cargá un CSV</span>
        <textarea rows={5} value={text} placeholder={'maria@gmail.com; María Pérez; familia; juan@gmail.com; ana@gmail.com'} onChange={(e) => { setText(e.target.value); setParsed(null) }} />
      </label>
      <div className="row-actions">
        <label className="btn small">Cargar CSV<input type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={readFile} /></label>
        <button type="button" className="btn small" disabled={!text.trim()} onClick={() => review()}>Revisar</button>
        <button type="button" className="link" onClick={() => downloadCsv('invitaciones-modelo.csv', CSV_EXAMPLE.split('\n').map((l) => l.split(';')))}>Descargar modelo</button>
      </div>
      {parsed && (
        <>
          {parsed.errors.length > 0 && (
            <Notice tone="error">
              {parsed.errors.length} {parsed.errors.length === 1 ? 'línea no se puede cargar' : 'líneas no se pueden cargar'}:
              <ul>{parsed.errors.map((e, k) => <li key={k}>{e.line}: {e.reason}</li>)}</ul>
            </Notice>
          )}
          {plan.length === 0 ? <p className="qpts">No hay invitaciones para guardar.</p> : (
            <ul className="slist">
              {plan.map((p) => (
                <li key={p.email}>
                  <span>{p.nombre || p.email}<br /><span className="qpts">{p.email}{p.rol === 'familia' ? ` · hijos: ${childNames(p.hijos, accounts).join(', ')}` : ''}</span></span>
                  <span className="qpts">{INVITE_LABELS[p.rol]}<br />{STATUS_TEXT[p.status]}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn small" disabled={busy || toSave.length === 0} onClick={save}>Guardar {toSave.length} {toSave.length === 1 ? 'invitación' : 'invitaciones'}</button>
        </>
      )}
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
    </fieldset>
  )
}

export default function FamiliasPanel() {
  const invitations = useLoad('listInvitaciones')
  const students = useLoad('listStudents')
  const [revoke, setRevoke] = useState(null)
  const [failed, setFailed] = useState(false)
  const all = [invitations, students]
  const reload = () => all.forEach((r) => r.reload())
  const bad = all.find((r) => !r.data)
  if (bad) return <Status error={bad.error} reload={reload} />
  const rows = [...invitations.data].sort((a, b) => Number(!!a.usada) - Number(!!b.usada) || a.id.localeCompare(b.id))
  const off = ROLES.filter((r) => !r.enabled && r.id !== 'alumno').map((r) => r.label).join(', ')
  return (
    <>
      <p className="qpts">La persona ingresa con ese email (verificado) y recibe el rol y los hijos que cargaste: no puede pedir otro rol ni otros hijos. <strong>Apagados:</strong> {off}. Hasta encenderlos, reclamar una invitación no da ningún acceso.</p>
      <Load accounts={students.data} invitations={invitations.data} onDone={reload} />
      <h2 className="h3">Invitaciones ({rows.length})</h2>
      {failed && <Notice tone="error">No se pudo revocar. Volvé a intentar.</Notice>}
      {rows.length === 0 ? <p className="qpts">Todavía no cargaste ninguna.</p> : (
        <ul className="slist">
          {rows.map((r) => (
            <li key={r.id}>
              <span>{r.nombre || r.id}<br /><span className="qpts">{r.id}{r.rol === 'familia' ? ` · hijos: ${childNames(r.hijos, students.data).join(', ')}` : ''}</span></span>
              <span className="qpts">{INVITE_LABELS[r.rol] || r.rol} · {inviteStatus(r)}{!r.usada && <><br /><button type="button" className="link" onClick={() => setRevoke(r)}>Revocar</button></>}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="qpts">Una invitación reclamada ya es un rol: para quitarla (y el vínculo con los hijos) usá Roles → Quitar.</p>
      {revoke && (
        <Dialog title="¿Revocar la invitación?" confirmLabel="Sí, revocar" onCancel={() => setRevoke(null)}
          onConfirm={async () => {
            const { id } = revoke
            setRevoke(null)
            try { await (await backend()).deleteInvitacion(id); setFailed(false); reload() } catch { setFailed(true) }
          }}>
          {revoke.id} ya no va a poder reclamar el rol de {INVITE_LABELS[revoke.rol] || revoke.rol}.
        </Dialog>
      )}
    </>
  )
}
